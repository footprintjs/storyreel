/**
 * The review's `choreography` check: the film's drawn record sampled over the part, footprint-story's ten critics run
 * over it (footprint-story/choreography · checkChoreography), and each finding worded at its moment and its recipe
 * entry, as the review words every finding.
 *
 *   choreographyOf(film, review) → {measured: {frames, marks, named, warnings, notes, judged, refused, critics}, hits}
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
/** The ten critics by name (each exported by footprint-story/choreography): a finding is paired with the measure that words it. */
const CRITICS = new Map(Object.values(door).filter(c => c && typeof c === 'object' && typeof c.name === 'string' && typeof c.finding === 'function').map(c => [c.name, c]));
import {drawnAt} from './frame.mjs';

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

/** The check: see the module's header. `review` gives the window and the places (fix/places.mjs). */
export function choreographyOf(film, {window, places}) {
  const empty = {frames: 0, marks: 0, named: 0, warnings: 0, notes: 0, judged: 0, refused: false, critics: []};
  const times = sampleTimes(window, film.total), most = CHOREOGRAPHY.mostFrames.value, all = CHOREOGRAPHY.mostAllMarks.value;
  const refused = (what, fix, t = window.from) => ({measured: {...empty, frames: frames.length, refused: true}, hits: [{kind: CHOREOGRAPHY_KINDS.warn, t, what: `the drawn record was not judged: ${what}`, where: places.sceneEntry(t), fix}]});
  const frames = [];
  if (times.length > most) return refused(`${times.length} frames at ${SAMPLE_RATE} a second, more than the ${most} a record holds`, 'review a shorter part (from, to)');
  let marks = 0, named = new Set();
  for (const t of times) {
    let f;
    try { f = drawnAt(film, t); } catch (e) { if (refusal(e)) return refused(e.message.replace(/^drawnAt: /, ''), 'draw fewer pieces a frame, or name each once (one owner and role a name)', t); throw e; }
    marks += f.marks.length;
    if (marks > all) return refused(`more than ${all} marks in ${frames.length + 1} frames`, 'review a shorter part (from, to), or group small pieces into one owned(…) each', t);
    for (const m of f.marks) if (m.id !== null) named.add(m.id);
    frames.push(f);
  }
  if (!named.size) return {measured: {...empty, frames: frames.length, marks}, hits: []};
  let result;
  try { result = checkChoreography({drawn: frames, ...planOf(film)}); } catch (e) {
    if (refusal(e)) return refused(e.message, 'fix what it names: the kit\'s marks (owned) or its world\'s choreography plan');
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
  const count = level => result.findings.filter(f => f.level === level).length;
  return {measured: {frames: frames.length, marks, named: named.size, warnings: count('warn'), notes: count('note'), judged: 10 - result.notRun.length, refused: false,
    critics: result.notRun.map(n => `${n.critic} (${n.message.replace(/^not run: /, '')})`)}, hits};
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
  + `${m.warnings || m.notes ? `; ${m.warnings} warning${m.warnings === 1 ? '' : 's'}, ${m.notes} note${m.notes === 1 ? '' : 's'}` : ''}${m.critics.length ? `; not run: ${m.critics.join(', ')}` : ''}`;
