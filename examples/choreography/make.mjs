#!/usr/bin/env node
/**
 * The stage keeps its choreography, planned: the recipe writes intent (story.choreography — who goes where on which
 * phrase, which name shows when; no coordinate, no start time), footprint-story plans it, and a kit that marks what it
 * draws (footprint-storyreel/drawn · owned) draws the plan it is handed. `node examples/choreography/make.mjs [fault]
 * [out.mp4]` draws it with one deliberate fault (kit.mjs · FAULTS: badge-early, label-over-stop, rest-on-stop, no-plug,
 * plugs-black, stray, stop-off-frame, small-hero, short-keyword, long-hold); `storyreel check` in a project of your own
 * words what the plan and each critic find. Silent (evenly spaced word times).
 */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {makeFilm, evenTimings} from 'footprint-storyreel';
import {stopsKit, FAULTS, withFault} from './kit.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const read = (file) => JSON.parse(readFileSync(here + file, 'utf8'));
const fault = process.argv[2] in FAULTS ? process.argv[2] : null, storyboard = read('storyboard.json'), recipe = withFault(read('recipe.json'), fault);
const result = await makeFilm({storyboard, recipe, kits: [stopsKit], root: here,
  timings: evenTimings(storyboard, {tail: 1.2}), out: process.argv[fault ? 3 : 2] ?? `${here}out/choreography${fault ? `-${fault}` : ''}.mp4`});
console.log(`${result.out} · ${result.seconds.toFixed(1)} s · making-of: ${result.makingOf}`);
