/**
 * The recipe's entry as the scene footprint-story plans (`Scene3dIntent`): the same words, its times put on the scene's
 * own clock, which starts when the world comes on (`shown`, film/kits.mjs).
 *
 * WHY a clock of its own: a scene before this one that grows by a word moves every moment of this one alike, so the
 * scene, its poses and its pictures are the ones they were.
 */
const KEYS = ['kit', 'cast', 'props', 'look', 'shots', 'acts'];
/** What the film already says, or the kit was given: why it is not in the entry, and where it goes. */
const ELSEWHERE = Object.freeze({
  seconds: 'the film says how long it is on screen: leave it out',
  fps: 'the render says how many frames a second: leave it out',
  frame: 'the film\'s frame is 1600 × 900: leave it out',
  words: 'the voice says them: leave them out, and give each scene its speaker in the storyboard',
  models: 'give them to the kit: scene3dKit({models})',
});
/** To the millisecond: finer than a frame, and the same number however long the film before it is. */
const ms = t => Math.round(t * 1000) / 1000;

/** The words said while it is on screen, on its clock: [{word, start, end, speaker?}]. A speaker who is not in the scene is not seen to speak. */
export function wordsFor(clock, {from, to}, cast) {
  const names = new Set(cast.map(c => c?.name)), out = [];
  for (let i = clock.locate(from).index; i < clock.offsets.length && clock.offsets[i] < to; i++) {
    for (const w of clock.words(clock.locate(clock.offsets[i]).id)) {
      if (w.start < from - 1e-6 || w.start >= to) continue;
      const speaker = w.speaker ?? clock.speaking(w.start)?.speaker ?? null;
      if (speaker === null || names.has(speaker)) out.push({word: w.text, start: ms(w.start - from), end: ms(w.end - from), ...(speaker === null ? {} : {speaker})});
    }
  }
  return out;
}

/** One moment on the scene's clock: a number (seconds after the scene starts) or a phrase the voice says. */
function momentOn({clock, shown, where}, value, path) {
  if (typeof value === 'number') return value;
  if (value === null || typeof value !== 'object') throw new Error(`${where}: ${path} is seconds after the scene starts, or a phrase the voice says, such as ["intro", "the lamp"], not ${JSON.stringify(value)}`);
  let t;
  try { t = clock.at(value); } catch (e) { throw new Error(`${where}: ${path}: ${e.message}`, {cause: e}); }
  if (t < shown.from - 1e-6 || t > shown.to + 1e-6) throw new Error(`${where}: ${path} is said at ${t.toFixed(2)} s, and this scene is on screen from ${shown.from.toFixed(2)} to ${shown.to.toFixed(2)} s: use a phrase said while it is`);
  return Math.max(0, ms(t - shown.from));
}

/** An entry of `shots` or `acts` with its times on the scene's clock; `until` (a phrase or seconds) says when it is done, in place of `seconds`. */
function timed(on, entry, path) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return entry;   // the planner says what is wrong with it
  const {until, ...rest} = entry, out = rest.at === undefined ? rest : {...rest, at: momentOn(on, rest.at, `${path}.at`)};
  if (until === undefined) return out;
  if (rest.seconds !== undefined) throw new Error(`${on.where}: ${path} has seconds and until: give one of them`);
  const seconds = ms(momentOn(on, until, `${path}.until`) - (out.at ?? 0));
  if (!(seconds > 0)) throw new Error(`${on.where}: ${path}.until is not after its at: use a later phrase`);
  return {...out, seconds};
}

/** The scene the entry asks for, or a refusal that names the key. */
export function sceneFor(spec, {clock, shown, where}, models) {
  for (const key of Object.keys(spec)) {
    if (KEYS.includes(key)) continue;
    throw new Error(`${where}: the scene3d kit takes no ${key}${Object.hasOwn(ELSEWHERE, key) ? `: ${ELSEWHERE[key]}` : `: use ${KEYS.slice(1).join(', ')}`}`);
  }
  const on = {clock, shown, where}, {kit: _kit, shots, acts, ...rest} = spec, list = (v, name) => (Array.isArray(v) ? v.map((e, i) => timed(on, e, `${name}[${i}]`)) : v);
  // the first shot is there from the start, whatever else is timed
  const shotsOn = list(shots, 'shots'), first = Array.isArray(shotsOn) && shotsOn[0] && typeof shotsOn[0] === 'object' && shotsOn[0].at === undefined ? [{at: 0, ...shotsOn[0]}, ...shotsOn.slice(1)] : shotsOn;
  return {...rest, seconds: ms(shown.to - shown.from), frame: [1600, 900], models, words: wordsFor(clock, shown, Array.isArray(rest.cast) ? rest.cast : []), ...(shots === undefined ? {} : {shots: first}), ...(acts === undefined ? {} : {acts: list(acts, 'acts')})};
}
