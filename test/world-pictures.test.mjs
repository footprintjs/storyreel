// Worlds that are pictures made before a render draws (src/film/pictures.mjs, src/worldpictures.mjs), with a stand-in
// kit: it makes "pictures" of the moments it is asked for and refuses to draw any other. So every way a film shows a
// world — each transition, a freeze, a ramp, a crop, an edit, a rewind — proves its moments were asked for.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createCanvas} from '@napi-rs/canvas';
import {compileFilm, evenTimings, planSegments, segmentKey} from '../src/index.mjs';
import {prepareRender, makePictures} from '../src/render.mjs';
import {momentsShown, widthShown} from '../src/worldpictures.mjs';
import {TRANSITIONS} from '../src/transitions.mjs';
import {tempDir} from './tmp.mjs';

const FPS = 10;
const storyboard = {title: 'Pictures', scenes: [
  {id: 'a', narration: 'The first world is drawn here.'},
  {id: 'b', narration: 'The second world is drawn there, for a while.'},
  {id: 'c', narration: 'And a third one ends it.'},
]};
const plain = {name: 'plain', story: {compile: () => ({hang: 1, draw: c => { c.fillStyle = '#f3eee3'; c.fillRect(0, 0, 1600, 900); }})}};

/**
 * The stand-in: `log` holds what each world was asked to make, on what sheet it drew, and the drawings made with no picture.
 * It keeps nothing between calls, as a kit must. Its pictures are one colour for each number of frames a second, so
 * another job's picture is another colour, and what it draws without one is a third.
 */
function standIn({declares = true, returns = null} = {}) {
  const log = {jobs: [], shown: {}, sheets: new Set(), early: 0};
  const compile = (spec, {shown, where}) => {
    log.shown[where] = shown;
    return {hang: 1, sharp: spec.sharp !== false, regionsAt: () => [{box: [700, 300, 900, 500], path: 'thing', name: 'thing'}], pictures: returns ?? {from: `scene ${spec.tone ?? 0}`,
      async make({times, keep = [], dryRun = false, ...job}) { log.jobs.push({where, times, keep, dryRun, ...job}); return {files: times.map(t => `${where} ${spec.tone ?? 0} ${t.toFixed(4)}`), made: {times, fps: job.fps, dryRun}, pictures: times.length, drawn: dryRun ? 0 : times.length, kept: 0}; },
      key: (spans, made) => (made ? made.times.filter(t => spans.some(([a, b]) => t >= a - 1e-6 && t <= b + 1e-6)).map(t => [spec.tone ?? 0, made.fps, +t.toFixed(4)]) : [spec.tone ?? 0])},
    draw(ctx, t, spot, made) {
      log.sheets.add(ctx.canvas.width);
      if (!made) log.early++;
      else if (!made.dryRun && !made.times.some(m => Math.abs(m - t) * made.fps <= 2 + 1e-6)) throw new Error(`${where} was never asked for ${t}`);
      ctx.fillStyle = `hsl(${(spec.tone ?? 0) * 90 + (made ? 100 + made.fps * 7 : 0)} 60% ${40 + t % 1 * 20}%)`; ctx.fillRect(0, 0, 1600, 900);
    }};
  };
  return {log, kit: {name: 'still', story: {context: true, ...(declares === null ? {} : {pictures: declares}), compile}}};
}
const world = (scene, enter, tone) => ({type: 'world', scene, ...(enter ? {enter} : {}), world: {kit: 'still', tone}});
const make = async (recipe, {kit, log} = standIn(), more = {}) => ({log, film: await compileFilm({storyboard, timings: evenTimings(storyboard), recipe, kits: [plain, kit], ...more})});
const job = (t, film, more = {}) => prepareRender({film, storyboard: more.storyboard ?? storyboard, timings: film.timings, out: path.join(tempDir('pics', t), 'film.mp4'), ...(more.layout ? {} : {width: 160, height: 90}), fps: FPS, ...more});
/** An example of the package: its storyboard, its recipe and its folder. */
const example = name => { const root = fileURLToPath(new URL(`../examples/${name}/`, import.meta.url)), read = f => JSON.parse(readFileSync(root + f, 'utf8')); return {board: read('storyboard.json'), recipe: read('recipe.json'), root}; };
/** One frame of a film, as its pixels. */
const pixelsAt = (film, t) => { const c = createCanvas(160, 90), x = c.getContext('2d'); x.scale(.1, .1); film.frame(x, t); return c.data().toString('hex'); };
/** Draw every frame of a job, as an encode would. */
const drawAll = j => { const hash = j.frameHasher({stamp: false}), out = []; for (let f = 0; f < j.frames; f++) out.push(hash(f, {poster: f === 0})); return out; };

