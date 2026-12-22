#!/usr/bin/env node
/**
 * A 3D scene from words to a video: a robot finds a chest, and it opens. The robot and the chest are parts and dials
 * (footprint-story/model3d); the planner works out every pose and view; a renderer draws the frames that are not there yet.
 *   node examples/robot3d.mjs [folder]             → folder/robot3d.mp4, sketched: flat faces, nothing to install
 *   node examples/robot3d.mjs [folder] --blender   → the same scene with light, shadow and a lens (Blender 4.2 or newer)
 * Run it twice: the second time nothing is drawn. Change one line of the scene and only its frames are.
 */
import {spawnSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import path from 'node:path';
import {faceScreen, robotLimbs} from 'footprint-story/model3d';
import {blenderRenderer, renderScene3d, sketchRenderer} from 'footprint-storyreel/render3d';

const args = process.argv.slice(2), blender = args.includes('--blender'), out = path.resolve(args.find(a => !a.startsWith('--')) ?? 'out');

const paints = {shell: {colour: '#e8dcc6', metal: 0.2}, orange: {colour: '#e2733a'}, dark: {colour: '#1b2330'}, eyes: {colour: '#7fe0ff', glow: 3}};
const limbs = robotLimbs({
  arms: {at: [0.42, 1.12, 0], long: [0.3, 0.28], thick: [0.13, 0.11]}, legs: {at: [0.17, 0.5, 0], long: [0.24, 0.22], thick: [0.1, 0.12], foot: [0.2, 0.08, 0.04], size: [0.22, 0.13, 0.34]},
  paints: {shell: 'shell', trim: 'orange', joint: 'dark', inset: 'dark'}});
const robot = {paints, body: limbs.body, parts: [
  {box: [0.7, 0.62, 0.42], at: [0, 0.82, 0], round: 0.08, paint: 'shell'}, {box: [0.3, 0.12, 0.02], at: [0, 0.86, 0.215], round: 0.01, paint: 'orange'},
  {name: 'head', parts: [{box: [0.86, 0.56, 0.5], at: [0, 1.5, 0], round: 0.12, paint: 'shell'}, faceScreen({at: [0, 1.5, 0.25], size: [0.66, 0.36], eye: [0.1, 0.14], rim: 'orange', screen: 'dark', paint: 'eyes'}),
    {bar: [[0, 1.76, 0], [0, 1.94, 0]], thick: 0.03, paint: 'dark'}, {ball: 0.05, at: [0, 1.97, 0], paint: 'eyes'}]},
  ...limbs.parts]};
const chest = {
  paints: {wood: {colour: '#7a4a34', pattern: {kind: 'wood', size: 0.3}}, gold: {colour: '#fbb655', metal: 0.8}, glow: {colour: '#ffd27a', glow: 0, lit: {lid: 6}}},
  dials: {lid: 0},
  parts: [
    {box: [0.9, 0.45, 0.6], at: [0, 0.225, 0], round: 0.03, paint: 'wood'}, {box: [0.8, 0.02, 0.5], at: [0, 0.455, 0], paint: 'glow'},
    {box: [0.05, 0.45, 0.01], at: [-0.32, 0.225, 0.305], paint: 'gold', repeat: {count: 3, step: [0.32, 0, 0]}},
    {at: [0, 0.46, -0.3], moves: [{by: 'lid', turn: [-105, 0, 0]}], parts: [{box: [0.92, 0.12, 0.62], at: [0, 0.06, 0.3], round: 0.04, paint: 'wood'}, {box: [0.14, 0.16, 0.04], at: [0, 0.02, 0.62], round: 0.01, paint: 'gold'}]}]};

const scene = {
  seconds: 6, fps: 24, frame: [1280, 720], models: {robot, chest},
  cast: [{name: 'bolt', model: 'robot', at: [-1.3, 0, 0], turn: 30}],
  props: [{name: 'floor', at: [0, -0.1, 0], size: [14, 0.1, 9], colours: {body: '#4b5a6b'}}, {name: 'chest', model: 'chest', at: [0.9, 0, 0.1], turn: -20}],
  look: {light: 'evening'},
  acts: [
    {who: 'bolt', at: 0.3, look: 'chest'}, {who: 'bolt', at: 0.8, to: [-0.4, 0, 0.1], by: 'hop', seconds: 1.2},
    {who: 'chest', at: 2.6, set: {lid: 1}, seconds: 0.9}, {who: 'bolt', at: 2.9, mood: 'surprised'}, {who: 'bolt', at: 4.1, look: 'camera'}, {who: 'bolt', at: 4.3, gesture: 'wave', hand: 'right', seconds: 1.5},
  ],
  shots: [{at: 0, on: ['bolt', 'chest'], from: {azimuth: -12, elevation: 12}, size: 1.1, blur: 0.5}, {at: 1.9, on: ['chest', 'bolt'], do: 'fly', seconds: 1.4, from: {azimuth: 6, elevation: 16}, size: 1.15, focus: 'chest', blur: 1.5},
    {at: 4, on: 'bolt', from: {azimuth: -6, elevation: 6}, size: 0.8, blur: 1.5}],
};

const {frames, fps, drawn, kept, findings} = await renderScene3d(scene, {out, renderer: blender ? blenderRenderer() : sketchRenderer(), quality: 'good'});
for (const f of findings) console.log(`${f.level} at ${f.at.toFixed(1)}s: ${f.message}`);

// FFmpeg reads the frames in order from a list.
const list = path.join(out, 'robot3d-frames.txt'), video = path.join(out, 'robot3d.mp4');
writeFileSync(list, frames.map(f => `file '${f.replaceAll("'", "'\\''")}'\nduration ${1 / fps}\n`).join(''));
const {status, stderr} = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-r', String(fps), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', video], {encoding: 'utf8'});
if (status !== 0) throw new Error(`ffmpeg could not write ${video}: ${stderr ?? 'is it installed?'}`);
console.log(`${video}: ${frames.length} frames, ${drawn} drawn now, ${kept} there already`);
