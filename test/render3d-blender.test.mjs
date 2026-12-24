// Blender as a renderer (src/render3d/blender): how it is found, run, stopped and believed. A stand-in program answers
// here, so these hold with no Blender; the last test draws with a real one when STORYREEL_TEST_BLENDER names it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {saidBy} from '../src/render3d/blender/index.mjs';
import {blenderRenderer, checkSheet3d, renderScene3d} from '../src/render3d/index.mjs';
import {tileOf} from '../src/render3d/sheet/paper.mjs';
import {inRoom, tableScene} from './fixtures/table3d.mjs';
import {tempDir} from './tmp.mjs';

const {createCanvas, loadImage} = createRequire(import.meta.url)('@napi-rs/canvas');
const skip = process.platform === 'win32' ? 'the stand-in is a script with a #! line' : false;
const PNG = createCanvas(64, 36).toBuffer('image/png').toString('base64');
const scene = {seconds: 0.6, fps: 10, frame: [64, 36], cast: [{name: 'ana'}], shots: [{at: 0, on: 'ana', size: 0.6}]};

/** A program that says it is Blender and, given a job, does `body` with it: `draw(frame)` writes a picture and names it as scene.py does. */
function program(t, body = 'job.frames.forEach(draw);', version = 'Blender 4.5.0 LTS') {
  const file = path.join(tempDir('blender', t), 'blender');
  writeFileSync(file, `#!${process.execPath}
const fs = require('node:fs'), path = require('node:path');
if (process.argv[2] === '--version') { console.log(${JSON.stringify(version)} + '\\n\\tbuild date: 2025-07-15'); process.exit(0); }
const file = process.argv.at(-1), job = JSON.parse(fs.readFileSync(file, 'utf8'));
fs.appendFileSync(__filename + '.jobs', JSON.stringify({args: process.argv.slice(2, -1), file, ...job, frames: job.frames.length}) + '\\n');
const draw = f => { fs.writeFileSync(path.join(job.dir, f.key + '.png'), Buffer.from('${PNG}', 'base64')); console.log('FRAME ' + f.key + ' 0.1s'); };
${body}
`);
  chmodSync(file, 0o755);
  return {file, jobs: () => (existsSync(`${file}.jobs`) ? readFileSync(`${file}.jobs`, 'utf8').trim().split('\n').map(l => JSON.parse(l)) : [])};
}

test('it draws the frames asked for, with factory settings, shared between as many Blenders as asked', {skip}, async t => {
  const out = tempDir('r3d', t), {file, jobs} = program(t), r = await renderScene3d(scene, {out, renderer: blenderRenderer({blender: file, processes: 2}), quality: 'best'});
  assert.equal(r.drawn, 6);
  assert.deepEqual(jobs().map(j => j.frames), [3, 3]);
  const [{args, size, scale, quality, lights, dir}] = jobs();
  assert.ok(args.includes('--factory-startup') && args.includes('-b'), `${args}`);
  assert.deepEqual([size, scale, quality.engine, lights.length], [[64, 36], 1, 'traced', 3]);
  assert.ok(path.isAbsolute(dir) && !existsSync(dir), 'the folder it drew in is gone');
  const more = await renderScene3d(scene, {out, renderer: blenderRenderer({blender: file}), quality: 'best'});
  assert.equal(more.drawn, 0, 'how many Blenders draw is not part of a picture');
});

test('one that is missing, old, or not Blender is refused with what to do', {skip}, async t => {
  const find = blender => blenderRenderer({blender}).find();
  const none = await find(path.join(tempDir('blender', t), 'nowhere'));
  assert.equal(none.found, false); assert.match(none.fix, /install Blender 4\.2 or newer .* STORYREEL_BLENDER/);
  assert.match((await find(program(t, '', 'Blender 3.6.1').file)).why, /Blender 3\.6\.1 is older than 4\.2/);
  assert.match((await find(program(t, '', 'ImageMagick 7').file)).why, /does not say it is Blender/);
  assert.equal((await find(program(t).file)).version, 'Blender 4.5.0 LTS');
});

test('its fingerprint is its version, its code, its letters and its glow: what another picture could come from', {skip}, async t => {
  const {file} = program(t), font = path.join(tempDir('font', t), 'a.ttf'), of = async more => (await blenderRenderer({blender: file, ...more}).find()).fingerprint, own = await of();
  assert.equal(await of(), own); assert.equal(await of({processes: 3}), own);
  assert.notEqual(await of({bloom: 0}), own);
  writeFileSync(font, 'one'); const one = await of({fonts: {plain: font}}); writeFileSync(font, 'two');
  assert.notEqual(one, own); assert.notEqual(await of({fonts: {plain: font}}), one, 'another file under the same name');
  assert.notEqual((await blenderRenderer({blender: program(t, '', 'Blender 5.2.2 LTS').file}).find()).fingerprint, own);
  assert.match((await blenderRenderer({blender: file, fonts: {mono: `${font}x`}}).find()).why, /font for mono letters cannot be read \(ENOENT\)/);
});

