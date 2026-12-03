// Run by test/drawn-memory.test.mjs in a process of its own, with --expose-gc: records `frames` frames of the choreography
// example on a loop as the check reads them (readDrawnPart), collects, and prints what stayed, in KB a frame, as JSON.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {compileFilm, evenTimings} from '../src/index.mjs';
import {readDrawnPart} from '../src/drawn/check.mjs';
import {stopsKit} from '../examples/choreography/kit.mjs';

const dir = fileURLToPath(new URL('../examples/choreography/', import.meta.url));
const read = f => JSON.parse(readFileSync(dir + f, 'utf8')), storyboard = read('storyboard.json'), seconds = Number(process.argv[2] ?? 300);
const film = await compileFilm({storyboard, timings: evenTimings(storyboard, {tail: 1.2}), recipe: read('recipe.json'), kits: [stopsKit], root: dir});
const long = {...film, total: seconds, frame: (ctx, at) => film.frame(ctx, at % film.total)};
const settle = async () => { for (let i = 0; i < 4; i++) { globalThis.gc(); await new Promise(resolve => setImmediate(resolve)); } };
await readDrawnPart(long, {from: 0, to: 10});   // warm-up: fonts, colours, ink
await settle();
// read in 10 s stretches with a collection between, every frame kept (as the check keeps the record it judges): what stays
// is what the record costs, not garbage a lazy collector has not reached yet
const m0 = process.memoryUsage(), kept = [];
for (let from = 0; from < seconds; from += 10) { kept.push(...(await readDrawnPart(long, {from: from === 0 ? 0 : from + 1e-3, to: Math.min(seconds, from + 10)})).frames); await settle(); }
const m1 = process.memoryUsage(), kb = k => (m1[k] - m0[k]) / 1024 / kept.length;
process.stdout.write(JSON.stringify({frames: kept.length, rss: kb('rss'), heap: kb('heapUsed'), committed: kb('heapTotal'), external: kb('external')}));
