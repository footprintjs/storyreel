// A 3D scene as a world of a film (src/kits/scene3d): its words read on the scene's own clock, what is where, and its
// pictures made once, before the film is drawn, and only those an edit changed. Sketched here: no Blender is needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync, readdirSync, truncateSync, existsSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {createCanvas} from '@napi-rs/canvas';
import {compileFilm, evenTimings, makeFilm, previewChanges} from '../src/index.mjs';
import {makePictures, prepareRender, renderFilm} from '../src/render.mjs';
import {scene3dKit} from '../src/kits/scene3d/index.mjs';
import {sceneFor, wordsFor} from '../src/kits/scene3d/read.mjs';
import {REVIEW_CHECKS, reviewPart, wordsAt} from '../src/review.mjs';
import {unlocked} from '../src/approval.mjs';
import {kineticKit} from '../src/kits/kinetic/index.mjs';
import {lamp as floorLamp} from '../examples/room3d/lamp.mjs';
import {robot} from '../examples/robot3d-model.mjs';
import {tempDir} from './tmp.mjs';

const has = cmd => !spawnSync(cmd, ['-version']).error;
const FF = has('ffmpeg') && has('ffprobe') ? false : 'needs ffmpeg and ffprobe';
const FPS = 10;

const lamp = {dials: {on: 0}, paints: {base: {colour: '#3b4a5a'}, bulb: {colour: '#ffd27a', glow: 0, lit: {on: 5}}},
  parts: [{box: [0.7, 0.12, 0.5], at: [0, 0.06, 0], paint: 'base'}, {bar: [[0, 0.1, 0], [0, 0.9, 0]], thick: 0.05, paint: 'base'}, {ball: 0.22, at: [0, 1.05, 0], paint: 'bulb'}]};
const sign = {paints: {board: {colour: '#e8dcc6'}, ink: {colour: '#1b2330'}}, parts: [{box: [1.6, 0.8, 0.06], at: [0, 0.6, 0], paint: 'board'}, {text: 'OPEN', at: [0, 0.6, 0.04], size: 0.4, paint: 'ink'}]};
const plain = {name: 'plain', story: {compile: () => ({hang: 1, draw: c => { c.fillStyle = '#f3eee3'; c.fillRect(0, 0, 1600, 900); }})}};
const board = (longer = false) => ({title: 'Lamp', scenes: [
  {id: 'dark', narration: `${longer ? 'Well now, slowly. ' : ''}It is dark in here.`},
  {id: 'light', narration: 'Then someone switched the lamp on and we all could see.', speaker: 'ana'},
  {id: 'end', narration: 'And that was that.'}]});
const entry = (more = {}) => ({kit: 'scene3d', props: [{name: 'floor', at: [0, -0.1, 0], size: [6, 0.1, 6]}, {name: 'lamp', model: 'lamp'}],
  acts: [{who: 'lamp', at: ['light', 'switched'], set: {on: 1}, seconds: 0.4}], shots: [{on: 'lamp', from: {azimuth: 20, elevation: 15}, size: 0.6}], ...more});
const films = (world = entry(), {longer = false, kit = {}, enter = 'iris'} = {}) => {
  const storyboard = board(longer);
  return {storyboard, timings: evenTimings(storyboard), recipe: {story: {kit: 'plain'}, stages: [{type: 'world', scene: 'light', enter, world}, {type: 'world', scene: 'end', enter: 'fade', world: {kit: 'plain'}}]}, kits: [plain, scene3dKit({models: {lamp, sign}, ...kit})]};
};
const jobOf = (film, storyboard, out, more = {}) => prepareRender({film, storyboard, timings: film.timings, out: path.join(out, 'film.mp4'), width: 320, height: 180, fps: FPS, ...more});
const pixels = (film, t, width = 1600) => { const c = createCanvas(width, width * 9 / 16), x = c.getContext('2d'); x.scale(width / 1600, width / 1600); film.frame(x, t); return c.data(); };

