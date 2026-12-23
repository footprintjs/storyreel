// The check sheet (src/render3d/sheet): one picture of a 3D scene from four sides, at eight moments and close to each fault, and what
// is wrong in words. Whether a thing floats is footprint-story's to know, and tested there; here, what is shown of it, where, and how it is told.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync, realpathSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {describeChart} from 'footprintjs';
import {buildScene3d, drawScene3d, planScene3d, sceneAt} from 'footprint-story/scene3d';
import {project} from 'footprint-story/shot';
import {checkSheet3d, renderScene3d, sheetChart, sketchRenderer} from '../src/render3d/index.mjs';
import {FAULTS, MOMENTS, faultsOf, momentsOf, sidesOf} from '../src/render3d/sheet/views.mjs';
import {sheetOf, tileOf} from '../src/render3d/sheet/paper.mjs';
import {findingsOf, textOf, verdictOf} from '../src/render3d/sheet/words.mjs';
import {pngSize} from '../src/render3d/store.mjs';
import {listRuns, logText} from '../src/runlog.mjs';
import {inRoom, tableScene} from './fixtures/table3d.mjs';
import {tempDir} from './tmp.mjs';

const {createCanvas, loadImage} = createRequire(import.meta.url)('@napi-rs/canvas');
/** A picture's pixels: at(x, y) → [r, g, b], and how many are pure red. */
async function pixelsOf(file) {
  const picture = await loadImage(file), ctx = createCanvas(picture.width, picture.height).getContext('2d'); ctx.drawImage(picture, 0, 0);
  const {data} = ctx.getImageData(0, 0, picture.width, picture.height);
  const reds = () => { let n = 0; for (let i = 0; i < data.length; i += 4) if (data[i] === 255 && data[i + 1] === 0 && data[i + 2] === 0) n++; return n; };
  return {width: picture.width, height: picture.height, reds, at: (x, y) => [...data.slice((y * picture.width + x) * 4, (y * picture.width + x) * 4 + 3)]};
}
const isRed = ([r, g, b]) => r > 60 && r > g * 2 && r > b * 2;
const GROUND = [32, 35, 42];   // the sheet's own, behind the pictures

test('a scene with a floating cup: one sheet, the fault in words with its fix, and a second time nothing is drawn', async t => {
  const out = tempDir('sheet', t), told = [], r = await checkSheet3d(tableScene(0.02), {out, name: 'desk', onProgress: p => told.push(p)});
  assert.equal(r.file, path.join(realpathSync(out), 'desk.check.png')); assert.equal(pngSize(r.file)[0], 1600);
  assert.equal(r.text, '1 thing looks wrong — looked at 5 moments, at most 0.5 s apart\n  1. "cup" floats 2 cm above "table"\n     → lower it 2 cm: its foot at 0.75 high');
  assert.deepEqual(r.findings.map(f => [f.critic, f.level, f.thing, f.on, f.more]), [['floats', 'warn', 'cup', 'table', []]]);
  assert.deepEqual([r.looked.length, r.every, r.drawn, r.kept, r.unsaved, r.renderer.name], [5, 0.5, 6, 0, null, 'sketch'], 'four sides, one moment (nothing moves) and the fault');
  assert.deepEqual(told.at(-1), {done: 6, of: 6}); assert.equal(r.plan.seconds, 2);
  const again = await checkSheet3d(tableScene(0.02), {out, name: 'desk'});
  assert.deepEqual([again.drawn, again.kept, again.text], [0, 6, r.text]);
  assert.ok(readFileSync(again.file).length > 0);
});

test('one that stands where it should says so, and its sheet has no fault on it', async t => {
  const out = tempDir('sheet', t), r = await checkSheet3d(tableScene(), {out});
  assert.equal(r.file, path.join(realpathSync(out), 'scene.check.png'));
  assert.equal(r.text, 'nothing looks wrong — looked at 5 moments, at most 0.5 s apart'); assert.deepEqual([r.findings.length, r.drawn], [0, 5]);
});

