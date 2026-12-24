// A 3D scene drawn (src/render3d): what the chart does with whatever draws. A stand-in draws here — a flat picture of
// the size asked for, and on request it stops, sticks or lies — so these hold on a machine with no Blender.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, truncateSync, utimesSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {FlowChartExecutor, describeChart, flowChart} from 'footprintjs';
import {buildScene3d, drawScene3d, planScene3d} from 'footprint-story/scene3d';
import {QUALITIES, renderChart, renderScene3d} from '../src/render3d/index.mjs';
import {frameKey, metresOf, setKey} from '../src/render3d/keys.mjs';
import {LIGHT_SETS, lightsOf} from '../src/render3d/lights.mjs';
import {foundFrom, rendererFrom} from '../src/render3d/port.mjs';
import {MOST_PASSES, PASS_FRAMES, collect, decideNext} from '../src/render3d/stages.mjs';
import {FRAMES, frameStore, pngSize} from '../src/render3d/store.mjs';
import {listRuns, logText} from '../src/runlog.mjs';
import {tempDir} from './tmp.mjs';

const {createCanvas} = createRequire(import.meta.url)('@napi-rs/canvas');
const png = (w, h) => createCanvas(w, h).toBuffer('image/png');
const SIZE = [64, 36];
/** A second in which a ball glides to a place in its last half, beside a person, who breathes: every moment is its own picture. */
const scene = (to = 2) => ({seconds: 1, fps: 10, frame: SIZE, cast: [{name: 'ana'}], props: [{name: 'ball', at: [1, 0, 0], size: [0.5, 0.5, 0.5]}],
  acts: [{at: 0.5, who: 'ball', to: [to, 0, 0], seconds: 0.4}], shots: [{at: 0, on: 'ana', size: 0.6}]});

/** What stands in for a renderer: draws each frame it is given as an empty picture, unless `does` says otherwise. */
function standIn(does = async ({frames, draw}) => { for (const f of frames) draw(f); return {trouble: null}; }, {fingerprint = 'one', find, name = 'stand-in'} = {}) {
  const jobs = [];
  return {jobs, name, find: find ?? (async () => ({found: true, version: '1', fingerprint})),
    async draw(job) {
      jobs.push(job.frames.length);
      const draw = (f, size = job.size) => { const file = path.join(job.dir, `${f.key}.png`); writeFileSync(file, png(...size)); job.landed(f.key, file); };
      return does({...job, draw, pass: jobs.length});
    }};
}
const sum = list => list.reduce((a, b) => a + b, 0);
const folder = out => path.join(out, ...FRAMES);
const lastRun = out => logText(out, {run: 1, only: "steps", all: true});

test('a scene is drawn once, frame by frame; drawn again it costs nothing, and an edit draws only what it changed', async t => {
  const out = tempDir('r3d', t), renderer = standIn(), told = [];
  const first = await renderScene3d(scene(), {out, renderer, onProgress: p => told.push(p)});
  assert.equal(first.frames.length, 10); assert.equal(first.fps, 10); assert.deepEqual(first.size, SIZE);
  assert.ok(first.frames.every(f => pngSize(f)?.join() === SIZE.join()), 'every moment has its picture');
  assert.equal(first.drawn, new Set(first.frames).size); assert.equal(first.kept, 0); assert.equal(first.unsaved, null);
  assert.deepEqual(told.at(-1), {done: first.drawn, of: first.drawn});

  const again = await renderScene3d(scene(), {out, renderer});
  assert.deepEqual([again.drawn, again.kept, renderer.jobs.length], [0, first.drawn, 1], 'the renderer is not asked');
  assert.deepEqual(again.frames, first.frames);

  const edited = await renderScene3d(scene(3), {out, renderer}), same = edited.frames.filter((f, i) => f === first.frames[i]).length;
  assert.ok(edited.drawn > 0 && edited.drawn <= 5, `only the ball's journey is drawn (${edited.drawn})`);
  assert.ok(same >= 5, 'the still half is the pictures it was');
});

