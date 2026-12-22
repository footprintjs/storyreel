/**
 * A sketch as what draws a 3D scene (port.mjs): flat faces, no shadows, no blur, in this process and with nothing to
 * install. It shows who stands where, what the camera sees and when things move, so a scene is judged before Blender
 * draws a frame of it, and a build machine can draw one at all.
 */
import {createRequire} from 'node:module';
import path from 'node:path';
import {setImmediate as breath} from 'node:timers/promises';
import {writeOutput} from '../../files.mjs';
import {facesOf, lensOf} from './faces.mjs';
import {fontOf, rasterOf, sketchbook} from './raster.mjs';

const require = createRequire(import.meta.url), {createCanvas} = require('@napi-rs/canvas'), {version: CANVAS} = require('@napi-rs/canvas/package.json');
const VERSION = 2, EM = 100;

export {sketchbook};

/** One frame on the book's own page, a canvas of that size: {canvas, words}, `words` the faces of the words seen on it. */
function sketched(scene, frame, [w, h], book) {
  if (book.page?.canvas.width !== w || book.page.canvas.height !== h) { const canvas = createCanvas(w, h), on = canvas.getContext('2d'); book.page = {canvas, on, image: on.createImageData(w, h)}; }
  const {canvas, on, image} = book.page, words = rasterOf(facesOf(scene, frame, [w, h], book.sides), scene, lensOf(frame, [w, h]), [w, h], book, image.data);
  on.putImageData(image, 0, 0);
  return {canvas, words};
}

/**
 * One frame painted over [0, 0, w, h] of a canvas's context, in as many pixels as that is there. `book` is what is kept
 * from one frame to the next.
 *
 * WHY its words are then written over it with nothing in the pen: they are dots of a picture by now, and a check reads a
 * frame by the words written on it (review.mjs · wordsAt).
 */
export function paintSketch(ctx, scene, frame, [w, h], book = sketchbook()) {
  const {a, b, c, d} = ctx.getTransform(), size = [w * Math.hypot(a, b), h * Math.hypot(c, d)].map(v => Math.max(1, Math.round(v))), {canvas, words} = sketched(scene, frame, size, book);
  ctx.save(); ctx.globalAlpha = 1; ctx.scale(w / size[0], h / size[1]); ctx.drawImage(canvas, 0, 0);
  ctx.fillStyle = 'rgba(0, 0, 0, 0)'; ctx.textBaseline = 'middle';
  for (const f of words) {
    ctx.save(); ctx.globalAlpha = Math.min(1, f.show); ctx.transform(f.across[0] / EM, f.across[1] / EM, f.down[0] / EM, f.down[1] / EM, f.at[0], f.at[1]);
    ctx.font = fontOf(f, EM); ctx.textAlign = f.align === 'middle' ? 'center' : f.align; ctx.fillText(f.text, 0, 0); ctx.restore();
  }
  ctx.restore();
}

export function sketchRenderer() {
  return Object.freeze({
    name: 'sketch',
    find: async () => ({found: true, version: String(VERSION), fingerprint: `sketch-${VERSION}-canvas-${CANVAS}-${process.platform}`}),
    async draw({scene, frames, dir, size, signal, landed}) {
      const book = sketchbook();
      for (const frame of frames) {
        if (signal?.aborted) return {trouble: 'the sketch was stopped'};
        const file = path.join(dir, `${frame.key}.png`);
        writeOutput(file, sketched(scene, frame, size, book).canvas.toBuffer('image/png'));
        landed(frame.key, file);
        await breath();   // whoever waits (a signal, a progress line) has its turn between frames
      }
      return {trouble: null};
    },
  });
}
