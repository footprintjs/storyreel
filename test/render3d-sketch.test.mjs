// The sketch renderer (src/render3d/sketch): it must see what the planner sees — the same point at the same pixel — and
// show what is nearer over what is further. Whole pictures are judged by single pixels: one known thing, one known place.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildScene3d, drawScene3d, planScene3d} from 'footprint-story/scene3d';
import {project} from 'footprint-story/shot';
import {renderScene3d, sketchRenderer} from '../src/render3d/index.mjs';
import {facesOf, lensOf, roundSidesOf, sidesOf} from '../src/render3d/sketch/faces.mjs';
import {paintSketch} from '../src/render3d/sketch/index.mjs';
import {colourOf} from '../src/render3d/sketch/raster.mjs';
import {tempDir} from './tmp.mjs';

const {createCanvas, loadImage} = createRequire(import.meta.url)('@napi-rs/canvas');
const SIZE = [160, 90], RED = {colour: '#ff0000', show: 1, glow: 0}, BLUE = {colour: '#0000ff', show: 1, glow: 0}, HERE = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
const moved = (x, y, z) => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z];
/** A camera straight ahead, ten back. */
const ahead = {camera: {target: [0, 0, 0], focal: 1, shift: [0, 0]}, eye: [0, 0, 10]};
const cube = (name, paint, size = 2) => ({name, paint, solids: [{kind: 'block', size: [size, size, size], m: HERE}]});
/** The colour at a pixel of one frame. */
function seen(objects, places, [x, y], more = {}) {
  const canvas = createCanvas(...SIZE), ctx = canvas.getContext('2d');
  paintSketch(ctx, {paints: {red: RED, blue: BLUE}, objects, sky: '#00ff00'}, {...ahead, at: places, lit: {}, shown: {}, ...more}, SIZE);
  return [...ctx.getImageData(x, y, 1, 1).data.slice(0, 3)];
}
const is = ([r, g, b]) => (g > 200 && r < 90 && b < 90 ? 'sky' : r > b ? 'red' : 'blue');

test('a point lands on the pixel the planner says it does, wherever the camera is and wherever its subject sits in the frame', () => {
  const plan = planScene3d({seconds: 2, frame: SIZE, cast: [{name: 'ana'}, {name: 'bo', at: [2, 0, 1]}], shots: [{at: 0, on: 'ana', from: {azimuth: 35, elevation: 20}, size: 0.7, place: 'left'}, {at: 1, on: 'bo', do: 'fly', seconds: 0.6, place: [0.7, 0.3]}]}), built = buildScene3d(plan);
  let most = 0;
  for (let i = 0; i < 40; i++) {
    const drawn = drawScene3d(built, i / 20), lens = lensOf(drawn, SIZE), p = [Math.sin(i) * 2, Math.cos(i * 1.7) + 1, Math.sin(i * 2.3)], own = project(p, drawn.camera, SIZE);
    const [x, y] = lens.onto(lens.seen(p));
    most = Math.max(most, Math.abs(x - own.x), Math.abs(y - own.y));
  }
  assert.ok(most < 0.02, `off by ${most} px, more than the planner's rounding`);
});

test('what is nearer is drawn over what is further, whichever is listed first', () => {
  const at = {near: moved(0, 0, 3), far: moved(0, 0, -3)};
  for (const objects of [[cube('near', 'red'), cube('far', 'blue', 6)], [cube('far', 'blue', 6), cube('near', 'red')]]) {
    assert.equal(is(seen(objects, at, [80, 45])), 'red');
    assert.equal(is(seen(objects, at, [80, 20])), 'blue', 'round the near one the far one shows');
    assert.equal(is(seen(objects, at, [3, 3])), 'sky');
  }
});

test('a thing on a floor is over it, though the floor reaches nearer the camera', () => {
  const floor = {name: 'floor', paint: 'blue', solids: [{kind: 'block', size: [30, 0.2, 30], m: HERE}]}, high = {camera: {target: [0, 0, 0], focal: 1, shift: [0, 0]}, eye: [0, 5, 10]};
  assert.equal(is(seen([floor, cube('box', 'red')], {floor: HERE, box: moved(0, 1.1, 0)}, [80, 40], high)), 'red');
});

test('what is hidden, has no place or is behind the camera is not drawn, and what crosses the camera is cut there', () => {
  const one = [cube('box', 'red')];
  assert.equal(is(seen(one, {box: HERE}, [80, 45])), 'red');
  assert.equal(is(seen(one, {box: HERE}, [80, 45], {shown: {box: 0}})), 'sky');
  assert.equal(is(seen(one, {}, [80, 45])), 'sky');
  assert.equal(is(seen(one, {box: moved(0, 0, 30)}, [80, 45])), 'sky');
  const long = [{name: 'box', paint: 'red', solids: [{kind: 'block', size: [20, 1, 40], m: HERE}]}];
  assert.equal(is(seen(long, {box: moved(0, -2, 0)}, [80, 85])), 'red', 'the part in front of it is');
  const faces = facesOf({paints: {red: RED}, objects: long}, {...ahead, at: {box: moved(0, -2, 0)}, lit: {}, shown: {}}, SIZE);
  assert.ok(faces.every(f => f.points.flat().every(Number.isFinite)));
});