test('only the moments asked for are drawn, each the picture the whole scene has there, before its start and past its end too', async t => {
  const out = tempDir('r3d', t), renderer = standIn();
  const whole = await renderScene3d(scene(), {out, renderer});
  const some = await renderScene3d(scene(), {out, renderer, times: [0.8, 0.5, 0.5]});
  assert.deepEqual(some.frames, [whole.frames[8], whole.frames[5], whole.frames[5]], 'in the order asked, one file for a moment asked twice');
  assert.deepEqual([some.drawn, some.kept], [0, 2]);
  const beside = await renderScene3d(scene(), {out, renderer, times: [-0.5, 0.55, 3]});
  assert.equal(beside.frames.length, 3); assert.equal(beside.drawn, 3, 'a moment between two frames, and those outside the scene, are pictures of their own');
  assert.equal(new Set([...whole.frames, ...beside.frames]).size, new Set(whole.frames).size + 3);
});

test('a dry run says which frames are missing: it draws none, writes none and leaves no run in the log', async t => {
  const out = path.join(tempDir('r3d', t), 'new'), renderer = standIn();
  const before = await renderScene3d(scene(), {out, renderer, dryRun: true});
  assert.deepEqual([before.drawn, before.kept, before.missing], [0, 0, new Set(before.frames).size]);
  assert.equal(renderer.jobs.length, 0); assert.deepEqual(existsSync(out) ? readdirSync(out, {recursive: true}).filter(f => /\.png|runs/.test(f)) : [], []);
  assert.deepEqual(before.renderer, {name: 'stand-in', version: '1'});
  await renderScene3d(scene(), {out, renderer, times: [0, 0.1]});
  const runs = listRuns(out).length, after = await renderScene3d(scene(), {out, renderer, dryRun: true});
  assert.deepEqual([after.drawn, after.kept, after.missing], [0, 2, before.missing - 2]);
  assert.deepEqual(after.frames, before.frames, 'a frame has its name before it is drawn');
  assert.equal(listRuns(out).length, runs); assert.equal((await renderScene3d(scene(), {out, renderer})).missing, 0);
});

test('a dry run needs something to draw with, as a drawing does: a frame\'s name holds what draws it', async t => {
  const none = standIn(undefined, {find: async () => ({found: false, why: 'it is not here', fix: 'install it'})});
  await assert.rejects(renderScene3d(scene(), {out: tempDir('r3d', t), renderer: none, dryRun: true}), /install it/);
});

test('moments that look the same are one picture', async t => {
  const out = tempDir('r3d', t), still = {...scene(), cast: [], acts: [], shots: [{at: 0, on: 'ball', size: 0.4}]};
  const {frames, drawn} = await renderScene3d(still, {out, renderer: standIn()});
  assert.deepEqual([frames.length, new Set(frames).size, drawn], [10, 1, 1]);
});

test('the size, the frames a second and the quality asked for are what is drawn, and part of a frame\'s name', async t => {
  const out = tempDir('r3d', t), a = await renderScene3d(scene(), {out, renderer: standIn(), width: 32, fps: 5});
  assert.deepEqual([a.frames.length, a.size, pngSize(a.frames[0])], [5, [32, 18], [32, 18]]);
  for (const other of [{quality: 'best'}, {renderer: standIn(undefined, {fingerprint: 'two'})}, {renderer: standIn(undefined, {name: 'another'})}, {width: 64}]) {
    const b = await renderScene3d(scene(), {out, renderer: standIn(), width: 32, fps: 5, ...other});
    assert.equal(b.kept, 0, `not taken for the other one: ${Object.keys(other)}`);
  }
});

test('a frame written with an odd size is drawn at the even one beside it: a film takes no other', async t => {
  const {size, frames} = await renderScene3d({...scene(), frame: [65, 37]}, {out: tempDir('r3d', t), renderer: standIn()});
  assert.deepEqual([size, pngSize(frames[0])], [[66, 38], [66, 38]]);
});

