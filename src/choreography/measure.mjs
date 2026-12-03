/**
 * measure — each label's and key word's text measured for the planner (`measured: {id: [w, h]}`, world px) by the drawn
 * record itself: the text is drawn once, in the font the kit declares for its role, inside `owned(…)`, and the recorded
 * mark's box is taken. That is the measure the drawn check applies to the kit's own drawing of the same words
 * (drawn/ink.mjs: the ink, painted alone), so the box the plan places and the box the kit draws agree (a test proves it,
 * within 1 px, on the machine it runs on). No second measurer.
 *
 *   measureTexts(entries) → {measured: {id: [w, h]}, ink: Map(id → {font, offset: [dx, dy]})}
 *
 * `offset` is where the ink's top-left lies from the fillText point (default alignment and baseline): a kit draws
 * `fillText(text, box[0] - dx, box[1] - dy)` — the sampled plan hands it as `ink.origin`.
 */
import {createCanvas} from '@napi-rs/canvas';
import {recordPaint} from '../drawn/record.mjs';
import {owned} from '../drawn/owned.mjs';

/** The most distinct (font, text) pairs one film measures (an intent holds at most 1,024 labels and 4,096 beats). */
export const MEASURED_MOST = 8192;
const canvas = createCanvas(16, 16);
const kept = new Map();

/** One text's ink box drawn at (0, 0) in `font`: [x0, y0, x1, y1], recorded. */
function inkOf(text, font) {
  const key = `${font}\u0000${text}`;
  if (kept.has(key)) return kept.get(key);
  const ctx = canvas.getContext('2d');
  ctx.reset();
  const {tape, trouble} = recordPaint(canvas, () => owned(ctx, {id: 'measured', role: 'label'}, () => { ctx.font = font; ctx.fillText(text, 0, 0); }));
  const mark = tape.marks()[0];
  if (trouble || !mark) throw new Error(`the text ${JSON.stringify(text.slice(0, 40))} could not be measured in the font ${JSON.stringify(font)}${trouble ? ` (${trouble})` : ''}`);
  const box = Object.freeze([...mark.box]);
  if (kept.size >= MEASURED_MOST) kept.delete(kept.keys().next().value);
  kept.set(key, box);
  return box;
}

/** `entries`: [{id, text, font}] (each label, each key word). See the module's header. */
export function measureTexts(entries) {
  const measured = {}, ink = new Map();
  if (entries.length > MEASURED_MOST) throw new Error(`story.choreography places ${entries.length} texts to measure, more than ${MEASURED_MOST}: write at most ${MEASURED_MOST} labels and key words (e.g. one label a stop)`);
  for (const {id, text, font} of entries) {
    const b = inkOf(text, font);
    // an id like __proto__ is an own key here, as the intent's ids are data (defineProperty: no prototype is touched)
    Object.defineProperty(measured, id, {value: [Math.max(1, b[2] - b[0]), Math.max(1, b[3] - b[1])], enumerable: true, writable: true, configurable: true});
    ink.set(id, Object.freeze({font, offset: Object.freeze([b[0], b[1]])}));
  }
  return {measured, ink};
}
