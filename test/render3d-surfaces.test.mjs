// Pictures on sheets and holes in parts (src/render3d): which file a picture is, a frame named by what it shows, and what
// the sketch puts at each pixel. Pictures here are a few flat colours, so one pixel says whether they are the right way up.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {chmodSync, readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {blenderRenderer, renderScene3d, sketchRenderer} from '../src/render3d/index.mjs';
import {pictureIn, readPicture, sizeIn} from '../src/render3d/png.mjs';
import {paintSketch, sketchbook} from '../src/render3d/sketch/index.mjs';
import {tempDir} from './tmp.mjs';

const {createCanvas} = createRequire(import.meta.url)('@napi-rs/canvas');
const SIZE = [160, 90], HERE = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], moved = (x, y, z) => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z];
const COLOURS = {red: [255, 0, 0], green: [0, 255, 0], blue: [0, 0, 255], yellow: [255, 255, 0], white: [255, 255, 255], black: [0, 0, 0]};
/** The colour of the list nearest to what is there. */
const named = rgb => Object.entries(COLOURS).map(([name, c]) => [name, Math.hypot(...c.map((v, i) => v - rgb[i]))]).sort((a, b) => a[1] - b[1])[0][0];
/** A PNG of four fields: top left, top right, bottom left, bottom right; null is clear. */
function fields([a, b, c, d], [w, h] = [40, 20]) {
  const canvas = createCanvas(w, h), ctx = canvas.getContext('2d');
  [[a, 0, 0], [b, w / 2, 0], [c, 0, h / 2], [d, w / 2, h / 2]].forEach(([colour, x, y]) => { if (colour) { ctx.fillStyle = colour; ctx.fillRect(x, y, w / 2, h / 2); } });
  return canvas.toBuffer('image/png');
}
const FOUR = fields(['#ff0000', '#00ff00', '#0000ff', '#ffff00']);
const refuse = why => { throw new Error(why); };

/** What the sketch puts at pixels of one frame, the camera straight ahead and ten back unless told: names of colours. */
function seen(objects, places, points, {pictures = {}, paints = {}, ...frame} = {}) {
  const canvas = createCanvas(...SIZE), ctx = canvas.getContext('2d'), glow = colour => ({colour, show: 1, glow: 0});
  paintSketch(ctx, {paints: {lid: glow('#ff0000'), under: glow('#0000ff'), rim: {...glow('#ffff00')}, screen: {...glow('#ffffff'), picture: true}, ...paints}, objects, sky: '#000000', pictures: Object.fromEntries(Object.entries(pictures).map(([k, b]) => [k, {...sizeIn(b, refuse), read: () => pictureIn(b, refuse)}]))},
    {camera: {target: [0, 0, 0], focal: 1, shift: [0, 0]}, eye: [0, 0, 10], at: places, lit: {}, shown: {}, holes: {}, pictured: {}, ...frame}, SIZE, sketchbook());
  return points.map(([x, y]) => [...ctx.getImageData(x, y, 1, 1).data.slice(0, 3)]);
}
const sheet = {name: 'screen', paint: 'screen', solids: [{kind: 'sheet', size: [8, 4], round: 0, m: HERE}]};
/** A place in each field of an 8 × 4 sheet at the origin: 9 pixels a unit. */
const CORNERS = [[62, 36], [98, 36], [62, 54], [98, 54]];

test('a picture fills its sheet upright and the right way round, and is turned about when the sheet is seen from behind', () => {
  const on = (m, more) => seen([sheet], {screen: m}, CORNERS, {pictures: {four: FOUR}, pictured: {screen: 'four'}, lit: {screen: 1}, ...more}).map(named);
  assert.deepEqual(on(HERE), ['red', 'green', 'blue', 'yellow']);
  assert.deepEqual(on([-1, 0, 0, 0, 1, 0, 0, 0, -1, 0, 0, 0]), ['green', 'red', 'yellow', 'blue'], 'from behind: a poster on glass');
  assert.deepEqual(seen([sheet], {screen: HERE}, [[80, 20], [38, 45]], {pictures: {four: FOUR}, pictured: {screen: 'four'}}).map(named), ['black', 'black'], 'and nothing beside it');
});

