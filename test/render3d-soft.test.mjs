// What bends in a drawn 3D scene (src/render3d): a skin where its bones have it, its paints running into one another, a cloth
// where its points are, and fur. The sketch is judged by single pixels; Blender by what it is given, and by a real one when
// STORYREEL_TEST_BLENDER names it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {chmodSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {buildScene3d, drawScene3d, planScene3d} from 'footprint-story/scene3d';
import {fox} from '../examples/fox3d-model.mjs';
import {blenderRenderer, renderScene3d, sketchRenderer} from '../src/render3d/index.mjs';
import {readPicture} from '../src/render3d/png.mjs';
import {facesOf} from '../src/render3d/sketch/faces.mjs';
import {paintSketch} from '../src/render3d/sketch/index.mjs';
import {tempDir} from './tmp.mjs';

const {createCanvas} = createRequire(import.meta.url)('@napi-rs/canvas');
const SIZE = [160, 90], HERE = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], moved = (x, y, z) => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z];
const COLOURS = {red: [255, 0, 0], blue: [0, 0, 255], yellow: [255, 255, 0], black: [0, 0, 0], purple: [128, 0, 128]};
const named = rgb => Object.entries(COLOURS).map(([name, c]) => [name, Math.hypot(...c.map((v, i) => v - rgb[i]))]).sort((a, b) => a[1] - b[1])[0][0];
const paint = (colour, more) => ({colour, show: 1, glow: 1, ...more}), PAINTS = {red: paint('#ff0000'), blue: paint('#0000ff'), rim: paint('#ffff00')};
/** What the sketch puts at pixels of one frame, the camera straight ahead and ten back: 9 pixels a unit. */
function seen(objects, at, points, more = {}) {
  const ctx = createCanvas(...SIZE).getContext('2d');
  paintSketch(ctx, {paints: PAINTS, objects, sky: '#000000', pictures: {}}, {camera: {target: [0, 0, 0], focal: 1, shift: [0, 0]}, eye: [0, 0, 10], at, lit: {}, shown: {}, holes: {}, pictured: {}, ...more}, SIZE);
  return points.map(([x, y]) => named([...ctx.getImageData(x, y, 1, 1).data.slice(0, 3)]));
}
/** A flat skin of three squares in a row, 2 units each, seen from in front: its left half is red and on bone 0, its right blue and on bone 1, and they meet in the middle square. */
const strip = {kind: 'skin', points: [-1, 1].flatMap(y => [-3, -1, 1, 3].flatMap(x => [x, y, 0])), faces: [0, 1, 5, 4, 1, 2, 6, 5, 2, 3, 7, 6], paints: ['red', 'blue'],
  carried: {of: Array.from({length: 8}, () => [0, 1, 0, 0]).flat(), share: Array.from({length: 8}, (_, i) => (i % 4 < 2 ? [1, 0, 0, 0] : [0, 1, 0, 0])).flat()},
  painted: {of: Array.from({length: 8}, () => [0, 1]).flat(), share: Array.from({length: 8}, (_, i) => [[1, 0], [0.5, 0.5], [0, 1], [0, 1]][i % 4]).flat()}};
const skin = {name: 'it', paint: 'red', bones: [0, 1], solids: [strip]};

test('a skin is drawn where its bones have gone, in the colours its paints run into', () => {
  assert.deepEqual(seen([skin], {it: [...HERE, ...HERE]}, [[62, 45], [80, 45], [98, 45], [80, 60]]), ['red', 'purple', 'blue', 'black']);
  assert.deepEqual(seen([skin], {it: [...HERE, ...moved(3, 0, 0)]}, [[62, 45], [125, 45]]), ['red', 'blue'], 'one bone goes, and its end with it');
  assert.deepEqual(seen([skin], {it: [...HERE, ...HERE]}, [[62, 45]], {shown: {it: 0}}), ['black']);
  assert.deepEqual(seen([skin], {}, [[62, 45]]), ['black'], 'it is not there');
});

test('each paint of a skin glows as itself', () => {
  const paints = {...PAINTS, red: paint('#ff0000', {glow: 0})}, faces = facesOf({paints, objects: [skin]}, {camera: {target: [0, 0, 0], focal: 1, shift: [0, 0]}, eye: [0, 0, 10], at: {it: [...HERE, ...HERE]}, lit: {}, shown: {}, holes: {}}, SIZE);
  assert.deepEqual(faces.map(f => f.glow), [0, 0.5, 1]);
});