test('a scene in a film is timed by the voice: phrases, or seconds after it starts', async () => {
  const {storyboard, timings} = films(), {clock} = await compileFilm(films()), shown = {from: clock.start('light'), to: clock.start('end')}, on = {clock, shown, where: 'stage light'};
  const said = phrase => +(clock.at(['light', phrase]) - shown.from).toFixed(3);
  const got = sceneFor(entry({acts: [{who: 'lamp', at: ['light', 'switched'], until: ['light', 'on and'], set: {on: 1}}, {who: 'lamp', at: 1.5, set: {on: 0}, seconds: 0.2}], shots: [{on: 'lamp'}, {at: ['light', 'we all'], on: 'lamp', do: 'fly', seconds: 1}]}), on, {lamp});
  assert.deepEqual(got.acts.map(a => a.at), [said('switched'), 1.5]); assert.equal(got.acts[0].seconds, +(said('on and') - said('switched')).toFixed(3)); assert.equal('until' in got.acts[0], false);
  assert.deepEqual(got.shots.map(s => s.at), [0, said('we all')], 'the first shot is there from the start');
  assert.equal(got.seconds, +(shown.to - shown.from).toFixed(3)); assert.deepEqual(got.frame, [1600, 900]); assert.equal('kit' in got, false);
  assert.ok(timings && storyboard);
});