test('a picture lies flat on a sheet that leans away: its middle is where the sheet\'s is, not halfway down the screen', () => {
  // turned 60° back about x: what is far is smaller, so the line between the top fields and the bottom ones is above the halfway
  const c = Math.cos(Math.PI / 3), s = Math.sin(Math.PI / 3), leaning = [1, 0, 0, 0, c, -s, 0, s, c, 0, 0, 0], tall = {...sheet, solids: [{...sheet.solids[0], size: [8, 8]}]};
  const down = seen([tall], {screen: leaning}, Array.from({length: 90}, (_, y) => [70, y]), {pictures: {four: FOUR}, pictured: {screen: 'four'}, lit: {screen: 1}}).map(named);
  const top = down.indexOf('red'), middle = down.indexOf('blue'), end = down.lastIndexOf('blue');
  assert.ok(Math.abs(middle - 45) <= 1, `the middle of the sheet is the middle of the frame: ${middle}`); assert.ok(middle - top < end - middle - 5, `${top}, ${middle}, ${end}`);
});

test('where a picture is clear its paint\'s own colour shows, and a glowing one is not darkened by the light', () => {
  const half = fields(['#ff0000', null, null, '#ff0000']), at = more => seen([sheet], {screen: HERE}, CORNERS, {pictures: {half}, pictured: {screen: 'half'}, paints: {screen: {colour: '#0000ff', show: 1, glow: 0, picture: true}}, ...more});
  assert.deepEqual(at().map(named), ['red', 'blue', 'blue', 'red']);
  assert.deepEqual(at({lit: {screen: 1}})[0], [255, 0, 0]); assert.ok(at()[0][0] < 250, 'a poster takes the room\'s light');
});

test('the very edge of a picture is the picture, or what is beside it: never a line of its own', async t => {
  // seen straight on at these sizes a column of dots stands on the sheet's edge, to the last bit
  const white = fields(['#ffffff', '#ffffff', '#ffffff', '#ffffff']), model = {paints: {print: {picture: 'white', colour: '#ffffff', glow: 1}}, parts: [{sheet: [0.7, 1], at: [0, 0.6, 0], paint: 'print'}]};
  for (const width of [480, 800]) {
    const {frames} = await renderScene3d({seconds: 0.1, fps: 10, frame: [1600, 900], models: {card: model}, props: [{name: 'card', model: 'card'}], look: {sky: '#ffffff'}, shots: [{at: 0, on: 'card', from: {azimuth: 0, elevation: 0}, size: 0.5}]}, {out: tempDir('surf', t), renderer: sketchRenderer(), width, pictures: {white}});
    const {data} = readPicture(frames[0]); let dark = 0; for (let i = 0; i < data.length; i += 4) if (data[i] < 200) dark++;
    assert.equal(dark, 0, `white on white, ${width} across`);
  }
});

test('glass is seen through wherever it leans: what is behind it is there first, a picture or a lid with a hole too', () => {
  // leaning, its top is far behind the sheet and its middle is before it: by its furthest corner it would go on first
  const c = Math.cos(0.9), s = Math.sin(0.9), leaning = [1, 0, 0, 0, c, -s, 0, s, c, 0, -1.2, 2], pane = {name: 'pane', paint: 'glass', solids: [{kind: 'block', size: [9, 9, 0.02], m: HERE}]}, glass = {glass: {colour: '#0000ff', show: 0.5, glow: 1}};
  const red = fields(['#ff0000', '#ff0000', '#ff0000', '#ff0000']), at = (objects, more) => seen(objects, {pane: leaning, screen: HERE, lid: HERE}, [[80, 52]], {paints: glass, lit: {screen: 1, lid: 1}, ...more})[0];
  for (const order of [[pane, sheet], [sheet, pane]]) { const [r, , b] = at(order, {pictures: {red}, pictured: {screen: 'red'}}); assert.ok(r > 100 && r < 200 && b > 100, `the picture, through the pane: ${r}, ${b}`); }
  const [r, , b] = at([pane, {...lid, paint: 'lid'}], {holes: {lid: {at: [3, 0, 0], r: 1, wide: 0, glow: 0}}}); assert.ok(r > 100 && r < 240 && b > 100, `the lid, through the pane: ${r}, ${b}`);
});