test('a skin is seen from outside and through a hole in it from inside, a cloth from both sides', () => {
  const back = {...skin, solids: [{...strip, faces: [0, 4, 5, 1, 1, 5, 6, 2, 2, 6, 7, 3]}]}, at = {it: [...HERE, ...HERE]};
  assert.deepEqual(seen([back], at, [[62, 45]]), ['black']);
  assert.deepEqual(seen([{...back, hole: {edge: 'rim'}}], at, [[62, 45], [80, 45], [89, 45]], {holes: {it: {at: [0, 0, 0], r: 0.7, wide: 0.6, glow: 1}}}), ['red', 'black', 'yellow']);
  const cloth = {name: 'rag', paint: 'blue', solids: [{kind: 'cloth', across: 3, down: 2, size: [4, 2]}]}, points = [-2, 1, 0, 0, 1, 0, 2, 1, 0, -2, -1, 0, 0, -1, 0, 2, -1, 0];
  assert.deepEqual(seen([cloth], {rag: points}, [[70, 45], [90, 45], [120, 45]]), ['blue', 'blue', 'black']);
  assert.deepEqual(seen([cloth], {rag: points.map((v, i) => (i % 3 === 0 ? -v : v))}, [[70, 45], [90, 45]]), ['blue', 'blue']);
  assert.deepEqual(seen([cloth], {rag: points.map((v, i) => (i === 0 || i === 9 ? -4 : v))}, [[50, 45]]), ['blue'], 'it is where its points are');
});

/** A small animal scene: the example's fox on nothing, its skin cut coarsely so that a test is quick. */
const small = {...fox, parts: fox.parts.map(p => (p.skin ? {...p, fine: 40} : p))};
const scene = {seconds: 0.4, fps: 10, frame: SIZE, models: {fox: small}, cast: [{name: 'pip', model: 'fox', height: 1}], acts: [{who: 'pip', at: 0, gesture: 'wave'}], look: {sky: '#1030c0', wind: [1, 0, 0]}, shots: [{at: 0, on: 'pip', size: 0.8}]};

test('an animal is sketched through the door, and drawn again only where it moved', async t => {
  const out = tempDir('soft', t), {frames, drawn} = await renderScene3d(scene, {out, renderer: sketchRenderer()}), {data, width} = readPicture(frames[1]);
  assert.equal(drawn, new Set(frames).size); assert.ok(drawn > 1, 'its scarf and its arm move');
  let rust = 0; for (let i = 0; i < data.length; i += 4) if (data[i] > 1.6 * data[i + 1] && data[i] > 2 * data[i + 2]) rust++;
  assert.ok(rust > 0.03 * width * SIZE[1], `${rust} pixels are the colour of a fox`);
  assert.equal((await renderScene3d(scene, {out, renderer: sketchRenderer()})).drawn, 0);
});

test('a skin as fine as it is when nobody says how fine is sketched: some 240,000 corners', async t => {
  const model = {paints: {a: {colour: '#c06020', glow: 1}}, parts: [{skin: [{ball: 0.5, at: [0, 0.5, 0], paint: 'a'}]}]}, one = {seconds: 0.1, fps: 10, frame: SIZE, models: {m: model}, props: [{name: 'it', model: 'm'}], look: {sky: '#000000'}, shots: [{at: 0, on: 'it', size: 0.8}]};
  const {faces} = buildScene3d(planScene3d(one), one.models).objects.find(o => o.solids[0].kind === 'skin').solids[0]; assert.ok(faces.length > 150000, `${faces.length} corners are too few to tell`);
  const {data} = readPicture((await renderScene3d(one, {out: tempDir('soft', t), renderer: sketchRenderer()})).frames[0]), middle = (SIZE[1] / 2 * SIZE[0] + SIZE[0] / 2) * 4; assert.ok(data[middle] > 100, 'it is there');
});

test('Blender is given a skin once and its bones frame by frame, a cloth as points, and the quality by its name', {skip: process.platform === 'win32' ? 'the stand-in is a script with a #! line' : false}, async t => {
  const file = path.join(tempDir('blender', t), 'blender'), blank = createCanvas(...SIZE).toBuffer('image/png').toString('base64');
  writeFileSync(file, `#!${process.execPath}
const fs = require('node:fs'), path = require('node:path');
if (process.argv[2] === '--version') { console.log('Blender 4.5.0'); process.exit(0); }
const job = JSON.parse(fs.readFileSync(process.argv.at(-1), 'utf8'));
fs.writeFileSync(__filename + '.job', JSON.stringify(job));
for (const f of job.frames) { fs.writeFileSync(path.join(job.dir, f.key + '.png'), Buffer.from('${blank}', 'base64')); console.log('FRAME ' + f.key + ' 0.1s'); }
`); chmodSync(file, 0o755);
  await renderScene3d(scene, {out: tempDir('soft', t), renderer: blenderRenderer({blender: file}), quality: 'draft'});
  const job = JSON.parse(readFileSync(`${file}.job`, 'utf8')), built = buildScene3d(planScene3d(scene), scene.models), one = kind => job.objects.find(o => o.solids[0].kind === kind);
  const [body, scarf] = [one('skin'), one('cloth')], [solid] = body.solids, {at} = drawScene3d(built, 0.1), points = solid.points.length / 3;
  assert.equal(job.quality.name, 'draft'); assert.equal(body.solids.length, 1);
  assert.equal(solid.fur.long.length, points); assert.equal(solid.fur.lay.length, 3 * points); assert.ok(solid.paints.every(name => job.paints[name]) && solid.paints.some(name => job.paints[name].fur.long > 0));
  assert.deepEqual(job.frames[1].at[body.name], at[body.name]); assert.equal(at[body.name].length, 12 * body.bones.length);
  assert.deepEqual(job.frames[1].at[scarf.name], at[scarf.name]); assert.equal(at[scarf.name].length, 3 * scarf.solids[0].across * scarf.solids[0].down);
});

