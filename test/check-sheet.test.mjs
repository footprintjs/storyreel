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
import {INK, captionOf, footOf, sheetOf, stillsOf, tileOf, wrap} from '../src/render3d/sheet/paper.mjs';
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
  assert.deepEqual([0.04, 0.3, 0.7].map(seconds => momentsOf({seconds}).map(m => m.t)), [[0, 0.04], [0, 0.1, 0.2, 0.3], [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7]], 'no moment twice in a short one');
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

test('under each picture: which side, each moment it was seen at and no stretch between, and a fault\'s number, colour and fix', () => {
  const at = (...files) => stillsOf(files.map((file, t) => ({kind: 'moment', t, file}))).map(cell => captionOf(cell, [])[0].text);
  assert.deepEqual(at('a', 'a', 'b', 'b', 'b', 'a'), ['0 and 1 s: the same', '2, 3 and 4 s: the same', '5 s'], 'one that comes back is shown again');
  assert.deepEqual(captionOf({kind: 'side', side: 'left'}, []).map(x => x.text), ['left']);
  const found = [{level: 'error', message: 'none', fix: ''}, {level: 'warn', message: 'a floats, and 19 more like it', fix: 'move it', more: Array(12).fill('b floats')}, {level: 'note', message: 'c', fix: ''}], said = n => captionOf({kind: 'fault', n}, found).map(x => [x.text, x.ink]);
  assert.deepEqual([said(1), said(2), said(3)], [[['1. none', INK.error]], [['2. a floats, and 19 more like it', INK.warn], ['move it', INK.dim]], [['3. c', INK.note]]], 'how many more there are is said once');
});

test('a tall film\'s sheet: who it is about is whole from every side, and the corners round a fault are in its picture', async t => {
  const box = (name, x) => ({name, size: [0.5, 1.7, 0.5], at: [x, 0, 0]}), scene = frame => ({seconds: 1, frame, props: [box('one', -3), box('two', 3)], shots: [{at: 0, on: ['one', 'two'], from: 'front', size: 0.3}]});
  for (const frame of [[1080, 1920], [1280, 720], [600, 600]]) for (const {side, camera} of sidesOf(planScene3d(scene(frame)))) for (const x of [-3.25, 3.25]) for (const y of [0, 1.7]) for (const z of [-0.25, 0.25]) {
    const p = project([x, y, z], camera, frame); assert.ok(p.x > 0 && p.x < frame[0] && p.y > 0 && p.y < frame[1], `${frame} ${side}: ${[x, y, z]} is in the picture`);
  }
  const dir = tempDir('sheet', t), file = path.join(dir, 'p.png'), where = path.join(dir, 's.png');
  for (const size of [[40, 100], [100, 40]]) {
    const canvas = createCanvas(...size), c = canvas.getContext('2d'); c.fillStyle = '#0000ff'; c.fillRect(0, 0, ...size); writeFileSync(file, canvas.toBuffer('image/png'));
    writeFileSync(where, await sheetOf({title: 'x', cells: [{kind: 'fault', n: 1, t: 0, file}], findings: [{level: 'note', message: 'm', fix: ''}], report: {looked: [0], every: 0}, size, width: 16 * 5 + size[0] * 4}));
    const sheet = await pixelsOf(where), isMark = ([r, g, b]) => r > 200 && g > 120 && b < 120, top = 16 + 30 + 34; let inside = 0, outside = 0;
    for (let y = top; y < top + size[1]; y++) for (let x = 0; x < sheet.width; x++) if (isMark(sheet.at(x, y))) { if (x >= 16 && x < 16 + size[0]) inside++; else outside++; }
    assert.ok(inside > 20 && outside === 0, `${size}: ${inside} in it, ${outside} beside it`);
  }
});

