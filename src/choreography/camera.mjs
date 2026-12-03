/**
 * camera — the plan's view as the planned world's own camera.
 *
 * The plan holds a home view and each close's (`framings`), and its pushes in and back (`pushes`). They are the world's
 * own camera, through the path a kit's camera takes today: the pushes are the world's `cameraMoves` (so the director's
 * framing, a push note and a camera move by name take turns with them, in today's words), and the view is laid where
 * the world is laid on the frame (sheet mode, film/world-drawing.mjs) or applied by the kit itself (kit mode).
 *
 * WHY not the film's focus: a film has one focus, one strategy, its keys shared, so an attention-only focus (a spotlight,
 * a dim, a pulse) would have taken the focus and cancelled the plan's camera.
 *
 * When the author moves the camera too — a `camera` focus key, a camera move by name or a push note in effect while the
 * planned world is on screen — the author's camera wins (StoryReel's law: an author is never blocked from a move of
 * their own): the plan's pushes stand back (not played, not registered), home stays the world's framing, and the plan
 * check warns. An attention-only focus, a pulse or a key word competes with nothing.
 *
 *   handCamera(recipe, {clock, until, strategies}) → {path, what} | null   the first key that moves the camera in time
 *   pushMoves(plan) → [{from, to}]                                         the world's cameraMoves
 *   viewAt(plan, t, standsBack) → {z, tx, ty}                              the view the world is drawn under
 *   sheetEdges(plan, hang) → [finding]                                     sheet mode: a view that shows past the sheet
 */
import {SHEET} from './kit.mjs';

const at = (clock, ref) => { try { return typeof ref === 'number' ? ref : clock.at(ref); } catch { return null; } };
const r2 = (v) => Math.round(v * 100) / 100;

/** Whether a focus strategy (a name or a list of names) moves the camera: "camera", or a strategy of the caller's own that says moves. */
function moves(strategy, strategies) {
  return [strategy].flat().some((name) => name === 'camera' || strategies?.focus?.[name]?.moves === true);
}

/**
 * The first key of the recipe's own that moves the camera before `until` (the planned world's last moment on screen):
 * {path, what}, or null. A key whose time cannot be read is left to the stage that reads it (it refuses in its words).
 */
export function handCamera(recipe, {clock, until, strategies = null}) {
  const focus = recipe.focus;
  if (focus && typeof focus === 'object' && moves(focus.strategy, strategies) && Array.isArray(focus.keys)) {
    const i = focus.keys.findIndex((k) => { const t = at(clock, k?.at); return t !== null && t < until; });
    if (i >= 0) return {path: `focus.keys[${i}]`, what: `focus.keys[${i}] moves the camera`};
  }
  if (Array.isArray(recipe.camera)) {
    const i = recipe.camera.findIndex((m) => { const t = at(clock, m?.at); return t !== null && t < until; });
    if (i >= 0) return {path: `camera[${i}]`, what: `camera[${i}] (${recipe.camera[i].move}) moves the camera`};
  }
  if (Array.isArray(recipe.notes)) {
    const i = recipe.notes.findIndex((n) => { const t = n?.push ? at(clock, n.push.from) : null; return t !== null && t < until; });
    if (i >= 0) return {path: `notes[${i}]`, what: `the push note "${recipe.notes[i].note}" moves the camera`};
  }
  return null;
}

/** The plan's pushes as the world's cameraMoves: each flight in, and each flight back. */
export const pushMoves = (plan) => plan.pushes.flatMap((p) => [{from: p.at, to: p.at + p.inSeconds}, {from: p.until, to: p.backEnd}]).filter((m) => m.to > m.from);

/** The plan's warning when its pushes stand back for the author's camera. */
export function standsBackFinding(plan, hand) {
  if (!plan.pushes.length) return null;
  const closes = plan.pushes.map((p) => `${p.framing} (${p.at.toFixed(1)}–${p.backEnd.toFixed(1)} s)`).join(', ');
  return {planner: 'camera', critic: null, who: hand.path, level: 'warn', at: plan.pushes[0].at,
    message: `the plan's closes do not play: ${hand.what} while the story is on screen (a film has one camera), so ${closes} ${plan.pushes.length === 1 ? 'stands' : 'stand'} back and home stays the story's framing`,
    fix: `leave the camera keys out (${hand.path}), or the close beats`};
}

/**
 * Sheet mode: each view (home, each close) that shows the frame — or a sheet hung under 1, its own box — past the
 * sheet's edge, as a warning naming it: nothing is drawn past a sheet, so the paper shows there (drawWorld cuts a hung
 * sheet's view to its box). `hang` is the world's.
 */
export function sheetEdges(plan, hang = 1) {
  const out = [], hung = hang < 1;
  for (const [name, v] of Object.entries(plan.framings)) {
    // in the sheet's own px: what the view leaves of the sheet's box, which is the frame (hang 1) or the hung sheet's box
    const box = [SHEET[0] * v.z + v.tx, SHEET[1] * v.z + v.ty, SHEET[2] * v.z + v.tx, SHEET[3] * v.z + v.ty];
    const past = [['left', box[0]], ['top', box[1]], ['right', 1600 - box[2]], ['bottom', 900 - box[3]]].filter(([, d]) => d > .5).map(([side, d]) => `${side} ${Math.ceil(d)} px`);
    if (!past.length) continue;
    const push = plan.pushes.find((p) => p.framing === name);
    out.push({planner: 'camera', critic: null, who: name, level: 'warn', at: push ? push.at : 0,
      message: `the view "${name}" {z: ${r2(v.z)}, tx: ${r2(v.tx)}, ty: ${r2(v.ty)}} shows ${hung ? `the sheet's hung box (hang ${hang})` : 'the frame'} past the sheet's edge (${past.join(', ')}${hung ? ' of the sheet' : ''}): in sheet mode nothing is drawn past the sheet, so the paper shows there`,
      fix: 'say camera: "kit" with a room larger than the sheet in the kit\'s choreography (a kit camera\'s world may be larger than the sheet), or move the stops in from the edges'});
  }
  return out;
}