test('every script Blender runs is part of its fingerprint', () => {
  const folder = new URL('../src/render3d/blender/', import.meta.url), told = readFileSync(new URL('index.mjs', folder), 'utf8');
  for (const file of readdirSync(folder).filter(f => f.endsWith('.py'))) assert.ok(told.includes(`new URL('${file}', import.meta.url)`), file);
});

const real = process.env.STORYREEL_TEST_BLENDER;
test('a real Blender draws a skin, its hole and a cloth where the sketch does, and fur round them', {skip: real && !spawnSync(real, ['--version']).error ? false : 'name one in STORYREEL_TEST_BLENDER'}, async t => {
  const flat = colour => ({colour, glow: 0.4}), hole = {r: 0, edge: 'rim', wide: 0.2}, moves = [{by: 'opened', hole: 0.5}];
  const model = {dials: {opened: 1}, paints: {a: flat('#ff0000'), b: flat('#0000ff'), rim: flat('#ffff00')}, parts: [
    {skin: [{ball: 1, at: [-2.2, 1, 0], paint: 'a'}, {ball: 0.8, at: [-0.9, 1, 0], paint: 'b'}], fine: 60, hole: {...hole, at: [-2.2, 1, 1]}, moves}, {cloth: [2, 1.6], held: 'left', at: [2, 1, 0], paint: 'b', hole: {...hole, at: [0, 0.2, 0]}, moves}]};
  const of = colour => ({...scene, seconds: 0.1, models: {m: colour}, cast: undefined, acts: undefined, props: [{name: 'm', model: 'm'}], look: {sky: '#000000'}, frame: [320, 180], shots: [{at: 0, on: 'm', from: {azimuth: 0, elevation: 0}, size: 0.5, blur: 0}]});
  const hue = rgb => { const least = Math.min(...rgb), most = Math.max(...rgb); return most < 40 ? 'black' : named(rgb.map(v => 255 * (v - least) / Math.max(1, most - least))); };
  const look = async (m, renderer) => { const {data, width} = readPicture((await renderScene3d(of(m), {out: tempDir('soft', t), renderer, quality: 'draft'})).frames[0]); return (x, y) => hue([...data.slice((y * width + x) * 4, (y * width + x) * 4 + 3)]); };
  const furry = {...model, paints: {...model.paints, a: {...model.paints.a, fur: {long: 0.4, thick: 0.02}}}}, blender = blenderRenderer({blender: real, bloom: 0});
  const [a, b, c] = [await look(model, sketchRenderer()), await look(model, blender), await look(furry, blender)], grid = Array.from({length: 40 * 22}, (_, i) => [4 + (i % 40) * 8, 4 + Math.floor(i / 40) * 8]), many = (at, colour) => grid.filter(([x, y]) => at(x, y) === colour).length;
  const same = grid.filter(([x, y]) => a(x, y) === b(x, y)).length / grid.length, rims = [([x]) => x < 160, ([x]) => x >= 160].map(side => grid.filter(p => side(p) && b(...p) === 'yellow').length);
  assert.ok(rims[0] > 0 && rims[1] > 0, `the skin has its hole and the cloth its own: ${rims} of their rims`);
  assert.ok(same > 0.95, `what the sketch shows is what Blender shows: ${same}`); for (const colour of ['red', 'blue', 'yellow', 'black']) assert.ok(many(b, colour) > 0, colour);
  assert.ok(many(c, 'red') > many(b, 'red') * 1.1, `fur stands out round it: ${many(c, 'red')} against ${many(b, 'red')}`);
});

