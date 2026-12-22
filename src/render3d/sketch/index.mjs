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
import {rasterOf, sketchbook} from './raster.mjs';

const require = createRequire(import.meta.url), {createCanvas} = require('@napi-rs/canvas'), {version: CANVAS} = require('@napi-rs/canvas/package.json');
const VERSION = 2;

export {sketchbook};

/** One frame painted over [0, 0, w, h] of a canvas's context. `book` is what is kept from one frame to the next. */
export function paintSketch(ctx, scene, frame, [w, h], book = sketchbook()) {
  const canvas = createCanvas(w, h), on = canvas.getContext('2d'), image = on.createImageData(w, h);
  image.data.set(rasterOf(facesOf(scene, frame, [w, h], book.sides), scene, lensOf(frame, [w, h]), [w, h], book));
  on.putImageData(image, 0, 0);
  ctx.globalAlpha = 1; ctx.drawImage(canvas, 0, 0, w, h);
}

export function sketchRenderer() {
  return Object.freeze({
    name: 'sketch',
    find: async () => ({found: true, version: String(VERSION), fingerprint: `sketch-${VERSION}-canvas-${CANVAS}-${process.platform}`}),
    async draw({scene, frames, dir, size, signal, landed}) {
      const canvas = createCanvas(...size), ctx = canvas.getContext('2d'), book = sketchbook();
      for (const frame of frames) {
        if (signal?.aborted) return {trouble: 'the sketch was stopped'};
        const file = path.join(dir, `${frame.key}.png`);
        paintSketch(ctx, scene, frame, size, book);
        writeOutput(file, canvas.toBuffer('image/png'));
        landed(frame.key, file);
        await breath();   // whoever waits (a signal, a progress line) has its turn between frames
      }
      return {trouble: null};
    },
  });
}
