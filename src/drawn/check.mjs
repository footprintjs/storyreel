/**
 * The review's `choreography` check: the film's drawn record sampled over the part, footprint-story's critics run (ten over the drawing, two over a script it is not given)
 * over it (footprint-story/choreography · checkChoreography), and each finding worded at its moment and its recipe
 * entry, as the review words every finding.
 *
 *   await readDrawnPart(film, window) → {frames, marks, named, refused?}    the record, read once, letting the event loop turn
 *   choreographyOf(film, read, review) → {measured: {frames, marks, named, warnings, notes, judged, refused, critics, unread}, hits}
 *
 * SAMPLING: 15 frames a second (`SAMPLE_RATE`), from the part's start to its end, each moment to the millisecond. WHY 15:
 * the critics' shortest span is the settle gap, 0.15 s (CHOREOGRAPHY.settle) — 15 a second puts at least two samples
 * in it — and the film trial's own witness read 15 a second; "px a frame" is read as a speed (CHOREOGRAPHY.filmRate), so
 * any rate reads alike. Round 1's bounds hold: a part longer than CHOREOGRAPHY.mostFrames samples, or a record past
 * mostAllMarks marks, is not judged — it is said, with the fix (review a shorter part) — never cut short in silence.
 *
 * What the drawing cannot say comes from the worlds: a world's optional `choreography` field, `{plan, framings}`
 * (footprint-story's readPlan and readFramings shapes: reactions, movers, groups, planned rests, routes, key words,
 * named moments, the film's kind, a narrower safe area; named camera views). Two worlds' plans are joined: their lists
 * end to end, the first world's film, safe area and framings by name.
 *
 * DECISION 7: drawn checks warn. A critic's `warn` is the kind `choreography`, its `note` `choreography-note`: both are
 * advice (never an error, never a failed build). A film whose kit marks nothing, a record that cannot be read, and a
 * check with nothing to judge are `not run`, in words — never passed.
 */
import * as door from 'footprint-story/choreography';

const {CHOREOGRAPHY, checkChoreography} = door;
/** The drawing's critics by name (each exported by footprint-story/choreography): a finding is paired with the measure that words it. */
const CRITICS = new Map(Object.values(door).filter(c => c && typeof c === 'object' && typeof c.name === 'string' && typeof c.finding === 'function').map(c => [c.name, c]));
import {drawnAt} from './frame.mjs';
import {plannedHits} from './planned.mjs';

/** How many frames of the drawn record a second the check reads (see the header). */
export const SAMPLE_RATE = 15;
/** The kinds a choreography finding is given, by its critic's level. */
export const CHOREOGRAPHY_KINDS = Object.freeze({warn: 'choreography', note: 'choreography-note'});
const LISTS = ['movers', 'reactions', 'plannedRests', 'routes', 'keywords', 'moments'];
const ONES = ['groups', 'film', 'safe'];

/** Whether a film is asked: one of its worlds is drawn by a story kit that says it marks its drawing (`marks: true`). */
export const marksDrawing = film => Object.values(film.drawnBy ?? {}).some(name => film.kits?.[name]?.story?.marks === true);

/** The worlds' `choreography` fields joined into one {plan, framings} (see the header); {} when no world gives one. */
export function planOf(film) {
  const given = (film.choreography ?? []).map(c => c.given).filter(g => g && typeof g === 'object');
  if (!given.length) return {};
  const plan = {}, framings = {};
  for (const g of given) {
    const p = g.plan && typeof g.plan === 'object' ? g.plan : {};
    for (const k of LISTS) if (Array.isArray(p[k])) plan[k] = [...(plan[k] ?? []), ...p[k]];
    for (const k of ONES) if (p[k] !== undefined && plan[k] === undefined) plan[k] = p[k];
    for (const k of Object.keys(p)) if (!LISTS.includes(k) && !ONES.includes(k) && plan[k] === undefined) plan[k] = p[k];   // readPlan names any key it does not take
    if (g.framings && typeof g.framings === 'object') for (const [name, v] of Object.entries(g.framings)) if (!(name in framings)) framings[name] = v;
  }
  return {plan, ...(Object.keys(framings).length ? {framings} : {})};
}