test('a renderer that stops half way loses only what it had not finished: the rest is drawn in another pass', async t => {
  const out = tempDir('r3d', t), renderer = standIn(async ({frames, draw, pass}) => {
    if (pass > 1) { frames.forEach(f => draw(f)); return {trouble: null}; }
    frames.slice(0, 2).forEach(f => draw(f)); throw new Error('out of memory');
  });
  const {drawn, frames} = await renderScene3d(scene(), {out, renderer});
  assert.deepEqual(renderer.jobs, [drawn, drawn - 2]);
  assert.ok(frames.every(existsSync));
  assert.match(lastRun(out), /out of memory/, 'the log keeps why there were two');
});

test('one that draws nothing is not asked for ever: it is refused with its own words, and what was drawn is kept', async t => {
  const out = tempDir('r3d', t);
  let most = 3;
  const renderer = standIn(async ({frames, draw}) => { for (const f of frames) { if (most-- <= 0) return {trouble: 'the disk is full'}; draw(f); } return {trouble: null}; });
  await assert.rejects(renderScene3d(scene(), {out, renderer}), e => { assert.match(e.message, /stand-in could not draw the rest \(the disk is full\) — 3 of \d+ pictures are drawn and kept/); return true; });
  assert.equal(renderer.jobs.length, 2);
  assert.match(lastRun(out), /another would do the same/, 'the failed run says why it did not go on');
  const {kept} = await renderScene3d(scene(), {out, renderer: standIn()});
  assert.equal(kept, 3, 'the next run goes on from there');
});

test('a frame that cannot be kept ends the drawing with why, and never throws into the renderer', async t => {
  const out = tempDir('r3d', t), {frames} = await renderScene3d(scene(), {out, renderer: standIn()}), taken = frames[0];
  rmSync(taken); mkdirSync(taken);
  const seen = [], renderer = standIn(async ({frames: asked, draw, signal}) => { asked.forEach(f => draw(f)); seen.push(signal.aborted); return {trouble: 'told to stop'}; });
  await assert.rejects(renderScene3d(scene(), {out, renderer}), e => { assert.match(e.message, /stand-in could not draw the rest \(a frame cannot be kept: .*folder.*\) — \d+ of \d+ pictures/s); return true; });
  assert.deepEqual(seen, [true], 'it is told to stop: another frame would do the same');
  assert.ok(statSync(taken).isDirectory(), 'what was in the way is left alone');
});

test('a folder that may not be written is said, not thrown raw', {skip: process.platform === 'win32' || process.getuid?.() === 0 ? 'this account may write anywhere' : false}, async t => {
  const out = tempDir('r3d', t), {frames} = await renderScene3d(scene(), {out, renderer: standIn()});
  rmSync(frames[0]); chmodSync(folder(out), 0o555);
  try { await assert.rejects(renderScene3d(scene(), {out, renderer: standIn()}), /stand-in could not draw the rest \(there is no folder to draw in: EACCES.*\) — \d+ of \d+ pictures/); } finally { chmodSync(folder(out), 0o755); }
});

test('only a file in the renderer\'s own folder is taken: a store moves what it takes', async t => {
  const out = tempDir('r3d', t), mine = path.join(tempDir('mine', t), 'holiday.png'), renderer = standIn(async ({frames, landed}) => { landed(frames[0].key, mine); return {trouble: null}; });
  writeFileSync(mine, png(...SIZE));
  await assert.rejects(renderScene3d(scene(), {out, renderer}), /stand-in gave .*holiday\.png, which is outside the folder it draws in: write each frame in .*work-/);
  assert.ok(existsSync(mine));
});

test('a file\'s name alone is a file in the renderer\'s folder, never one beside whoever runs it', async t => {
  const out = tempDir('r3d', t), here = tempDir('here', t), was = process.cwd(), renderer = standIn(async ({frames, landed, dir, pass}) => {
    for (const f of frames.slice(0, pass === 1 ? 1 : undefined)) { if (pass > 1) writeFileSync(path.join(dir, 'still.png'), png(...SIZE)); landed(f.key, 'still.png'); }
    return {trouble: pass === 1 ? 'nothing drawn yet' : null};
  });
  writeFileSync(path.join(here, 'still.png'), png(...SIZE)); process.chdir(here);
  try {
    await assert.rejects(renderScene3d(scene(), {out, renderer}), /nothing drawn yet/);
    assert.ok((await renderScene3d(scene(), {out, renderer})).drawn > 0);
  } finally { process.chdir(was); }
  assert.ok(existsSync(path.join(here, 'still.png')));
});