test('a frame with `near` is cut open there: what is nearer is not seen, and what crosses the cut is seen behind it', () => {
  const at = {front: moved(0, 0, 3), back: moved(0, 0, -3)}, two = [cube('front', 'red'), cube('back', 'blue', 6)];   // ten back: the red one is from 6 to 8 away, the blue one from 10 on
  assert.equal(is(seen(two, at, [80, 45])), 'red');
  assert.equal(is(seen(two, at, [80, 45], {near: 5.9})), 'red'); assert.equal(is(seen(two, at, [80, 45], {near: 8.1})), 'blue', 'cut away'); assert.equal(is(seen(two, at, [80, 45], {near: 17})), 'sky');
  const words = [{name: 'sign', paint: 'red', solids: [{kind: 'letters', text: 'MMMM', size: 3, align: 'middle', font: 'plain', m: HERE}]}], faces = near => facesOf({paints: {red: RED}, objects: words}, {...ahead, near, at: {sign: HERE}, lit: {}, shown: {}}, SIZE).length;
  assert.deepEqual([faces(9), faces(11)], [1, 0], 'words too');
});

test('a block as round as a ball is drawn as one where it is big, and as a block where it is small', () => {
  const ball = size => ({name: 'eye', paint: 'red', solids: [{kind: 'block', size: [size, size, size], round: size / 2, m: HERE}]}), near = size => seen([ball(size)], {eye: HERE}, [80 + Math.round(90 * size / 2 / 10 * 0.93), 45 - Math.round(90 * size / 2 / 10 * 0.93)]);
  assert.equal(is(near(6)), 'sky', 'its corner is not there'); assert.equal(is(seen([ball(6)], {eye: HERE}, [80, 45])), 'red');
  const count = (size, round) => facesOf({paints: {red: RED}, objects: [{...ball(size), solids: [{...ball(size).solids[0], round}]}]}, {...ahead, at: {eye: HERE}, lit: {}, shown: {}}, SIZE).length;
  assert.equal(count(1, 0.5), 1, 'a small one costs one side'); assert.equal(count(6, 0.3), 1, 'and so does one that is hardly round'); assert.ok(count(6, 3) > 8 && count(3, 1.5) > 8, 'one a few pixels wide is round');
});

test('a round block\'s sides are as far out as the block is, never further, and flat where it is flat', () => {
  let seed = 3; const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 60; i++) {
    const size = [0, 1, 2].map(() => 0.2 + random() * 3), round = Math.min(...size) / 2 * (i % 5 === 0 ? 1 : 0.6 + random() * 0.4), sides = roundSidesOf({size, round}), points = sides.flat();
    assert.ok(points.flat().every(Number.isFinite));
    for (const k of [0, 1, 2]) { const most = Math.max(...points.map(p => p[k])); assert.ok(Math.abs(most - size[k] / 2) < 1e-9, `as far out as it is: ${most} of ${size[k] / 2}`); }
    // every corner is on the block's own surface: `round` from the block that is smaller by it all round
    for (const p of points) { const out = Math.hypot(...p.map((v, k) => Math.max(0, Math.abs(v) - (size[k] / 2 - round)))); assert.ok(Math.abs(out - round) < 1e-9, `${out} of ${round}`); }
    assert.ok(sides.every(s => s.length === 4) && sides.length <= 6 * 25);
  }
});

test('only the sides seen from outside are kept, also of a turned solid and one seen in a mirror', () => {
  const count = m => facesOf({paints: {red: RED}, objects: [cube('box', 'red')]}, {...ahead, at: {box: m}, lit: {}, shown: {}}, SIZE).length;
  assert.equal(count(HERE), 1); assert.equal(count([-1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]), 1);
  const ball = {kind: 'turned', outline: Array.from({length: 25}, (_, i) => [Math.sin(i * Math.PI / 24), -Math.cos(i * Math.PI / 24)]), sides: 48, m: HERE};
  assert.ok(sidesOf(ball).length <= 12 * 7, 'a sketch tells a round thing in a few sides');
});

test('letters stand where the text is, and a glowing thing is brighter than a lit one', () => {
  const sign = [{name: 'sign', paint: 'red', solids: [{kind: 'letters', text: 'MMMM', size: 3, align: 'middle', font: 'plain', m: HERE}]}];
  const canvas = createCanvas(...SIZE), ctx = canvas.getContext('2d'); paintSketch(ctx, {paints: {red: RED}, objects: sign, sky: '#00ff00'}, {...ahead, at: {sign: HERE}, lit: {}, shown: {}}, SIZE);
  const {data} = ctx.getImageData(0, 0, ...SIZE), xs = []; for (let i = 0; i < data.length; i += 4) if (data[i] > 150) xs.push((i / 4) % SIZE[0]);
  assert.ok(xs.length > 50, 'the words are drawn'); assert.ok(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - 80) < 6, 'in the middle');
  assert.deepEqual(colourOf({colour: '#804020'}, 0.5, 0), [64, 32, 16]);
  assert.deepEqual(colourOf({colour: '#804020'}, 0.5, 1), [172.45, 130.85, 110.05]);
});

test('a whole scene is sketched through the door, the same picture each time', async t => {
  const scene = {seconds: 0.4, fps: 10, frame: SIZE, cast: [{name: 'ana'}], props: [{name: 'desk', at: [1, 0, 0], size: [0.6, 0.7, 0.5]}], shots: [{at: 0, on: ['ana', 'desk'], size: 0.8}]}, pixels = [];
  for (const out of [tempDir('sk', t), tempDir('sk', t)]) {
    const {frames, drawn} = await renderScene3d(scene, {out, renderer: sketchRenderer()});
    assert.equal(drawn, new Set(frames).size);
    const picture = await loadImage(frames[0]), ctx = createCanvas(...SIZE).getContext('2d'); ctx.drawImage(picture, 0, 0);
    pixels.push(Buffer.from(ctx.getImageData(0, 0, ...SIZE).data));
  }
  assert.ok(pixels[0].equals(pixels[1]));
  const stopped = AbortSignal.abort();
  assert.match((await sketchRenderer().draw({frames: [{}], size: SIZE, signal: stopped})).trouble, /stopped/);
});