test('through every transition, both ways, a world is asked for each moment it is drawn at', async t => {
  for (const type of Object.keys(TRANSITIONS)) {
    const enter = ['through', 'match'].includes(type) ? {type, region: 'thing'} : type;
    const {film, log} = await make({story: {kit: 'still'}, stages: [world('b', enter, 1), world('c', enter, 2)]});
    const j = job(t, film), made = await makePictures(j);
    assert.deepEqual(made.map(m => m.path), ['story', 'stages[0]', 'stages[1]'], type);
    assert.equal(j.pictures, made); assert.doesNotThrow(() => drawAll(j), type);
    // Told what the others show (nothing of theirs is dropped), and only its own stretch: a world on screen for a third is not made for the whole.
    const real = log.jobs.filter(q => !q.dryRun);
    assert.equal(real.length, 3); assert.ok(real[1].keep.some(f => f.startsWith('the story')) && !real[1].keep.some(f => f.startsWith(real[1].where)), type);
    assert.ok(real[1].times.length < film.total * FPS * .7, type);
  }
});

test('a freeze, a ramp, a push, motion blur, an intro, a poster and a crop ask for the moments they show', async t => {
  const stages = [world('b', 'fade', 1), world('c', 'cut', 2)], b = ['b', 'second'];
  const cases = [
    [{camera: [{move: 'freeze', at: b, seconds: 1.5}]}], [{camera: [{move: 'speed-ramp', at: b, seconds: 2}]}],
    [{}, {motionBlur: {subframes: 4}}], [{}, {posterFrame: true, poster: 3.333}], [{}, {from: -1, intro: {seconds: 1, title: 'Hi', draw: (ctx, s, {handoff}) => ctx.drawImage(handoff, 0, 0)}}],
    [{}, {layout: {format: 'vertical', scale: .5}}], [{}, {edit: {cuts: [{from: 4, to: 5}, {from: 1, to: 2}]}}], [{}, {from: 2.5, to: 4}],
  ];
  for (const [recipe, render = {}] of cases) {
    const {film} = await make({story: {kit: 'still'}, stages, ...recipe}), j = job(t, film, render);
    await makePictures(j); assert.doesNotThrow(() => drawAll(j), JSON.stringify([recipe, Object.keys(render)]));
  }
});

/** A film whose second scene, a world of pictures, is cut to and from; it starts `late` seconds after a frame does. */
async function cutTo(tone, late) {
  const timings = evenTimings(storyboard), [first] = timings.scenes, recipe = {story: {kit: 'plain'}, stages: [world('b', 'cut', tone), {type: 'world', scene: 'c', enter: 'cut', world: {kit: 'plain'}}]};
  first.duration = Math.ceil(first.duration * FPS) / FPS + late;
  return {recipe, film: (await make(recipe, standIn(), {timings})).film};
}
const blurred = {motionBlur: {subframes: 2, shutter: 1}};