test('a frame is painted in as many pixels as it is given, a few rows of it at a time', () => {
  const book = sketchbook(), scene = {paints: {screen: {colour: '#ffffff', show: 1, glow: 0, picture: true}}, objects: [sheet], sky: '#000000', pictures: {four: {...sizeIn(FOUR, refuse), read: () => pictureIn(FOUR, refuse)}}};
  const frame = {camera: {target: [0, 0, 0], focal: 1, shift: [0, 0]}, eye: [0, 0, 10], at: {screen: HERE}, lit: {screen: 1}, shown: {}, holes: {}, pictured: {screen: 'four'}};
  const on = (size, scale) => { const canvas = createCanvas(...size), ctx = canvas.getContext('2d'); ctx.scale(scale, scale); paintSketch(ctx, scene, frame, size.map(v => v / scale), book); return Buffer.from(canvas.data()); }, held = () => book.dots.near.length;
  const large = on([640, 360], 1), dots = held();
  assert.ok(on([640, 360], 4).equals(large), 'a frame of 160 × 90 on a canvas four times as fine is as sharp as one of 640 × 360');
  on([640, 1440], 1); assert.equal(held(), dots, 'four times the rows, and no more is held');
});

const lid = {name: 'lid', paint: 'lid', hole: {edge: 'rim'}, solids: [{kind: 'block', size: [10, 6, 0.4], m: HERE}]}, under = {name: 'under', paint: 'under', solids: [{kind: 'block', size: [8, 4, 0.4], m: HERE}]};
const PLACES = {lid: moved(0, 0, 0.5), under: moved(0, 0, -0.5)};

test('a hole shows what is behind it, in its rim, and outside it the lid still hides what it covers', () => {
  const at = holes => seen([under, lid], PLACES, [[80, 45], [80, 58], [80, 65], [112, 45]], {holes, lit: {lid: 1, under: 1}}).map(named);
  assert.deepEqual(at({}), ['red', 'red', 'red', 'red'], 'closed: the lid, whole');
  assert.deepEqual(at({lid: {at: [0, 0, 0.7], r: 1.2, wide: 0.6, glow: 1}}), ['blue', 'yellow', 'red', 'red'], 'open: the board, the rim, the lid');
  assert.deepEqual(at({lid: {at: [0, 0, 0.7], r: 2, wide: 0, glow: 0}}), ['blue', 'blue', 'red', 'red'], 'wider, and with no rim');
  const none = seen([lid], PLACES, [[80, 45]], {holes: {lid: {at: [0, 0, 0.7], r: 1.2, wide: 0, glow: 0}}});
  assert.equal(named(none[0]), 'black', 'behind it is the sky when nothing is');
});

test('a hole in a thick thing shows its inside, not the air behind it', () => {
  const box = {name: 'lid', paint: 'lid', hole: {edge: null}, solids: [{kind: 'block', size: [4, 4, 4], m: HERE}]};
  const [inside] = seen([box], {lid: HERE}, [[80, 45]], {holes: {lid: {at: [0, 0, 2], r: 1, wide: 0, glow: 0}}, lit: {lid: 1}});
  assert.equal(named(inside), 'red', 'its far wall');
});

const poster = {paints: {print: {picture: 'poster'}, wave: {picture: {of: ['wave 1', 'wave 2'], rate: 5}}, frame: {colour: '#333333'}}, parts: [{box: [2.2, 1.2, 0.1], at: [0, 0.6, -0.06], paint: 'frame'}, {sheet: [2, 1], at: [0, 0.6, 0], paint: 'print'}]};
const screen = {...poster, parts: [poster.parts[0], {...poster.parts[1], paint: 'wave'}]};
const wall = (model = poster) => ({seconds: 0.8, fps: 10, frame: SIZE, models: {poster: model}, props: [{name: 'poster', model: 'poster'}], shots: [{at: 0, on: 'poster', size: 0.8}]});
const drawn = (t, out, pictures, model, more = {}) => renderScene3d(wall(model), {out, renderer: sketchRenderer(), pictures, ...more});

test('a scene shows the files it is given, and a frame is named by what they hold', async t => {
  const out = tempDir('surf', t), file = path.join(tempDir('art', t), 'poster.png'); writeFileSync(file, FOUR);
  const first = await drawn(t, out, {poster: file});
  assert.equal(first.drawn, 1); const {data} = readPicture(first.frames[0]), at = (x, y) => named([...data.slice((y * SIZE[0] + x) * 4, (y * SIZE[0] + x) * 4 + 3)]);
  assert.deepEqual([at(60, 35), at(100, 35), at(60, 55)], ['red', 'green', 'blue']);
  assert.equal((await drawn(t, out, {poster: FOUR})).drawn, 0, 'the same picture as bytes');
  assert.equal((await drawn(t, out, {poster: FOUR, 'another scene\'s': 'not there.png'})).drawn, 0, 'one this scene does not show is not read');
  const renamed = structuredClone(poster); renamed.paints.print.picture = 'print';
  assert.equal((await drawn(t, out, {print: file}, renamed)).drawn, 0, 'nor is its name part of the picture');
  writeFileSync(file, fields(['#ff0000', '#00ff00', '#0000ff', '#ffffff']));
  assert.equal((await drawn(t, out, {poster: file})).drawn, 1, 'drawn anew under the same name');
});