test('a sheet stays one a person can open: a long list is cut and what is left out is counted, and a long name leaves room for what is said', async t => {
  const dir = tempDir('sheet', t), file = path.join(dir, 's.png'), draw = async (n, title = 'x', width = 640) => { writeFileSync(file, await sheetOf({title, cells: [], findings: Array.from({length: n}, (_, i) => ({level: 'warn', message: `thing ${i} floats`, fix: ''})), report: {looked: [0, 1], every: 1}, size: [100, 60], width})); return pixelsOf(file); };
  const [sixty, more, many] = [await draw(60), await draw(61), await draw(2000)];
  assert.equal(more.height, sixty.height + 19, 'one line that says how many more'); assert.equal(many.height, more.height);
  const long = await draw(3, 'a scene with a really long name of about sixty characters ok'), short = await draw(3);
  assert.ok(long.height > short.height, 'what is said goes under it');
  for (const sheet of [long, short]) for (let y = 0; y < sheet.height; y++) for (let x = 640 - 16; x < 640; x++) assert.deepEqual(sheet.at(x, y), GROUND, 'nothing runs off its edge');
});

test('the list at the foot is cut before a finding that would not be whole, and says how many it leaves out, those with a picture not among them', () => {
  const found = n => Array.from({length: n}, (_, i) => ({level: 'warn', message: `m${i + 1}`, fix: i % 2 ? '' : 'f'})), foot = (n, fold, pictured = []) => footOf(found(n), new Set(pictured), fold), three = text => [text, 'b', 'c'];
  assert.deepEqual(foot(3, text => [text], [2]).map(x => [x.n, x.line]), [[1, '1. m1 → f'], [3, '3. m3 → f']]);
  assert.deepEqual([foot(20, three).length, foot(20, three).at(-1).line], [60, '    c'], 'all of it fits');
  const cut = foot(25, text => (text.startsWith('20.') ? [...three(text), 'd'] : three(text)), [1, 25]);
  assert.deepEqual([cut.length, cut.at(-2).n, cut.at(-1).line], [59, 20, '… and 4 more: the list in words has them all'], '2 to 20, one of four lines among them; 21 would be cut in the middle');
});

test('no line is wider than its picture: a word that is, or a writing with no spaces, goes on in the next, no letter lost or cut in two', () => {
  const c = {measureText: text => ({width: [...text].length * 10})};
  assert.deepEqual(wrap(c, 'a cup', 40), ['a', 'cup']); assert.deepEqual(wrap(c, 'the superlongname floats', 80), ['the', 'superlon', 'gname', 'floats']);
  assert.deepEqual(wrap(c, '机の上のカップ', 30), ['机の上', 'のカッ', 'プ']);
  const joined = 'नि'.repeat(5), lines = wrap(c, joined, 50);
  assert.equal(lines.join(''), joined); assert.ok(lines.length > 1 && lines.every(line => line.startsWith('न')), 'a letter and its sign stay together');
  assert.deepEqual(wrap(c, 'ab', 5), ['a', 'b'], 'nor does it go on for ever where nothing fits');
});

test('a film that shows only a wall is told so, first of all', async t => {
  const scene = {...inRoom(tableScene()), shots: [{at: 0, on: ['table', 'cup'], from: {azimuth: 20, elevation: 5}, size: 0.1}]}, {text, findings: [first]} = await checkSheet3d(scene, {out: tempDir('sheet', t)});
  assert.equal(first.critic, 'hidden'); assert.match(text, /^2 things look wrong .*\n {2}1\. shot 1 \(table and cup\): the camera sees nothing of them: "walls" is in the way\n/);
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
  for (const [options, says] of [[undefined, /checkSheet3d\(scene, \{out: 'out'\}\)/], [[], /checkSheet3d: say where/], [{}, /checkSheet3d: out must be the folder/], [{out, width: 600}, /width must be an even number of pixels from 640 to 8192/], [{out, width: 641}, /even number/], [{out, width: 9000}, /to 8192/], [{out, name: '../x'}, /name must be a file's name/], [{out, name: ''}, /name must be/], [{out, name: 7}, /name must be/],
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