test('a blurred frame that reaches a world over a hard cut is given the world\'s nearest picture', async t => {
  for (const late of [.004, .046, .054, .096]) {
    const {film} = await cutTo(1, late), last = Math.floor(film.clock.start('b') * FPS + 1e-6) + 1, next = Math.ceil(film.clock.start('c') * FPS - 1e-6);
    // the part before the world, the part after it, and an edit that ends at the cut
    for (const render of [{from: (last - 4) / FPS, to: last / FPS}, {from: next / FPS, to: (next + 4) / FPS}, {edit: {cuts: [{from: (last - 8) / FPS, to: last / FPS}]}}]) {
      const j = job(t, film, {...blurred, ...render}); await makePictures(j);
      assert.doesNotThrow(() => drawAll(j), `${late} ${JSON.stringify(render)}`);
    }
  }
});

test('a blurred frame that reaches over the end of a freeze is given what it shows on both sides of the jump', async t => {
  const freeze = {move: 'freeze', at: ['b', 'second']};
  let jumps = 0;
  for (const off of [.004, .026, .046, .054, .076, .096]) {
    const {film} = await make({story: {kit: 'still'}, stages: [world('b', 'cut', 1), world('c', 'cut', 2)], camera: [{...freeze, seconds: 1.5 + off}]});
    // where the picture's clock jumps, and the frames beside it
    const at = f => film.pictureAt(f / 1000), end = Array.from({length: Math.floor(film.total * 1000)}, (_, f) => f).find(f => at(f + 1) - at(f) > .5) / 1000, last = Math.floor(end * FPS + 1e-6) + 1;
    for (const render of [{}, {from: (last - 4) / FPS, to: last / FPS}, {from: last / FPS, to: (last + 4) / FPS}, {from: (last + 1) / FPS, to: (last + 4) / FPS}, {from: (last - 4) / FPS, to: (last - 1) / FPS}]) for (const shutter of [.5, 1]) {
      const j = job(t, film, {motionBlur: {subframes: 2, shutter}, ...render}); await makePictures(j);
      assert.doesNotThrow(() => drawAll(j), `${off} ${shutter} ${JSON.stringify(render)}`); jumps++;
    }
  }
  assert.equal(jumps, 60);
});

test('the pieces on both sides of such a cut are keyed by the pictures their blurred frames show', async t => {
  for (const late of [.004, .046, .08]) {
    const [one, two] = await Promise.all([1, 2].map(async tone => {
      const {film} = await cutTo(tone, late), {recipe} = await cutTo(0, late), j = job(t, film, blurred); await makePictures(j);
      return {frames: drawAll(j), pieces: planSegments(j.film, {fps: FPS}).map(seg => ({seg, key: segmentKey(j.film, seg, {recipe, storyboard, pixels: blurred, code: 'k', fps: FPS})}))};
    }));
    const changed = one.pieces.map(({seg: {f0, f1}}) => one.frames.slice(f0, f1).some((h, i) => h !== two.frames[f0 + i]));
    assert.ok(changed.filter(Boolean).length > 1, 'the world\'s own piece, and one its first or last moment reaches into');
    assert.deepEqual(one.pieces.map((p, i) => p.key !== two.pieces[i].key), changed, `${late}: a piece has another key when a frame of it is another, and only then`);
  }
});

test('a push-in film shows its story held at the last moment: that one picture, not one a frame', async t => {
  const {board, recipe, root} = example('hello'), {kit, log} = standIn();
  const film = await compileFilm({storyboard: board, timings: evenTimings(board, {tail: 3}), recipe: {...recipe, story: {kit: 'still'}}, kits: [kit], root});
  const j = job(t, film, {storyboard: board}); await makePictures(j); drawAll(j);
  const [asked] = log.jobs, held = film.clock.end(recipe.pushIn.after) + recipe.pushIn.rest;
  assert.equal(log.jobs.length, 1); assert.ok(asked.times.at(-1) <= held, `nothing past the board's end (${asked.times.at(-1)})`);
});

