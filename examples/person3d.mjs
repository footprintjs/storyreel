#!/usr/bin/env node
/**
 * Someone who feels, from words to a video: Ana waits by a table, a message comes, she hopes, reads it as bad news, and makes up her mind. Nobody drew any of that: she is a
 * person by name (footprint-story/kits3d), what is on the table is put there in words, and the scene (person3d-scene.mjs) says what happens and when.
 *   node examples/person3d.mjs [folder]             → folder/person3d.mp4, sketched: who stands where, and when things change
 *   node examples/person3d.mjs [folder] --blender   → with light and shadow (Blender 4.2 or newer), a few seconds a frame: judge the face here
 *   npx storyreel check3d examples/person3d-scene.mjs → out/person3d-scene.check.png: is everything where it should be, before the film is drawn
 */
import path from 'node:path';
import {blenderRenderer, renderScene3d, sketchRenderer} from 'footprint-storyreel/render3d';
import {scene} from './person3d-scene.mjs';
import {videoOf} from './video-of.mjs';

const args = process.argv.slice(2), blender = args.includes('--blender'), out = path.resolve(args.find(a => !a.startsWith('--')) ?? 'out');

const {frames, fps, drawn, kept, findings} = await renderScene3d(scene, {out, renderer: blender ? blenderRenderer() : sketchRenderer(), quality: 'good'});
for (const f of findings) console.log(`${f.level} at ${f.at.toFixed(1)}s: ${f.message}`);
console.log(`${videoOf(frames, {fps, out, name: 'person3d'})}: ${frames.length} frames, ${drawn} drawn now, ${kept} there already`);