test('a frame that was there and is gone by the end is drawn again: every file it gives is there', async t => {
  const out = tempDir('r3d', t), first = await renderScene3d(scene(), {out, renderer: standIn()}), told = [];
  const lost = first.frames[1], renderer = standIn(async ({frames, draw, pass}) => { if (pass === 1) rmSync(lost); frames.forEach(f => draw(f)); return {trouble: null}; });
  const edited = await renderScene3d(scene(3), {out, renderer, onProgress: p => told.push(p)}), pictures = new Set(edited.frames).size;
  assert.ok(edited.frames.includes(lost) && edited.frames.every(f => pngSize(f)));
  assert.equal(renderer.jobs.at(-1), 1, 'only what was lost');
  assert.equal(edited.drawn + edited.kept, pictures); assert.ok(told.every(p => p.done <= p.of)); assert.deepEqual(told.at(-1), {done: pictures, of: pictures});
});

test('frames that keep disappearing are not drawn for ever', async t => {
  const out = tempDir('r3d', t), first = await renderScene3d(scene(), {out, renderer: standIn()});
  const renderer = standIn(async ({frames, draw, pass}) => { rmSync(first.frames[pass % 2], {force: true}); frames.forEach(f => draw(f)); return {trouble: null}; });
  await assert.rejects(renderScene3d(scene(3), {out, renderer}), /frames that were drawn keep disappearing from .*render3d — .*a folder of its own/);
  assert.equal(renderer.jobs.length, 3); assert.match(lastRun(out), /keep disappearing from the folder/);
});

test('nor are frames that are gone before the next look', async t => {
  const out = tempDir('r3d', t), renderer = standIn(async ({frames, draw}) => { frames.forEach(f => draw(f)); rmSync(path.join(folder(out), `${frames[0].key}.png`)); return {trouble: null}; });
  await assert.rejects(renderScene3d(scene(), {out, renderer}), /keep disappearing/);
  assert.equal(renderer.jobs.length, 3);
});

test('a frame another drawing made meanwhile is there: counted, and not drawn again', async t => {
  const out = tempDir('r3d', t), told = [], renderer = standIn(async ({frames, draw}) => {
    frames.slice(0, 2).forEach(f => draw(f)); await renderScene3d(scene(), {out, renderer: standIn()});
    return {trouble: 'stopped half way'};
  });
  // the other drawing goes by the same name and fingerprint, so its frames are this one's
  const {drawn, kept, frames} = await renderScene3d(scene(), {out, renderer, onProgress: p => told.push(p)}), pictures = new Set(frames).size;
  assert.deepEqual([drawn, kept, renderer.jobs.length], [2, pictures - 2, 1]); assert.deepEqual(told.at(-1), {done: pictures, of: pictures});
});

test('a renderer that keeps dying is not started for ever', async () => {
  const next = async passes => {
    let went = null; const to = id => [id, id, () => { went = id; }];
    const chart = flowChart('seen', s => { Object.assign(s, {missing: 5, stuck: false, vanished: 0, passes}); }, 'seen').addDeciderFunction('what next', decideNext({}), 'next').addFunctionBranch(...to('done')).addFunctionBranch(...to('stuck')).addFunctionBranch(...to('draw')).setDefault('draw').end().build();
    await new FlowChartExecutor(chart).run(); return went;
  };
  assert.deepEqual([await next(MOST_PASSES - 1), await next(MOST_PASSES)], ['draw', 'stuck']);
  assert.ok(MOST_PASSES * PASS_FRAMES > 600 * 120 && MOST_PASSES < 1000, 'the longest scene at the most frames a second fits, within the engine\'s own limit');
});

