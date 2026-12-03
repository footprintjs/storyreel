// Run by test/drawn-memory.test.mjs in a process of its own, with --expose-gc. It reads `seconds` of the choreography
// example on a loop in ONE readDrawnPart call, exactly as the check reads a part, while a timer collects garbage every
// 25 ms — a timer that can fire only when readDrawnPart lets the event loop turn. Memory is read at two points: the first
// turn after `early` frames, and the end; the cost a frame is the SLOPE between them, so the warm-up, one-off
// allocations and an allocator's arenas growing early in the run are not counted. Prints JSON.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {compileFilm, evenTimings} from '../src/index.mjs';
import {readDrawnPart} from '../src/drawn/check.mjs';
import {stopsKit} from './fixtures/choreography-hand/kit.mjs';

const dir = fileURLToPath(new URL('./fixtures/choreography-hand/', import.meta.url));
const read = f => JSON.parse(readFileSync(dir + f, 'utf8')), storyboard = read('storyboard.json');
const seconds = Number(process.argv[2] ?? 300), early = Number(process.argv[3] ?? 1500);
const film = await compileFilm({storyboard, timings: evenTimings(storyboard, {tail: 1.2}), recipe: read('recipe.json'), kits: [stopsKit], root: dir});
let drawn = 0;
const long = {...film, total: seconds, frame: (ctx, at) => { drawn += 1; film.frame(ctx, at % film.total); }};
const settle = async () => { for (let i = 0; i < 4; i++) { globalThis.gc(); await new Promise(resolve => setImmediate(resolve)); } };
await readDrawnPart(long, {from: 0, to: 10});   // warm-up: fonts, colours, ink
await settle();
drawn = 0;
let turns = 0;
const sample = () => { const m = process.memoryUsage(); return {frames: drawn, rss: m.rss, heap: m.heapUsed, committed: m.heapTotal, external: m.external, turns}; };
const start = sample();
let early_ = null;
const timer = setInterval(() => { turns += 1; globalThis.gc(); if (!early_ && drawn >= early) early_ = sample(); }, 25);
const part = await readDrawnPart(long, {from: 0, to: seconds});
globalThis.gc();   // garbage collected as at the early point, but no turn of the loop: native memory a read that never turned piled up is still held
const end = sample();
clearInterval(timer);
// the slope from the first turn after `early` frames to the end; a read that never turned has no early point, and its
// slope is the whole run's (from before it began)
const a = early_ ?? start, b = end, frames = Math.max(1, b.frames - a.frames);
const per = k => (b[k] - a[k]) / 1024 / frames, beyond = p => (p.rss - p.committed) / 1024;
process.stdout.write(JSON.stringify({frames: part.frames.length, from: a.frames, to: b.frames, turns, rss: per('rss'), heap: per('heap'), external: per('external'),
  native: (beyond(b) - beyond(a)) / frames, beyondKB: [beyond(a), beyond(b)].map(Math.round), heapKB: [a.heap, b.heap].map(v => Math.round(v / 1024))}));
