#!/usr/bin/env node
/**
 * One thing speaks: a focus that dims the rest of the picture to a stated share while its phrase is said and lets go on
 * another (`until`), a short glow on the thing as it is named (`pulse`), a key word that grows out of its subject
 * (`keyword`), and a soft ground shadow under the card that tightens as it lands (kit-motion · shadowOf). Drawn by the
 * kit-moves example's own kit. Silent (evenly spaced word times).
 *   node examples/emphasis/make.mjs [out.mp4]
 */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {makeFilm, evenTimings} from 'footprint-storyreel';
import {cardsKit} from '../kit-moves/kit.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const read = (file) => JSON.parse(readFileSync(here + file, 'utf8'));
const storyboard = read('storyboard.json');
const result = await makeFilm({storyboard, recipe: read('recipe.json'), kits: [cardsKit], root: here,
  timings: evenTimings(storyboard, {tail: 1.5}), out: process.argv[2] ?? `${here}out/emphasis.mp4`, render: {stamp: 'FOOTPRINT STORYREEL · ONE THING SPEAKS'}});
console.log(`${result.out} · ${result.seconds.toFixed(1)} s · making-of: ${result.makingOf}`);
