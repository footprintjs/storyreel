/**
 * The one place the drawn record listens from: a slot on globalThis, under a shared symbol, holding the recorder while
 * a frame is recorded (`tap`), and the canvases that record on their own (`layers`, and `worlds` — the sheets StoryReel
 * hangs a kit's world on). `owned(…)` and `layer(…)` reach it here, so a kit that loads its own copy of the library
 * marks pieces the engine's record reads — the precedent is decorative.mjs's shared symbols.
 *
 * WHY a slot read at the call and nothing installed: a frame drawn without a record asks one property and finds it
 * empty; nothing is wrapped or measured (test/drawn-owned.test.mjs pins it: the context as shipped, the same pixels).
 *
 * The tap's shape, for any copy of the library: `open(ctx, {id, owner, role}) → token`, `close(ctx, token)`, and
 * `refuse(words)` (what the paint did that a record cannot keep: a kit's draw that returned a promise).
 */
const KEY = Symbol.for('footprint-storyreel.drawn');

/** The shared slot: {tap, layers, worlds}. */
export function registry() {
  if (!globalThis[KEY]) Object.defineProperty(globalThis, KEY, {value: {tap: null, layers: new WeakSet(), worlds: new WeakSet()}, enumerable: false});
  return globalThis[KEY];
}

/** `fn()` with `tap` listening, then the slot as it was (a throw included). */
export function withTap(tap, fn) {
  const r = registry(), was = r.tap;
  r.tap = tap;
  try { return fn(); } finally { r.tap = was; }
}

/** A canvas StoryReel hangs a kit's world on (its sheet): it records like a layer, and its stamp on the frame is the view. */
export function worldSheet(canvas) {
  const r = registry();
  r.layers.add(canvas); r.worlds.add(canvas);
  return canvas;
}
/**
 * The view a kit applied inside its world's sheet (a kit-camera world, choreography/: the kit draws under the plan's
 * view), told for the frame being recorded: the record's view is then the sheet's stamp composed with it, so a world
 * whose kit flies its own camera reports the view it was drawn under. Only while a record listens; nothing otherwise.
 */
export function insideView(sheet, view) {
  const r = registry();
  if (!r.tap) return;
  if (view) (r.inside ??= new WeakMap()).set(sheet, view); else r.inside?.delete(sheet);   // a sheet drawn without one (another world on it) says so
}
/** The view told for a sheet (insideView), or null. */
export const insideViewOf = (sheet) => registry().inside?.get(sheet) ?? null;

/** A canvas StoryReel draws a kit's world into piece by piece (a depth move's layers): it records like a layer. */
export function kitSheet(canvas) { registry().layers.add(canvas); return canvas; }

/** A kit's draw answered with a promise while a frame is recorded: the record refuses the frame (a frame is one synchronous paint). */
export function drewAtOnce(answer, who) {
  const tap = registry().tap;
  if (tap && answer !== null && typeof answer === 'object' && typeof answer.then === 'function') {
    Promise.resolve(answer).catch(() => {});
    tap.refuse?.(`${who} returned a promise: a frame is painted in one call — draw at once, then return`);
  }
  return answer;
}