test('a film may have more models than one scene takes: each scene has the ones its things name', async () => {
  const others = Object.fromEntries(Array.from({length: 40}, (_, i) => [`other ${i}`, sign])), film = await compileFilm(films(entry(), {kit: {models: {...others, lamp}}}));
  assert.equal(typeof film.frame, 'function');
  await assert.rejects(compileFilm(films(entry({props: [{name: 'lamp', model: 'lampp'}], acts: []}), {kit: {models: {...others, lamp}}})), /"lampp" is not one of the scene's models/, 'and a slip in a name is still told');
});

test('what the film already says is refused in the scene, with where it goes; a time off the scene too', async () => {
  const {clock} = await compileFilm(films()), on = {clock, shown: {from: clock.start('light'), to: clock.start('end')}, where: 'stage light'}, read = more => () => sceneFor(entry(more), on, {lamp});
  assert.throws(read({seconds: 4}), /stage light: the scene3d kit takes no seconds: the film says how long/); assert.throws(read({fps: 24}), /the render says how many frames/);
  assert.throws(read({frame: [1, 1]}), /leave it out/); assert.throws(read({words: []}), /the voice says them/); assert.throws(read({models: {}}), /scene3dKit\(\{models\}\)/);
  assert.throws(read({colour: 'red'}), /takes no colour: use cast, props, look, shots, acts/); assert.throws(read({constructor: 1}), /takes no constructor: use cast/);
  assert.throws(read({acts: [{who: 'lamp', at: ['dark', 'dark in'], set: {on: 1}}]}), /acts\[0\]\.at is said at .* on screen from .*: use a phrase said while it is/);
  assert.throws(read({acts: [{who: 'lamp', at: ['light', 'a zebra'], set: {on: 1}}]}), /stage light: acts\[0\]\.at: .*zebra/); assert.throws(read({acts: [{who: 'lamp', at: 'switched', set: {on: 1}}]}), /acts\[0\]\.at is seconds after the scene starts, or a phrase/);
  assert.throws(read({acts: [{who: 'lamp', at: 1, until: 2, seconds: 1, set: {on: 1}}]}), /has seconds and until: give one/); assert.throws(read({acts: [{who: 'lamp', at: 2, until: 1, set: {on: 1}}]}), /until is not after its at/);
  const quick = films(); quick.recipe.notes = [{note: 'faster', speed: 2}]; quick.kits[0] = {...plain, story: {...plain.story, motion: ['cameraSpeed']}};
  await assert.rejects(compileFilm(quick), /note "faster": .*the kit "scene3d", which does not take a camera speed/, 'the film\'s speed does not reach the scene\'s camera: said, not passed over');
  await assert.rejects(compileFilm(films(entry({props: [{name: 'lamp', model: 'lantern'}]}))), /^Error: stage light: [\s\S]*lantern/, 'the planner\'s own words, with the stage');
});

test('who speaks is the storyboard\'s: their words move their mouth, and a voice that is not in the scene moves none', async () => {
  const cast = [{name: 'ana'}, {name: 'ben'}], film = await compileFilm(films(entry({cast, shots: [{on: ['ana', 'ben'], size: 1.2}], acts: []}))), {clock} = film, shown = {from: clock.start('light'), to: clock.start('end')};
  const words = wordsFor(clock, shown, cast);
  assert.deepEqual([words.length, words[0].word, words[0].speaker, words[0].start], [clock.words('light').length, 'Then', 'ana', +(clock.words('light')[0].start - shown.from).toFixed(3)]);
  assert.deepEqual(wordsFor(clock, shown, [{name: 'ben'}]), [], 'ana is not in it: heard, and seen by nobody');
  assert.equal(wordsFor(clock, {from: 0, to: shown.from}, cast)[0].speaker, undefined, 'the narrator');
  const open = [...clock.words('light')].map(w => film.mouthsAt((w.start + w.end) / 2));
  assert.ok(open.every(m => m.length === 1 && m[0].who === 'ana')); assert.ok(Math.max(...open.map(m => m[0].open)) > 0.3);
});

test('each thing is named where it is, so a camera frames it and a check finds it; its words are read while they can be', async () => {
  const film = await compileFilm(films(entry({props: [{name: 'floor', at: [0, -0.1, 0], size: [6, 0.1, 6]}, {name: 'lamp', model: 'lamp', at: [-1.4, 0, 0]}, {name: 'shop', model: 'sign', at: [0.6, 0, 0]}], shots: [{on: ['lamp', 'shop'], size: 1.3}, {at: ['light', 'we all'], on: 'shop', from: {azimuth: 180}, size: 0.8}]})));
  const t = film.clock.at(['light', 'switched']), regions = film.regionsAt(t).filter(r => r.path?.startsWith('stages[0].world.')), named = Object.fromEntries(regions.map(r => [r.name, r]));
  assert.deepEqual(Object.keys(named).sort(), ['floor', 'lamp', 'shop']); assert.equal(named.shop.path, 'stages[0].world.props[2]');
  const [x0, y0, x1, y1] = named.lamp.box; assert.ok(x0 > 0 && x1 < 800 && y0 > 0 && y1 < 900 && x1 - x0 > 40, `the lamp, on the left: ${named.lamp.box}`);
  const read = film.lines.filter(l => l.text === 'OPEN');
  assert.deepEqual(read.map(l => l.path), ['stages[0].world.props[2]'], 'the sign is a line to read'); assert.ok(read[0].to <= film.clock.at(['light', 'we all']) + 0.3, 'until the camera goes behind it');
});

test('the words on a model are read where they stand, sketched as they are: faint ones are found, hidden ones are not there', async () => {
  const signs = ink => ({models: {sign: {...sign, paints: {...sign.paints, ink: {colour: ink}}}}}), world = azimuth => entry({props: [{name: 'shop', model: 'sign'}], acts: [], look: {sky: '#ffffff'}, shots: [{on: 'shop', from: {azimuth, elevation: 5}, size: 0.6}]});
  const film = await compileFilm(films(world(0), {kit: signs('#1b2330')})), t = film.clock.at(['light', 'we all']), [open, ...more] = wordsAt(film, t).filter(w => w.text === 'OPEN');
  assert.equal(more.length, 0); assert.equal(open.alpha, 1);
  const px = pixels(film, t), ink = [1600, 900, 0, 0]; for (let i = 0; i < px.length; i += 4) if (px[i] < 90 && px[i + 1] < 90 && px[i + 2] < 90) { const x = (i / 4) % 1600, y = Math.floor(i / 6400); [x, y].forEach((v, k) => { ink[k] = Math.min(ink[k], v); ink[k + 2] = Math.max(ink[k + 2], v); }); }
  assert.ok(open.box.every((v, i) => Math.abs(v - ink[i]) < 8), `read at ${open.box}, drawn at ${ink}`);
  assert.deepEqual(wordsAt(await compileFilm(films(world(180), {kit: signs('#1b2330')})), t).filter(w => w.text === 'OPEN'), [], 'from behind, the board hides them');
  const faint = async ink => (await reviewPart(await compileFilm(films(world(0), {kit: signs(ink)})), {from: t - 0.3, to: t + 0.3, checks: {contrast: REVIEW_CHECKS.contrast}})).findings.filter(f => f.kind === 'contrast' && f.what.includes('OPEN')).length;
  assert.deepEqual([await faint('#1b2330'), await faint('#d8ccb6')], [0, 1]);
});

test('words behind glass are seen through it and read, however the glass leans', async () => {
  // leaning back, the pane's top is further away than the words are, and its middle is before them
  const pane = show => ({...sign, paints: {...sign.paints, glass: {colour: '#2040ff', show, glow: 1}}, parts: [...sign.parts, {box: [1.6, 1.5, 0.01], at: [0, 0.6, 0.45], turn: [-50, 0, 0], paint: 'glass'}]});
  for (const show of [0.4, 0.8]) {
    const film = await compileFilm(films(entry({props: [{name: 'shop', model: 'sign'}], acts: [], look: {sky: '#ffffff'}, shots: [{on: 'shop', from: {azimuth: 0, elevation: 0}, size: 0.6}]}), {kit: {models: {sign: pane(show)}}})), t = film.clock.at(['light', 'we all']);
    const [word] = wordsAt(film, t).filter(w => w.text === 'OPEN'); assert.ok(word, `read behind a pane ${show} there`);
    const px = pixels(film, t), [x0, y0, x1, y1] = word.box.map(Math.round), seen = []; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) seen.push(px[(y * 1600 + x) * 4]);
    seen.sort((a, b) => a - b); const ink = seen[Math.floor(seen.length * 0.05)], ground = seen[Math.floor(seen.length * 0.95)], through = (1 - show) * (0xe8 - 0x1b);
    assert.ok(ground - ink > through * 0.5 && ground - ink < through * 1.4, `the ink is ${ground - ink} darker than the board through glass ${show} there: about ${Math.round(through)}`);
  }
});

