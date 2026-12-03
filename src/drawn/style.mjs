/**
 * What a style is to the drawn record: how opaque it paints (the alpha the record multiplies in) and what it is (the
 * words its digest takes) — read from the painter itself, not parsed.
 *
 *   const styles = styleReader(originals);
 *   styles.of('hsla(120, 50%, 50%, 0.25)') → {alpha: 0.251, said: 'rgba(64,191,64,0.251)'}
 *
 * WHY ask the painter: a CSS colour can be written two hundred ways (names, hsl, #rgba, percentages, `transparent`); a
 * parser here would be a second, partial copy of the canvas's. A colour is painted once on a 1 × 1 canvas and its pixel
 * read back — the very colour the canvas paints — and kept (at most MOST of them). A gradient's stops are watched while a
 * frame is recorded (so its alpha is its most opaque stop); a gradient or pattern made before the record began is taken
 * as opaque, named by its identity: a box can then only be more opaque than drawn, never less.
 */
import {createCanvas} from '@napi-rs/canvas';

/** The most colours kept read (each a few bytes): past it the oldest is forgotten. */
const MOST = 4096;
let ids = 0;
/** One identity per object for a frame's lifetime and after (a cached image, gradient or Path2D keeps its name). */
const named = new WeakMap();
export const idOf = o => { if (!named.has(o)) named.set(o, ++ids); return named.get(o); };

/**
 * A reader of styles that draws with `originals` — the context's own methods, not the recorder's wrappers — so reading a
 * colour is never itself recorded. `stops` maps a gradient to the stops it was given while the frame was recorded.
 */
// One probe and one table of colours read for the whole process: every frame of a film asks the same few colours, and each
// reading is a pixel read the canvas library frees only when the event loop turns (test/drawn-memory.test.mjs).
let probe = null;
const kept = new Map();
export function styleReader(originals, stops) {
  const ctx = (probe ??= createCanvas(1, 1)).getContext('2d');
  const colour = s => {
    if (kept.has(s)) return kept.get(s);
    originals.clearRect.call(ctx, 0, 0, 1, 1);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000'; ctx.fillStyle = s;
    originals.fillRect.call(ctx, 0, 0, 1, 1);
    const [r, g, b, a] = originals.getImageData.call(ctx, 0, 0, 1, 1).data, alpha = +(a / 255).toFixed(3);
    const out = Object.freeze({alpha, said: `rgba(${r},${g},${b},${alpha})`});
    if (kept.size >= MOST) kept.delete(kept.keys().next().value);
    kept.set(s, out);
    return out;
  };
  return {
    /** A fill or stroke style: {alpha, said}. */
    of(style) {
      if (typeof style === 'string') return colour(style);
      const given = style && stops.get(style);
      if (given) {
        const read = given.map(([at, c]) => [at, colour(c)]);
        return {alpha: read.length ? Math.max(...read.map(([, c]) => c.alpha)) : 0, said: `gradient(${read.map(([at, c]) => `${+at.toFixed(4)} ${c.said}`).join(', ')})`};
      }
      return {alpha: 1, said: `${style?.constructor?.name ?? 'style'}#${style && typeof style === 'object' ? idOf(style) : String(style)}`};
    },
    colour,
  };
}
