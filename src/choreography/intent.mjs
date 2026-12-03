/**
 * intent — the recipe's `story.choreography` read in StoryReel's voice and handed to footprint-story's planner in its
 * own: every key as written (footprint-story/choreography's intent: pieces, routes, labels, reactions, groups, accept,
 * film, ends, strategies, beats), every time field turned from an anchor into seconds on the film clock.
 *
 *   ["scene", "words"], {scene, phrase, nth?}    the phrase as said: [start, end] (clock.places, the match clock.at takes)
 *   ["scene", "words", 1.5], ["scene", "{hop}"]   a moment: clock.at's one number (an object with plus or edge too)
 *   2.4                                          a moment, seconds on the film clock
 *
 * WHY only time: the planner's words are footprint-story's (the precedent kit-motion set: a drawing kit's intents are
 * footprint-story's own keys), so its refusals and the plan's whys name what the author wrote; what StoryReel alone knows
 * is when a phrase is said. Each anchor is resolved through the film's own clock, so it is a beat of the film's record
 * (film.beats, named by its recipe path) and the anchors check reads it like any other.
 *
 *   readIntent(raw, {clock, ends, path}) → {intent, paths}   paths: where each id and beat is written, for the findings
 */
import {plainCopy, stored, shown} from './read.mjs';

/** footprint-story's bounds on an intent (its README · "Bounds (round 4)"): a longer list is refused before it is read. */
export const INTENT_LISTS = Object.freeze({beats: 4096, pieces: 64, routes: 1024, labels: 1024, reactions: 1024, accept: 64});

/** The most characters a label's or key word's words hold (a line a viewer reads in a few seconds, with room to spare). */
export const TEXT_MOST = 200;
const isText = (v) => typeof v === 'string' && v.length > 0;
const anchorWords = 'a phrase ["scene", "words"], a moment ["scene", "words", seconds after] or ["scene", "{moment}"], or seconds on the film clock';

/**
 * One time field: `orig` as the recipe wrote it (handed to the clock, so the beat is logged under its recipe path),
 * `copy` its plain copy (read for its shape). Returns a moment (a number) or a phrase [start, end].
 */
function timeOf(orig, copy, at, clock, ends) {
  return onScreen(timeRead(orig, copy, at, clock), {at, clock, ends, written: typeof copy === 'number' ? `${copy} s` : JSON.stringify(copy).slice(0, 60)});
}

/**
 * A time the planned world is on screen for, or a refusal naming where it lands: the plan is drawn only while its world
 * is on screen (0 to `ends`), so a beat, a let-go or an end past it would be planned — and judged — over another picture.
 */
function onScreen(t, {at, clock, ends, written}) {
  if (!Number.isFinite(ends)) return t;
  const [start, end] = Array.isArray(t) ? t : [t, t];
  if (end <= ends + 1e-9) return t;
  const past = start > ends + 1e-9 ? start : end, scene = clock.locate(past).id;
  throw new Error(`${at}: ${written} ${start > ends + 1e-9 ? 'falls at' : 'runs to'} ${past.toFixed(2)} s, in scene "${scene}" — the story is on screen 0.00–${ends.toFixed(2)} s: anchor it on a phrase the story's own scenes say`);
}

/** One time field read: a moment (a number) or a phrase [start, end] (see timeOf). */
function timeRead(orig, copy, at, clock) {
  if (typeof copy === 'number') {
    if (!(Number.isFinite(copy) && copy >= 0 && copy <= clock.total + 1e-9)) throw new Error(`${at} is ${anchorWords} — not ${shown(copy)} (the film runs 0 to ${clock.total.toFixed(2)} s)`);
    return copy;
  }
  const array = Array.isArray(copy);
  const r = array ? {scene: copy[0], phrase: copy[1], plus: copy[2]} : copy && typeof copy === 'object' ? copy : null;
  const fine = r && isText(r.scene) && isText(r.phrase) && (r.plus === undefined || Number.isFinite(r.plus)) && (!array || copy.length <= 3)
    && (array || Object.keys(r).every((k) => ['scene', 'phrase', 'nth', 'edge', 'plus'].includes(k)));
  if (!fine) throw new Error(`${at} is ${anchorWords} — not ${array ? JSON.stringify(copy).slice(0, 60) : shown(copy)}`);
  let t;
  try { t = clock.at(orig); } catch (e) { throw new Error(`${at}: ${e.message}`, {cause: e}); }
  // a phrase as said spans its words; written with an offset or an edge it names one moment, as clock.at reads it
  if (r.plus !== undefined || r.edge !== undefined) return t;
  const place = clock.places(r.scene, r.phrase)[r.nth ?? 0];
  // a written moment ("{hop}") is one time: its place starts where it ends
  return place && Math.abs(place.start - t) < 1e-9 && place.end > place.start + 1e-9 ? [place.start, place.end] : t;
}