test('the sides show what the scene is about, whole, and the walls of a room are cut away from before it', async t => {
  const plan = planScene3d(inRoom(tableScene())), sides = sidesOf(plan), corners = [[-0.6, 0], [0.6, 0.75]].flatMap(([x, y]) => [-0.35, 0.35].map(z => [x, y, z]));
  assert.deepEqual(sides.map(s => s.side), ['front', 'right', 'back', 'left']); assert.ok(sides.every(s => s.kind === 'side' && s.t === 1));
  for (const {side, camera} of sides) for (const p of corners) { const at = project(p, camera, [160, 90]); assert.ok(at.x > 0 && at.x < 160 && at.y > 0 && at.y < 90, `${side}: ${p} is in the picture`); }
  const at = (list, name) => list.find(s => s.side === name).camera.azimuth;
  assert.deepEqual(['front', 'right', 'back', 'left'].map(name => Math.round(at(sides, name) * 180 / Math.PI)), [0, 90, 180, -90]);
  // drawn: with the cut the red cup is seen on its table in the middle of the picture; without it, from outside the room, the blue wall
  const r = await checkSheet3d(inRoom(tableScene()), {out: tempDir('sheet', t), width: 800}), sheet = await pixelsOf(r.file), tile = tileOf(800), tall = 2 * Math.round(tile * 90 / 160 / 2);
  for (let i = 0; i < 4; i++) {
    let red = 0; const x0 = 16 + i * (tile + 16), y0 = 16 + 30 + 34;
    for (let y = Math.floor(tall * 0.2); y < tall * 0.8; y++) for (let x = Math.floor(tile * 0.3); x < tile * 0.7; x++) { const c = sheet.at(x0 + x, y0 + y); if (isRed(c)) red++; }
    assert.ok(red >= 4, `picture ${i + 1}: the cup is seen (${red} pixels)`);
  }
});

test('a scene with nobody in it and nothing named by a shot is seen from its sides too, and an empty one from none', () => {
  const plan = {seconds: 2, cast: [], props: [], moves: [], camera: []};
  assert.deepEqual(sidesOf(plan), []);
  const alone = planScene3d({seconds: 1, frame: [160, 90], cast: [{name: 'ana'}], shots: [{at: 0, on: 'ana.face', size: 0.5}]}), [front] = sidesOf(alone);
  const {things: [ana]} = sceneAt(alone, alone.moves, 0.5, ['ana']);
  assert.ok(ana && project([0, 1.6, 0], front.camera, [160, 90]).y > 0 && project([0, 0, 0], front.camera, [160, 90]).y < 90, 'a shot of a face is about the whole of them');
});

test('the moments run from the scene\'s first to its last, and each fault keeps its number in the whole list', () => {
  const moments = momentsOf({seconds: 7});
  assert.equal(moments.length, MOMENTS); assert.deepEqual([moments[0].t, moments.at(-1).t], [0, 7]);
  assert.ok(moments.every((m, i) => i === 0 || Math.abs(m.t - moments[i - 1].t - 1) < 1e-9) && moments.every(m => m.camera === undefined), 'spread evenly, through the scene\'s own camera');
  const view = {target: [0, 0, 0]}, found = Array.from({length: 12}, (_, i) => (i % 5 === 1 ? {at: i} : {at: i, view})), faults = faultsOf(found);
  assert.deepEqual(faults.map(f => f.n), [1, 3, 4, 5, 6, 8, 9, 10]); assert.equal(faults.length, FAULTS);
  assert.ok(faults.every(f => f.t === f.n - 1 && f.camera === view));
});