test('a recall is drawn again once there are pictures, and asks for its own moment', async t => {
  const {film, log} = await make({story: {kit: 'still'}, stages: [world('b', 'cut', 1)], recalls: {then: ['a', 'first world']}});
  const before = log.early; assert.ok(before > 0, 'when the film is built there are no pictures yet: the kit draws what it can');
  const j = job(t, film, {from: 5}); await makePictures(j);
  assert.ok(log.jobs.filter(q => !q.dryRun && q.where === 'the story').every(q => q.times.length === 1 && Math.abs(q.times[0] - film.clock.at(['a', 'first world'])) < 1e-9), 'only the recall shows the story in this part');
  assert.equal(log.early, before, 'and it was drawn from the picture');
});

test('a render asks for its frames, no more: as wide as it shows them, in the folder of its video', async t => {
  const {film, log} = await make({story: {kit: 'plain'}, stages: [world('b', 'cut', 1)]}), j = job(t, film);
  await makePictures(j);
  const [asked] = log.jobs; assert.equal(log.jobs.length, 1, 'one world: nothing to be told of the others');
  assert.deepEqual([asked.dir, asked.width, asked.fps, asked.keep], [j.dir, 160, FPS, []]);
  assert.ok(asked.times.every(at => Math.abs(at * FPS - Math.round(at * FPS)) < 1e-6 || at === film.posterAt), 'each a frame of the render, or its poster');
  assert.equal(new Set(asked.times).size, asked.times.length);
});

test('the moments and the width a render shows', async t => {
  const {film} = await make({story: {kit: 'still'}});
  assert.deepEqual(momentsShown({film: {total: 9}, fps: 2, frames: 3, start: 1}), [1, 1.5, 2]);
  assert.deepEqual(momentsShown({film: {total: 9}, fps: 2, frames: 2, start: 4, poster: 0.7, withIntro: true}), [0, 0.7, 4, 4.5]);
  assert.deepEqual(momentsShown({film: {total: 9, replays: [{at: 4, until: 5, from: 1, to: 2}]}, fps: 2, frames: 1, start: 4}), [1, 1.5, 2, 4], 'a rewind\'s own moments');
  assert.deepEqual(momentsShown({film: {total: 9, replays: [{at: 3, until: 3.9, from: 1, to: 2}]}, fps: 2, frames: 1, start: 4, blur: {shutter: 1}}), [1, 1.5, 2, 4], 'a rewind that only a blurred frame reaches');
  assert.deepEqual(momentsShown({film: {total: 90, replays: [{at: 60, until: 65, from: 10, to: 20}]}, fps: 2, frames: 1, start: 59.8, blur: {shutter: 1}}), [10, 10.5, 11, 11.5, 18.5, 19, 19.5, 20, 59.8], 'what is played there in that time, at its ends: not all of it');
  assert.deepEqual(momentsShown({film: {total: 9, replays: [{at: 7, until: 8, from: 1, to: 2}]}, fps: 2, frames: 1, start: 4}), [4], 'not one the part does not reach');
  assert.equal(widthShown({width: 1920}), 1920); assert.equal(widthShown({width: 321}), 322, 'even, and never coarser');
  const tall = job(t, film, {layout: {format: 'vertical'}});
  assert.ok(widthShown(tall) > 1080 && widthShown(tall) % 2 === 0, 'a crop shows part of the frame, larger: its picture is finer than the video is wide');
});

test('a sharp world is drawn as fine as the frame, and on the ordinary sheet when the frame is no finer', async t => {
  const {film, log} = await make({story: {kit: 'still'}});
  const at = width => { log.sheets.clear(); const c = createCanvas(width, width * 9 / 16), x = c.getContext('2d'); x.scale(width / 1600, width / 1600); film.frame(x, 1); return [...log.sheets]; };
  assert.deepEqual(at(3840), [3840]); assert.deepEqual(at(1920), [1920]); assert.deepEqual(at(1600), [1600]); assert.deepEqual(at(400), [1600]); assert.deepEqual(at(9600), [8192], 'never past the largest');
  const soft = await make({story: {kit: 'still', sharp: false}}); soft.log.sheets.clear();
  const c = createCanvas(3840, 2160), x = c.getContext('2d'); x.scale(2.4, 2.4); soft.film.frame(x, 1); assert.deepEqual([...soft.log.sheets], [1600], 'any other world keeps its sheet');
});