/** The sample moments of a window: SAMPLE_RATE a second, to the millisecond, each later than the one before. */
export function sampleTimes({from, to}, total) {
  const out = [];
  for (let k = 0; ; k++) {
    const t = Math.min(total, +(from + k / SAMPLE_RATE).toFixed(3));
    if (t > to + 1e-9) break;
    if (!out.length || t > out.at(-1)) out.push(t);
    if (t >= total) break;
  }
  return out;
}

/** A finding's moment: the time its measure names (when it happened, where it is worst), else the window's start. */
function momentOf(basis, window) {
  for (const k of ['at', 'from', 'open', 'start', 'first', 'to']) if (Number.isFinite(basis?.[k])) return Math.min(window.to, Math.max(window.from, basis[k]));
  return window.from;
}
const refusal = e => e?.name === 'ChoreographyRefusal' || /^drawnAt: /.test(String(e?.message));

/** How many frames the record is read before the event loop turns (the canvas library frees its native memory only then). */
export const YIELD_EVERY = 10;
const turn = () => new Promise(resolve => setImmediate(resolve));

/**
 * The part's drawn record, read once (the review's read-part, before any check is picked: review.mjs · a check's `read`):
 * {frames, marks, named, refused?: {what, fix, t}}. Asynchronous on purpose: every YIELD_EVERY frames it lets the event
 * loop turn, because @napi-rs/canvas releases a frame's native memory (its paths, pixel reads, transforms) only then — a
 * synchronous loop of 9,000 recorded frames held 400 MB more (test/drawn-memory.test.mjs pins the flat line).
 */
export async function readDrawnPart(film, window) {
  const times = sampleTimes(window, film.total), most = CHOREOGRAPHY.mostFrames.value, all = CHOREOGRAPHY.mostAllMarks.value;
  const frames = [], named = new Set();
  let marks = 0;
  const stop = (what, fix, t = window.from) => ({frames, marks, named, refused: {what, fix, t}});
  if (times.length > most) return stop(`${times.length} frames at ${SAMPLE_RATE} a second, more than the ${most} a record holds`, 'review a shorter part (from, to)');
  for (const [k, t] of times.entries()) {
    if (k && k % YIELD_EVERY === 0) await turn();
    let f;
    try { f = drawnAt(film, t); } catch (e) { if (refusal(e)) return stop(e.message.replace(/^drawnAt: /, ''), 'draw fewer pieces a frame, or name each once (one owner and role a name)', t); throw e; }
    marks += f.marks.length;
    if (marks > all) return stop(`more than ${all} marks in ${frames.length + 1} frames`, 'review a shorter part (from, to), or group small pieces into one owned(…) each', t);
    for (const m of f.marks) if (m.id !== null) named.add(m.id);
    frames.push(f);
  }
  return {frames, marks, named};
}

/**
 * What the record could not see, as findings (`choreography-note`): every note its marks carry (a plain canvas stamped,
 * a cached layer, putImageData, a filter, a composite mode, a line too large to measure), one finding a note, naming the
 * pieces it was on and saying the critics judged them by their box only; a marking world that draws an `overlay` on the
 * frame (drawing on the frame outside owned(…) is not read); and a mark whose digest changes at every sample while its
 * box only scales (a zoom applied inside owned(…)). WHY: a check that passes over what it could not see says so.
 */
