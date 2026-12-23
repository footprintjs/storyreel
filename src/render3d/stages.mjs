/**
 * What each stage of drawing a 3D scene does (the chart, chart.mjs, is wiring only). Each reads the run's wiring (`run`:
 * what the caller gave, and where the stages leave the bulky things) and writes on the scope what it found, in numbers and
 * names: a run's record then says what was drawn, what was there already, and why it stopped.
 *
 * The poses never go on the scope: a frame's is hundreds of numbers and there are thousands of frames, and any of them is
 * worked out again from the plan and its moment.
 */
import {rmSync} from 'node:fs';
import path from 'node:path';
import {setImmediate as breath} from 'node:timers/promises';
import {decide} from 'footprintjs';
import {buildScene3d} from 'footprint-story/scene3d';
import {frameKey, metresOf, setKey} from './keys.mjs';
import {lightsOf} from './lights.mjs';
import {frameAt, picturesOf} from './pictures.mjs';
import {foundFrom} from './port.mjs';
import {isInside} from './store.mjs';

/** How many frames a renderer is handed at a time. WHY not all: a job is a file of every place in every frame, and a long scene's would not fit in memory. */
export const PASS_FRAMES = 240;
/** How often frames that were there may be gone again before something else must be clearing the folder. */
export const MOST_VANISHED = 2;
/** The most passes one drawing takes: three times what the longest scene needs, for a renderer that keeps dying part way. */
export const MOST_PASSES = 900;

/** Whoever waits is told how far it is. What listens is not the drawing's to mind. */
const tell = ({onProgress, kept, drawn, first}) => { try { onProgress({done: kept.size + drawn.size, of: first.size}); } catch { /* its own trouble */ } };

/** A built scene as a renderer is given it: its shapes and paints, its lights worked out, the pictures it shows by their keys, and how big a unit of it is. */
export function sceneOf(built, {shown}) {
  const {plan} = built, {lights, sky} = lightsOf(plan);
  // which picture a sheet shows is told frame by frame, so that a paint has one is all a renderer needs of it here
  const paints = Object.fromEntries(Object.entries(built.paints).map(([name, paint]) => [name, paint.picture ? {...paint, picture: true} : paint]));
  return Object.freeze({paints, objects: built.objects, lights, sky, bright: plan.look.bright, metres: metresOf(plan), pictures: shown});
}

/** The planned scene's shapes, built once, and the views to draw, {t, camera?, near?}: every frame of it, or the moments asked for. */
export const buildShapes = run => s => {
  const plan = structuredClone(s.$getValue('plan')), built = buildScene3d(plan, run.intent.models ?? {});
  run.plan = built.plan; run.built = built;
  run.fps = run.asked.fps ?? plan.fps;
  const [w, h] = plan.frame, width = run.asked.width ?? w;
  run.size = [2 * Math.max(1, Math.round(width / 2)), 2 * Math.max(1, Math.round(width * h / w / 2))];
  run.views = (run.times ?? Array.from({length: Math.max(1, Math.round(plan.seconds * run.fps))}, (_, i) => i / run.fps)).map(t => ({t}));
  s.objects = built.objects.length; s.shots = plan.camera.length; s.findings = plan.findings.length; s.frames = run.views.length; s.size = run.size.join(' × '); s.framesPerSecond = run.fps;
};

/** The pictures its sheets show, read once, and the scene made ready for a renderer. */
export const readPictures = run => s => {
  run.shown = picturesOf(run.built, run.pictures, run.who); run.scene = sceneOf(run.built, run.shown);
  s.shows = run.built.pictures.length; s.metresPerUnit = run.scene.metres;
};

/** Is the renderer here, and which one is it. Asking can take a while (a big program starts), so it is told to stop too. */
export const findRenderer = run => async s => {
  const found = foundFrom(run.renderer.name, await s.$call(run.renderer.name, () => run.renderer.find({signal: run.signal})));
  run.found = found; s.stopped = Boolean(run.signal?.aborted);
  s.renderer = run.renderer.name; s.found = found.found;
  if (found.found) { s.version = found.version; s.fingerprint = found.fingerprint; } else { s.why = found.why; s.fix = found.fix; }
};

export const FOUND_RULES = Object.freeze([
  {when: {stopped: {eq: true}}, then: 'missing', label: 'it was asked to stop'},
  {when: {found: {eq: true}}, then: 'found', label: 'the renderer is here'},
]);
export const decideFound = () => s => decide(s, FOUND_RULES, {branch: 'missing', label: 'there is nothing to draw with'});
/** Nothing can be drawn: said with what to do about it. */
export const refuseMissing = run => ({stopped, why, fix}) => { throw new Error(stopped ? `${run.who}: stopped before a frame was drawn — run it again to draw them` : `${run.who}: ${why} — ${fix}`); };

/** Every frame named by what it shows, so the same picture is drawn once. A long scene has thousands: whoever waits has a turn every so often. */
export const nameFrames = run => async s => {
  const set = setKey(run.scene, {size: run.size, quality: run.quality, renderer: run.renderer.name, fingerprint: run.found.fingerprint});
  run.store = run.storeFor(run.size); run.first = new Map(); run.keys = []; run.missing = null; run.drawn = new Set(); run.kept = new Set();
  for (const view of run.views) {
    const key = frameKey(set, frameAt(run.built, run.shown, view));
    run.keys.push(key); if (!run.first.has(key)) run.first.set(key, view);
    if (run.keys.length % 50 === 0) await breath();
  }
  s.set = set; s.quality = run.quality; s.dryRun = run.dryRun; s.pictures = run.first.size; s.passes = 0; s.landed = 0; s.drew = 0; s.vanished = 0;
};

