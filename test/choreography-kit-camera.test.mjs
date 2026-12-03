// A kit that flies its own camera (camera: 'kit'; test/fixtures/choreography-kit-camera): a world twice the sheet's
// width, home under 1, a close in as far as the planner goes — planned and drawn clean; the same kit drawing under
// another view is found by the drawn check's view cross-check; a thing outside the room, or a room past footprint-story's
// worldMost, is refused. Case table C17, C18, C19.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {compileFilm, evenTimings} from '../src/index.mjs';
import {reviewPart} from '../src/review.mjs';
import {drawnAt} from '../src/drawn/frame.mjs';
import {VIEW_TOLERANCE} from '../src/drawn/planned.mjs';
import {mapKit, STOPS} from './fixtures/choreography-kit-camera/kit.mjs';
import {sized, WIDTHS, MAP_SIZES} from './fixtures/sizes.mjs';

const dir = fileURLToPath(new URL('./fixtures/choreography-kit-camera/', import.meta.url));
const read = f => JSON.parse(readFileSync(dir + f, 'utf8')), storyboard = read('storyboard.json'), recipe = read('recipe.json');
/** The fixture's film: with `width`, its names' sizes are the fixed table × width (test/fixtures/sizes.mjs); without, the machine's real font. */
const film = (spec = {}, width = null) => compileFilm({storyboard, timings: evenTimings(storyboard, {tail: .8}), recipe: {story: {...recipe.story, ...spec}}, kits: [width === null ? mapKit : sized(mapKit, MAP_SIZES, width)], root: dir});
const warnings = r => r.findings.filter(f => f.kind === 'choreography' || f.kind === 'choreography-plan');

for (const width of WIDTHS) test(`C17: a world twice the sheet wide, home under 1, a close at the planner's most — planned and drawn clean, no warning for the zoom alone (its names sized ${width} × the fixed table)`, async () => {
  const f = await film({}, width), [entry] = f.choreographyPlans, {plan} = entry;
  assert.equal(entry.mode, 'kit');
  assert.ok(plan.framings.home.z < 1, `home ${plan.framings.home.z}`);
  const close = plan.framings[plan.pushes[0].framing];
  assert.ok(close.z > 2.2 && close.z <= 2.5, `close ${close.z} (footprint-story's closeMost is 2.5)`);
  assert.deepEqual(entry.findings.filter(x => x.level === 'warn'), []);
  assert.equal(plan.decisions.label, 'clean in one pass');
  assert.deepEqual(f.kits.map.story.choreography({}).room, [0, 0, 3200, 900]);
  assert.deepEqual(plan.callouts.map(c => [c.id, c.side, c.clear]), [['name-a', 'below', true], ['name-c', 'below', true]]);
  const r = await reviewPart(f);
  assert.deepEqual(warnings(r).map(x => x.what), []);
  assert.equal(r.verdicts.find(v => v.check === 'choreography').verdict, 'passed');
});

test('the real font, end to end: the kit camera\'s names measured and drawn with this machine\'s glyphs are planned and drawn as planned (only what no glyph width changes)', async () => {
  const f = await film(), [entry] = f.choreographyPlans, warned = new Set(entry.findings.filter(x => x.level === 'warn').map(x => x.who));
  for (const c of entry.plan.callouts) {
    assert.equal(c.placed, true, `${c.id} placed`);
    assert.ok(c.clear || warned.has(c.id), `${c.id}: clear, or the plan says why`);
  }
  const r = await reviewPart(f);
  assert.deepEqual(r.findings.filter(x => /^(drawn|view|planned): /.test(x.what)).map(x => x.what), []);
});

test('C17: the record\'s view is the plan\'s view the kit applied — at home and mid-push — and its marks stay put in the world while the camera moves', async () => {
  const f = await film(), {plan} = f.choreographyPlans[0], {at} = f.choreography[0].planned, push = plan.pushes[0];
  for (const t of [1, push.at + push.inSeconds / 2, push.at + push.inSeconds + .2]) {
    const frame = drawnAt(f, t), want = at(t).view;
    for (const k of ['z', 'tx', 'ty']) assert.ok(Math.abs(frame.view[k] - want[k]) < 1e-3, `${t} s: ${k} ${frame.view[k]} beside ${want[k]}`);
    const b = frame.marks.find(m => m.id === 'b').box.map((x, i) => (x - (i % 2 ? frame.view.ty : frame.view.tx)) / frame.view.z), s = STOPS.find(x => x.id === 'b');
    assert.ok([s.x - 80, 370, s.x + 80, 530].every((x, i) => Math.abs(x - b[i]) < .05), `${t} s: "b" at ${JSON.stringify(b)} in the world`);
  }
});

test('C18: the same kit drawing under another view is found, naming the thing, the moment and both boxes', async () => {
  const r = await reviewPart(await film({wrongView: true}));
  const hit = warnings(r).find(x => x.what.startsWith('view: "a"'));
  assert.match(hit.what, new RegExp(`^view: "a" is drawn at \\[\\d+, \\d+, \\d+, \\d+\\] at \\d+(\\.\\d)? s, and its declared box under the frame's view \\{z: [\\d.]+, tx: [-\\d.]+, ty: [-\\d.]+\\} is \\[\\d+, \\d+, \\d+, \\d+\\] \\(40 px apart, at most ${VIEW_TOLERANCE}\\): the kit draws under another view than the plan's$`));
  assert.equal(hit.fix, 'apply now.view (the plan\'s view at t) before drawing, and draw each thing at its declared box');
  assert.equal(hit.kind, 'choreography');
});

test('C19: a thing outside the room, and a room past footprint-story\'s worldMost, are refused naming them', async () => {
  await assert.rejects(film({outside: true}), {message: 'the story: the kit "map"\'s choreography.things.far.box [3300, 100, 3400, 200] lies outside the room [0, 0, 3200, 900] — widen the room, or move the thing'});
  await assert.rejects(film({room: [0, 0, 300000, 900]}), {message: /^the story: the kit "map"'s choreography\.room is the world's bounds \[x0, y0, x1, y1\] in world px, each within 100000 of 0 \(footprint-story's worldMost\)/});
});

test('kit mode with the author\'s camera too: the plan\'s close stands back as in sheet mode; the kit is handed home\'s view', async () => {
  const f = await compileFilm({storyboard, timings: evenTimings(storyboard, {tail: .8}), recipe: {...recipe, focus: {strategy: 'camera', keys: [{at: ['map', 'Then the hero'], on: 'wide'}]}}, kits: [mapKit], root: dir});
  const {plan} = f.choreographyPlans[0], push = plan.pushes[0], {at} = f.choreography[0].planned;
  assert.ok(f.choreographyPlans[0].findings.some(x => x.planner === 'camera' && /^the plan's closes do not play: focus\.keys\[0\] moves the camera/.test(x.message)));
  assert.deepEqual(at(push.at + push.inSeconds).view, plan.framings.home);
  assert.equal(at(push.at + push.inSeconds).camera, 'home');
});