test('a context kit is told when its world is on screen', async () => {
  const {film, log} = await make({story: {kit: 'still'}, stages: [world('b', 'fade', 1), world('c', 'cut', 2)]}), {clock} = film;
  assert.deepEqual(log.shown, {'the story': {from: 0, to: clock.start('b')}, 'stage b': {from: clock.start('b'), to: clock.start('c')}, 'stage c': {from: clock.start('c'), to: clock.total}});
  assert.ok(Object.isFrozen(log.shown['stage b']));
});

test('a kit says it makes pictures, and a world\'s pictures are whole: each refusal says what to give', async () => {
  const build = options => make({story: {kit: 'still'}}, standIn(options));
  await assert.rejects(build({declares: null}), /does not say pictures: true: declare it beside compile/);
  await assert.rejects(build({declares: 'yes'}), /declares pictures: "yes"; pictures is true/);
  for (const returns of [{}, {from: 'x', make() {}}, {make() {}, key() {}}]) await assert.rejects(build({returns}), /give \{from, make\(job\), key\(spans, made\)\}/);
  const {film} = await make({story: {kit: 'plain'}}); assert.equal(film.worldPictures, undefined, 'a film with none has none');
});

test('a job of your own may not draw before its pictures are made', async t => {
  const {film} = await make({story: {kit: 'plain'}, stages: [world('b', 'cut', 1)]}), j = job(t, film);
  await assert.rejects(j.encodeFrames({file: path.join(j.dir, 'x.mp4')}), /stages\[0\]: its pictures are not made yet: use await makePictures\(job\)/);
  await makePictures(j, {dryRun: true}); assert.equal(j.pictures, undefined, 'and a look makes none');
  const none = await make({story: {kit: 'plain'}}); assert.equal(await makePictures(job(t, none.film)), null);
});

test('the pictures a world shows are in what an approval locks: by the recipe\'s entry', async () => {
  const {film} = await make({story: {kit: 'still', tone: 3}, stages: [world('b', 'cut', 1)]});
  assert.deepEqual(film.inputs.pictures, {story: 'scene 3', 'stages[0]': 'scene 1'});
  assert.equal('pictures' in (await make({story: {kit: 'plain'}})).film.inputs, false);
});

test('a teaser\'s rewind asks for what it plays again', async t => {
  const {board, recipe, root} = example('recap'), {kit, log} = standIn();
  const film = await compileFilm({storyboard: board, timings: evenTimings(board), recipe: {...recipe, story: {kit: 'still'}, stages: (recipe.stages ?? []).filter(s => s.type !== 'world')}, kits: [plain, kit], root});
  assert.ok(film.replays.length, 'the example has one');
  const [r] = film.replays, j = job(t, film, {storyboard: board, from: r.at - .5, to: r.until + .2});
  await makePictures(j); assert.doesNotThrow(() => drawAll(j));
  assert.ok(log.jobs.at(-1).times[0] < r.at - 1, 'moments from before the part');
  // a blurred part that ends just before it, or starts just after it, shows a moment of it at most: not the whole of it is made
  const whole = log.jobs.at(-1).times.length, first = Math.ceil(r.at * FPS - 1e-6), last = Math.floor(r.until * FPS + 1e-6), near = {before: {from: (first - 5) / FPS, to: first / FPS}, after: {from: (last + 1) / FPS, to: (last + 6) / FPS}};
  for (const [side, part] of Object.entries(near)) for (const shutter of [.5, 1]) {
    const edge = job(t, film, {storyboard: board, motionBlur: {subframes: 2, shutter}, ...part}), made = log.jobs.length; await makePictures(edge);
    assert.doesNotThrow(() => drawAll(edge), `${side} ${shutter}`); const asked = log.jobs.slice(made).filter(j => !j.dryRun).reduce((n, j) => n + j.times.length, 0);
    assert.ok(asked < whole / 2, `${side} ${shutter}: ${asked} asked for, of ${whole} for the whole rewind`);
  }
});