export function unseenOf(film, frames, {window, places}) {
  const out = [], byNote = new Map();
  for (const f of frames) for (const m of f.marks) if (m.note) for (const note of m.note.split('; ')) {
    if (!byNote.has(note)) byNote.set(note, {t: f.t, who: new Set()});
    byNote.get(note).who.add(m.id === null ? 'unowned drawing' : `"${m.id}"`);
  }
  for (const [note, {t, who}] of [...byNote].slice(0, 20)) {
    const names = [...who], fix = note.includes(' — ') ? note.split(' — ').at(-1) : 'draw it with shapes, text or a layer(ctx, w, h) the record can read';
    out.push({kind: CHOREOGRAPHY_KINDS.note, t, what: `seen by its box only: ${names.slice(0, 6).join(', ')}${names.length > 6 ? ` and ${names.length - 6} more` : ''} — ${note.split(' — ')[0]}; the critics judged them by their box alone`, where: places.sceneEntry(t), fix});
  }
  for (const w of film.choreography ?? []) if (w.overlay) {
    out.push({kind: CHOREOGRAPHY_KINDS.note, t: window.from, what: `${w.name} (${w.kit}) draws an overlay on the frame: drawing on the frame outside owned(…) is not read`, where: w.name, fix: 'draw the overlay\'s pieces inside owned(ctx, {id, role}, fn)'});
  }
  // a zoom inside owned(…): the digest takes the scale relative to the mark, so it changes at every sample the box scales
  // (not over a planned sheet-mode world on screen: StoryReel lays its camera, never the kit inside owned, and the fix could not be done)
  const applied = t => (film.choreography ?? []).some(w => w.planned?.mode === 'sheet' && t <= (w.planned.until ?? Infinity) + 1e-9);
  const runs = new Map();
  for (let k = 1; k < frames.length; k++) {
    if (applied(frames[k].t)) continue;
    const before = new Map(frames[k - 1].marks.filter(m => m.id !== null).map(m => [m.id, m]));
    for (const m of frames[k].marks) {
      const p = m.id !== null && before.get(m.id);
      if (!p || p.sig === m.sig) continue;
      // its box only scales: its size changed, its width as its height did (within 2 px: a box on a sheet is whole pixels)
      const w0 = p.box[2] - p.box[0], h0 = p.box[3] - p.box[1], w1 = m.box[2] - m.box[0], h1 = m.box[3] - m.box[1];
      const r = runs.get(m.id) ?? {changes: 0, scaled: 0, t: frames[k].t};
      r.changes += 1; if (Math.abs(w1 - w0) + Math.abs(h1 - h0) > .5 && h0 > 0 && Math.abs(w1 - w0 * h1 / h0) <= 2) r.scaled += 1;
      runs.set(m.id, r);
    }
  }
  for (const [id, r] of runs) if (r.changes >= 3 && r.scaled === r.changes) {
    out.push({kind: CHOREOGRAPHY_KINDS.note, t: r.t, what: `"${id}" changes its drawing at every sample its box scales (${r.changes} samples): a zoom applied inside owned(…) is part of the piece's drawing, and every camera move reads as a change`, where: places.sceneEntry(r.t), fix: 'apply the camera before owned(…), so a zoom is no change of the piece'});
  }
  return out;
}

/**
 * The samples the critics judge: all of them — unless every marking world is planned (choreography/), when only those
 * while a planned world is on screen: its plan (its views, its rests, its routes) says nothing of a later picture, and a
 * sample there would judge the story's leaving as faults of its own.
 */
function onScreen(film, frames) {
  const worlds = film.choreography ?? [];
  if (!worlds.length || !worlds.every(w => w.planned)) return frames;
  const until = Math.max(...worlds.map(w => w.planned.until ?? Infinity));
  return frames.filter(f => f.t <= until + 1e-9);
}

