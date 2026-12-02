/**
 * Where one draw call paints, in the pixels of the canvas it draws on: a region (a native Path2D in device pixels) from
 * the call's own geometry, the current transform, the stroke's width, joins and caps, the text's ink, the clip, a shadow
 * and a blur filter — the box the drawn record keeps is that region's tight bounds.
 *
 * WHY Skia's own geometry: the canvas paints with Skia, and @napi-rs/canvas hands its path maths out (Path2D.stroke for a
 * stroke's outline, op for a clip, computeTightBounds for a curve's true extremes). A box worked out here by hand would be
 * a second, drifting copy of the painter; this one is the painter's, so the proof (test/drawn-proof.test.mjs) holds it to
 * the painted pixels within 1 px.
 */
import {Path2D, PathOp, StrokeCap, StrokeJoin, FillType} from '@napi-rs/canvas';
import {invert, apply} from './pathlog.mjs';

const CAPS = {butt: StrokeCap.Butt, round: StrokeCap.Round, square: StrokeCap.Square};
const JOINS = {miter: StrokeJoin.Miter, round: StrokeJoin.Round, bevel: StrokeJoin.Bevel};

/** A region's box [x0, y0, x1, y1], or null when it paints nothing (an empty path, a clip that leaves nothing). */
export function boundsOf(region) {
  if (!region) return null;
  const b = region.computeTightBounds();
  if (!b.every(Number.isFinite)) return null;
  if (b[0] === 0 && b[1] === 0 && b[2] === 0 && b[3] === 0 && region.toSVGString() === '') return null;
  return [b[0], b[1], b[2], b[3]];
}

/** A copy of a native path (Path2D's own operations change the path they are called on). */
export const copy = p => new Path2D(p);

/** A fill's region: the path, with its fill rule. */
export function fillRegion(path, rule) {
  const p = copy(path);
  p.setFillType(rule === 'evenodd' ? FillType.EvenOdd : FillType.Winding);
  return p;
}

/**
 * A stroke's region: the device path taken back into the coordinates the stroke is drawn in (the current transform's
 * inverse), outlined by Skia with the context's width, cap, join, miter limit and a simple dash, then taken through the
 * transform again — so a stroke under a non-uniform scale is as wide as the canvas draws it in each direction.
 */
export function strokeRegion(path, s, T) {
  const inv = invert(T);
  if (!inv) return null;
  let p = copy(path).transform(inv);
  const dash = simpleDash(s.dash);
  if (dash) p = p.dash(dash[0], dash[1], s.dashOffset);
  p = p.stroke({width: s.lineWidth, cap: CAPS[s.lineCap] ?? StrokeCap.Butt, join: JOINS[s.lineJoin] ?? StrokeJoin.Miter, miterLimit: s.miterLimit});
  return p.transform(T);
}
/**
 * A dash Skia's Path2D.dash can follow: one on and one off length (a list [a, b], or the same pair repeated). A longer
 * pattern is outlined undashed: a box that can only be larger than the dashes, never smaller.
 */
function simpleDash(list) {
  if (!list?.length) return null;
  const even = list.length % 2 ? [...list, ...list] : list;
  for (let i = 2; i < even.length; i += 2) if (even[i] !== even[0] || even[i + 1] !== even[1]) return null;
  return even[0] > 0 && even[1] >= 0 ? [even[0], even[1]] : null;
}

/** A box [x0, y0, x1, y1] in the coordinates a call is given in, as the quad the transform makes of it. */
export function quadRegion(T, [x0, y0, x1, y1]) {
  const p = new Path2D(), pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => apply(T, x, y));
  p.moveTo(...pts[0]); for (const q of pts.slice(1)) p.lineTo(...q); p.closePath();
  return p;
}
/** A device box as a region. */
export const boxRegion = box => quadRegion({a: 1, b: 0, c: 0, d: 1, e: 0, f: 0}, box);

/**
 * A line of text's ink, in the coordinates it is drawn in: the measured ink box about its anchor (the alignment and the
 * baseline already in measureText's numbers), squeezed to `maxWidth` about the anchor as the canvas squeezes it, and — for
 * strokeText — grown by half the line width on every side, times the miter limit's reach when the join is a miter (the
 * glyphs' sharp corners can push a miter out that far). Null for a line with no ink.
 */
export function textBox(ctx, text, x, y, maxWidth, stroked, s) {
  const m = ctx.measureText(text);
  let left = m.actualBoundingBoxLeft ?? 0, right = m.actualBoundingBoxRight ?? m.width;
  const up = m.actualBoundingBoxAscent ?? 0, down = m.actualBoundingBoxDescent ?? 0;
  if (Number.isFinite(maxWidth) && maxWidth >= 0 && m.width > maxWidth) { const k = m.width > 0 ? maxWidth / m.width : 0; left *= k; right *= k; }
  if (!(left + right > 0) || !(up + down > 0)) return null;
  const grow = stroked ? (s.lineWidth / 2) * (s.lineJoin === 'miter' ? Math.max(1, s.miterLimit) : 1) : 0;
  return [x - left - grow, y - up - grow, x + right + grow, y + down + grow];
}

/** A region kept to the clip (both in device pixels): what the canvas lets the call paint. */
export function clipped(region, clip) {
  if (!region || !clip) return region;
  return copy(region).op(clip, PathOp.Intersect);
}

/**
 * How far a blur of standard deviation `sigma` reaches past its shape, in pixels: three deviations, the reach of Skia's
 * Gaussian kernel (it stops there), rounded up to a whole pixel.
 */
export const blurReach = sigma => (sigma > 0 ? Math.ceil(3 * sigma) : 0);
/** A shadow's blur reach: the canvas's shadowBlur is twice the deviation (the HTML canvas rule Skia follows). */
export const shadowReach = shadowBlur => blurReach(shadowBlur / 2);

/** A box grown by `r` px on every side and moved by (dx, dy). */
export const grown = ([x0, y0, x1, y1], r, dx = 0, dy = 0) => [x0 - r + dx, y0 - r + dy, x1 + r + dx, y1 + r + dy];
/** The box covering two boxes (either may be null). */
export const union = (a, b) => (!a ? b : !b ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);

/**
 * A filter as the record reads it: 'none' changes nothing; a lone blur(Npx) grows what it draws by its reach; anything
 * else is a pixel trick the record cannot follow — `{opaque: words}`.
 */
export function readFilter(filter) {
  const f = String(filter ?? 'none').trim();
  if (f === '' || f === 'none') return {reach: 0};
  const m = /^blur\(\s*(\d+(?:\.\d+)?)px\s*\)$/.exec(f);
  if (m) return {reach: blurReach(Number(m[1]))};
  return {opaque: `drawn through the filter ${JSON.stringify(f.length > 40 ? `${f.slice(0, 40)}…` : f)}: the record keeps where it drew, not what it shows`};
}
