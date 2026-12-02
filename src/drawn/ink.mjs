/**
 * What only the painter can say, measured by the painter: a line of text's ink and a blurred shadow's reach — each
 * painted alone, under the very transform and at the very fraction of a pixel it is painted at, on a scratch canvas of
 * its own, and read back. Never the frame's pixels: the frame is never read.
 *
 *   textInk(ctx, 'AVM', x, y, {maxWidth, stroke, M}, originals)  → [x0, y0, x1, y1] in device px (kept: at most MOST)
 *   shadowInk(path, box, shade, originals)                       → the box the shape and its shadow paint, in device px
 *
 * WHY measure: the canvas hands out no glyph outlines, and its measureText box is the font's (a slanted serif line reads
 * 1.5 px wider than its ink; a mitre at a glyph's sharp corner reaches past half the line width by what only the outline
 * knows; a turned line's box is not its ink's). A blurred shadow fades below one level of alpha at a distance that
 * depends on the shape's mass (a 25 px blur reaches 37 px past a square's edge and 29 px past a circle's). So these two
 * are read off pixels, each alone; every other box is geometry (extent.mjs). The scratch is moved by whole pixels only,
 * so its pixels are the frame's own; what would need more than MOST_AREA px (or a side past MOST_SIDE) is given its bound instead (the font's box
 * with room, or the blur's reach: larger than drawn, never smaller).
 */
import {createCanvas} from '@napi-rs/canvas';
import {shadowReach} from './extent.mjs';
import {apply} from './pathlog.mjs';

/** The most lines kept measured; the most pixels and the longest side a scratch canvas may have. */
export const MOST = 2048, MOST_AREA = 4_000_000, MOST_SIDE = 4096;
const kept = new Map();
const FONT_KEYS = ['font', 'textAlign', 'textBaseline', 'direction', 'letterSpacing', 'wordSpacing', 'fontKerning', 'fontStretch', 'fontVariantCaps'];
/** Whether a request of w × h px may be measured at all: each side and the area under the caps. */
export const fits = (w, h) => w > 0 && h > 0 && w <= MOST_SIDE && h <= MOST_SIDE && w * h <= MOST_AREA;
/**
 * The size of the scratch canvas to hold a w × h request, given the one kept ([width, height], or null): the kept one
 * when it is large enough; else the two grown together — only when the canvas that would ACTUALLY be allocated (the
 * wider width times the taller height) is itself under the caps; else a fresh w × h. WHY: a wide request then a tall
 * one grown side by side would allocate wide × tall, far past the area each request was held to.
 */
export function scratchSize(have, w, h) {
  if (have && have[0] >= w && have[1] >= h) return have;
  const grown = [Math.max(w, have?.[0] ?? 0), Math.max(h, have?.[1] ?? 0)];
  return fits(...grown) ? grown : [w, h];
}
let scratch = null;
/** The pixels of the scratch canvas kept now (0 when none): what this module holds, for its test. */
export const scratchArea = () => (scratch ? scratch.width * scratch.height : 0);
/** A cleared scratch context at least w × h (a request that fits), at identity. */
function scratchOf(originals, w, h) {
  const [W, H] = scratchSize(scratch && [scratch.width, scratch.height], w, h);
  if (!scratch || scratch.width !== W || scratch.height !== H) scratch = createCanvas(W, H);
  const x = scratch.getContext('2d');
  x.reset();
  return x;
}

/** The box of every pixel with any alpha in the scratch's top-left w × h, or null. */
function inked(originals, x, w, h) {
  const d = originals.getImageData.call(x, 0, 0, w, h).data;
  let i0 = w, j0 = h, i1 = -1, j1 = -1;
  for (let j = 0; j < h; j++) {
    const row = j * w * 4;
    for (let i = 0; i < w; i++) if (d[row + i * 4 + 3]) { if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; }
  }
  return i1 < 0 ? null : [i0, j0, i1 + 1, j1 + 1];
}
const boundsOfPoints = pts => [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];

/**
 * A line's ink in device px: drawn at (x, y) under M (the context's transform), with the context's font and alignment
 * (read from `ctx`; nothing is drawn on it), filled, or stroked with `stroke` {lineWidth, lineJoin, miterLimit}.
 * `originals` are the context's own methods, so this drawing is never recorded. Null for a line with no ink.
 */