/**
 * The recipe's intent as the planner takes it. `clock` the film's (logging) clock; `ends` the last moment the planned
 * world is on screen (the intent's `ends` when it writes none); `path` where it is written (`story.choreography`).
 */
export function readIntent(raw, {clock, ends, path = 'story.choreography'}) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) throw new Error(`${path} is the intent — {pieces, beats, routes?, labels?, …}, footprint-story's words with anchors for times — not ${shown(raw)}`);
  const copy = plainCopy(raw, path, {lists: INTENT_LISTS});
  // a label's or a key word's words are a line to read: bounded before anything measures them
  const words = (v, where, noun) => { if (typeof v === 'string' && v.length > TEXT_MOST) throw new Error(`${where} is a ${noun}'s words, at most ${TEXT_MOST} characters — not ${v.length}: write a shorter ${noun}`); };
  (Array.isArray(copy.labels) ? copy.labels : []).forEach((l, i) => words(l?.text, `${path}.labels[${i}].text`, 'label'));
  (Array.isArray(copy.beats) ? copy.beats : []).forEach((b, i) => words(b?.text, `${path}.beats[${i}].text`, 'key word'));
  const beatsOf = (o) => (Array.isArray(o?.beats) ? o.beats : null);
  const origBeats = beatsOf({beats: stored(raw, 'beats', `${path}.beats`)}), beats = beatsOf(copy);
  if (beats) {
    beats.forEach((b, i) => {
      if (!b || typeof b !== 'object' || Array.isArray(b)) return;   // footprint-story refuses it, naming the beat
      const ob = stored(origBeats, String(i), `${path}.beats[${i}]`), at = `${path}.beats[${i}]`;
      for (const k of ['at', 'until']) if (b[k] !== undefined) b[k] = timeOf(stored(ob, k, `${at}.${k}`), b[k], `${at}.${k}`, clock, ends);
      if (b.change !== undefined && Array.isArray(b.beats)) {
        const steps = stored(ob, 'beats', `${at}.beats`);
        b.beats = b.beats.map((s, j) => timeOf(stored(steps, String(j), `${at}.beats[${j}]`), s, `${at}.beats[${j}]`, clock, ends));
      }
    });
  }
  if (copy.ends !== undefined) {
    const e = timeOf(stored(raw, 'ends', `${path}.ends`), copy.ends, `${path}.ends`, clock, ends);
    copy.ends = Array.isArray(e) ? e[1] : e;
  } else if (Number.isFinite(ends)) copy.ends = +ends.toFixed(3);
  return {intent: copy, paths: pathsOf(copy, path)};
}

/** Where each id is written: labels, pieces, routes (by id, or "from→to"), key words (their beat); and each beat. */
function pathsOf(intent, path) {
  const ids = new Map(), list = (k) => (Array.isArray(intent[k]) ? intent[k] : []);
  list('pieces').forEach((p, i) => { if (isText(p?.id)) ids.set(p.id, `${path}.pieces[${i}]`); });
  list('labels').forEach((l, i) => { if (isText(l?.id)) ids.set(l.id, `${path}.labels[${i}]`); });
  list('routes').forEach((r, i) => { const id = isText(r?.id) ? r.id : isText(r?.from) && isText(r?.to) ? `${r.from}→${r.to}` : null; if (id) ids.set(id, `${path}.routes[${i}]`); });
  list('beats').forEach((b, i) => { if (isText(b?.keyword)) ids.set(b.keyword, `${path}.beats[${i}]`); });
  return Object.freeze({ids, beat: (i) => `${path}.beats[${i}]`, root: path});
}