test('bytes are taken as they are when they are given: filled anew while the scene is drawn, they change nothing', async t => {
  const out = tempDir('surf', t), green = fields(['#00ff00', '#00ff00', '#00ff00', '#00ff00']), red = fields(['#ff0000', '#ff0000', '#ff0000', '#ff0000']), given = Buffer.from(green);
  assert.equal(red.length, green.length);
  const asked = drawn(t, out, {poster: given}); red.copy(given);
  const middle = ({frames}) => { const {data} = readPicture(frames[0]), i = (45 * SIZE[0] + 80) * 4; return named([...data.slice(i, i + 3)]); };
  assert.equal(middle(await asked), 'green'); const again = await drawn(t, out, {poster: green}); assert.deepEqual([again.drawn, middle(again)], [0, 'green']);
  assert.equal(middle(await drawn(t, out, {poster: given})), 'red');
});

test('a picture may have any name a model can call it', async t => {
  const odd = structuredClone(poster); odd.paints.print.picture = '__proto__';
  assert.equal((await drawn(t, tempDir('surf', t), JSON.parse('{"__proto__": "nowhere.png"}'), odd).catch(e => e)).message.includes('the picture "__proto__" (nowhere.png) cannot be shown'), true);
  const file = path.join(tempDir('art', t), 'odd.png'); writeFileSync(file, FOUR);
  assert.equal((await drawn(t, tempDir('surf', t), JSON.parse(JSON.stringify({x: file}).replace('"x"', '"__proto__"')), odd)).drawn, 1);
});

test('only the frames that show a changed picture are drawn again', async t => {
  const out = tempDir('surf', t), wave = {'wave 1': FOUR, 'wave 2': fields(['#0000ff', '#0000ff', '#ff0000', '#ff0000'])}, first = await drawn(t, out, wave, screen);
  assert.deepEqual([first.drawn, new Set(first.frames).size], [2, 2]); assert.equal(first.frames[0], first.frames[4], 'time goes round them'); assert.notEqual(first.frames[0], first.frames[2]);
  const next = await drawn(t, out, {...wave, 'wave 2': fields(['#ffffff', '#0000ff', '#ff0000', '#ff0000'])}, screen);
  assert.deepEqual([next.drawn, next.kept], [1, 1]); assert.equal(next.frames[0], first.frames[0]);
});

test('a picture that is missing or cannot be shown is refused before anything is drawn, by its name, with what to do', async t => {
  const out = tempDir('surf', t), refused = (pictures, says, model) => assert.rejects(drawn(t, out, pictures, model), says);
  await refused(undefined, /its models show "poster", and no such picture is given: use pictures: \{"poster": 'file\.png'\}/);
  await refused({poster: 'nowhere.png'}, /the picture "poster" \(nowhere\.png\) cannot be shown: there is no such file — give an 8-bit RGB or RGBA PNG/);
  await refused({poster: Buffer.from('a photograph')}, /the bytes of "poster"\) cannot be shown: it is not a PNG — give/);
  await refused({poster: tempDir('art', t)}, /cannot be shown: it cannot be read/);
  await refused({poster: fields(['#ff0000'], [8200, 2])}, /it is 8200 × 2, and 8192 pixels a side is the most/);
  await refused({poster: 7}, /pictures\.poster must be a PNG file's path, or its bytes/); await refused(['a.png'], /pictures must be files by the names the models call them: use/); await refused(null, /pictures must be files/);
  const cut = path.join(tempDir('art', t), 'cut.png'); writeFileSync(cut, FOUR.subarray(0, FOUR.length - 20));
  await refused({poster: cut}, /cannot be shown: it is cut short/);
});