test('when it fails, its own reason is said: the error, not what Blender prints as it leaves', {skip}, async t => {
  const {file} = program(t, `console.error('Traceback:'); console.error("ValueError: no such paint"); console.log('Blender quit'); process.exit(1);`);
  await assert.rejects(renderScene3d(scene, {out: tempDir('r3d', t), renderer: blenderRenderer({blender: file})}), /blender could not draw the rest \(Blender ended with 1: ValueError: no such paint\) — 0 of 6/);
});

test('nor what it prints last of all: that a script failed', {skip}, async t => {
  const run = async body => renderScene3d(scene, {out: tempDir('r3d', t), renderer: blenderRenderer({blender: program(t, `${body}; console.error("Error: script failed, file: '/x/scene.py', exiting."); process.exit(1);`).file})});
  await assert.rejects(run(`console.error('Traceback:'); console.error('numpy.linalg.LinAlgError: singular')`), /ended with 1: numpy\.linalg\.LinAlgError: singular\)/);
  await assert.rejects(run(`console.log('no room left')`), /ended with 1: no room left\)/);
  await assert.rejects(run(''), /ended with 1: Error: script failed/, 'when it is all there is, it is said');
});

test('a frame that cannot be kept stops Blender and is said: it never takes this process with it', {skip}, async t => {
  const out = tempDir('r3d', t), {file, jobs} = program(t, `fs.writeFileSync(__filename + '.pid', String(process.pid)); job.frames.forEach(draw); if (job.frames.length === 1) setInterval(() => {}, 1000);`), renderer = blenderRenderer({blender: file});
  const {frames} = await renderScene3d(scene, {out, renderer});
  rmSync(frames[2]); mkdirSync(frames[2]);
  await assert.rejects(renderScene3d(scene, {out, renderer}), /blender could not draw the rest \(a frame cannot be kept: .*\) — 5 of 6/s);
  assert.deepEqual(jobs().map(j => j.frames), [6, 1]);
  assert.throws(() => process.kill(Number(readFileSync(`${file}.pid`, 'utf8')), 0), {code: 'ESRCH'}, 'it is not left running');
});

test('one that gives no answer is not waited for: past its time, or once told to stop', {skip}, async t => {
  const file = path.join(tempDir('blender', t), 'blender'), stop = new AbortController();
  writeFileSync(file, `#!${process.execPath}\nsetInterval(() => {}, 1000);\n`); chmodSync(file, 0o755);
  assert.deepEqual(await saidBy(file, ['--version'], {most: 300}), {why: 'blender --version gave no answer in 0.3 seconds'});
  setTimeout(() => stop.abort(), 100);
  await assert.rejects(renderScene3d(scene, {out: tempDir('r3d', t), renderer: blenderRenderer({blender: file}), signal: stop.signal}), /stopped before a frame was drawn/);
});

test('one that dies half way is started again for the rest', {skip}, async t => {
  const {file, jobs} = program(t, `job.frames.slice(0, 4).forEach(draw); if (job.frames.length > 2) process.exit(11);`);
  const {drawn} = await renderScene3d(scene, {out: tempDir('r3d', t), renderer: blenderRenderer({blender: file})});
  assert.equal(drawn, 6); assert.deepEqual(jobs().map(j => j.frames), [6, 2]);
});

test('told to stop, Blender is stopped too', {skip}, async t => {
  const {file} = program(t, `fs.writeFileSync(__filename + '.pid', String(process.pid)); draw(job.frames[0]); setInterval(() => {}, 1000);`), stop = new AbortController();
  await assert.rejects(renderScene3d(scene, {out: tempDir('r3d', t), renderer: blenderRenderer({blender: file}), signal: stop.signal, onProgress: ({done}) => { if (done === 1) stop.abort(); }}), /stopped — 1 of 6/);
  assert.throws(() => process.kill(Number(readFileSync(`${file}.pid`, 'utf8')), 0), {code: 'ESRCH'}, 'it is not left running');
});

