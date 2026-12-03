/**
 * Where one draw call paints, in the pixels of the canvas it draws on: a geometry {box, path()} from the call's own
 * numbers, the current transform, the stroke's width, joins and caps — kept to the clip, grown by a shadow or a filter
 * where those apply. The box the drawn record keeps is that geometry's tight bounds.
 *
 *   geometry.box     its tight box in device px, or null (it paints nothing)
 *   geometry.path()  the same region as a native path, made only when a clip or a shadow needs one (a pooled path:
 *                    pool.mjs — use it at once)
 *
 * WHY Skia's own geometry: the canvas paints with Skia, and @napi-rs/canvas hands its path maths out (Path2D.stroke for a
 * stroke's outline, op for a clip, computeTightBounds). A box worked out here by hand would be a second, drifting copy of
 * the painter, except where the maths is exact and simple — a quad's corners, a fill's lines and Bézier extremes — and
 * there no native path is made at all (test/drawn-memory.test.mjs). The proof (test/drawn-proof.test.mjs) holds every box
 * to the painted pixels within 1 px, and never smaller.
 */
import {PathOp, StrokeCap, StrokeJoin, FillType} from '@napi-rs/canvas';
import {invert, apply, commandBounds, writeCommands} from './pathlog.mjs';
import {scratchPath} from './pool.mjs';

const CAPS = {butt: StrokeCap.Butt, round: StrokeCap.Round, square: StrokeCap.Square};
const JOINS = {miter: StrokeJoin.Miter, round: StrokeJoin.Round, bevel: StrokeJoin.Bevel};
const ruleOf = rule => (rule === 'evenodd' ? FillType.EvenOdd : FillType.Winding);

/** A native path's box [x0, y0, x1, y1], or null when it paints nothing (empty, or a clip that leaves nothing). */
export function boundsOf(path) {
  if (!path) return null;
  const b = path.computeTightBounds();
  if (!b.every(Number.isFinite)) return null;
  if (b[0] === 0 && b[1] === 0 && b[2] === 0 && b[3] === 0 && path.toSVGString() === '') return null;
  return [b[0], b[1], b[2], b[3]];
}

/** A fill of device-space commands: its box by exact maths, its path only when asked. */
export function fillGeometry(cmds, rule) {
  return {box: commandBounds(cmds), path: () => { const p = writeCommands(cmds, scratchPath()); p.setFillType(ruleOf(rule)); return p; }};
}
/** A fill of a Path2D the record did not watch being built: Skia's copy of it under M (its box from Skia). */
export function nativeGeometry(userPath, M, rule) {
  const make = () => { const p = scratchPath(); p.addPath(userPath, M); p.setFillType(ruleOf(rule)); return p; };
  return {box: boundsOf(make()), path: make};
}

/**
 * A stroke's geometry: the device path taken back into the coordinates the stroke is drawn in (the current transform's
 * inverse), outlined by Skia with the context's width, cap, join, miter limit and a simple dash, then taken through the
 * transform again — so a stroke under a non-uniform scale is as wide as the canvas draws it in each direction. `write(p)`
 * writes the device path into p (a log's commands, or Skia's copy of a Path2D).
 */
export function strokeGeometry(write, s, T) {
  const inv = invert(T);
  if (!inv) return {box: null, path: () => null};
  const make = () => {
    const p = write(scratchPath());
    p.transform(inv);
    const dash = simpleDash(s.dash);
    let q = dash ? p.dash(dash[0], dash[1], s.dashOffset) : p;
    q = q.stroke({width: s.lineWidth, cap: CAPS[s.lineCap] ?? StrokeCap.Butt, join: JOINS[s.lineJoin] ?? StrokeJoin.Miter, miterLimit: s.miterLimit});
    return q.transform(T);
  };
  return {box: boundsOf(make()), path: make};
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

/** A box [x0, y0, x1, y1] in the coordinates a call is given in, as the quad the transform makes of it (no native path for its box). */
export function quadGeometry(T, [x0, y0, x1, y1]) {
  const pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => apply(T, x, y));
  return {box: [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))],
    path: () => { const p = scratchPath(); p.moveTo(...pts[0]); for (const q of pts.slice(1)) p.lineTo(...q); p.closePath(); return p; }};
}
/** A device box as a geometry. */
export const boxGeometry = box => quadGeometry({a: 1, b: 0, c: 0, d: 1, e: 0, f: 0}, box);