test('told to stop, it stops: the frames that landed are kept', async t => {
  const out = tempDir('r3d', t), stop = new AbortController();
  const renderer = standIn(async ({frames, draw, signal}) => { for (const f of frames) { if (signal.aborted) return {trouble: 'stopped'}; draw(f); stop.abort(); } });
  await assert.rejects(renderScene3d(scene(), {out, renderer, signal: stop.signal}), /renderScene3d: stopped — 1 of \d+ pictures are drawn and kept/);
  assert.deepEqual(readdirSync(folder(out)).filter(n => !n.endsWith('.png')), [], 'its working folder is gone');
  const never = standIn();
  await assert.rejects(renderScene3d(scene(), {out, renderer: never, signal: AbortSignal.abort()}), /stopped/);
  assert.equal(never.jobs.length, 0, 'one stopped before it began asks for nothing');
  const late = new AbortController(), looking = standIn(undefined, {find: async ({signal}) => { late.abort(); return {found: false, why: `aborted: ${signal.aborted}`}; }});
  await assert.rejects(renderScene3d(scene(), {out, renderer: looking, signal: late.signal}), /stopped before a frame was drawn/, 'not what the stopped search made of it');
});

test('two drawings into one folder at once each get every frame', async t => {
  const out = tempDir('r3d', t), slow = () => standIn(async ({frames, draw}) => { for (const f of frames) { draw(f); await new Promise(setImmediate); } return {trouble: null}; });
  const both = await Promise.all([renderScene3d(scene(), {out, renderer: slow()}), renderScene3d(scene(), {out, renderer: slow()})]);
  assert.deepEqual(both[0].frames, both[1].frames);
  for (const r of both) { assert.equal(r.unsaved, null); assert.ok(r.frames.every(f => pngSize(f))); }
  assert.deepEqual(readdirSync(folder(out)).filter(n => !n.endsWith('.png')), []);
});

test('with nothing to draw with, it says what to do, before a frame is named', async t => {
  const out = tempDir('r3d', t), renderer = standIn(undefined, {find: async () => ({found: false, why: 'Paint is not here', fix: 'install Paint'})});
  await assert.rejects(renderScene3d(scene(), {out, renderer}), /^Error: renderScene3d: Paint is not here — install Paint$/);
  assert.equal(renderer.jobs.length, 0);
  assert.match(lastRun(out), /there is nothing to draw with/);
});

test('only a whole picture of the size asked for, under a name asked for, is taken', async t => {
  const out = tempDir('r3d', t), renderer = standIn(async ({frames, draw, landed, dir, pass}) => {
    if (pass > 1) { frames.forEach(f => draw(f)); return {trouble: null}; }
    const [a, b, c] = frames, cut = path.join(dir, 'cut.png');
    draw(a); draw(a); draw(b, [10, 10]);
    writeFileSync(cut, png(...SIZE)); truncateSync(cut, statSync(cut).size - 5); landed(c.key, cut); landed(c.key, path.join(dir, 'none.png'));
    draw({key: 'f'.repeat(16)});
    return {trouble: null};
  });
  const {drawn} = await renderScene3d(scene(), {out, renderer});
  assert.deepEqual(renderer.jobs, [drawn, drawn - 1]);
  assert.equal(existsSync(path.join(folder(out), `${'f'.repeat(16)}.png`)), false);
  assert.match(lastRun(out), /finished without \d+ of the frames it was given: [0-9a-f]{16}\.png/);
  const small = standIn(async ({frames, draw}) => { for (const f of frames) draw(f, [10, 10]); return {trouble: null}; });
  await assert.rejects(renderScene3d(scene(3), {out, renderer: small}), /finished without \d+ of the frames it was given: \S+\.png is not a whole 64×36 PNG, 8-bit RGB or RGBA\)/);
});

test('a picture no film can show is never kept: 16 bits, grey, a palette, interlaced', async t => {
  const file = path.join(tempDir('r3d', t), 'x.png'), kind = (at, value) => { const bytes = png(...SIZE); bytes[at] = value; writeFileSync(file, bytes); return pngSize(file); };
  assert.deepEqual([kind(24, 8), kind(25, 2)], [SIZE, SIZE]);
  assert.deepEqual([kind(24, 16), kind(25, 0), kind(25, 3), kind(25, 4), kind(28, 1)], [null, null, null, null, null]);
});

