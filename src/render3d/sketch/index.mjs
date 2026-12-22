/**
 * A sketch as what draws a 3D scene (port.mjs): flat faces, no shadows, no blur, in this process and with nothing to
 * install. It shows who stands where, what the camera sees and when things move, so a scene is judged before Blender
 * draws a frame of it, and a build machine can draw one at all.
 */
import {createRequire} from 'node:module';
import path from 'node:path';
import {setImmediate as breath} from 'node:timers/promises';
import {writeOutput} from '../../files.mjs';
import {facesOf} from './faces.mjs';

const require = createRequire(import.meta.url), {createCanvas} = require('@napi-rs/canvas'), {version: CANVAS} = require('@napi-rs/canvas/package.json');
const VERSION = 1, EM = 100, FONTS = {plain: 'Helvetica, Arial, sans-serif', mono: 'Menlo, Consolas, monospace'};
const parts = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** A face's colour: the paint as lit, and toward its own brightest as it glows. */
export function colourOf(paint, light, glow) {
  const g = Math.min(1, glow), own = parts(paint.colour);
  return `rgb(${own.map(v => Math.round(Math.min(255, v * light * (1 - g) + (v + (255 - v) * 0.35) * g))).join(', ')})`;
}

/** One frame painted on a canvas's context. */
export function paintSketch(ctx, scene, frame, [w, h], sides) {
  ctx.globalAlpha = 1; ctx.fillStyle = scene.sky; ctx.fillRect(0, 0, w, h);
  for (const f of facesOf(scene, frame, [w, h], sides)) {
    ctx.globalAlpha = Math.min(1, f.show); ctx.fillStyle = colourOf(f.paint, f.light, f.glow);
    if (f.text === undefined) {
      ctx.beginPath(); f.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
      // the seam between two sides of one thing, closed
      ctx.lineWidth = 0.7; ctx.strokeStyle = ctx.fillStyle; ctx.stroke();
      continue;
    }
    ctx.save(); ctx.transform(f.across[0] / EM, f.across[1] / EM, f.down[0] / EM, f.down[1] / EM, f.at[0], f.at[1]);
    ctx.font = `${EM}px ${FONTS[f.font]}`; ctx.textAlign = f.align === 'middle' ? 'center' : f.align; ctx.textBaseline = 'middle'; ctx.fillText(f.text, 0, 0); ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export function sketchRenderer() {
  return Object.freeze({
    name: 'sketch',
    find: async () => ({found: true, version: String(VERSION), fingerprint: `sketch-${VERSION}-canvas-${CANVAS}-${process.platform}`}),
    async draw({scene, frames, dir, size, signal, landed}) {
      const canvas = createCanvas(...size), ctx = canvas.getContext('2d'), sides = new Map();
      for (const frame of frames) {
        if (signal?.aborted) return {trouble: 'the sketch was stopped'};
        const file = path.join(dir, `${frame.key}.png`);
        paintSketch(ctx, scene, frame, size, sides);
        writeOutput(file, canvas.toBuffer('image/png'));
        landed(frame.key, file);
        await breath();   // whoever waits (a signal, a progress line) has its turn between frames
      }
      return {trouble: null};
    },
  });
}