/**
 * What the store does not have yet. Between passes only the frames still waited for are looked at; when none is left, every
 * frame is looked at once more. WHY: the folder is shared (another drawing adds to it and keeps it to its size, a person
 * tidies up), and a film is told it has its frames only when they are there now. A frame another drawing made since is
 * `kept` like one that was there; one that was there and is gone is `lost`, and how often that happens has a limit.
 */
export const seeMissing = run => s => {
  const all = [...run.first.keys()], waited = run.missing ?? all, begun = run.missing !== null, before = run.kept.size + run.drawn.size, gone = key => !run.store.has(key);
  let missing = waited.filter(gone);
  if (begun && missing.length === 0) missing = all.filter(gone);
  const without = new Set(missing), lost = missing.filter(key => run.kept.has(key) || run.drawn.has(key));
  for (const key of lost) { run.kept.delete(key); run.drawn.delete(key); }
  for (const key of waited) if (!without.has(key) && !run.drawn.has(key)) run.kept.add(key);
  run.missing = missing;
  if (!begun || run.kept.size + run.drawn.size !== before) tell(run);
  s.missing = missing.length; s.kept = run.kept.size;
  if (lost.length) s.vanished += 1;
  s.stuck = s.passes > 0 && s.landed === 0;
};

export const NEXT_RULES = Object.freeze([
  {when: {missing: {eq: 0}}, then: 'done', label: 'every frame is there'},
  {when: {dryRun: {eq: true}}, then: 'done', label: 'only asked which frames are missing'},
  {when: {stopped: {eq: true}}, then: 'stuck', label: 'it was asked to stop'},
  {when: {vanished: {gt: MOST_VANISHED}}, then: 'stuck', label: 'frames that were drawn keep disappearing from the folder'},
  {when: {stuck: {eq: true}}, then: 'stuck', label: 'the last pass drew nothing, and another would do the same'},
  {when: {passes: {gte: MOST_PASSES}}, then: 'stuck', label: 'it was started again too many times'},
]);
export const decideNext = run => s => { s.stopped = Boolean(run.signal?.aborted); return decide(s, NEXT_RULES, {branch: 'draw', label: 'some frames are not drawn yet'}); };

/**
 * One pass: the next frames handed to the renderer, each taken into the store as it lands. A frame that cannot be kept (a
 * full disk, a folder that may not be written) ends the pass: `landed` never throws, because a renderer calls it from
 * wherever it is reading its program, and nothing there would catch it.
 */
export const drawPass = run => async s => {
  const keys = run.missing.slice(0, PASS_FRAMES), waiting = new Set(keys), pass = new AbortController(), {name} = run.renderer;
  const stop = () => pass.abort(run.signal.reason);
  let dir = null, unkept = null, trouble = null, unlike = null;
  const take = (key, file) => {
    if (unkept !== null || !waiting.has(key)) return;
    try {
      const from = path.resolve(dir, file);
      if (!isInside(dir, from)) throw new Error(`${name} gave ${file}, which is outside the folder it draws in: write each frame in ${dir} (job.dir)`);
      if (!run.store.take(key, from)) { unlike ??= path.basename(file); return; }
    } catch (e) { unkept = `a frame cannot be kept: ${e?.message ?? e}`; pass.abort(); return; }
    waiting.delete(key); run.drawn.add(key); tell(run);
  };
  if (run.signal?.aborted) stop(); else run.signal?.addEventListener('abort', stop, {once: true});
  try {
    try { dir = run.store.workFolder(); } catch (e) { throw new Error(`there is no folder to draw in: ${e?.message ?? e}`); }
    const frames = keys.map(key => { const {t, ...drawn} = frameAt(run.built, run.shown, run.first.get(key)); return {key, ...drawn}; });
    trouble = (await s.$call(name, () => run.renderer.draw({scene: run.scene, frames, dir, size: run.size, quality: run.quality, signal: pass.signal, landed: take})))?.trouble ?? null;
  } catch (e) { trouble = String(e?.message ?? e); } finally {
    run.signal?.removeEventListener('abort', stop);
    try { if (dir !== null) rmSync(dir, {recursive: true, force: true}); } catch { /* left for the next run to sweep (store.mjs) */ }
  }
  const landed = keys.length - waiting.size;
  s.trouble = unkept ?? trouble ?? (waiting.size ? `${name} finished without ${waiting.size} of the frames it was given${unlike === null ? '' : `: ${unlike} is not a whole ${run.size.join('×')} PNG, 8-bit RGB or RGBA`}` : null);
  waiting.clear();   // a renderer that is done has no more to say
  s.passes += 1; s.landed = landed; s.drew += landed;
};

/** It cannot go on: how far it came, and why. What was drawn is kept, so the next run starts from there. */
export const refuseStuck = run => s => {
  const far = `${run.first.size - run.missing.length} of ${run.first.size} pictures are drawn and kept`;
  if (s.stopped) throw new Error(`${run.who}: stopped — ${far}: run it again to go on from there`);
  if (s.vanished > MOST_VANISHED) throw new Error(`${run.who}: frames that were drawn keep disappearing from ${run.store.dir} — something else is clearing it: draw into a folder of its own`);
  throw new Error(`${run.who}: ${run.renderer.name} could not draw the rest${s.trouble ? ` (${s.trouble})` : ''} — ${far}: run it again to go on from there`);
};

/** The frames in the film's order, each the file that shows its moment; then the folder held to its size (never by a look that draws none). */
export const collect = run => s => {
  run.frames = run.keys.map(key => run.store.file(key));
  s.dropped = run.dryRun ? 0 : run.store.prune([...run.first.keys(), ...run.keep.map(file => path.basename(file, '.png'))]);
};
