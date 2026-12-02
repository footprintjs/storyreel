#!/usr/bin/env node
/**
 * A kit's own pieces, moved by intent (footprint-storyreel/kit-motion · planMoves): a small kit that draws a card drops
 * it onto a desk, slides it along with a wind-up and a follow-through, and slides it again into a wall. The recipe says
 * only what happens; footprint-story decides every move. Silent (evenly spaced word times).
 *   node examples/kit-moves/make.mjs [out.mp4]
 */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {makeFilm, evenTimings} from 'footprint-storyreel';
import {cardsKit} from './kit.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const read = (file) => JSON.parse(readFileSync(here + file, 'utf8'));
const storyboard = read('storyboard.json');
const result = await makeFilm({storyboard, recipe: read('recipe.json'), kits: [cardsKit], root: here,
  timings: evenTimings(storyboard, {tail: 1.5}), out: process.argv[2] ?? `${here}out/kit-moves.mp4`, render: {stamp: 'FOOTPRINT STORYREEL · A KIT\'S OWN PIECES'}});
console.log(`${result.out} · ${result.seconds.toFixed(1)} s · making-of: ${result.makingOf}`);