test('a long scene is handed over a part at a time', async t => {
  const out = tempDir('r3d', t), renderer = standIn(), seconds = (PASS_FRAMES + 20) / 30;
  const long = {...scene(), seconds, fps: 30, frame: [16, 16], acts: [{at: 0, who: 'ball', to: [4, 0, 0], seconds: seconds - 0.1}]};
  const {drawn} = await renderScene3d(long, {out, renderer});
  assert.ok(drawn > PASS_FRAMES && Math.max(...renderer.jobs) <= PASS_FRAMES, `${renderer.jobs}`);
  assert.equal(sum(renderer.jobs), drawn);
});

test('a scene that cannot be read is refused in the planner\'s words, and what listens never stops a drawing', async t => {
  const out = tempDir('r3d', t);
  await assert.rejects(renderScene3d({...scene(), shots: [{at: 0, on: 'nobody'}]}, {out, renderer: standIn()}), /nobody/);
  await assert.rejects(renderScene3d({...scene(), seconds: () => 1}, {out, renderer: standIn()}), /seconds must be a finite number/);
  await renderScene3d(scene(), {out, renderer: standIn(), onProgress: () => { throw new Error('mine'); }});
});

test('every option is checked before anything is made', async t => {
  const out = path.join(tempDir('r3d', t), 'none'), renderer = standIn();
  for (const [options, says] of [[undefined, /renderScene3d\(scene, \{out, renderer\}\)/], [{renderer}, /out must be the folder/], [{out}, /blenderRenderer\(\), sketchRenderer\(\)/], [{out, renderer: {...renderer, name: 'My One'}}, /short lowercase word/],
    [{out, renderer, width: 33}, /even number/], [{out, renderer, width: 99999}, /even number/], [{out, renderer, fps: 0}, /fps must be a number/], [{out, renderer, quality: 'fine'}, /draft, good, best/],
    [{out, renderer, onProgress: 1}, /onProgress/], [{out, renderer, signal: {}}, /AbortSignal/], [{out, renderer, signal: {addEventListener() {}}}, /AbortSignal/], [{out, renderer, folder: 'x'}, /"folder" is not one of its options/],
    [{out, renderer, times: [0], fps: 10}, /not both/], [{out, renderer, times: []}, /times must be a list/], [{out, renderer, times: [NaN]}, /times must be a list/], [{out, renderer, times: 3}, /times must be a list/], [{out, renderer, keep: 'x'}, /keep must be a list/], [{out, renderer, dryRun: 1}, /dryRun must be true/]]) await assert.rejects(renderScene3d(scene(), options), says);
  assert.equal(existsSync(out), false);
  assert.deepEqual(QUALITIES, ['draft', 'good', 'best']);
});

test('what a renderer says of itself is read strictly', () => {
  assert.throws(() => rendererFrom({name: 'x', find() {}}), /port\.mjs/);
  assert.throws(() => foundFrom('x', {found: true, version: '1'}), /gave no fingerprint/);
  assert.deepEqual(foundFrom('x', undefined), {found: false, why: 'x is not here', fix: 'install x, or give another renderer'});
});

test('a frame is named by all it shows and by nothing else', () => {
  const plan = planScene3d(scene()), built = buildScene3d(plan), given = {...built, metres: 1, ...lightsOf(plan), bright: 1}, same = {size: SIZE, quality: 'good', renderer: 'stand-in', fingerprint: 'one'};
  const set = setKey(given, same), at = t => drawScene3d(built, t);
  assert.equal(frameKey(set, at(0.2)), frameKey(set, {...at(0.2), t: 9}), 'the time is not part of the picture');
  assert.notEqual(frameKey(set, at(0.2)), frameKey(set, at(0.7)));
  for (const other of [{sky: '#ffffff'}, {metres: 10}, {bright: 2}, {lights: []}]) assert.notEqual(setKey({...given, ...other}, same), set, Object.keys(other)[0]);
  for (const other of [{size: [32, 18]}, {quality: 'best'}, {renderer: 'another'}, {fingerprint: 'two'}]) assert.notEqual(setKey(given, {...same, ...other}), set, Object.keys(other)[0]);
  const seen = at(0.2);
  assert.equal(frameKey(set, {...seen, near: undefined}), frameKey(set, seen), 'one that is not cut open has the name it always had'); assert.notEqual(frameKey(set, {...seen, near: 2}), frameKey(set, seen));
  for (const part of ['camera', 'eye', 'at', 'lit', 'shown']) assert.notEqual(frameKey(set, {...seen, [part]: {other: 1}}), frameKey(set, seen), part);
});