test('a real Blender draws a cloth whole over the round edge it lies on, and one that is shut not at all', {skip: real && !spawnSync(real, ['--version']).error ? false : 'name one in STORYREEL_TEST_BLENDER'}, async t => {
  const flat = colour => ({colour, glow: 0.4}), top = {box: [0.9, 0.04, 0.6], at: [0, 0.72, 0], round: 0.0199, paint: 'a'};
  const count = async (parts, size) => {
    const scene = {seconds: 0.1, fps: 10, frame: [320, 180], models: {m: {paints: {a: flat('#ff0000'), b: flat('#0000ff')}, parts}}, props: [{name: 'm', model: 'm'}], look: {sky: '#000000'}, shots: [{at: 0, on: 'm', from: {azimuth: 35, elevation: 40}, size, blur: 0}]};
    const {data} = readPicture((await renderScene3d(scene, {out: tempDir('soft', t), renderer: blenderRenderer({blender: real, bloom: 0}), quality: 'draft'})).frames[0]), seen = {red: 0, blue: 0};
    for (let i = 0; i < data.length; i += 4) { const [r, g, b] = data.slice(i, i + 3); if (r > 40 && r > 1.5 * b && r > 1.5 * g) seen.red++; if (b > 40 && b > 1.5 * r) seen.blue++; }
    return seen;
  };
  // the cloth hangs below the table's top all round, so any red there is comes through it: some 300 pixels, were it not drawn through its points
  const laid = {cloth: [1.26, 0.84], held: 'none', at: [0.013, 0.77, 0.021], turn: [-90, 0, 0], paint: 'b'};
  const [bare, covered, shut] = [await count([top], 0.7), await count([top, laid], 0.7), await count([top, {grow: [1, 0, 1], at: [0, 0.8, 0], parts: [{cloth: [0.6, 0.4], held: 'top', at: [0, -0.2, 0], paint: 'b'}]}], 0.7)];
  assert.ok(bare.red > 2000, `${bare.red} red`); assert.ok(covered.blue > 4000 && covered.red < 5, `${covered.red} pixels of the table come through ${covered.blue} of cloth`); assert.equal(shut.blue, 0);
});

test('a real Blender draws moment after moment as it is: a skin that bends, one that goes away, and a cloth that comes late', {skip: real && !spawnSync(real, ['--version']).error ? false : 'name one in STORYREEL_TEST_BLENDER'}, async t => {
  const flat = colour => ({colour, glow: 0.4}), of = (paint, more) => ({dials: {far: 0}, paints: {a: flat(paint)}, parts: [more]}), at = x => [x, 0, 0];
  const models = {
    bends: of('#ff0000', {skin: [{ball: 0.4, at: [0, 0.5, 0], paint: 'a'}, {moves: [{by: 'far', at: [0, 1, 0]}], parts: [{ball: 0.3, at: [0.5, 0.5, 0], paint: 'a'}]}], fine: 40}),
    goes: of('#ffff00', {skin: [{ball: 0.5, at: [0, 0.6, 0], paint: 'a'}], fine: 40}), rag: of('#0000ff', {cloth: [0.9, 0.9], held: 'top', at: [0, 1, 0], paint: 'a'})};
  const scene = {seconds: 2, fps: 10, frame: [320, 180], models, props: [{name: 'bends', model: 'bends', at: at(-1.6)}, {name: 'goes', model: 'goes', at: at(0.1)}, {name: 'rag', model: 'rag', at: at(1.5)}], look: {sky: '#000000'},
    acts: [{who: 'bends', at: 0.3, set: {far: 1}, seconds: 0.4}, {who: 'goes', at: 0.2, show: false}, {who: 'rag', at: 1, show: true}], shots: [{at: 0, on: ['bends', 'goes', 'rag'], from: {azimuth: 0, elevation: 0}, size: 0.8, blur: 0}]};
  const hue = ([r, g, b]) => (Math.max(r, g, b) < 40 ? 'black' : b > 1.5 * r ? 'blue' : g > 0.6 * r ? 'yellow' : 'red'), times = [0, 0.9, 1.8];
  const drawn = async renderer => (await renderScene3d(scene, {out: tempDir('soft', t), renderer, quality: 'draft', times})).frames.map(file => { const {data, width} = readPicture(file); return Array.from({length: 40 * 22}, (_, i) => { const p = ((4 + Math.floor(i / 40) * 8) * width + 4 + (i % 40) * 8) * 4; return hue(data.slice(p, p + 3)); }); });
  const [sketched, blended] = [await drawn(sketchRenderer()), await drawn(blenderRenderer({blender: real, bloom: 0}))], many = (picture, colour) => picture.filter(c => c === colour).length;
  assert.deepEqual(sketched.map(f => [many(f, 'yellow') > 0, many(f, 'blue') > 0]), [[true, false], [false, false], [false, true]], 'the sketch has them come and go');
  const top = f => f.findIndex(c => c === 'red'); assert.ok(top(sketched[1]) < top(sketched[0]), 'and one bends');
  sketched.forEach((f, k) => { const other = f.filter((c, i) => c !== blended[k][i]).length; assert.ok(other <= 4, `at ${times[k]}: ${other} of ${f.length} places are not as sketched`); });
});