test('both checks make one list, the worst first, one with a picture before one without; more like it are said under it', () => {
  const place = (level, message, more) => ({level, message, fix: 'move it', at: 1, view: {}, ...(more ? {more} : {})}), camera = (level, message) => ({level, message, fix: 'turn it', at: 2, on: 'ana', critic: 'horizon'});
  const report = {findings: [place('warn', 'a floats', ['b floats', 'c floats']), place('note', 'd is in e')], looked: [0, 1, 2], every: 1}, findings = findingsOf({findings: [camera('note', 'tilted'), camera('error', 'nobody is seen'), camera('warn', 'too near')]}, report);
  assert.deepEqual(findings.map(f => f.message), ['nobody is seen', 'a floats', 'too near', 'd is in e', 'tilted']);
  assert.ok(Object.isFrozen(findings) && findings.every(f => Object.isFrozen(f) && Array.isArray(f.more)));
  assert.equal(textOf(findings, report), ['3 things look wrong, 2 things to know — looked at 3 moments, at most 1 s apart', '  1. nobody is seen', '     → turn it', '  2. a floats', '     → move it', '     · b floats', '     · c floats', '  3. too near', '     → turn it', '  4. (to know) d is in e', '     → move it', '  5. (to know) tilted', '     → turn it'].join('\n'));
  assert.equal(verdictOf(findings.slice(3, 4), {looked: [0.25], every: 0}), 'nothing looks wrong, 1 thing to know — looked at 0.3 s');
});

test('the sheet has its pictures in rows of four, in order, moments that look the same once, and what has no picture in words at its foot', async t => {
  const dir = tempDir('sheet', t), size = [100, 60], width = 16 * 5 + 400, colours = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'], files = colours.map((colour, i) => {
    const canvas = createCanvas(...size), c = canvas.getContext('2d'), file = path.join(dir, `${i}.png`); c.fillStyle = colour; c.fillRect(0, 0, ...size); writeFileSync(file, canvas.toBuffer('image/png')); return file; });
  const finding = (message, more = []) => ({level: 'warn', message, fix: '', more}), report = {looked: [0], every: 0};
  const cells = [...['front', 'right', 'back', 'left'].map((side, i) => ({kind: 'side', side, t: 1, file: files[i]})), ...[0, 1, 2, 3].map(t => ({kind: 'moment', t, file: files[t === 3 ? 5 : 4]})), {kind: 'fault', n: 2, t: 0, file: files[0]}];
  const draw = async findings => { const file = path.join(dir, 'sheet.png'); writeFileSync(file, await sheetOf({title: 'x', cells, findings, report, size, width})); return pixelsOf(file); };
  const few = await draw([finding('one with no picture'), finding('two')]), middle = (sheet, i, y) => sheet.at(16 + i * 116 + 50, y + 30);
  const sides = 16 + 30 + 34, moments = sides + 60 + 8 + 19 + 16 + 34;
  assert.deepEqual([0, 1, 2, 3].map(i => middle(few, i, sides)), [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0]]);
  assert.deepEqual([0, 1, 2].map(i => middle(few, i, moments)), [[255, 0, 255], [0, 255, 255], GROUND], 'three moments alike are one picture');
  assert.equal(few.width, width);
  const more = await draw([finding('one with no picture'), finding('two'), finding('three '.repeat(60)), finding('four')]);
  assert.ok(more.height >= few.height + 3 * 19, `every one is written, the long one on as many lines as it needs (${few.height} → ${more.height})`);
  assert.equal(tileOf(1600), 380); assert.equal(tileOf(1599) % 2, 0, 'a renderer takes an even width');
});

