/**
 * kit — what a kit that takes a plan says it draws still: its `choreography` beside `compile` (an object, or a function
 * of the world's spec, as `direction` is declared), read into footprint-story's kit argument.
 *
 *   choreography(spec, {where, theme}) → {things, pieces, text, measured?, camera?, room?, safe?, routeWidth?}
 *     things  {id: {role: 'stop' | 'device' | 'badge' | 'legend', box, owner?, ports?}}   world px
 *     pieces  {id: {role: 'hero' | 'piece', size}}                                        world px
 *     text    {label?: font, keyword?: font}   the canvas font each label and key word is drawn in (and measured in)
 *     measured {id: [w, h]}   the size of a text the kit draws its own way (a sign, a picture of words, words fitted to a
 *             box): StoryReel measures it not, and hands no `ink` for it — the kit draws it into the box the plan gives
 *     camera  'sheet' (left out): the world is the 1600 × 900 sheet, StoryReel lays it under the plan's view;
 *             'kit': the world is the `room` [x0, y0, x1, y1] (larger than the sheet if it likes), the kit applies the
 *             plan's view in its draw
 *
 * WHY two modes: a world that fits its sheet is drawn by StoryReel's camera, as every world is; a map several frames wide
 * needs a camera that zooms out past the sheet and in further than a sheet's focus goes, so its kit flies the camera
 * itself — as a hand-directed kit does today with its `cameraMoves` — and StoryReel trusts, then checks, the view it drew
 * under (the drawn check's view cross-check). Everything else is footprint-story's to check (readKit): its refusals
 * come back in the kit's name.
 */
import {createCanvas} from '@napi-rs/canvas';
import {CHOREOGRAPHY} from 'footprint-story/choreography';
import {plainCopy, shown} from './read.mjs';

/** The keys a kit's choreography takes. */
export const KIT_KEYS = Object.freeze(['things', 'pieces', 'text', 'measured', 'camera', 'room', 'safe', 'routeWidth']);
/** The two camera modes. */
export const CAMERA_MODES = Object.freeze(['sheet', 'kit']);
/** The sheet a kit's world is drawn on (sheet mode: the world itself). */
export const SHEET = Object.freeze([0, 0, 1600, 900]);
const FONT_MOST = 200;
const fontReader = createCanvas(1, 1).getContext('2d');

/**
 * The kit's side, read: {mode, room, kit: footprint-story's kit argument (without `measured`), fonts: {label, keyword}}.
 * `story` is the kit's story definition, `spec` the world's spec, `name` the kit's name, `where` its entry's words.
 */