/**
 * The clip in force: a list of the regions clipped to, each {cmds, rule} (device commands, kept as data) or {native, M,
 * rule} (a Path2D the record did not watch), intersected into one pooled path when a box is asked of it.
 */
function clipPath(clip) {
  let acc = null;
  for (const c of clip) {
    const p = c.cmds ? writeCommands(c.cmds, scratchPath()) : (() => { const q = scratchPath(); q.addPath(c.native, c.M); return q; })();
    p.setFillType(ruleOf(c.rule));
    if (acc) acc.op(p, PathOp.Intersect); else acc = p;
  }
  return acc;
}
/** A geometry's box kept to the clip: what the canvas lets the call paint (null: nothing). */
export function clippedBox(geometry, clip) {
  if (!geometry?.box) return null;
  if (!clip?.length) return geometry.box;
  const region = geometry.path(), within = clipPath(clip);
  if (!region || !within) return within ? null : geometry.box;
  region.op(within, PathOp.Intersect);
  return boundsOf(region);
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

const COLOUR_ONLY = new Set(['brightness', 'contrast', 'grayscale', 'hue-rotate', 'invert', 'opacity', 'saturate', 'sepia']);
const px = v => { const m = /^(-?\d+(?:\.\d+)?)(px)?$/.exec(v); return m && (m[2] || Number(m[1]) === 0) ? Number(m[1]) : null; };
/**
 * A filter as the record reads it: {grow(box) → box, opaque?: words}. 'none' changes nothing. `blur(Npx)` grows a box
 * by its reach (3 deviations, an upper bound: Skia's blur filter reaches about 2.4); `drop-shadow(x y [blur])` adds the
 * box moved by its offset and grown by its blur's reach; a colour filter (brightness, contrast …) keeps the box; a
 * filter whose reach cannot be read (`url(…)`, other units, an unknown function) grows the box to the whole canvas.
 * Anything but a lone blur is also `opaque` — the record keeps where it drew, not what it shows. A box is never smaller
 * than what the filter paints.
 */
export function readFilter(filter, canvasBox) {
  const f = String(filter ?? 'none').trim();
  if (f === '' || f === 'none') return {grow: b => b};
  const steps = [], fns = [...f.matchAll(/([a-z-]+)\(([^)]*)\)/g)];
  let unknown = fns.map(m => m[0]).join(' ').replace(/\s+/g, '') !== f.replace(/\s+/g, '');
  for (const [, name, args] of fns) {
    const parts = args.trim().split(/\s+/);
    if (name === 'blur') { const r = px(parts[0] ?? '0'); if (r === null) unknown = true; else steps.push(b => grown(b, blurReach(r))); }
    else if (name === 'drop-shadow') {
      const [x, y, blur] = parts.map(px);
      if (x === null || y === null || x === undefined || y === undefined) unknown = true;
      else steps.push(b => union(b, grown(b, blurReach(blur ?? 0), x, y)));
    } else if (!COLOUR_ONLY.has(name)) unknown = true;
  }
  const lone = fns.length === 1 && fns[0][1] === 'blur' && !unknown;
  const said = JSON.stringify(f.length > 40 ? `${f.slice(0, 40)}…` : f);
  const grow = unknown ? b => (b ? union(b, canvasBox) : b) : b => (b ? steps.reduce((acc, step) => step(acc), b) : b);
  return {grow, ...(lone ? {} : {opaque: `drawn through the filter ${said}: the record keeps where it drew, not what it shows${unknown ? ' (its reach cannot be read: the box is the whole canvas)' : ''}`})};
}