/** The check: see the module's header. `read` is readDrawnPart's answer; `review` gives the window and the places (fix/places.mjs). */
export function choreographyOf(film, read, {window, places}) {
  const empty = {frames: 0, marks: 0, named: 0, warnings: 0, notes: 0, judged: 0, refused: false, critics: [], unread: []};
  const {marks, named} = read, frames = onScreen(film, read.frames);
  const unread = (film.choreography ?? []).filter(w => w.overlay).map(w => `${w.name}'s overlay`);
  if (read.refused) {
    const {what, fix, t} = read.refused;
    return {measured: {...empty, frames: frames.length, marks, refused: true, unread}, hits: [{kind: CHOREOGRAPHY_KINDS.warn, t, what: `the drawn record was not judged: ${what}`, where: places.sceneEntry(t), fix}]};
  }
  const unseen = unseenOf(film, frames, {window, places});
  if (!named.size) return {measured: {...empty, frames: frames.length, marks, unread}, hits: unseen};
  let result;
  try { result = checkChoreography({drawn: frames, ...planOf(film)}); } catch (e) {
    if (refusal(e)) return {measured: {...empty, frames: frames.length, marks, refused: true, unread}, hits: [{kind: CHOREOGRAPHY_KINDS.warn, t: window.from, what: `the drawn record was not judged: ${e.message}`, where: places.sceneEntry(window.from), fix: 'fix what it names: the kit\'s marks (owned) or its world\'s choreography plan'}]};
    throw e;
  }
  // each finding at the moment its own measure names: the measure whose words, put by its critic, are the finding's
  const said = (critic, e) => { try { return CRITICS.get(critic)?.finding(e.value, e.who, e.basis)?.message ?? null; } catch { return null; } };
  const used = new Set(), hits = result.findings.map(f => {
    const entries = result.measures[f.critic] ?? [], free = k => !used.has(`${f.critic}#${k}`);
    let i = entries.findIndex((e, k) => free(k) && e.who === f.who && said(f.critic, e) === f.message);
    if (i < 0) i = entries.findIndex((e, k) => free(k) && e.who === f.who);
    if (i >= 0) used.add(`${f.critic}#${i}`);
    const t = momentOf(entries[i]?.basis, window);
    return {kind: CHOREOGRAPHY_KINDS[f.level] ?? CHOREOGRAPHY_KINDS.warn, t, what: `${f.critic}: ${f.message}`, where: places.sceneEntry(t), fix: f.fix};
  });
  // a planned world's drawing beside its plan (planned.mjs): what the plan shows that the kit does not draw, and a thing drawn under another view
  const planned = plannedHits(film, frames, {places});
  const count = level => result.findings.filter(f => f.level === level).length;
  return {measured: {frames: frames.length, marks, named: named.size, warnings: count('warn') + planned.length, notes: count('note') + unseen.length, judged: Object.keys(result.measures).length - result.notRun.length, refused: false,
    critics: result.notRun.map(n => `${n.critic} (${n.message.replace(/^not run: /, '')})`), unread}, hits: [...hits, ...planned, ...unseen]};
}

/** The verdict's rules: only `not run` can be chosen — a drawn check warns and never fails (decision 7). */
export const CHOREOGRAPHY_VERDICT = Object.freeze({
  rules: Object.freeze([
    Object.freeze({when: {refused: {eq: true}}, then: 'not run', label: 'the drawn record could not be judged (why, and the fix, are listed)'}),
    Object.freeze({when: {named: {eq: 0}}, then: 'not run', label: 'the kit marks nothing: draw each piece inside owned(ctx, {id, role}, fn) (footprint-storyreel/drawn)'}),
    Object.freeze({when: {judged: {eq: 0}}, then: 'not run', label: 'no critic had anything to judge'}),
  ]),
  passed: 'the critics judged what the kit marked; what they found is advice (drawn checks warn, never fail the build)',
});

/** The check's line beside its verdict: frames read, pieces named, what was found, which critics did not run and why. */
export const choreographySummary = m => `${m.frames} frames at ${SAMPLE_RATE} a second, ${m.named} named piece${m.named === 1 ? '' : 's'}`
  + `${m.warnings || m.notes ? `; ${m.warnings} warning${m.warnings === 1 ? '' : 's'}, ${m.notes} note${m.notes === 1 ? '' : 's'}` : ''}${m.critics.length ? `; not run: ${m.critics.join(', ')}` : ''}`
  + `${m.unread?.length ? `; not read: ${m.unread.join(', ')} (drawing on the frame outside owned(…) is not read)` : ''}`;