test('what the planner found is said of the film, at its moment, with its fix', async () => {
  const film = await compileFilm(films(entry({props: [{name: 'lamp', model: 'lamp'}, {name: 'wall', at: [0, 0, 1.2], size: [4, 3, 0.2]}], shots: [{on: 'lamp', from: {azimuth: 0}, size: 0.6}]})));
  assert.equal(film.kitNotes.length, 1); const [note] = film.kitNotes;
  assert.deepEqual([note.level, note.path, note.kit], ['warn', 'stages[0].world.shots[0]', 'scene3d']);
  assert.match(note.message, new RegExp(`^stage light: .*"lamp" is 100% hidden by "wall" \\(${film.clock.start('light').toFixed(2)} s in the film\\) — choose another from`)); assert.ok(note.message.endsWith(note.fix));
});

test('the example film is a clean one: nothing the planner, the notes or the clock would change', async () => {
  const read = f => JSON.parse(readFileSync(new URL(`../examples/room3d/${f}`, import.meta.url), 'utf8')), storyboard = read('storyboard.json');
  const film = await compileFilm({storyboard, recipe: read('recipe.json'), kits: [kineticKit, scene3dKit({models: {robot, lamp: floorLamp}})], timings: evenTimings(storyboard, {tail: 0.8})});
  assert.deepEqual(film.kitNotes, []); assert.equal(film.worldPictures.worlds.length, 1);
  assert.ok(film.clock.words('found').some(w => film.mouthsAt((w.start + w.end) / 2)[0].open > 0.2), 'Bolt says its line');
});

test('the options are read strictly', () => {
  assert.throws(() => scene3dKit({models: {lamp: {parts: () => []}}}), /^TypeError: scene3dKit: models must be plain data, with no function in it .*: call what makes one, and give what it returns$/);
  for (const [options, says] of [[null, /as an object/], [{model: {}}, /"model" is not one of its options: use models/], [{models: []}, /models must be/], [{renderer: {}}, /blenderRenderer\(\), sketchRenderer\(\)/], [{quality: 'fine'}, /draft, good, best/], [{width: 33}, /even number/], [{dir: ''}, /folder/], [{onProgress: 1}, /onProgress/]]) assert.throws(() => scene3dKit(options), says);
  const mine = {lamp: structuredClone(lamp)}, kit = scene3dKit({models: mine}); mine.lamp.parts.length = 0;
  assert.equal(kit.name, 'scene3d'); assert.equal(kit.story.pictures, true);
});

