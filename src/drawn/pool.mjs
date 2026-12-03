/**
 * The few native paths the recorder works in, made once and reused: a scratch path is emptied (an intersection with an
 * empty path) and handed out again, round a ring of RING paths.
 *
 *   const p = scratchPath();   // empty, nonzero fill: use it now — RING later acquisitions hand it out again
 *
 * WHY: @napi-rs/canvas never gives a Path2D's native memory back, not even after a collection — a new path for every
 * region, copy, clip and stroke cost 78 KB a recorded frame and grew a 30-minute film's check past 2 GB. Reused paths
 * keep that flat (test/drawn-memory.test.mjs). A box that needs no native path (a rectangle, a quad, a fill with no clip,
 * stroke or shadow) never takes one.
 */
import {Path2D, PathOp, FillType} from '@napi-rs/canvas';

/** How many scratch paths circulate: more than any one call's work takes at once (a region, its clip, a shadow). */
export const RING = 32;
const EMPTY = new Path2D(), ring = Array.from({length: RING}, () => new Path2D());
let next = 0;

/** An empty scratch path with the nonzero rule; valid until RING more are taken. */
export function scratchPath() {
  const p = ring[next];
  next = (next + 1) % RING;
  p.op(EMPTY, PathOp.Intersect);
  p.setFillType(FillType.Winding);
  return p;
}
