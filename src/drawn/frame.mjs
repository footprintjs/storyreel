/**
 * One frame of the drawn record: a paint recorded (record.mjs) and handed back in exactly the shape
 * footprint-story/choreography · readDrawn reads.
 *
 *   drawnAt(film, t) → {t, view: {z, tx, ty}, marks: [{id, owner, role, box, alpha, kind, sig, note?}, …]}
 *
 * Boxes are frame pixels of the 1600 × 900 frame, the frame drawn exactly as the review reads it (review.mjs · wordsAt):
 * on a canvas of its own, reset before each frame. `view` is the camera a kit's world was laid on the frame under — the
 * stamp of its sheet, frame = world × z + [tx, ty]: the most opaque stamp when two worlds cross (a transition), and when
 * the camera turns, its zoom read as the square root of the stamp's area scale (the record's view has no turn). A frame
 * with no world on it is drawn under {z: 1, tx: 0, ty: 0}.
 *
 * Refused, in words, never cut short: a frame whose record failed, one drawing more marks than the record holds
 * (MOST_MARKS), one naming a piece twice with two owners or roles. WHY refuse: a record that silently dropped marks
 * would pass what it never saw.
 */
import {createCanvas} from '@napi-rs/canvas';
import {recordPaint} from './record.mjs';
import {MOST_MARKS} from './tape.mjs';

const readers = new Map();
/** The canvas a frame is recorded on: one per size (at most two kept), reset before each frame, as the review's. */
function readingCanvas(width, height) {
  const key = `${width}x${height}`;
  if (!readers.has(key)) { if (readers.size >= 2) readers.delete(readers.keys().next().value); readers.set(key, createCanvas(width, height)); }
  const canvas = readers.get(key);
  canvas.getContext('2d').reset();
  return canvas;
}

/** The view a frame's world was laid under: {z, tx, ty}. */
function viewOf(views) {
  if (!views.length) return {z: 1, tx: 0, ty: 0};
  const best = views.reduce((m, v) => (v.alpha >= m.alpha ? v : m));
  const {a, b, c, d, e, f} = best.M, z = Math.sqrt(Math.abs(a * d - b * c));
  return {z: z > 0 && z <= 1000 ? +z.toFixed(6) : 1, tx: +e.toFixed(3), ty: +f.toFixed(3)};
}

/** A paint recorded as one frame of the drawn record at `t` (any canvas: the proof records its own calls this way). */
let recording = false;
export function recordFrame(canvas, paint, t) {
  // a frame recorded from inside another's paint (a kit calling drawnAt in its draw) would reset the canvas the outer one
  // is recorded on and drop its marks: refused, in words
  if (recording) throw new Error(`drawnAt: the frame at ${t} s was asked for while another frame is being recorded (from inside a kit's draw?) — record frames one after another, never from inside a draw`);
  recording = true;
  let read;
  try { read = recordPaint(canvas, paint); } finally { recording = false; }
  const {tape, trouble} = read;
  if (trouble) throw new Error(`drawnAt: the frame at ${t} s could not be recorded — ${trouble}`);
  if (tape.overflow) throw new Error(`drawnAt: the frame at ${t} s draws ${MOST_MARKS + tape.overflow} marks, more than the ${MOST_MARKS} the drawn record holds — draw small pieces inside one owned(…) each group`);
  if (tape.conflicts.length) throw new Error(`drawnAt: the frame at ${t} s: ${tape.conflicts[0]}: name the two pieces apart, or draw both with one owner and role`);
  return {t, view: viewOf(tape.views), marks: tape.marks()};
}

/** One frame of a film's drawn record (see the module's header). */
export function drawnAt(film, t) {
  if (!film || typeof film.frame !== 'function' || !Number.isFinite(film.total)) throw new Error('drawnAt(film, t): film is a compiled film — its frame(ctx, t) draws it');
  if (!Number.isFinite(t) || t < 0 || t > film.total + 1e-9) throw new Error(`drawnAt(film, t): t is a moment of the film, 0 to ${film.total.toFixed(2)} s — not ${t}`);
  const canvas = readingCanvas(1600, 900), ctx = canvas.getContext('2d');
  return recordFrame(canvas, () => film.frame(ctx, t), t);
}