test('with no render, the scene is sketched as it is asked for; a render\'s sketch is the same picture', async t => {
  const given = films(), film = await compileFilm(given), at = Math.ceil(film.clock.at(['light', 'we all']) * FPS) / FPS, live = pixels(film, at);
  const out = tempDir('scene3d', t), job = jobOf(film, given.storyboard, out, {width: 1600, height: 900, from: at, to: at + 0.1}), [made] = await makePictures(job);
  assert.deepEqual([made.path, made.kit, made.renderer, made.size], ['stages[0]', 'scene3d', 'sketch', [1600, 900]]);
  const drawn = pixels(job.film, at); let off = 0, most = 0; for (let i = 0; i < live.length; i++) { const d = Math.abs(live[i] - drawn[i]); off += d / live.length; most = Math.max(most, d); }
  // A drawn frame's places are rounded for its name (render3d/keys.mjs): under a tenth of a pixel along the edges, nothing else.
  assert.ok(most <= 32 && off < 0.05, `the same to the eye (${most} at most, ${off.toFixed(4)} on average)`);
  const early = film.clock.at(['light', 'switched']);
  assert.throws(() => pixels(job.film, early), /has no picture made for .* use makePictures/, 'a moment nobody asked for is refused, never a neighbour\'s picture');
  assert.doesNotThrow(() => pixels(film, early), 'the film itself, in a contact sheet, is sketched there');
});

test('only what an edit changed is drawn: not a scene moved by a longer one before it, nor by another\'s edit', async t => {
  const out = tempDir('scene3d', t), draws = async (world, more) => { const given = films(world, more), film = await compileFilm(given), [made] = await makePictures(jobOf(film, given.storyboard, out, more?.job)); return made; };
  const first = await draws(); assert.ok(first.drawn > 3 && first.drawn === first.pictures, 'the lamp comes on over several frames; the rest is still');
  assert.equal((await draws()).drawn, 0, 'again: nothing');
  assert.equal((await draws(entry(), {longer: true})).drawn, 0, 'the scene before it grew: the same pictures, later');
  assert.equal((await draws(entry(), {enter: 'wipe'})).drawn, 0, 'another entrance: the same pictures');
  const edited = await draws(entry({acts: [{who: 'lamp', at: ['light', 'switched'], set: {on: 0.5}, seconds: 0.4}]}));
  assert.ok(edited.drawn > 0 && edited.kept > 0 && edited.drawn < edited.pictures, 'half as bright: before the switch it is the same lamp');
  assert.equal((await draws(entry(), {job: {width: 640, height: 360}})).kept, 0, 'a finer render draws its own');
});

test('a screen in the scene shows the file it is given: sketched, drawn, and drawn again only when the file changed', async t => {
  const colour = c => { const canvas = createCanvas(80, 45), x = canvas.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 80, 45); return canvas.toBuffer('image/png'); };
  const file = path.join(tempDir('art', t), 'desktop.png'), models = {screen: {paints: {show: {picture: 'desktop', colour: '#000000', glow: 1}}, parts: [{sheet: [1.6, 0.9], at: [0, 0.6, 0], paint: 'show'}]}}, out = tempDir('scene3d', t);
  const given = pictures => ({...films(entry({props: [{name: 'tv', model: 'screen'}], acts: [], shots: [{on: 'tv', from: {azimuth: 0, elevation: 0}, size: 0.6}]})), kits: [plain, scene3dKit({models, pictures})]});
  const middle = (film, at) => [...pixels(film, at, 160).slice((45 * 160 + 80) * 4, (45 * 160 + 80) * 4 + 3)], draws = async () => { const g = given({desktop: file}), film = await compileFilm(g), job = jobOf(film, g.storyboard, out), [made] = await makePictures(job), at = film.clock.at(['light', 'we all']); return {made, from: film.inputs.pictures['stages[0]'], sketched: middle(film, at), drawn: middle(job.film, Math.round(at * FPS) / FPS)}; };
  writeFileSync(file, colour('#00c000')); const green = await draws();
  assert.ok(green.sketched[1] > 150 && green.sketched[0] < 120, `${green.sketched}`); assert.ok(green.drawn[1] > 150 && green.drawn[0] < 120, `${green.drawn}`);
  assert.equal((await draws()).made.drawn, 0, 'the same file: nothing');
  writeFileSync(file, colour('#c00000')); const red = await draws();
  assert.ok(red.made.drawn > 0 && red.drawn[0] > 150, 'drawn anew'); assert.notEqual(red.from, green.from, 'and it is not what was approved');
  await assert.rejects(compileFilm(given({})), /^Error: stage light: its models show "desktop", and no such picture is given: use pictures: \{"desktop": 'file\.png'\}/);
  assert.throws(() => scene3dKit({pictures: {desktop: 7}}), /^TypeError: scene3dKit: pictures\.desktop must be a PNG file's path, or its bytes/);
});

