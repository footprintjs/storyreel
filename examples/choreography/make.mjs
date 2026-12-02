#!/usr/bin/env node
/**
 * The stage keeps its choreography: a kit that marks what it draws (footprint-storyreel/drawn · owned), so the review's
 * choreography check can read it — a hero travels along a route from one stop to the next, and only then does the stop
 * answer. `node examples/choreography/make.mjs [fault] [out.mp4]` draws it with one deliberate fault (kit.mjs · FAULTS:
 * badge-early, label-over-stop, rest-on-stop, no-plug, plugs-black, stray, stop-off-frame, small-hero, short-keyword,
 * long-hold); `storyreel check` in a project of your own words what each critic finds. Silent (evenly spaced word times).
 */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {makeFilm, evenTimings} from 'footprint-storyreel';
import {stopsKit, FAULTS} from './kit.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const read = (file) => JSON.parse(readFileSync(here + file, 'utf8'));
const fault = process.argv[2] in FAULTS ? process.argv[2] : null, storyboard = read('storyboard.json'), recipe = read('recipe.json');
const result = await makeFilm({storyboard, recipe: fault ? {...recipe, story: {...recipe.story, fault}} : recipe, kits: [stopsKit], root: here,
  timings: evenTimings(storyboard, {tail: 1.2}), out: process.argv[fault ? 3 : 2] ?? `${here}out/choreography${fault ? `-${fault}` : ''}.mp4`});
console.log(`${result.out} · ${result.seconds.toFixed(1)} s · making-of: ${result.makingOf}`);