export function textInk(ctx, text, x, y, {maxWidth, stroke = null, M}, originals) {
  const fonts = FONT_KEYS.map(n => ctx[n]);
  const [ax, ay] = apply(M, x, y), fx = Math.floor(ax), fy = Math.floor(ay);
  const key = JSON.stringify([text, maxWidth ?? null, stroke && [stroke.lineWidth, stroke.lineJoin, stroke.miterLimit], [M.a, M.b, M.c, M.d], +(ax - fx).toFixed(3), +(ay - fy).toFixed(3), ...fonts]);
  const hit = kept.get(key);
  if (hit !== undefined) return hit && [hit[0] + fx, hit[1] + fy, hit[2] + fx, hit[3] + fy];
  const m = ctx.measureText(text), up = m.actualBoundingBoxAscent ?? 0, down = m.actualBoundingBoxDescent ?? 0;
  const left = m.actualBoundingBoxLeft ?? 0, right = m.actualBoundingBoxRight ?? m.width;
  let out;
  if (!(right + left > 0 && up + down > 0)) out = null;
  else {
    // room past the font's box: a slant, and a stroke's reach (half its width; a mitre's, times its limit)
    const room = 2 + 0.3 * (up + down) + (stroke ? stroke.lineWidth / 2 * (stroke.lineJoin === 'miter' ? Math.max(1, stroke.miterLimit) : 1) : 0);
    const quad = [[-left - room, -up - room], [right + room, -up - room], [right + room, down + room], [-left - room, down + room]].map(([u, v]) => apply(M, x + u, y + v));
    const [X0, Y0, X1, Y1] = boundsOfPoints(quad), ox = Math.floor(X0), oy = Math.floor(Y0), w = Math.ceil(X1) - ox, h = Math.ceil(Y1) - oy;
    if (!fits(w, h)) out = [X0, Y0, X1, Y1];   // too large to measure: the font's box with room, never smaller than the ink
    else {
      const s = scratchOf(originals, w, h);
      FONT_KEYS.forEach((n, i) => { try { s[n] = fonts[i]; } catch { /* a field this canvas lacks */ } });
      s.setTransform(M.a, M.b, M.c, M.d, M.e - ox, M.f - oy);
      const args = [text, x, y, ...(maxWidth === undefined ? [] : [maxWidth])];
      if (stroke) { Object.assign(s, {lineWidth: stroke.lineWidth, lineJoin: stroke.lineJoin, miterLimit: stroke.miterLimit, strokeStyle: '#000'}); originals.strokeText.call(s, ...args); }
      else { s.fillStyle = '#000'; originals.fillText.call(s, ...args); }
      const b = inked(originals, s, w, h);
      out = b && [b[0] + ox, b[1] + oy, b[2] + ox, b[3] + oy];
    }
  }
  if (kept.size >= MOST) kept.delete(kept.keys().next().value);
  kept.set(key, out && [out[0] - fx, out[1] - fy, out[2] - fx, out[3] - fy]);
  return out;
}

/**
 * A shape and its shadow, painted alone: `path` the shape's region in device px, `box` its bounds, `shade` {colour,
 * blur, dx, dy, alpha} (the context's shadow and the call's alpha). Null when neither paints a pixel.
 */
export function shadowInk(path, box, shade, originals) {
  const reach = shadowReach(shade.blur) + 2;
  const all = [Math.min(box[0], box[0] + shade.dx) - reach, Math.min(box[1], box[1] + shade.dy) - reach, Math.max(box[2], box[2] + shade.dx) + reach, Math.max(box[3], box[3] + shade.dy) + reach];
  const ox = Math.floor(all[0]), oy = Math.floor(all[1]), w = Math.ceil(all[2]) - ox, h = Math.ceil(all[3]) - oy;
  if (!fits(w, h)) return [all[0] + 2, all[1] + 2, all[2] - 2, all[3] - 2];   // too large to measure: the blur's reach, never smaller
  const s = scratchOf(originals, w, h);
  Object.assign(s, {shadowColor: shade.colour, shadowBlur: shade.blur, shadowOffsetX: shade.dx, shadowOffsetY: shade.dy, globalAlpha: shade.alpha, fillStyle: '#000'});
  s.translate(-ox, -oy);
  originals.fill.call(s, path);
  const b = inked(originals, s, w, h);
  return b && [b[0] + ox, b[1] + oy, b[2] + ox, b[3] + oy];
}