test('a script round Blender that does not hand over to it is stopped as well, and what is in it soon after', {skip}, async t => {
  const {file} = program(t, `fs.writeFileSync(__filename + '.pid', String(process.pid)); process.stdout.on('error', () => process.exit(1)); draw(job.frames[0]); setInterval(() => console.log('drawing'), 100);`), round = path.join(tempDir('blender', t), 'blender'), stop = new AbortController();
  writeFileSync(round, `#!/bin/sh\n"${file}" "$@"\nexit $?\n`); chmodSync(round, 0o755);
  await assert.rejects(renderScene3d(scene, {out: tempDir('r3d', t), renderer: blenderRenderer({blender: round}), signal: stop.signal, onProgress: ({done}) => { if (done === 1) stop.abort(); }}), /stopped — 1 of 6/);
  const inner = Number(readFileSync(`${file}.pid`, 'utf8')), left = () => { try { process.kill(inner, 0); return true; } catch { return false; } };
  for (let i = 0; i < 50 && left(); i++) await new Promise(r => setTimeout(r, 100));
  assert.equal(left(), false, 'nobody hears it, so it ends');
});

test('what Blender writes for itself is in the folder it draws in, and goes with it', {skip}, async t => {
  const {file} = program(t, `fs.writeFileSync(__filename + '.temp', [process.env.TMPDIR, process.env.TMP, process.env.TEMP, job.dir].join('\\n')); fs.mkdirSync(path.join(process.env.TMPDIR, 'blender_x')); job.frames.forEach(draw);`);
  await renderScene3d(scene, {out: tempDir('r3d', t), renderer: blenderRenderer({blender: file})});
  const temps = readFileSync(`${file}.temp`, 'utf8').split('\n');
  assert.equal(new Set(temps).size, 1, `${temps}`); assert.equal(existsSync(temps[0]), false);
});

test('its options are checked', () => {
  for (const [options, says] of [[{blender: ''}, /path of the program/], [{processes: 0}, /1 to 16/], [{processes: 1.5}, /1 to 16/], [{bloom: 2}, /0 to 1/], [{fonts: {serif: 'x'}}, /plain, mono/], [{fonts: null}, /plain, mono/]]) assert.throws(() => blenderRenderer(options), says);
});

const real = process.env.STORYREEL_TEST_BLENDER;
test('a real Blender draws what the scene says: a red box where it stands, the sky where nothing is', {skip: real ? false : 'name one in STORYREEL_TEST_BLENDER'}, async t => {
  const red = {seconds: 0.1, fps: 10, frame: [96, 54], props: [{name: 'box', at: [0, 0, 0], size: [1, 1, 1], colours: {body: '#e01010'}}], look: {light: 'studio', sky: '#1030c0'}, shots: [{at: 0, on: 'box', size: 0.5}]};
  // a folder may be called anything: Blender fills in {…} in the path of a render, and must not in ours
  const out = path.join(tempDir('r3d', t), 'a {blend_name} b'), {frames, size} = await renderScene3d(red, {out, renderer: blenderRenderer({blender: real}), quality: 'draft'});
  const ctx = createCanvas(...size).getContext('2d'); ctx.drawImage(await loadImage(frames[0]), 0, 0);
  const at = (x, y) => [...ctx.getImageData(x, y, 1, 1).data], [r, g, b] = at(48, 27), sky = at(4, 4);
  assert.ok(r > 60 && r > 2 * g && r > 2 * b, `the box is red: ${[r, g, b]}`); assert.ok(sky[2] > 2 * sky[0], `the sky is blue: ${sky}`);
});