test('a picture that was damaged on the disk is refused when it is shown, with what to do', async t => {
  const given = films(), film = await compileFilm(given), out = tempDir('scene3d', t), job = jobOf(film, given.storyboard, out); await makePictures(job);
  const dir = path.join(out, '.storyreel', 'render3d'); for (const f of readdirSync(dir).filter(n => n.endsWith('.png'))) truncateSync(path.join(dir, f), 200);
  assert.throws(() => pixels(job.film, film.clock.at(['light', 'we all'])), /cannot be shown: it is cut short — remove it and run it again/);
});

test('a film with a 3D scene, whole: its pictures first, then the film; its record, its preview and its approval say so', {skip: FF}, async t => {
  const dir = tempDir('scene3d', t), out = path.join(dir, 'film.mp4'), render = {width: 320, height: 180, fps: FPS, quality: 'draft', segments: {chunkSeconds: 2}}, record = made => JSON.parse(readFileSync(made.makingOf, 'utf8'));
  const seen = await previewChanges({...films(), out, render});
  assert.match(seen.text, /^stages\[0\]: (\d+) of \1 pictures to draw first$/m); assert.deepEqual([seen.pictures[0].drawn, existsSync(out)], [0, false], 'a preview draws none');
  const first = record(await makeFilm({...films(), out, render}));
  assert.equal(first.worldPictures[0].drawn, seen.pictures[0].missing); assert.match(JSON.stringify(first), /make-pictures/);
  const again = record(await makeFilm({...films(), out, render}));
  assert.equal(again.worldPictures[0].drawn, 0); assert.ok((again.picture?.segments ?? again.video.segments).every(s => s.status === 'reused'), 'and no piece of the film is drawn again');
  const next = await previewChanges({...films(entry({shots: [{on: 'lamp', from: {azimuth: 60, elevation: 15}, size: 0.6}]})), out, render});
  assert.ok(next.pieces.some(p => /recipe|pictures/.test(p.why ?? '')) && next.pieces.some(p => !p.why), next.text);
  assert.match(next.text, /pictures to draw first/);
  // The models are the kit's, not the recipe's: a change there is seen in the pictures themselves.
  const repainted = {...lamp, paints: {...lamp.paints, base: {colour: '#ff0000'}}}, other = await previewChanges({...films(entry(), {kit: {models: {lamp: repainted}}}), out, render});
  assert.ok(other.pieces.some(p => /the pictures of a world changed/.test(p.why ?? '')), other.text);
  const {inputs} = await compileFilm(films()), after = (await compileFilm(films(entry(), {kit: {models: {lamp: repainted}}}))).inputs;
  assert.notEqual(inputs.pictures['stages[0]'], after.pictures['stages[0]'], 'and an approval locks them'); assert.ok(unlocked(inputs).some(l => /what draws the pictures/.test(l)));
});

test('two renders of one film at once are each what they are alone', {skip: FF}, async t => {
  const given = films(), film = await compileFilm(given), from = film.clock.start('light');
  const sizes = {a: {width: 320, height: 180, fps: FPS}, b: {width: 160, height: 90, fps: 5}}, start = (name, dir) => renderFilm({film, storyboard: given.storyboard, timings: film.timings, out: path.join(dir, name, 'film.mp4'), from, to: from + 1.6, quality: 'draft', ...sizes[name]});
  const alone = tempDir('scene3d', t), both = tempDir('scene3d', t); for (const name of ['a', 'b']) await start(name, alone);
  await Promise.all(['a', 'b'].map(name => start(name, both)));
  for (const name of ['a', 'b']) assert.ok(readFileSync(path.join(alone, name, 'film.mp4')).equals(readFileSync(path.join(both, name, 'film.mp4'))), name);
});

test('as pictures land, the kit\'s listener and the job\'s are both told; a look tells neither', async t => {
  const told = {kit: [], job: []}, given = films(entry(), {kit: {onProgress: p => told.kit.push(p)}}), film = await compileFilm(given), job = jobOf(film, given.storyboard, tempDir('scene3d', t)), onProgress = p => told.job.push(p);
  await makePictures(job, {dryRun: true, onProgress}); assert.deepEqual(told, {kit: [], job: []});
  const [made] = await makePictures(job, {onProgress});
  assert.deepEqual(told.job.at(-1), {done: made.drawn, of: made.drawn}); assert.deepEqual(told.kit, told.job);
});