test('two jobs of one film each show their own pictures, whichever was made last and however their frames take turns', async t => {
  const recipe = {story: {kit: 'still'}, stages: [world('b', 'fade', 1)], camera: [{move: 'freeze', at: ['b', 'second'], seconds: 1}]};
  const alone = async more => { const {film} = await make(recipe), j = job(t, film, more); await makePictures(j); return drawAll(j); };
  const {film, log} = await make(recipe), early = log.early, shapes = [{}, {fps: 4, width: 80, height: 45}], jobs = shapes.map(more => job(t, film, more));
  await Promise.all(jobs.map(j => makePictures(j)));
  const hashes = jobs.map(j => j.frameHasher({stamp: false})), got = [[], []];
  for (let f = 0; f < Math.max(...jobs.map(j => j.frames)); f++) jobs.forEach((j, i) => { if (f < j.frames) got[i].push(hashes[i](f, {poster: f === 0})); });
  assert.deepEqual(got, [await alone(shapes[0]), await alone(shapes[1])]);
  assert.equal(log.early, early, 'none of them drawn without a picture');
  assert.notDeepEqual(...jobs.map(j => j.film.worldPictures.key(['story'], [[0, 1]])), 'and a kept piece is keyed by its own job\'s');
});

test('a look at what is missing changes nothing that is drawn: not another job\'s pictures, nor its own once they are made', async t => {
  const {film} = await make({story: {kit: 'still'}}), a = job(t, film); await makePictures(a, {dryRun: true}); assert.equal(a.pictures, undefined);
  await makePictures(a); const drawn = drawAll(a), said = a.pictures;
  await makePictures(job(t, film, {fps: 4}), {dryRun: true}); assert.deepEqual(drawAll(a), drawn);
  await makePictures(a, {dryRun: true}); assert.deepEqual(drawAll(a), drawn); assert.equal(a.pictures, said);
});

test('the film itself is never changed by a render of it: what draws it without a job sees its worlds draw themselves', async t => {
  const {film} = await make({story: {kit: 'still'}, stages: [world('b', 'cut', 1)]}), at = film.total - .5, before = pixelsAt(film, at);
  const j = job(t, film, {to: 2}); await makePictures(j); drawAll(j);
  assert.equal(pixelsAt(film, at), before, 'a contact sheet of a moment the part never showed'); assert.equal(pixelsAt(film, 1), pixelsAt((await make({story: {kit: 'still'}, stages: [world('b', 'cut', 1)]})).film, 1));
  assert.notEqual(pixelsAt(j.film, 1), pixelsAt(film, 1), 'the job\'s film shows the pictures');
  assert.throws(() => pixelsAt(j.film, at), /asked for no picture, and is drawn at .* use makePictures\(job\)/, 'and no sketch passes for one');
  const again = job(t, j.film, {fps: 4}); await makePictures(again); assert.doesNotThrow(() => drawAll(again), 'a job of a job\'s film is a job of the film');
  const {film: none} = await make({story: {kit: 'plain'}}); assert.equal(job(t, none).film, none, 'a film with no such world is itself');
});

test('a recall is drawn for each job from its own pictures, and a recap shows that one', async t => {
  const recipe = {story: {kit: 'still'}, stages: [{type: 'recap', scene: 'c', frames: [{recall: 'then', caption: 'Then'}], keys: [{at: ['c', 'third one'], f: 0}]}], recalls: {then: ['a', 'first world']}};
  const {film} = await make(recipe), [a, b] = [{}, {fps: 4}].map(more => job(t, film, more)), at = film.total - .5; await makePictures(a); const own = pixelsAt(a.film, at); await makePictures(b);
  assert.equal(pixelsAt(a.film, at), own); assert.equal(new Set([own, pixelsAt(b.film, at), pixelsAt(film, at)]).size, 3);
});
