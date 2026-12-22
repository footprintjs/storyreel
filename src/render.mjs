/**
 * Render a compiled film to an MP4: frames from film.frame(ctx, t), the paced narration scene by
 * scene (a silent scene with no audio plays generated silence), the sound accents per scene (at most
 * 64 each), loudness in two passes. FFmpeg must be on PATH.
 */
import {writeFileSync, rmSync} from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createCanvas} from '@napi-rs/canvas';
import {ENCODE, QUALITIES, makePainter, readMotionBlur, frameEncoder, frameHasher} from './paint.mjs';
import {concatList} from './ffconcat.mjs';
import {oneLine} from './oneline.mjs';
import {checkVideoStrategy} from './whole.mjs';
import {pictureStrategy} from './picture.mjs';
import {createMotionSound, soundsByScene, SOUND_AT, FOUND} from './sound.mjs';
import {useFound, addCommand, trimOf, AUDIO_ONLY} from './found/index.mjs';
import {compileLayout, draftSize, formatOf} from './layout.mjs';
import {filmSpeakers} from './follow.mjs';
import {captionChunks, captionFile, FILE_CHUNKS, clockText} from 'footprint-story';
import {spokenTracks} from './captions.mjs';
import {effectsUnderVoice, musicUnderVoice} from './listening.mjs';
import {readSongPlacement, requireOverlap} from './music.mjs';
import {makeScratch, sweepScratch} from './scratch.mjs';
import {writeOutput, refuseFolders, securePath, makeFolder} from './files.mjs';
import {checkEdit, placeEdit, chaptersThrough, chunksThrough, editRecord} from './edit.mjs';
import {makeEditPainter} from './editpaint.mjs';
import {uiReport} from './zones.mjs';
import {jobFilm, makePictures, requirePictures} from './worldpictures.mjs';

/**
 * Loudness in two passes (FFmpeg's loudnorm): measure the whole mixed film, then set it with ONE fixed
 * gain (`linear=true`) from what was measured, so a quiet opening stays quiet instead of being raised to
 * the voice's level. A film with no measurable loudness (pure silence: FFmpeg reports -inf) is left as
 * it is; loudnorm's varying mode turns silence into NaN and the AAC encoder refuses it. In linear mode
 * loudnorm reads the range target only as a gate (measured range above it → varying mode), so when the
 * caller set no LRA the second pass raises it to the measured range (render.mjs · effectiveTarget); what
 * can still force the varying mode is the true-peak limit, a film under 3 s, or an LRA the caller set.
 * The type it reports says so, and the making-of record flags it (pipeline.mjs · loudnessRecord).
 */
const LOUDNESS_FORMAT = 'aformat=channel_layouts=stereo';
/** The loudness a render is set to when it names none: integrated −16 LUFS, true peak −1.5 dBTP (a release target may name its platform's: release.mjs · targetLoudness). */
export const DEFAULT_LOUDNESS = Object.freeze({I: -16, TP: -1.5});
const finite = s => { const n = Number(s); return Number.isFinite(n) ? n : null; };
const loudnormTarget = ({I, TP, LRA}) => `I=${I}:TP=${TP}${LRA === undefined ? '' : `:LRA=${LRA}`}`;

/** The last JSON report loudnorm printed on stderr (print_format=json), or null. */
export function parseLoudnormReport(stderr) {
  const found = String(stderr).match(/\{[^{}]*"input_i"[^{}]*\}/g);
  return found ? JSON.parse(found[found.length - 1]) : null;
}

/** A report's input measurement as numbers; -inf (silence) and anything unreadable become null. */
export function measuredLoudness(report) {
  return {I: finite(report.input_i), TP: finite(report.input_tp), LRA: finite(report.input_lra), thresh: finite(report.input_thresh), offset: finite(report.target_offset)};
}

/** The second pass's filter: the target, what the first pass measured, one fixed gain, a report. */
// measured_LRA=0 is FFmpeg's "not measured" sentinel (the option's default), answered with the varying
// mode; a steady film really measures 0, the easiest case for one gain, so it is sent as 0.1 (the range
// only gates linear mode). loudness.measured keeps the true value.
export function linearLoudnorm(target, m) {
  return `loudnorm=${loudnormTarget(target)}:measured_I=${m.I}:measured_TP=${m.TP}:measured_LRA=${Math.max(m.LRA, 0.1)}:measured_thresh=${m.thresh}:offset=${m.offset}:linear=true:print_format=json`;
}

/**
 * The second pass's target: the caller's, and when the caller set no LRA, the measured range rounded up
 * (at least FFmpeg's 7, at most its 50) — linear mode reads LRA only to decide whether to stay linear, so
 * raising it changes no sound; it only stops a quiet stretch from forcing the varying gain.
 */
export function effectiveTarget(target, m) {
  return target.LRA !== undefined ? target : {...target, LRA: Math.min(50, Math.max(7, Math.ceil(m.LRA)))};
}