export function readKitSide(story, spec, {name, where, theme = null}) {
  const who = `${where}: the kit "${name}"'s choreography`;
  if (story.choreography === undefined || story.choreography === null) throw new Error(`${where === 'the story' ? 'story' : where}.choreography: the kit "${name}" declares nothing to plan with — a kit that takes a plan says what it draws still beside its compile: choreography: spec => ({things, pieces, text})`);
  if (story.context !== true) throw new Error(`${who}: a kit that takes a plan is compiled with its context (context: true beside compile), where the plan is handed to it (context.choreography)`);
  let given;
  try { given = typeof story.choreography === 'function' ? story.choreography(spec, Object.freeze({where, theme})) : story.choreography; } catch (e) { throw new Error(`${who} threw: ${e?.message ?? e}`, {cause: e}); }
  if (given === null || typeof given !== 'object' || Array.isArray(given) || typeof given.then === 'function') throw new Error(`${who} is {things, pieces, text, measured?, camera?, room?, safe?, routeWidth?} — not ${shown(given)}`);
  const side = plainCopy(given, who, {lists: {}});
  for (const k of Object.keys(side)) if (!KIT_KEYS.includes(k)) throw new Error(`${who} has ${JSON.stringify(k)} — it takes ${KIT_KEYS.join(', ')}`);
  const mode = side.camera ?? 'sheet';
  if (!CAMERA_MODES.includes(mode)) throw new Error(`${who}.camera is "sheet" (the world is the sheet; StoryReel's camera) or "kit" (the world is your room; your draw applies the plan's view) — not ${shown(side.camera)}`);
  const most = CHOREOGRAPHY.worldMost.value;
  let room = SHEET;
  if (mode === 'kit') {
    const r = side.room;
    if (!(Array.isArray(r) && r.length === 4 && r.every((v) => Number.isFinite(v) && Math.abs(v) <= most) && r[2] > r[0] && r[3] > r[1])) throw new Error(`${who}.room is the world's bounds [x0, y0, x1, y1] in world px, each within ${most} of 0 (footprint-story's worldMost), x1 above x0 and y1 above y0 — not ${Array.isArray(r) ? JSON.stringify(r).slice(0, 60) : shown(r)}`);
    room = Object.freeze([...r]);
  } else if (side.room !== undefined) throw new Error(`${who}.room is a kit camera's world (camera: "kit"); a sheet's world is the sheet — leave room out, or say camera: "kit"`);
  // every declared box inside the world: off the sheet nothing is drawn; outside the room nothing is planned
  const things = side.things && typeof side.things === 'object' && !Array.isArray(side.things) ? side.things : null;
  for (const [id, t] of Object.entries(things ?? {})) {
    const b = t?.box;
    if (!(Array.isArray(b) && b.length === 4 && b.every(Number.isFinite))) continue;   // footprint-story refuses it, naming the field
    if (b[0] < room[0] - 1e-9 || b[1] < room[1] - 1e-9 || b[2] > room[2] + 1e-9 || b[3] > room[3] + 1e-9) {
      throw new Error(mode === 'sheet'
        ? `${who}.things.${id}.box [${b.join(', ')}] lies off the 1600 × 900 sheet: in sheet mode the world is the sheet and nothing past it is drawn — move it onto the sheet, or say camera: "kit" with a room that holds it`
        : `${who}.things.${id}.box [${b.join(', ')}] lies outside the room [${room.join(', ')}] — widen the room, or move the thing`);
    }
  }
  const text = side.text ?? {};
  if (text === null || typeof text !== 'object' || Array.isArray(text)) throw new Error(`${who}.text is {label?, keyword?}: the canvas font each is drawn in ("600 28px sans-serif") — not ${shown(text)}`);
  for (const [k, f] of Object.entries(text)) {
    if (!['label', 'keyword'].includes(k)) throw new Error(`${who}.text has ${JSON.stringify(k)} — it takes label and keyword (the font each is drawn in)`);
    if (!(typeof f === 'string' && f.trim() && f.length <= FONT_MOST)) throw new Error(`${who}.text.${k} is a canvas font, "600 28px sans-serif" — not ${shown(f)}`);
    // the canvas's own reading of a font, asked here so its refusal names the field (it would come bare from the measure)
    try { fontReader.font = f; } catch (e) { throw new Error(`${who}.text.${k} is a canvas font, "600 28px sans-serif" — not ${shown(f)} (the canvas reads no font in it)`, {cause: e}); }
  }
  // the sizes a kit hands for texts it draws its own way: footprint-story's own `measured` shape, world px, each bounded
  const sizes = side.measured ?? {};
  if (sizes === null || typeof sizes !== 'object' || Array.isArray(sizes)) throw new Error(`${who}.measured is {id: [w, h]}: the size, in world px, of each text the kit draws its own way — not ${shown(sizes)}`);
  for (const [id, wh] of Object.entries(sizes)) if (!(Array.isArray(wh) && wh.length === 2 && wh.every((v) => Number.isFinite(v) && v > 0 && v <= most))) throw new Error(`${who}.measured.${id} is [w, h], two sizes in world px above 0 and within ${most} — not ${Array.isArray(wh) ? JSON.stringify(wh).slice(0, 60) : shown(wh)}`);
  const kit = {things: side.things, pieces: side.pieces, ...(side.safe !== undefined ? {safe: side.safe} : {}), ...(side.routeWidth !== undefined ? {routeWidth: side.routeWidth} : {})};
  return Object.freeze({mode, room, kit, given: Object.freeze(sizes), fonts: Object.freeze({label: text.label ?? null, keyword: text.keyword ?? null}), who});
}
