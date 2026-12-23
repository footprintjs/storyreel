#!/usr/bin/env node
/**
 * An animal in 3D, from words to a video: a fox waves, walks across on its own legs, hops and looks at us, with its tail, its
 * ears and its scarf coming late as they would. Nobody drew any of that: the fox is shapes (fox3d-model.mjs), the scene is
 * what it does (fox3d-scene.mjs), and the rest is worked out.
 *   node examples/fox3d.mjs [folder]             → folder/fox3d.mp4, sketched: where it is and how it moves, with no fur
 *   node examples/fox3d.mjs [folder] --blender   → with its fur, light and shadow (Blender 4.2 or newer), a few seconds a frame
 *   npx storyreel check3d examples/fox3d-scene.mjs → out/fox3d-scene.check.png: is everything where it should be, before the film is drawn
 */
import path from 'node:path';
import {blenderRenderer, renderScene3d, sketchRenderer} from 'footprint-storyreel/render3d';
import {scene} from './fox3d-scene.mjs';
import {videoOf} from './video-of.mjs';

const args = process.argv.slice(2), blender = args.includes('--blender'), out = path.resolve(args.find(a => !a.startsWith('--')) ?? 'out');

const {frames, fps, drawn, kept, findings} = await renderScene3d(scene, {out, renderer: blender ? blenderRenderer() : sketchRenderer(), quality: 'good'});
for (const f of findings) console.log(`${f.level} at ${f.at.toFixed(1)}s: ${f.message}`);
console.log(`${videoOf(frames, {fps, out, name: 'fox3d'})}: ${frames.length} frames, ${drawn} drawn now, ${kept} there already`);
