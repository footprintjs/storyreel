#!/usr/bin/env node
/**
 * A 3D scene inside a film: a title, a room where Bolt hops to a lamp and says a line, a title again. The room is data in
 * the recipe, timed by what is said; its pictures are drawn before the film is, and kept: run it twice and none is drawn.
 * Silent (evenly spaced word times).
 *   node examples/room3d/make.mjs [out.mp4]             → sketched: flat faces, nothing to install
 *   node examples/room3d/make.mjs [out.mp4] --blender   → with light, shadow and a lens (Blender 4.2 or newer)
 */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {makeFilm, evenTimings} from 'footprint-storyreel';
import {kineticKit} from 'footprint-storyreel/kits/kinetic';
import {scene3dKit} from 'footprint-storyreel/kits/scene3d';
import {blenderRenderer, sketchRenderer} from 'footprint-storyreel/render3d';
import {lamp} from './lamp.mjs';
import {robot} from '../robot3d-model.mjs';

const here = fileURLToPath(new URL('.', import.meta.url)), args = process.argv.slice(2), out = args.find(a => !a.startsWith('--'));
const read = file => JSON.parse(readFileSync(here + file, 'utf8')), storyboard = read('storyboard.json');
const room = scene3dKit({models: {robot, lamp}, renderer: args.includes('--blender') ? blenderRenderer() : sketchRenderer(), onProgress: ({done, of}) => process.stdout.write(`\r${done} of ${of} pictures${done === of ? '\n' : ''}`)});
const result = await makeFilm({storyboard, recipe: read('recipe.json'), kits: [kineticKit, room], root: here,
  timings: evenTimings(storyboard, {tail: 0.8}), out: out ?? `${here}out/room3d.mp4`, render: {fps: 24, width: 1280, height: 720}});
console.log(`${result.out} · ${result.seconds.toFixed(1)} s · making-of: ${result.makingOf}`);