test('Blender is given the pictures its frames show, as files beside the job, and which is on which sheet', {skip: process.platform === 'win32' ? 'the stand-in is a script with a #! line' : false}, async t => {
  const file = path.join(tempDir('blender', t), 'blender'), blank = createCanvas(...SIZE).toBuffer('image/png').toString('base64');
  writeFileSync(file, `#!${process.execPath}
const fs = require('node:fs'), path = require('node:path');
if (process.argv[2] === '--version') { console.log('Blender 4.5.0'); process.exit(0); }
const job = JSON.parse(fs.readFileSync(process.argv.at(-1), 'utf8'));
fs.appendFileSync(__filename + '.jobs', JSON.stringify({paints: job.paints, frames: job.frames, bytes: Object.fromEntries(Object.entries(job.pictures).map(([k, f]) => [k, fs.readFileSync(f, 'base64')]))}) + '\\n');
for (const f of job.frames) { fs.writeFileSync(path.join(job.dir, f.key + '.png'), Buffer.from('${blank}', 'base64')); console.log('FRAME ' + f.key + ' 0.1s'); }
`); chmodSync(file, 0o755);
  const out = tempDir('surf', t), wave = {'wave 1': FOUR, 'wave 2': fields(['#0000ff'])}, jobs = () => readFileSync(`${file}.jobs`, 'utf8').trim().split('\n').map(l => JSON.parse(l));
  await drawn(t, out, wave, screen, {renderer: blenderRenderer({blender: file}), times: [0]});
  await drawn(t, out, wave, screen, {renderer: blenderRenderer({blender: file})});
  const [one, both] = jobs(), shown = Object.values(one.frames[0].pictured);
  assert.deepEqual(Object.keys(one.bytes), shown, 'only what is shown'); assert.equal(one.bytes[shown[0]], FOUR.toString('base64'));
  assert.equal(both.frames.length, 1, 'the first is there already'); assert.equal(Object.values(both.bytes)[0], wave['wave 2'].toString('base64'));
  assert.equal(one.paints['poster/wave'].picture, true, 'its names are not told');
});

const real = process.env.STORYREEL_TEST_BLENDER;
test('a real Blender puts a picture the right way up, and shows what is behind a hole', {skip: real && !spawnSync(real, ['--version']).error ? false : 'name one in STORYREEL_TEST_BLENDER'}, async t => {
  const flat = colour => ({colour, glow: 0.4}), model = {unit: 1, dials: {opened: 1}, paints: {print: {picture: 'poster', colour: '#000000', glow: 0.4}, lid: flat('#ff0000'), board: flat('#0000ff'), rim: flat('#ffff00')},
    parts: [{sheet: [4, 2], at: [-2.2, 1, 0], paint: 'print'}, {box: [4, 2, 0.1], at: [2.2, 1, 0], paint: 'lid', hole: {r: 0, edge: 'rim', wide: 0.2}, moves: [{by: 'opened', hole: 0.5}]}, {box: [3.6, 1.8, 0.1], at: [2.2, 1, -0.5], paint: 'board'}]};
  const scene = {seconds: 0.1, fps: 10, frame: [320, 180], models: {poster: model}, props: [{name: 'poster', model: 'poster'}], look: {sky: '#000000'}, shots: [{at: 0, on: 'poster', from: {azimuth: 0, elevation: 0}, size: 0.5, blur: 0}]};
  const sketch = await renderScene3d(scene, {out: tempDir('surf', t), renderer: sketchRenderer(), pictures: {poster: FOUR}}), blender = await renderScene3d(scene, {out: tempDir('surf', t), renderer: blenderRenderer({blender: real, bloom: 0}), pictures: {poster: FOUR}, quality: 'draft'});
  // a lens and its film soften a pure colour: which one it was is told by its hue
  const hue = rgb => { const least = Math.min(...rgb), most = Math.max(...rgb); return most < 40 ? 'black' : named(rgb.map(v => 255 * (v - least) / Math.max(1, most - least))); };
  const of = ({frames}) => { const {data, width} = readPicture(frames[0]); return {at: (x, y) => hue([...data.slice((y * width + x) * 4, (y * width + x) * 4 + 3)])}; };
  const [a, b] = [of(sketch), of(blender)], grid = Array.from({length: 40 * 22}, (_, i) => [4 + (i % 40) * 8, 4 + Math.floor(i / 40) * 8]), same = grid.filter(([x, y]) => a.at(x, y) === b.at(x, y)).length / grid.length;
  assert.deepEqual([...new Set(grid.map(([x, y]) => b.at(x, y)))].sort(), ['black', 'blue', 'green', 'red', 'yellow']);
  assert.ok(same > 0.97, `what the sketch shows is what Blender shows: ${same}`);
});