/** Run FFmpeg and keep what it reports (loudnorm prints its JSON at the info level, on stderr); a missing or killed FFmpeg fails here. */
function runReporting(ffmpeg, args) {
  const r = spawnSync(ffmpeg, ['-y', '-hide_banner', '-nostats', '-loglevel', 'info', ...args], {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
  if (r.error || r.status !== 0) {
    const why = r.error ? r.error.message : r.status === null ? `killed by ${r.signal}` : `exit ${r.status}`;
    const head = `ffmpeg failed (${why}): ${args.join(' ').slice(0, 200)}`, said = String(r.stderr ?? '').slice(-800);
    throw Object.assign(new Error(`${head}\n${said}`), {rows: [head, ...said.split(/\r?\n/)]});   // its own lines, each one line of the reply
  }
  return r.stderr;
}

/** Why a measurement cannot drive the second pass, or null: silence (no integrated loudness), else the fields FFmpeg left unreadable. */
export function unusableReason(m) {
  if (m.I === null) return 'the audio is silent: there is no loudness to measure';
  const missing = Object.keys(m).filter(k => m[k] === null);
  return missing.length ? `could not read: ${missing.join(', ')}` : null;
}

/**
 * A sound's integrated loudness (LUFS), or null when it is silent or cannot be read: FFmpeg's ebur128 meter, which
 * reads a 10-minute file in under a second (loudnorm's measuring pass takes tens).
 */
export function integratedLoudness(ffmpeg, wav) {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-nostats', '-i', wav, '-filter_complex', 'ebur128=framelog=quiet', '-f', 'null', '-'], {encoding: 'utf8', maxBuffer: 1 << 24});
  const all = [...String(r.stderr ?? '').matchAll(/I:\s+(-?[\d.]+|-inf)\s+LUFS/g)], last = all.at(-1)?.[1];
  const I = last === undefined || last === '-inf' ? null : Number(last);
  return Number.isFinite(I) && I > -69 ? I : null;
}

/** Pass 1: measure the mixed film's loudness (render.mjs · measuredLoudness), and why it is unusable, if it is. */
function measureFilm(ffmpeg, wav, target) {
  const report = parseLoudnormReport(runReporting(ffmpeg, ['-i', wav, '-af', `${LOUDNESS_FORMAT},loudnorm=${loudnormTarget(target)}:print_format=json`, '-f', 'null', '-']));
  if (!report) throw new Error('ffmpeg loudnorm printed no measurement (print_format=json): use an FFmpeg built with loudnorm (ffmpeg -filters lists it)');
  const measured = measuredLoudness(report);
  return {measured, reason: unusableReason(measured)};
}

/**
 * Pass 2, while the video and sound are muxed: one fixed gain from the measurement, or none for a silent
 * film. Returns {type, target, measured, reason?}: type is FFmpeg's reported normalization type
 * ('linear' when one fixed gain was kept, 'dynamic' when loudnorm fell back to varying it) or 'skipped';
 * target is what the second pass asked for (render.mjs · effectiveTarget).
 */
function muxWithLoudness({ffmpeg, video, wav, out, target, seconds}) {
  const {measured, reason} = measureFilm(ffmpeg, wav, target);
  // The sound is padded to the picture's exact length (frames / fps) and both end there. FFmpeg's -shortest
  // stopped a copied picture a few frames early (the finished-file check found 4 frames missing at 30 fps).
  const mux = af => ['-i', video, '-i', wav, '-map', '0:v', '-map', '1:a', '-af', `${af},apad`, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-t', seconds.toFixed(6), '-movflags', '+faststart', out];
  if (reason) {
    runReporting(ffmpeg, mux(`${LOUDNESS_FORMAT},aresample=48000`));
    return {type: 'skipped', target, measured, reason};
  }
  const asked = effectiveTarget(target, measured);
  const report = parseLoudnormReport(runReporting(ffmpeg, mux(`${LOUDNESS_FORMAT},${linearLoudnorm(asked, measured)},aresample=48000`)));
  if (!report?.normalization_type) throw new Error('ffmpeg loudnorm did not report its normalization type in the second pass');
  return {type: report.normalization_type, target: asked, measured};
}

const LOUDNESS_KEYS = {I: 'integrated loudness, LUFS, -70..-5', TP: 'true peak, dBTP, -9..0', LRA: 'loudness range, LU, 1..50'};
const LOUDNESS_RANGE = {I: [-70, -5], TP: [-9, 0], LRA: [1, 50]};

/** The `loudness` render option: I and TP required, LRA optional, each a finite number in FFmpeg's range; anything else refuses with the fix. */
export function checkLoudnessTarget(loudness) {
  const all = 'loudness takes {I, TP, LRA?}: ' + Object.entries(LOUDNESS_KEYS).map(([k, v]) => `${k} (${v})`).join(', ');
  if (!loudness || typeof loudness !== 'object' || Array.isArray(loudness)) throw new Error(`loudness must be an object, e.g. {I: -16, TP: -1.5}; ${all}`);
  for (const key of Object.keys(loudness)) {
    if (LOUDNESS_KEYS[key]) continue;
    const near = Object.keys(LOUDNESS_KEYS).find(k => k.toLowerCase() === key.toLowerCase());
    throw new Error(near ? `loudness.${key} is not a key: use ${near} (${LOUDNESS_KEYS[near]})` : `loudness.${key} is not a key; ${all}`);
  }
  for (const [key, [lo, hi]] of Object.entries(LOUDNESS_RANGE)) {
    const v = loudness[key];
    if (v === undefined && key === 'LRA') continue;
    if (v === undefined) throw new Error(`loudness.${key} is missing: give ${key} (${LOUDNESS_KEYS[key]}), e.g. {I: -16, TP: -1.5}`);
    if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`loudness.${key} must be a finite number (${LOUDNESS_KEYS[key]}), not ${JSON.stringify(v)}`);
    if (v < lo || v > hi) throw new Error(`loudness.${key} = ${v} is outside FFmpeg's range: use ${lo}..${hi} (${LOUDNESS_KEYS[key]})`);
  }
}

/**
 * The voice, scene by scene, into `voice`: each scene's audio from narrationDir, and generated silence
 * of its duration for a silent scene whose timing names no audio (clock.mjs · directionTimings). FFmpeg's
 * concat joins only files of one format, so when any silence is generated every part is first made
 * 48 kHz mono; a film with audio for every scene is joined as it always was.
 */
function joinVoice(run, {dir, storyboard, timings, narrationDir, voice}) {
  const given = timings.scenes.map((s, i) => {
    if (s.audio) return path.resolve(narrationDir, s.audio);
    if (storyboard.scenes[i]?.silent === undefined) throw new Error(`scene ${s.id} has no audio in its timing: only a silent scene's audio is generated`);
    return null;
  });
  const parts = !given.includes(null) ? given : given.map((file, i) => {
    const part = path.join(dir, `film-voice-${i}.wav`);
    run(file ? ['-i', file, '-ar', '48000', '-ac', '1', part] : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', String(timings.scenes[i].duration), part]);
    return part;
  });
  writeFileSync(path.join(dir, 'film-narration.txt'), concatList(parts));
  run(['-f', 'concat', '-safe', '0', '-i', path.join(dir, 'film-narration.txt'), '-ar', '48000', '-ac', '1', voice]);
}

/**
 * A prepared render's voice end to end on the film clock (its paced timings and narration), joined as finishRender
 * joins it (joinVoice), as one WAV in the render's own work folder (film-voice.wav): what a review clip takes its
 * stretches of (changes.mjs). It writes nowhere else.
 */
export function voiceTrack(job) {
  const voice = path.join(job.work, 'film-voice.wav');
  const run = args => {
    const r = spawnSync(job.ffmpeg, ['-y', '-loglevel', 'error', ...args], {encoding: 'utf8'});
    if (r.error || r.status !== 0) throw new Error(`ffmpeg could not join the voice: ${r.error?.message ?? (String(r.stderr).slice(-300) || `stopped (${r.signal ?? r.status})`)}`);
  };
  joinVoice(run, {dir: job.work, storyboard: job.storyboard, timings: job.timings, narrationDir: job.narrationDir, voice});
  return voice;
}


// The painter (one picture at a film second, the motion blur, the encoder's settings) lives in paint.mjs: it is what
// draws, so it is the root of every cached piece's drawing fingerprint; these names stay here, as they always were.
export {readMotionBlur, blurMoments, makePainter, QUALITIES} from './paint.mjs';
export {wholeVideo, checkVideoStrategy} from './whole.mjs';
export {makePictures} from './worldpictures.mjs';

/**
 * @param film       from compileFilm
 * @param storyboard the storyboard (a titled scene starts a chapter: render.mjs · sceneChapters)
 * @param timings    the PACED timings ({scenes: [{id, duration, audio}]}); audio paths relative to narrationDir
 *                   (a silent scene may name none: render.mjs · joinVoice generates its silence)
 * @param narrationDir where the paced scene audio lives (null → a silent film)
 * @param out        the .mp4 to write (its folder receives the working files)
 * @param intro      optional {seconds, draw(ctx, t, {width, height, handoff}), wav?: Buffer} — a title before the film
 * @param stamp      optional text stamped on every frame (e.g. 'DRAFT · NOT APPROVED'): burned once over the joined
 *                   pieces (segments/join.mjs), never into a cached piece, so a new label redraws nothing
 * @param from,to    render part of the film (seconds on the film clock); the intro plays only when from < 0
 * @param part       instead of from/to: {scenes: [id, …], handles?} — those scenes and `handles` seconds (1.5) of the
 *                   film around them, so both of the part's cuts are seen (render.mjs · partWindow)
 * @param edit       instead of from/to or a part: {cuts: [{from, to, follow?, join?}], end?, join?} — stretches of the film
 *                   joined in order into one video, with an end card after them (edit.mjs): one picture, one sound mixed
 *                   and measured once, caption files and chapters on the edit's clock; the poster replaces the first
 *                   frame only (posterFrame), never a join's
 * @param poster     the film second to use as the poster (default: the recipe's `poster`, film.posterAt): it is
 *                   written beside the video (poster.jpg) and REPLACES the video's first frame, so every
 *                   platform's thumbnail shows it (the length and the sound's sync are unchanged)
 * @param posterFrame true (the default): the poster replaces the first frame; false: it is written beside the video
 *                   only — for a platform that takes an uploaded thumbnail, so the video starts on the film's own frame
 * @param loudness   the target {I, TP, LRA?} (LUFS, dBTP, LU) for the two loudness passes (render.mjs · muxWithLoudness)
 * @param layout     a format for a platform ({format: landscape | square | portrait | vertical, header?, captions?, crop?};
 *                   layout.mjs · compileLayout): the output takes that format's size (width or height beside it refuses)
 * @param motionBlur {subframes, shutter?} (or a number of subframes): each frame is the average of that many moments
 *                   spread over `shutter` (0.5 by default) of the frame's time, so fast moves blur as a camera's would
 * @param captionFiles true (both) or a list of 'vtt' / 'srt': caption files beside the video (captions.vtt,
 *                   captions.srt) on the video's clock, for players that show their own captions (footprint-story · captionFile)
 * @param video      how the picture is made (a strategy): left out, the film is drawn in pieces kept in a cache beside
 *                   the video (picture.mjs · pictureStrategy: <out folder>/.storyreel/segments/…), and a piece nothing
 *                   that draws it changed is reused; a part (from, to) or an intro is drawn whole. segmentedVideo({...})
 *                   names the cache and its options yourself; wholeVideo() draws every frame in one pass. The sound is
 *                   always mixed for the whole film, once.
 * @param whole      true: every frame in one pass (wholeVideo()), for debugging the cache — never needed for a final
 * @param segments   the default cache's options: {dir?, cap?, chunkSeconds?, parallel?, samples?, force?, code?}
 *                   (picture.mjs · pictureStrategy)
 * @param quality    'standard' (the default: quick to make, fine to watch), 'draft' (quickest, for looking while
 *                   editing) or 'high' (for posting: a slower, finer
 *                   encode, its colours converted and tagged as HD video's, BT.709, the way players read them)
 * @param music      a song under the film: {file, start?, gain?, fadeOut?} (music.mjs · readSongPlacement) — its first
 *                   second plays at film second `start` (negative: the song begins that far in), at `gain` (0..1 of its
 *                   own level, 0.2), fading out over the film's last `fadeOut` seconds (1.5); measured apart as a role
 * @param soundAt    'start' (the default: each sound begins on its moment) or 'peak' (each sound's loudest transient
 *                   lands on its moment: sound.mjs · soundPeak)
 * @param work       a folder for the render's working files (the picture without its sound, the voice and the
 *                   effects as WAVs, the lists FFmpeg joins), kept after the render; left out, they go in a hidden
 *                   folder beside the video (.storyreel-work-<host>-<pid>-<XXXXXX>), removed when the render ends, finished
 *                   or failed — and one a stopped render left (Ctrl-C, a killed process) is swept by the next render
 *                   into that folder on the same host (scratch.mjs). Only the outputs stay beside the video: the
 *                   video, poster.jpg, chapters.txt, the caption files
 * @returns {out, seconds, chapters, poster?, format?, captions?: {vtt?, srt?}, loudness: {type, target, measured, reason?},
 *          video?: the strategy's report (segmentedVideo: each segment, rendered or reused)}
 */
export async function renderFilm(options) {
  const job = prepareRender(options);
  try {
    const strategy = checkVideoStrategy(pictureStrategy(options, job));
    await makePictures(job);   // the worlds that are pictures (a 3D scene): made before a frame is drawn
    return await finishRender(job, await strategy.render(job));
  } finally { closeRender(job); }   // the working files go, finished or failed (kept only in a `work` folder the caller named)
}

/**
 * A render's defaults, as data (the skills quote them; test/skills.test.mjs holds the pages to them): the frame size
 * without a layout (a layout's format sets its own), frames a second, and a part's handles (seconds of the film either
 * side of its scenes).
 */
export const RENDER_DEFAULTS = Object.freeze({width: 1280, height: 720, fps: 30, handles: 1.5});

/**
 * The film's chapters on its own clock, [[seconds, name]]: a titled scene starts a chapter and an untitled one goes
 * on with the chapter before it; a storyboard without any titles makes every scene a chapter, named by its id.
 */
export function sceneChapters(scenes, offsets) {
  const titled = scenes.some(s => s.title);
  return scenes.flatMap((s, i) => s.title ? [[offsets[i], s.title]] : titled ? [] : [[offsets[i], s.id]]);
}

/**
 * A render's job: everything checked and sized once, and the one way frames are made (encodeFrames), so a
 * strategy (segments.mjs) decides only WHICH frames to encode into which files.
 */
/**
 * Where a part's own scenes lie on the film clock, exactly: {from, to}, the first one's start and the last one's end
 * (held to the film). Unrounded: a voice paces a scene to 10 µs (pacing.mjs), and a millisecond either way is inside
 * its neighbour. part: {scenes: [id, …], handles?} or {scene: id, handles?}.
 */
export function partScenes(film, part) {
  const scenes = typeof part?.scene === 'string' ? [part.scene] : part?.scenes;
  if (!Array.isArray(scenes) || !scenes.length || !scenes.every(s => typeof s === 'string')) throw new Error('part must be {scenes: [scene id, …], handles?} or {scene: id, handles?}');
  for (const key of Object.keys(part)) if (!['scene', 'scenes', 'handles'].includes(key)) throw new Error(`part has unsupported key ${key} (a part is {scenes | scene, handles?})`);
  const ids = film.timings.scenes.map(s => s.id), missing = scenes.filter(s => !ids.includes(s));
  if (missing.length) throw new Error(`part: no scene called ${missing.map(s => `"${s}"`).join(', ')} (the scenes are ${ids.join(', ')})`);
  return {from: Math.min(...scenes.map(id => film.clock.start(id))), to: Math.min(film.total, Math.max(...scenes.map(id => film.clock.end(id))))};
}

/**
 * A part of the film with its handles, as a render's from/to (seconds on the film clock): the part's scenes, and
 * `handles` seconds of the film before and after them (1.5 by default) — the end of the part before and the start
 * of the part after, so both of its cuts are seen. part: {scenes: [id, …], handles?} or {scene: id, handles?}.
 */
export function partWindow(film, part) {
  const {from, to} = partScenes(film, part), handles = part.handles ?? RENDER_DEFAULTS.handles;
  if (!(typeof handles === 'number' && handles >= 0 && handles <= 10)) throw new Error('part.handles is the seconds shown before and after the part, 0–10 (1.5 by default)');
  // Rounded to the millisecond, then held to the film: rounding after would carry an end of 21.2999…97 to 21.3, past it.
  return {from: Math.max(0, +(from - handles).toFixed(3)), to: Math.min(film.total, +(to + handles).toFixed(3))};
}
const withPart = options => {
  if (options.edit !== undefined && options.edit !== null && (options.part != null || options.from !== undefined || options.to !== undefined)) throw new Error('a render takes an edit (its cuts say what it shows) or a part or from/to, not both');
  if (options.part === undefined || options.part === null) return options;
  if (options.from !== undefined || options.to !== undefined) throw new Error('a render takes a part or from/to, not both');
  const {part, ...rest} = options;
  return {...rest, ...partWindow(options.film, part)};
};

/**
 * What happens in a stretch of the film, as text to read instead of frames: each scene that starts and each beat
 * that lands — its time, the phrase it waits for, the recipe entry it moves. A reviewer (or a model) finds "when does
 * 'the network does the waiting' land" here, without rendering a still to guess. filmTimeline gives each time on the
 * film clock, exactly (the review tools name a moment by it: tools.mjs · timeline); partTimeline on the stretch's own
 * clock, to the hundredth. Returns [{t, kind: 'scene' | 'beat', scene, phrase?, entry?}]; timelineText(rows) is the
 * same as lines.
 */
export function filmTimeline(film, {from = 0, to = film.total} = {}) {
  const inside = t => t >= from - 1e-6 && t <= to + 1e-6, seen = new Set(), rows = [];
  film.timings.scenes.forEach((s, i) => { const t = film.clock.offsets[i]; if (inside(t)) rows.push({t, kind: 'scene', scene: s.id}); });
  for (const b of film.beats ?? []) {
    if (!inside(b.t)) continue;
    const scene = Array.isArray(b.ref) ? b.ref[0] : b.ref?.scene ?? null, phrase = Array.isArray(b.ref) ? b.ref[1] : b.ref?.phrase ?? null;
    const key = `${b.t}|${scene}|${phrase}|${b.path}`; if (seen.has(key)) continue; seen.add(key);
    rows.push({t: b.t, kind: 'beat', scene, phrase, entry: b.path ?? null});
  }
  // In order of the millisecond (a beat's time is kept to it), a scene's start first: a beat on a scene's first word
  // that its rounding put a hair before the start is listed after it.
  const ms = t => Math.round(t * 1000);
  return rows.sort((a, b) => ms(a.t) - ms(b.t) || (b.kind === 'scene') - (a.kind === 'scene') || a.t - b.t);
}
export const partTimeline = (film, stretch = {}) => filmTimeline(film, stretch).map(r => ({...r, t: +(r.t - (stretch.from ?? 0)).toFixed(2)}));
/** The rows as lines: each one's time (`time(row)`: its seconds to the hundredth, by default), then the scene that starts or the phrase and the entry it moves. */
export const timelineText = (rows, {time = r => r.t.toFixed(2)} = {}) => rows.map(r => oneLine(`${time(r)}  ${r.kind === 'scene' ? `── ${r.scene}` : `"${r.phrase}"${r.entry ? ` → ${r.entry}` : ''}`}`)).join('\n');

/** The render's job from its options; a part ({scenes, handles}) becomes its from/to first (partWindow). Close it with closeRender. */
export const prepareRender = options => prepareJob(withPart(options));

/** A cut's from/to on the film clock: seconds, a beat (clock.at), or {scene} (its start for from, its end for to). */
export function filmTime(film) {
  return (v, edge, where) => {
    if (typeof v === 'number') return v;
    if (v && typeof v === 'object' && !Array.isArray(v) && typeof v.scene === 'string' && v.phrase === undefined) {
      if (Object.keys(v).length !== 1) throw new Error(`${where}: a scene is {scene: id} (its ${edge === 'from' ? 'start' : 'end'}); a phrase in it is {scene, phrase, …}`);
      return edge === 'from' ? film.clock.start(v.scene) : film.clock.end(v.scene);
    }
    if (Array.isArray(v) || (v && typeof v === 'object')) { try { return film.clock.at(v); } catch (e) { throw new Error(`${where}: ${e.message}`, {cause: e}); } }
    throw new Error(`${where} is seconds on the film clock, a beat [scene, phrase], or {scene}, not ${JSON.stringify(v)}`);
  };
}
/** The film's spoken words on its clock, [{start, end}] in order: where an edit's cut points find their silences. */
const spokenWords = film => spokenTracks(film).flatMap(tr => tr.words.map(w => ({start: tr.offset + w.start, end: tr.offset + w.end}))).sort((a, b) => a.start - b.start);

/** The edit placed on the film and each cut's layout compiled for its own stretch (its crop): {edit, framedCuts}. */
function prepareEdit(film, given, {layout, fps, poster}) {
  const placed = placeEdit(checkEdit(given), {time: filmTime(film), words: spokenWords(film), total: film.total, fps});
  const framedCuts = placed.cuts.map((c, i) => {
    if (!layout) { if (c.follow !== undefined) throw new Error(`cuts[${i}].follow is where a tall picture's crop looks; give the render a layout (a vertical or portrait format)`); return null; }
    if (c.follow === undefined) return compileLayout(film, layout, {from: c.start, to: c.start + c.frames / fps});
    if (!formatOf(layout.format).crop) throw new Error(`cuts[${i}].follow: the ${layout.format} format shows the whole frame, so there is no crop to follow; leave follow out, or use a vertical or portrait layout`);
    // A follow is a cut's crop: a refusal of it names the cut's follow, not the layout's crop.
    try { return compileLayout(film, {...layout, crop: c.follow}, {from: c.start, to: c.start + c.frames / fps}); }
    catch (e) { throw /layout\.crop/.test(e.message) ? new Error(e.message.replace(/layout\.crop/g, `cuts[${i}].follow`), {cause: e}) : e; }
  });
  return {edit: placed, framedCuts, posterFramed: posterLayout(film, placed, {layout, poster, fallback: framedCuts[0]})};
}

/**
 * The layout the poster is drawn with in an edit: cut 0's crop as cut 0 frames it (its follow, else the layout's), but
 * at the poster's own moment — a 'focus' crop looks there, written keys are read there — and kept off every speaker's
 * edge (keepWhole, reported in the framing as the poster's). Cut 0's own layout when there is no poster or no crop.
 */
function posterLayout(film, edit, {layout, poster, fallback}) {
  if (!layout || poster === null || poster === undefined || !formatOf(layout.format).crop) return fallback;
  const crop = edit.cuts[0].follow ?? layout.crop, follows = crop === 'focus' || (Array.isArray(crop) && crop.some(k => k?.follow !== undefined));
  return compileLayout(film, {...layout, crop: follows ? 'focus' : crop ?? [], keep: layout.keep ?? filmSpeakers(film)}, {from: poster, to: Math.min(film.total, poster + 1)});
}

/** What of the film is under the app's UI in a render's layouts (zones.mjs · uiReport): an edit's, cut by cut; null without `ui`. */
const uiOf = (film, {cut, framed, from, to, fps}) => uiReport(film, cut ? cut.edit.cuts.map((c, i) => ({framed: cut.framedCuts[i], from: c.start, to: c.start + c.frames / fps, cut: i}))
  : [{framed, from: Math.max(0, from), to: Math.min(to, film.total)}]);

/**
 * What of a compiled film is under the app's UI in a render with these options — its layout (with `ui`), and its part
 * (from, to) or edit, as renderFilm takes them — without preparing the render: zones.mjs · uiReport's report, or null
 * when the layout has no `ui`. A layout with covered: 'refuse' and anything under the UI refuses here. renderFilm asks
 * the same as it is prepared; a release asks it of every refusing target before any target renders (release.mjs).
 */
export function renderUi(film, {layout = null, edit = null, from = 0, to = film.total, fps = RENDER_DEFAULTS.fps, poster = film.posterAt ?? null} = {}) {
  if (!layout?.ui) return null;
  const cut = edit === null || edit === undefined ? null : prepareEdit(film, edit, {layout, fps, poster});
  return uiOf(film, {cut, framed: cut ? null : compileLayout(film, layout), from, to, fps});
}

/**
 * The end of a render, finished or failed: its working files are removed — unless they are in a `work` folder the
 * caller named, which is theirs to keep. renderFilm and makeFilm call it in a finally; a strategy of your own that
 * prepares a job (prepareRender) calls it too.
 */
export function closeRender(job) {
  if (job?.work && !job.keepWork) rmSync(job.work, {recursive: true, force: true});
}

function prepareJob({film, storyboard, timings, narrationDir = null, out, width: givenWidth, height: givenHeight, fps = RENDER_DEFAULTS.fps, intro = null, stamp = null,
  from = intro ? -intro.seconds : 0, to = film.total, poster = film.posterAt ?? null, posterFrame = true, peakCeilingDBFS = -20, loudness = DEFAULT_LOUDNESS, layout = null, motionBlur = null,
  captionFiles = false, quality = 'standard', ffmpeg = process.env.FFMPEG_BIN || 'ffmpeg', video: _strategy, whole: _whole, segments: _segments, music = null, soundAt = 'start', work = null, edit: editGiven = null}) {
  checkLoudnessTarget(loudness);
  if (work !== null && !(typeof work === 'string' && work.trim())) throw new Error(`work is a folder for the render's working files, kept after the render (left out: a hidden folder beside the video, removed when the render ends), not ${JSON.stringify(work)}`);
  if (!SOUND_AT.includes(soundAt)) throw new Error(`soundAt is 'start' (each sound begins on its moment, the default) or 'peak' (its loudest transient lands on it), not ${JSON.stringify(soundAt)}`);
  const song = music === null || music === undefined ? null : readSongPlacement(music);
  // A song placed where it never plays during the film refuses before a frame is drawn (it would be mixed as silence).
  if (song) requireOverlap({start: song.start, seconds: songSeconds(ffmpeg, song.file), total: film.total, who: 'renderFilm music'});
  if (typeof posterFrame !== 'boolean') throw new Error('posterFrame must be true (the poster replaces the first frame) or false (written beside the video only)');
  if (!ENCODE[quality]) throw new Error(`quality must be ${QUALITIES.map(q => `'${q}'`).join(' or ')}`);
  const blur = readMotionBlur(motionBlur), captionKinds = readCaptionFiles(captionFiles);
  film = jobFilm(film);   // its worlds that are pictures show the ones made for this job (worldpictures.mjs)
  if (editGiven !== null && intro) throw new Error('renderFilm: an edit joins parts of the film; it takes no intro (leave intro out)');
  const cut = editGiven === null ? null : prepareEdit(film, editGiven, {layout, fps, poster});
  // An edit's `framed` is its poster's layout (what the poster is drawn with); each cut draws with its own (framedCuts).
  const framed = cut ? cut.posterFramed : layout ? compileLayout(film, layout) : null;
  // A layout's format sets the size; a size given beside it would be silently ignored, so it refuses.
  if (framed && (givenWidth !== undefined || givenHeight !== undefined)) throw new Error(`renderFilm: the ${framed.format} layout is ${framed.width}×${framed.height}; leave width and height out (they size a render without a layout) and size it with layout.scale: 2/3 makes ${draftSize(framed.format)}, a draft (0.5–2)`);
  const width = framed?.width ?? givenWidth ?? RENDER_DEFAULTS.width, height = framed?.height ?? givenHeight ?? RENDER_DEFAULTS.height;
  if (framed && intro && framed.format !== 'landscape') throw new Error(`renderFilm: an intro is drawn for the landscape frame; the ${framed.format} layout takes none (leave intro out)`);
  // What of the film is under the app's UI (a layout with `ui`: zones.mjs) — a refusal comes now, before a frame is drawn.
  const ui = uiOf(film, {cut, framed, from, to, fps});
  // First, the out folder and a `work` named elsewhere: their REAL paths, with no folder on the way another user could
  // rearrange (files.mjs · securePath) — everything is written through these paths only. Then every output's name,
  // before anything is made: a folder at one refuses now, not after the outputs before it.
  const dir = securePath(path.dirname(path.resolve(out))), workReal = work === null ? null : securePath(work);
  out = path.join(dir, path.basename(path.resolve(out)));
  refuseFolders([out, ...(poster !== null ? [path.join(dir, 'poster.jpg')] : []), path.join(dir, 'chapters.txt'), ...captionKinds.map(k => path.join(dir, `captions.${k}`))]);
  makeFolder(dir);
  // The working files' folder: the caller's (kept, never swept), or a new hidden one beside the video, removed by
  // closeRender — made by scratch.mjs · makeScratch (a fresh folder only this user can open, never a path already there),
  // after sweeping the ones stopped renders left there.
  const {swept, failed: unswept} = work === null ? sweepScratch(dir, '.storyreel-work') : {swept: [], failed: []};
  const workDir = work === null ? makeScratch(dir, '.storyreel-work') : makeFolder(workReal);
  to = cut ? cut.edit.cuts.at(-1).to : Math.min(to, film.total);
  if (cut) from = cut.edit.cuts[0].from;
  // A render starts on the film's frame grid (a part's window is rounded to the millisecond): frame f shows film second
  // start + f / fps, so a drawing held on twos (motion.mjs · heldTime) pairs the same frames in a part as in the film.
  const withIntro = intro && from < 0, start = Math.floor(Math.max(0, from) * fps + 1e-6) / fps;
  const job = {film, storyboard, timings, narrationDir, out, dir, work: workDir, keepWork: work !== null, swept, unswept, width, height, fps, intro, withIntro, stamp, start, to, poster, posterFrame, peakCeilingDBFS, loudness, layout, framed, blur, captionKinds, ffmpeg, song, soundAt, quality, ui,
    /** An edit (edit.mjs · placeEdit) and each cut's layout, or null. */
    ...(cut ? {edit: cut.edit, framedCuts: cut.framedCuts, paintEdit: ctx => makeEditPainter({film, edit: cut.edit, framedCuts: cut.framedCuts, blur, width, height, fps, ctx})} : {}),
    /** How many frames the film part has (the intro's are extra); an edit's, all of it. */
    frames: cut ? cut.edit.frames : Math.ceil((to - start) * fps),
    /**
     * What changes a frame's pixels besides the film itself: a cached piece's key includes it, with the FFmpeg that
     * encodes it (segments.mjs · plan: paint.mjs · encoderOf). Never the stamp: a segmented render draws its pieces
     * without it and burns it once at the join (segments/join.mjs), so a new label costs one re-encode, not a redraw.
     */
    pixels: {width, height, fps, layout: layout ?? null, motionBlur: blur, poster: posterFrame ? poster : null, ...(quality === 'standard' ? {} : {quality}), ...(cut ? {edit: editRecord(cut.edit)} : {})},
  };
  /**
   * Encode film frames [f0, f1) into `file` (paint.mjs · frameEncoder: frame f shows film second start + f / fps;
   * withIntro, posterFirst, stamp: false for a piece burned at the join). Each call has its own canvas and painter.
   */
  const encode = frameEncoder(job);
  job.encodeFrames = async options => { requirePictures(job); return encode(options); };
  /** A frame hasher with its own canvas (paint.mjs · frameHasher): frame f exactly as encodeFrames paints it. */
  job.frameHasher = options => frameHasher(job, options);
  return job;
}

/** Write the poster still beside the video (poster.jpg), when the render has one. */
async function writePoster(job) {
  if (job.poster === null) return null;
  const canvas = createCanvas(job.width, job.height), ctx = canvas.getContext('2d');
  makePainter({film: job.film, framed: job.framed, blur: job.blur, width: job.width, height: job.height, fps: job.fps, ctx})(job.poster, {still: true});
  return writeOutput(path.join(job.dir, 'poster.jpg'), await canvas.encode('jpeg', 90));
}

/** The sound (mixed for the whole part, once), the mux with loudness, the chapters and the caption files. */
export async function finishRender(job, video) {
  const {film, storyboard, timings, narrationDir, dir, work, intro, withIntro, start, to, peakCeilingDBFS, loudness, framed, captionKinds, ffmpeg, song, soundAt} = job;
  const posterFile = await writePoster(job);
  // Audio: narration end to end (or silence), the accents on the same clock, the intro's sound first.
  const run = args => { const r = spawnSync(ffmpeg, ['-y', '-loglevel', 'error', ...args], {stdio: 'inherit'}); if (r.status) throw new Error(`ffmpeg failed: ${args.join(' ').slice(0, 200)}`); };   // refusal: FFmpeg's own error is printed above it
  const voice = path.join(work, 'film-voice.wav');   // the working files in the work folder; the outputs beside the video
  if (narrationDir) joinVoice(run, {dir: work, storyboard, timings, narrationDir, voice});
  else run(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', String(film.total), voice]);
  // Each scene's synthesized sounds on its own clock (sound.mjs · soundsByScene, the rule compileFilm counted them by);
  // the found ones (recordings: found/) are mixed from their files after (mixFound).
  const found = film.sounds.filter(s => s.type === FOUND);
  const byScene = soundsByScene(film.sounds.filter(s => s.type !== FOUND), film.clock.offsets, timings.scenes.map(s => s.duration));
  const sfxParts = timings.scenes.map((s, i) => {
    const file = path.join(work, `film-sfx-${i}.wav`);
    writeFileSync(file, createMotionSound({duration: s.duration, events: byScene[i], peakCeilingDBFS, soundAt}).wav);
    return file;
  });
  writeFileSync(path.join(work, 'film-sfx.txt'), concatList(sfxParts));
  run(['-f', 'concat', '-safe', '0', '-i', path.join(work, 'film-sfx.txt'), '-ar', '48000', '-ac', '1', path.join(work, 'film-sfx.wav')]);
  const effects = found.length ? mixFound(run, {ffmpeg, events: found, sounds: film.foundSounds ?? [], dir: work, sfx: path.join(work, 'film-sfx.wav'), ceiling: peakCeilingDBFS}) : path.join(work, 'film-sfx.wav');
  // Each role measured apart (listening.mjs): the effects — found sounds and all — stay well under the voice, so the words stay clear.
  const integrated = wav => integratedLoudness(ffmpeg, wav);
  const roles = {voice: narrationDir ? integrated(voice) : null, effects: film.sounds.length ? integrated(effects) : null};
  const tooLoud = effectsUnderVoice(roles), lesson = path.join(work, 'film-lesson.wav');
  run(['-i', voice, '-i', effects, '-filter_complex', '[0:a]aresample=48000[a];[1:a]aresample=48000[b];[a][b]amix=inputs=2:normalize=0:duration=first', '-ac', '1', song ? path.join(work, 'film-dry.wav') : lesson]);
  // The song, when there is one, under the voice and the effects: placed on the film clock, measured as its own role
  // (its working files with the others, in the work folder).
  const musicLoud = song ? mixSong(run, {song, total: film.total, dir: work, lesson, roles, integrated}) : null;
  const parts = [];
  if (withIntro) {
    const introWav = path.join(work, 'film-intro.wav');
    if (intro.wav) writeFileSync(introWav, intro.wav); else run(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', String(intro.seconds), introWav]);
    run(['-i', introWav, '-ar', '48000', '-ac', '1', path.join(work, 'film-intro48.wav')]); parts.push(path.join(work, 'film-intro48.wav'));
  }
  if (job.edit) editSound(run, {edit: job.edit, lesson: path.join(work, 'film-lesson.wav'), out: path.join(work, 'film-part.wav')});
  else run(['-ss', String(start), '-t', String(to - start), '-i', path.join(work, 'film-lesson.wav'), path.join(work, 'film-part.wav')]);
  parts.push(path.join(work, 'film-part.wav'));
  writeFileSync(path.join(work, 'film-audio.txt'), concatList(parts));
  run(['-f', 'concat', '-safe', '0', '-i', path.join(work, 'film-audio.txt'), '-ar', '48000', '-ac', '1', path.join(work, 'film-audio.wav')]);
  const pictureSeconds = (job.frames + (withIntro ? Math.round(intro.seconds * job.fps) : 0)) / job.fps;
  // FFmpeg writes the finished video in the work folder (by its extension, the container); it is then renamed onto `out`
  // (files.mjs · writeOutput), so a link at that name is replaced, never written through.
  const muxed = path.join(work, `film-out${path.extname(job.out)}`);
  const loudnessSet = muxWithLoudness({ffmpeg, video: video.file, wav: path.join(work, 'film-audio.wav'), out: muxed, target: loudness, seconds: pictureSeconds});
  writeOutput(path.resolve(job.out), {move: muxed});
  // Chapters on the output's clock, for review and YouTube.
  const lead = withIntro ? intro.seconds : 0;
  const length = job.edit ? job.edit.seconds : lead + to - start;   // a part's chapters are the ones it shows: none before its start or past its end
  const chapters = job.edit ? chaptersThrough(job.edit, sceneChapters(storyboard.scenes, film.clock.offsets))
    : [...(withIntro ? [[0, String(intro.title ?? '').trim() || 'Title']] : []), ...sceneChapters(storyboard.scenes, film.clock.offsets).map(([t, name]) => [lead + t - start, name])].filter(([t]) => t >= 0 && t < length);
  writeOutput(path.join(dir, 'chapters.txt'), chapters.map(([t, n]) => `${clockText(t)} ${n}`).join('\n') + '\n');
  // Caption files on the output's clock too (the same shift as the chapters), for the cues the render covers.
  const captions = {};
  if (captionKinds.length) {
    const chunks = captionChunks(spokenTracks(film), FILE_CHUNKS);
    for (const kind of captionKinds) captions[kind] = writeOutput(path.join(dir, `captions.${kind}`), job.edit ? captionFile(chunksThrough(job.edit, chunks), kind) : captionFile(chunks, kind, {offset: lead - start, from: start, to}));
  }
  return {out: path.resolve(job.out), seconds: length, chapters: chapters.map(([t, n]) => `${clockText(t)} ${n}`), loudness: {...loudnessSet, roles}, listening: [tooLoud, musicLoud].filter(Boolean),
    ...(posterFile ? {poster: posterFile} : {}), ...(framed ? {format: framed.format} : {}), ...(captionKinds.length ? {captions} : {}), ...(video.report ? {video: video.report} : {}),
    ...(job.edit ? {edit: editRecord(job.edit)} : {}), ...framingOf(job), ...(job.ui ? {ui: job.ui} : {})};
}

/** How the crop was framed, for the record, when it follows or fills: {framing} (an edit's: one per cut), else nothing. */
function framingOf(job) {
  if (job.edit) {
    const each = job.framedCuts.map((f, cut) => (f?.framing ? {cut, ...f.framing} : null)).filter(Boolean);
    const poster = job.framed !== job.framedCuts[0] && job.framed?.framing ? [{poster: true, ...job.framed.framing}] : [];
    return each.length || poster.length ? {framing: [...each, ...poster]} : {};
  }
  return job.framed?.framing ? {framing: job.framed.framing} : {};
}

/**
 * An edit's sound (edit.mjs): each cut's stretch of the mixed film sound (`lesson`, on the film clock), joined in order —
 * a hard join faded over 10 ms either side so it never clicks (the cut points sit in the voice's silences), an overlap
 * cross-faded over its frames — then the end card's silence; mono at 48 kHz, as long as the edit's picture.
 */
export function editSound(run, {edit, lesson, out}) {
  const {cuts, end, fps} = edit, n = cuts.length, f = v => v.toFixed(6), FADE = .01;
  const hardBefore = i => i === 0 || !cuts[i].join.overlap, hardAfter = i => (i < n - 1 ? !cuts[i + 1].join.overlap : !end || !end.join.overlap);
  const filters = [`[0:a]asplit=${n}${cuts.map((_, i) => `[s${i}]`).join('')}`];
  cuts.forEach((c, i) => {
    const d = c.frames / fps;
    filters.push(`[s${i}]atrim=start=${f(c.start)}:end=${f(c.start + d)},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=mono${hardBefore(i) ? `,afade=t=in:d=${FADE}` : ''}${hardAfter(i) ? `,afade=t=out:st=${f(Math.max(0, d - FADE))}:d=${FADE}` : ''}[c${i}]`);
  });
  const join = (acc, next, overlap, k) => filters.push(overlap ? `[${acc}][${next}]acrossfade=d=${f(overlap / fps)}:c1=tri:c2=tri[j${k}]` : `[${acc}][${next}]concat=n=2:v=0:a=1[j${k}]`);
  let acc = 'c0';
  for (let i = 1; i < n; i++) { join(acc, `c${i}`, cuts[i].join.overlap, i); acc = `j${i}`; }
  if (end) {
    filters.push(`anullsrc=r=48000:cl=mono,atrim=duration=${f(end.frames / fps)}[e]`);
    join(acc, 'e', end.join.overlap, 'e'); acc = 'je';
  }
  filters.push(`[${acc}]apad,atrim=duration=${f(edit.frames / fps)}[out]`);
  run(['-i', lesson, '-filter_complex', filters.join(';'), '-map', '[out]', '-ar', '48000', '-ac', '1', out]);
}

/** A sound file's length as FFmpeg reports it (its Duration line), or null when it reports none. */
function songSeconds(ffmpeg, file) {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-nostdin', '-i', file], {encoding: 'utf8'});
  const m = String(r.stderr ?? '').match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
}

/**
 * The song on the film clock, mixed under the lesson (render.mjs · finishRender): it begins at film second `start` (a
 * negative start begins the song that far in), at its gain, padded or cut to the film's length and faded out over its
 * last `fadeOut` seconds, mono at 48 kHz like the voice. Its loudness joins the roles; returns the music-loud finding, or null.
 */
function mixSong(run, {song, total, dir, lesson, roles, integrated}) {
  const placed = path.join(dir, 'film-music.wav'), seek = song.start < 0 ? ['-ss', String(-song.start)] : [];
  const delay = song.start > 0 ? `adelay=delays=${Math.round(song.start * 48000)}S:all=1,` : '';
  const fade = song.fadeOut > 0 ? `,afade=t=out:st=${Math.max(0, total - song.fadeOut)}:d=${Math.min(song.fadeOut, total)}` : '';
  run([...seek, '-i', song.file, '-af', `aresample=48000,${delay}volume=${song.gain},apad${fade}`, '-t', String(total), '-ac', '1', placed]);
  roles.music = integrated(placed);
  run(['-i', path.join(dir, 'film-dry.wav'), '-i', placed, '-filter_complex', '[0:a][1:a]amix=inputs=2:normalize=0:duration=first', '-ac', '1', lesson]);
  return musicUnderVoice(roles);
}

/**
 * The filters that cut a found sound to its trim (found/record.mjs · trimOf), each cut faded over 10 ms so it never
 * clicks, as a prefix for the chain ('' when the sound is not trimmed: it plays as recorded, attack and all).
 */
function trimFilter({from, to, cutStart, cutEnd}) {
  if (!cutStart && !cutEnd) return '';
  const span = `atrim=start=${from.toFixed(6)}${cutEnd ? `:end=${to.toFixed(6)}` : ''},asetpts=PTS-STARTPTS`;
  return `${span}${cutStart ? ',afade=t=in:d=0.01' : ''}${cutEnd ? `,afade=t=out:st=${Math.max(0, to - from - .01).toFixed(6)}:d=0.01` : ''},`;
}
/** A found sound's loudest sample in dBFS over its trimmed span, as FFmpeg's volumedetect measures it mono at 48 kHz; a file it cannot read refuses. */
function peakDB(ffmpeg, {file, record}, trim) {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-nostdin', ...AUDIO_ONLY, '-i', file, '-af', `${trimFilter(trim)}aresample=48000,aformat=channel_layouts=mono,volumedetect`, '-f', 'null', '-'], {encoding: 'utf8', timeout: 60000});
  const m = r.status === 0 ? /max_volume:\s*(-?\d+(?:\.\d+)?|-inf) dB/.exec(String(r.stderr ?? '')) : null;
  if (!m) throw new Error(`FFmpeg could not read the found sound "${record.name}" (sounds/${record.file}): add it again with ${addCommand(record)}`);
  return m[1] === '-inf' ? -Infinity : Number(m[1]);
}

/**
 * The found sounds (found/) mixed onto the synthesized accents, the way the song is mixed (mixSong). Each sound is
 * checked in full once more, just before it is read: its stored record through the licence gate and its file the
 * record's (found/library.mjs · useFound — a render never fetches), and the record still the one the film was built
 * with. Then FFmpeg, as its own program, reads each file once (AUDIO_ONLY: a local file, an audio format), mono at 48
 * kHz, turned DOWN when its peak is over the effects' ceiling (never up: the synthesized accents' rule), split into
 * one copy per event, each at its gain (default 1) and placed at its second on the film clock. Returns the effects
 * track (film-effects.wav, the length of the accents': the film's), which the listening check measures against the voice.
 */
function mixFound(run, {ffmpeg, events, sounds, dir, sfx, ceiling}) {
  const byName = new Map(sounds.map(f => [f.name, f])), names = [...new Set(events.map(e => e.name))], inputs = [], filters = [], placed = [];
  names.forEach((name, k) => {
    const f = byName.get(name);
    if (!f) throw new Error(`the found sound "${name}" was not checked when the film was built: render a film compileFilm made (it checks every found sound it plays)`);   // refusal: a film object not from compileFilm
    const now = useFound(f.root, name, {allowShareAlike: f.allowShareAlike});
    if (now.record.sha256 !== f.record.sha256) throw new Error(`the found sound "${name}" was added again after the film was built: build the film again (compileFilm), so its record and its approval name the sound it plays`);
    const mine = events.filter(e => e.name === name), peaks = new Map();
    inputs.push(...AUDIO_ONLY, '-i', now.file);
    filters.push(`[${k + 1}:a]asplit=${mine.length}${mine.map((_, j) => `[s${k}_${j}]`).join('')}`);
    mine.forEach((event, j) => {
      // Each event its own span of the recording (found/record.mjs · trimOf), turned down by that span's own peak.
      const trim = trimOf(event, now.record), key = `${trim.from}|${trim.to}|${trim.cutStart}|${trim.cutEnd}`;
      if (!peaks.has(key)) peaks.set(key, Math.min(1, 10 ** ((ceiling - peakDB(ffmpeg, now, trim)) / 20)));
      filters.push(`[s${k}_${j}]${trimFilter(trim)}aresample=48000,aformat=channel_layouts=mono,volume=${(peaks.get(key) * (event.gain ?? 1)).toFixed(6)},adelay=delays=${Math.round(event.time * 48000)}S:all=1[f${placed.length}]`);
      placed.push(`[f${placed.length}]`);
    });
  });
  const out = path.join(dir, 'film-effects.wav'), mix = `${filters.join(';')};[0:a]${placed.join('')}amix=inputs=${placed.length + 1}:normalize=0:duration=first[fx]`;
  run(['-i', sfx, ...inputs, '-filter_complex', mix, '-map', '[fx]', '-ac', '1', '-ar', '48000', out]);
  return out;
}

/** The captionFiles option: false, true (both kinds) or a list of 'vtt' / 'srt'. */
export function readCaptionFiles(v) {
  if (v === false || v === undefined || v === null) return [];
  if (v === true) return ['vtt', 'srt'];
  if (!Array.isArray(v) || !v.length || !v.every(k => k === 'vtt' || k === 'srt') || new Set(v).size !== v.length) throw new Error(`captionFiles must be true or a list of 'vtt' and/or 'srt', not ${JSON.stringify(v)}`);
  return v;
}