test('any scene of cups and any list of faults makes a sheet: no picture is left out and none is drawn over its neighbour', async t => {
  let seed = 7; const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const dir = tempDir('sheet', t), size = [40, 24], file = path.join(dir, 'p.png'), canvas = createCanvas(...size), c = canvas.getContext('2d'); c.fillStyle = '#ff0000'; c.fillRect(0, 0, ...size); writeFileSync(file, canvas.toBuffer('image/png'));
  for (let round = 0; round < 25; round++) {
    const words = () => Array.from({length: Math.floor(random() * 30)}, () => 'm'.repeat(1 + Math.floor(random() * 14))).join(' '), findings = Array.from({length: Math.floor(random() * 14)}, () => ({level: ['error', 'warn', 'note'][Math.floor(random() * 3)], message: words(), fix: random() < 0.5 ? words() : '', more: random() < 0.3 ? ['x'] : [], at: 0, ...(random() < 0.7 ? {view: {}} : {})}));
    const faults = faultsOf(findings), cells = [...(random() < 0.8 ? ['front', 'right', 'back', 'left'].map(side => ({kind: 'side', side, t: 0, file})) : []), {kind: 'moment', t: 0, file}, ...faults.map(f => ({...f, file}))], where = path.join(dir, `s${round}.png`);
    writeFileSync(where, await sheetOf({title: 'x', cells, findings, report: {looked: [0], every: 0}, size, width: 16 * 5 + 160}));
    const red = (await pixelsOf(where)).reds(), whole = size[0] * size[1], pictures = cells.length;
    assert.ok(red > (pictures - faults.length) * whole + faults.length * whole * 0.9 - 1 && red <= pictures * whole, `round ${round}: ${pictures} pictures, ${red / whole} of them seen`);
  }
});

test('the frames of the sheet are beside the film\'s, and neither is taken for the other', async t => {
  const out = tempDir('sheet', t), scene = tableScene(), film = await renderScene3d(scene, {out, renderer: sketchRenderer(), width: tileOf(1600), quality: 'draft'}), sheet = await checkSheet3d(scene, {out});
  assert.equal(film.drawn, 1); assert.deepEqual([sheet.drawn, sheet.kept], [4, 1], 'the moment is the very picture the film has; the four sides are their own');
  assert.equal((await renderScene3d(scene, {out, renderer: sketchRenderer(), width: tileOf(1600), quality: 'draft'})).drawn, 0);
});

test('the run is in the log with what was found and why, a refused one too', async t => {
  const out = tempDir('sheet', t); await checkSheet3d(tableScene(0.02), {out});
  const [run] = listRuns(out); assert.equal(run.feature, 'check-scene'); assert.match(run.summary, /^1 thing looks wrong/);
  assert.match(logText(out, {run: 1, only: 'steps', all: true}), /"cup" floats 2 cm above "table"/);
  const none = {name: 'none', find: async () => ({found: false, why: 'Paint is not here', fix: 'install Paint'}), draw: async () => ({trouble: null})};
  await assert.rejects(checkSheet3d(tableScene(), {out, renderer: none}), /^Error: checkSheet3d: Paint is not here — install Paint$/);
  assert.match(listRuns(out)[0].summary, /failed/); assert.equal(readdirSync(out).filter(f => f.endsWith('.png')).length, 1, 'and leaves no sheet');
});

test('one told to stop, or whose renderer cannot go on, says so in its own name', async t => {
  const out = tempDir('sheet', t), full = {name: 'full', find: async () => ({found: true, version: '1', fingerprint: 'a'}), draw: async () => ({trouble: 'the disk is full'})};
  await assert.rejects(checkSheet3d(tableScene(), {out, renderer: full}), /checkSheet3d: full could not draw the rest \(the disk is full\) — 0 of 5 pictures/);
  await assert.rejects(checkSheet3d(tableScene(), {out, signal: AbortSignal.abort()}), /checkSheet3d: stopped before a frame was drawn/);
  assert.equal(existsSync(path.join(out, 'scene.check.png')), false);
});

test('a scene written in centimetres tells its lengths in them when `metres` says so', async t => {
  const box = (name, at, size) => ({name, at, size}), scene = {seconds: 1, frame: [160, 90], props: [box('desk', [0, 0, 0], [120, 75, 70]), box('mug', [0, 77, 0], [8, 10, 8])], shots: [{at: 0, on: ['desk', 'mug'], from: {azimuth: 15, elevation: 20}, size: 0.6}]};
  const {text} = await checkSheet3d(scene, {out: tempDir('sheet', t), metres: 0.01});
  assert.match(text, /"mug" floats 2 cm above "desk"\n     → lower it 2 cm: its foot at 75 high/);
});