/** One frame of a real Blender: how light a pixel is, 0 to 765, and the picture's size. */
async function drawnBy(intent, t, quality = 'draft') {
  const {frames, size} = await renderScene3d({seconds: 0.1, fps: 10, frame: [240, 240], ...intent}, {out: tempDir('r3d', t), renderer: blenderRenderer({blender: real, bloom: 0}), quality});
  const ctx = createCanvas(...size).getContext('2d'); ctx.drawImage(await loadImage(frames[0]), 0, 0);
  const {data} = ctx.getImageData(0, 0, ...size); return {size, light: (x, y) => { const i = (y * size[0] + x) * 4; return data[i] + data[i + 1] + data[i + 2]; }};
}
const ball = {paints: {dark: {colour: '#5b4030', rough: 0.1}}, parts: [{ball: 0.1, at: [0, 0.1, 0], paint: 'dark'}]};
test('a real Blender draws a glossy ball with no line down its middle', {skip: real ? false : 'name one in STORYREEL_TEST_BLENDER'}, async t => {
  const big = {...ball, parts: [{ball: 1, at: [0, 0, 0], paint: 'dark'}]};
  const {light, size: [w, h]} = await drawnBy({models: {ball: big}, props: [{name: 'ball', model: 'ball', at: [0, 0, 0]}], look: {light: 'studio'}, shots: [{at: 0, on: 'ball', size: 0.9, from: {azimuth: 14, elevation: 4}, blur: 0}]}, t);
  // below its middle, where no lamp shines back: what is lighter than a few pixels to both sides of it is a line
  let line = 0; for (let y = Math.round(h * 0.55); y < h * 0.9; y++) for (let x = Math.round(w * 0.25); x < w * 0.75; x++) if (light(x, y) - Math.max(light(x - 4, y), light(x + 4, y)) > 3) line++;
  assert.ok(line < 60, `${line} pixels of a line`);
});
for (const quality of ['draft', 'best']) test(`a real Blender lets a lamp with no shadow shine through a wall, and no other (${quality})`, {skip: real ? false : 'name one in STORYREEL_TEST_BLENDER'}, async t => {
  // a wall between the lamp and the floor behind it, seen from above: the floor on the left of the wall is lit, on its right it is not
  const paints = {white: {colour: '#ffffff', rough: 1}}, models = {floor: {paints, parts: [{box: [6, 0.1, 6], at: [0, 0.05, 0], paint: 'white'}]}, wall: {paints, parts: [{box: [0.1, 1.5, 6], at: [0, 0.75, 0], paint: 'white'}]}};
  const lit = async shadow => { const {light} = await drawnBy({models, props: [{name: 'floor', model: 'floor'}, {name: 'wall', model: 'wall', at: [0, 0.1, 0]}], look: {sky: '#000000', lights: [{kind: 'bulb', at: [-1.2, 1, 0], size: 0.05, power: 60, ...shadow}]}, shots: [{at: 0, on: 'floor', from: {azimuth: 0, elevation: 80}, size: 0.8, focus: 'all'}]}, t, quality); return {near: light(80, 120), behind: light(150, 120)}; };
  const usual = await lit({}), through = await lit({shadow: false});
  assert.ok(usual.near > 150 && usual.behind < usual.near / 5, `usually the floor behind the wall is dark: ${JSON.stringify(usual)}`);
  assert.ok(through.behind > usual.near / 4 && through.behind > usual.behind * 4, `with no shadow it is lit: ${JSON.stringify(through)}`);
});

test('a real Blender draws what is looked at from close by on a very wide floor', {skip: real ? false : 'name one in STORYREEL_TEST_BLENDER'}, async t => {
  const {light, size: [w, h]} = await drawnBy({models: {ball}, props: [{name: 'ball', model: 'ball', at: [0, 0, 0]}, {name: 'floor', size: [200, 0.02, 200], at: [0, -0.02, 0]}], look: {light: 'studio', sky: '#dfe6ea'}, shots: [{at: 0, on: 'ball', size: 0.9, lens: 'long', from: {azimuth: 14, elevation: 4}}]}, t);
  assert.ok(light(w / 2, Math.round(h * 0.6)) < light(4, 4) * 0.6, `the dark ball is there: ${light(w / 2, Math.round(h * 0.6))} against ${light(4, 4)} beside it`);
});
test('a real Blender cuts a room open for the sides of a check sheet, and leaves it whole for the film\'s own camera after them', {skip: real ? false : 'name one in STORYREEL_TEST_BLENDER'}, async t => {
  // the film's camera stands just outside the room, nearer to its wall than the sides are cut open: the wall is all it may see
  const scene = inRoom(tableScene(0.02, {frame: [160, 90], look: {light: 'studio'}, shots: [{at: 0, on: ['table', 'cup'], from: {azimuth: 0, elevation: 5}, size: 0.5}]})), {file, renderer, drawn} = await checkSheet3d(scene, {out: tempDir('sheet', t), renderer: blenderRenderer({blender: real, bloom: 0}), width: 960});
  assert.deepEqual([renderer.name, drawn], ['blender', 7], 'four sides, one moment, and two faults: the cup floats, and the film shows only a wall');
  const picture = await loadImage(file), ctx = createCanvas(picture.width, picture.height).getContext('2d'), wide = tileOf(960), tall = 2 * Math.round(wide * 90 / 160 / 2), top = 16 + 30 + 34, below = top + tall + 8 + 19 + 16 + 34; ctx.drawImage(picture, 0, 0);
  const count = (x, y) => { const {data} = ctx.getImageData(x + wide * 0.25, y + tall * 0.2, wide * 0.5, tall * 0.6), n = {red: 0, blue: 0, all: data.length / 4}; for (let i = 0; i < data.length; i += 4) { const [r, g, b] = data.slice(i, i + 3); if (r > 50 && r > 2 * g && r > 2 * b) n.red++; if (b > 40 && b > 1.5 * r && b > 1.3 * g) n.blue++; } return n; };
  for (let i = 0; i < 4; i++) { const {red} = count(16 + i * (wide + 16), top); assert.ok(red >= 4, `side ${i + 1}: the cup is seen (${red} pixels)`); }
  const film = count(16, below); assert.ok(film.red === 0 && film.blue > film.all * 0.9, `the wall stands before it: ${JSON.stringify(film)}`);
});
