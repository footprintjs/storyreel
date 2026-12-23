#!/usr/bin/env node
/**
 * An animal in 3D, from words to a video: a fox waves, walks across on its own legs, hops and looks at us, with its tail, its
 * ears and its scarf coming late as they would. Nobody drew any of that: the fox is shapes (fox3d-model.mjs), the scene is
 * what it does, and the rest is worked out.
 *   node examples/fox3d.mjs [folder]             → folder/fox3d.mp4, sketched: where it is and how it moves, with no fur
 *   node examples/fox3d.mjs [folder] --blender   → with its fur, light and shadow (Blender 4.2 or newer), a few seconds a frame
 */
import path from 'node:path';
import {blenderRenderer, renderScene3d, sketchRenderer} from 'footprint-storyreel/render3d';
import {fox} from './fox3d-model.mjs';
import {videoOf} from './video-of.mjs';

const args = process.argv.slice(2), blender = args.includes('--blender'), out = path.resolve(args.find(a => !a.startsWith('--')) ?? 'out');
const ground = {paints: {snow: {colour: '#dfe9f2', rough: 0.9, soft: 0.2}}, parts: [{turned: [[0, 0], [6, 0], [6.4, -0.1], [6.4, -0.3], [0, -0.3]], paint: 'snow', sides: 96}]};

const scene = {
  seconds: 7, frame: [1280, 720], models: {fox, ground},
  cast: [{name: 'pip', model: 'fox', height: 1, at: [-0.5, 0, 0]}], props: [{name: 'ground', model: 'ground'}],
  acts: [
    {who: 'pip', at: 0.2, look: 'camera'}, {who: 'pip', at: 0.5, gesture: 'wave'}, {who: 'pip', at: 0.5, mood: 'happy'},
    {who: 'pip', at: 2.1, to: [0.55, 0, 0.1], by: 'walk'}, {who: 'pip', at: 4.9, to: [0.4, 0, 0.2], by: 'hop'}, {who: 'pip', at: 5.6, look: 'camera'},
  ],
  shots: [{at: 0, on: 'pip', from: {azimuth: -12, elevation: 7}, size: 0.6, focus: 'pip.face', blur: 0.35, follow: true}],
  look: {sky: '#a9cbe0', bright: 0.25, wind: [1.3, 0, 0.4], lights: [
    {kind: 'panel', at: [-2.4, 3, 2.8], to: [0, 0.5, 0], size: 1.6, power: 230, colour: '#fff1e0'}, {kind: 'panel', at: [3, 1.7, 2.4], to: [0, 0.5, 0], size: 2, power: 90, colour: '#dcebff'}, {kind: 'panel', at: [0.8, 2.6, -2.6], to: [0, 0.6, 0], size: 1.4, power: 170, colour: '#fff6ea'}]},
};

const {frames, fps, drawn, kept, findings} = await renderScene3d(scene, {out, renderer: blender ? blenderRenderer() : sketchRenderer(), quality: 'good'});
for (const f of findings) console.log(`${f.level} at ${f.at.toFixed(1)}s: ${f.message}`);
console.log(`${videoOf(frames, {fps, out, name: 'fox3d'})}: ${frames.length} frames, ${drawn} drawn now, ${kept} there already`);