test('what a sheet of a poster shows is the picture given for it, and one with none is refused in the sheet\'s name', async t => {
  const out = tempDir('sheet', t), poster = createCanvas(8, 8), c = poster.getContext('2d'); c.fillStyle = '#ff0000'; c.fillRect(0, 0, 8, 8);
  const print = {paints: {print: {picture: 'art', colour: '#000000', glow: 1}}, parts: [{sheet: [1, 1], at: [0, 1, 0], paint: 'print'}]}, scene = {seconds: 1, frame: [160, 90], models: {print}, props: [{name: 'poster', model: 'print'}], shots: [{at: 0, on: 'poster', size: 0.8}]};
  await assert.rejects(checkSheet3d(scene, {out}), /^\w*Error: checkSheet3d: .*art/);
  const {file} = await checkSheet3d(scene, {out, pictures: {art: poster.toBuffer('image/png')}, width: 800}), sheet = await pixelsOf(file);
  assert.ok(isRed(sheet.at(16 + tileOf(800) / 2, 16 + 30 + 34 + 50)));
});

test('every option is checked before anything is made, in the sheet\'s own name', async t => {
  const out = path.join(tempDir('sheet', t), 'none');
  for (const [options, says] of [[undefined, /checkSheet3d\(scene, \{out: 'out'\}\)/], [[], /checkSheet3d: say where/], [{}, /checkSheet3d: out must be the folder/], [{out, width: 600}, /at least 640 pixels/], [{out, width: 641}, /even number/], [{out, name: '../x'}, /name must be a file's name/], [{out, name: ''}, /name must be/], [{out, name: 7}, /name must be/],
    [{out, metres: 0}, /metres must be how many metres/], [{out, metres: '1'}, /metres must be/], [{out, metres: Infinity}, /metres must be/], [{out, quality: 'fine'}, /checkSheet3d: quality must be one of draft, good, best/], [{out, times: [1]}, /checkSheet3d: "times" is not one of its options: use .*name, metres/], [{out, renderer: {}}, /checkSheet3d: renderer must be/], [{out, onProgress: 1}, /checkSheet3d: onProgress/]]) await assert.rejects(checkSheet3d(tableScene(), options), says);
  await assert.rejects(checkSheet3d({...tableScene(), shots: [{at: 0, on: 'nobody'}]}, {out: tempDir('sheet', t)}), /nobody/);
  assert.equal(existsSync(out), false);
});

test('the scene given is left as it was, and each fault\'s picture is the check\'s own view of it', async t => {
  const scene = tableScene(0.02), was = structuredClone(scene), {findings: [cup], plan} = await checkSheet3d(scene, {out: tempDir('sheet', t)});
  assert.deepEqual(scene, was);
  const built = buildScene3d(plan, scene.models), {eye, camera} = drawScene3d(built, cup.at, cup.view), at = project([0, 0.8, 0], camera, [160, 90]);
  assert.ok(eye[1] > 0 && Math.abs(at.x - 80) < 30 && Math.abs(at.y - 45) < 30, 'the cup is near the middle of it');
});

test('the README\'s drawing and stages are the sheet\'s own chart', () => {
  const file = new URL('../src/render3d/sheet/README.md', import.meta.url), readme = readFileSync(file, 'utf8'), own = describeChart(sheetChart({})).replace(/^# .*\n+/, '').trim();
  const block = /(<!-- chart: .*? -->\n)([\s\S]*?)(\n<!-- \/chart -->)/;
  if (process.env.UPDATE_README) writeFileSync(file, readme.replace(block, (_, open, was, close) => open + own + close));
  else assert.equal(block.exec(readme)?.[2].trim(), own, 'the chart changed: run UPDATE_README=1 node --test test/check-sheet.test.mjs');
});