test('a scene is drawn in metres whatever it is written in, and a small change of height moves nothing', () => {
  const tall = height => metresOf({cast: [{height}], props: []});
  assert.deepEqual([tall(1.7), tall(1.2), tall(2.4), tall(17), tall(170), tall(0.017)], [1, 1, 1, 0.1, 0.01, 100]);
  assert.equal(metresOf({cast: [], props: [{size: [1, 18, 2]}]}), 0.1);
  assert.equal(metresOf({cast: [], props: [{}]}), 1);
});

test('a light set is placed round the people and sized to them; the scene\'s own lights are left as they are', () => {
  const look = more => ({cast: [{at: [10, 0, 0], height: 2}, {at: [12, 0, 0], height: 4}], props: [], look: {light: 'studio', ...more}}), {lights, sky} = lightsOf(look());
  assert.deepEqual([lights.length, sky, lights[0].to], [3, LIGHT_SETS.studio.sky, [11, 2, 0]]);
  assert.ok(lights.every(l => l.shadow === true), 'a set throws its shadows');
  assert.deepEqual(lights[0].at, [11 - 2.4 * 4, 12, 2.8 * 4]);
  const own = [{kind: 'sun'}];
  assert.deepEqual(lightsOf(look({lights: own, sky: '#000000'})), {lights: own, sky: '#000000'});
  assert.throws(() => lightsOf(look({light: 'disco'})), /studio, day, evening/);
});

test('the store gives up its oldest frames past its limit, never one in use', t => {
  const out = tempDir('r3d', t), store = frameStore(out, SIZE), keys = ['a', 'b', 'c', 'd'].map(c => c.repeat(16));
  keys.forEach((key, i) => { const from = path.join(store.workFolder(), 'x.png'); writeFileSync(from, png(...SIZE)); assert.equal(store.take(key, from), true); utimesSync(store.file(key), 1000 + i, 1000 + i); });
  const each = statSync(store.file(keys[0])).size;
  assert.equal(store.prune([keys[0]], each * 2), 2);
  assert.deepEqual(keys.map(store.has), [true, false, false, true]);
  assert.throws(() => store.file('../out'), /not a frame's name/);
  const now = Date.now(); utimesSync(store.file(keys[3]), now / 1000 - 60, now / 1000 - 60);
  assert.equal(store.prune([keys[0]], each, now), 0, 'a minute old: another drawing may be waiting for it');
  assert.equal(store.prune([keys[0]], each, now + 2 * 60 * 60 * 1000), 1);
});

test('frames another drawing still needs are never given up for this one\'s, and a dry run gives up none', () => {
  const asked = [], run = dryRun => ({dryRun, keys: ['a'], first: new Map([['a', 0]]), keep: ['/x/render3d/b.png'], store: {file: key => `/x/render3d/${key}.png`, prune: used => { asked.push(used); return 0; }}});
  for (const dry of [false, true]) { const r = run(dry), s = {}; collect(r)(s); assert.deepEqual(r.frames, ['/x/render3d/a.png']); assert.equal(s.dropped, 0); }
  assert.deepEqual(asked, [['a', 'b']]);
});

test('the README\'s drawing and stages are the chart\'s own', () => {
  const file = new URL('../src/render3d/README.md', import.meta.url), readme = readFileSync(file, 'utf8'), own = describeChart(renderChart({})).replace(/^# .*\n+/, '').trim();
  const block = /(<!-- chart: .*? -->\n)([\s\S]*?)(\n<!-- \/chart -->)/;
  if (process.env.UPDATE_README) writeFileSync(file, readme.replace(block, (_, open, was, close) => open + own + close));
  else assert.equal(block.exec(readme)?.[2].trim(), own, 'the chart changed: run UPDATE_README=1 node --test test/render3d.test.mjs');
});
