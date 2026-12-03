// The example film, planned (examples/choreography): the recipe writes intent, footprint-story plans it, the kit draws
// what its draw is handed. Behaviour pins: the plan, the clean film's verdicts, each deliberate fault found (case table
// C1, C21), the texts measured as the kit draws them (C15), storyreel check and log --why on it as a project (C3, C25).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {compileFilm, evenTimings} from '../src/index.mjs';
import {reviewPart} from '../src/review.mjs';
import {drawnAt} from '../src/drawn/frame.mjs';
import {stopsKit, FAULTS, withFault} from '../examples/choreography/kit.mjs';
import {sized, WIDTHS, EXAMPLE_SIZES} from './fixtures/sizes.mjs';

const dir = fileURLToPath(new URL('../examples/choreography/', import.meta.url));
const read = f => JSON.parse(readFileSync(dir + f, 'utf8')), storyboard = read('storyboard.json'), recipe = read('recipe.json');
/** The example film: with `width`, its names' sizes are the fixed table × width (test/fixtures/sizes.mjs: no machine's glyphs); without, the machine's real font. */
const film = (fault = null, width = null) => compileFilm({storyboard, timings: evenTimings(storyboard, {tail: 1.2}), recipe: withFault(recipe, fault), kits: [width === null ? stopsKit : sized(stopsKit, EXAMPLE_SIZES, width)], root: dir});
const verdict = (r, check) => r.verdicts.find(v => v.check === check);
const warnings = r => r.findings.filter(f => f.kind === 'choreography' || f.kind === 'choreography-plan');

test('C1: the recipe holds no coordinate and no start time — only ids, words and phrases', () => {
  const walk = (v, at) => (Array.isArray(v) ? v.forEach((x, i) => walk(x, `${at}[${i}]`)) : v && typeof v === 'object' ? Object.entries(v).forEach(([k, x]) => walk(x, `${at}.${k}`)) : assert.notEqual(typeof v, 'number', `${at} is a number`));
  walk(recipe.story.choreography, 'story.choreography');
});

for (const width of WIDTHS) test(`C1: the example planned clean — the plan in one pass with no warning, the drawn check passed with none, the verdicts advisory (its names sized ${width} × the fixed table)`, async () => {
  const f = await film(null, width), [entry] = f.choreographyPlans, plan = entry.plan;
  assert.equal(entry.mode, 'sheet');
  assert.equal(plan.decisions.label, 'clean in one pass');
  assert.deepEqual(entry.findings.filter(x => x.level === 'warn'), []);
  assert.deepEqual(plan.movers.map(m => [m.pieces.join(), m.from, m.to, m.routes.join()]), [['hero', 'a', 'b', 'a→b']]);
  assert.deepEqual(plan.callouts.map(c => [c.id, c.side, c.clear]), [['name-a', 'below', true], ['name-b', 'below', true]]);
  assert.deepEqual(plan.stands.map(s => [s.stop, s.side]), [['a', 'right'], ['b', 'left']]);
  assert.equal(plan.routes[0].bends, 0);
  assert.ok(plan.framings.home.z > 1, 'home holds the stops in the safe area, zoomed in');
  const r = await reviewPart(f);
  assert.equal(verdict(r, 'choreography').verdict, 'passed');
  assert.equal(verdict(r, 'choreography-plan').verdict, 'passed');
  assert.deepEqual(warnings(r).map(x => x.what), []);
  assert.equal(verdict(r, 'choreography-plan').summary, 'planned: story (the sheet, clean in one pass)', 'its still-stretch notes left to the drawn check, which judged them');
});

test('C1: the drawn record\'s view is the plan\'s, and each declared thing is drawn where its view puts it', async () => {
  const f = await film(), plan = f.choreographyPlans[0].plan, frame = drawnAt(f, 2);
  assert.deepEqual(frame.view, plan.framings.home);
  const a = frame.marks.find(m => m.id === 'a'), v = frame.view, box = [240, 410, 360, 530].map((x, i) => x * v.z + (i % 2 ? v.ty : v.tx));
  assert.ok(box.every((x, i) => Math.abs(x - a.box[i]) <= 1.5), `${JSON.stringify(a.box)} beside ${JSON.stringify(box)}`);
});

test('the real font, end to end: the example measured and drawn with this machine\'s glyphs plans every name and draws it as planned (only what no glyph width changes)', async () => {
  const f = await film(), [entry] = f.choreographyPlans, plan = entry.plan, warned = new Set(entry.findings.filter(x => x.level === 'warn').map(x => x.who));
  assert.deepEqual(plan.callouts.map(c => c.id), ['name-a', 'name-b']);
  for (const c of plan.callouts) {
    assert.equal(c.placed, true, `${c.id} placed`);
    assert.ok(c.clear || warned.has(c.id), `${c.id}: clear, or the plan says why`);
    assert.ok(c.box[2] - c.box[0] > 20, `${c.id} measured (${c.box[2] - c.box[0]} px wide)`);
  }
  const r = await reviewPart(f);
  assert.deepEqual(r.findings.filter(x => /^(drawn|view|planned): /.test(x.what)).map(x => x.what), [], 'every name drawn as measured and planned');
  assert.equal(verdict(r, 'choreography').verdict, 'passed');
});

/** What each fault must make the plan or the critics say (the words that matter; the rest of the line is their own). */
const EXPECT = {
  'badge-early': /^quiet-stage: "badge-b" changes while "hero" travels \(\d\.\d–\d\.\d s, settled \d\.\d\d s\)$/,
  'label-over-stop': /^labels-clear: label "name-b" lies over stop "b" \(\d+ % of the plate\)$/,
  'rest-on-stop': /^rest-beside: "hero" rests on stop "b": the stop shows \d+ % and its badge \d+ % \(each needs 90 %\)$/,
  'no-plug': /^route-shape: route "a→b" has no plug at "b\.in"/,
  'plugs-black': /^owner-alpha: part "plug-a" of "a→b" drawn at 0\.80 while its owner is at 0\.07$/,
  stray: /^stray-after-hide: after "a→b" hides at \d\.\d s, 2 of its marks remain \("plug-a" and "plug-b"\)$/,
  'stop-off-frame': /^camera: the view "home" \{z: [\d.]+, tx: [-\d.]+, ty: [-\d.]+\} shows the frame past the sheet's edge \(right \d+ px, bottom \d+ px\): in sheet mode nothing is drawn past the sheet/,
  'small-hero': /^hero-size: the hero is \d+ px wide at \d\.\d s \(needs 170\)$/,
  'short-keyword': /^keyword-hold: "GO" held \d\.\d+ s \(needs 1\.00: the reading law, at least 1 s\)$/,
  'long-hold': /^rests: still 1\.\d\d s in the opening \(at \d\.\d s; the first 6 s hold no still stretch of 0\.5 s or more\)$/,
};

for (const [fault, critic] of Object.entries(FAULTS)) {
  test(`C21: a fault per critic, planned — ${fault}: ${critic} finds it, as advice with its entry and its fix`, async () => {
    const r = await reviewPart(await film(fault));
    const mine = warnings(r).filter(f => f.what.startsWith(`${critic}: `));
    assert.ok(mine.some(f => EXPECT[fault].test(f.what)), `${critic}: ${JSON.stringify(warnings(r).map(f => f.what))}`);
    for (const f of mine) assert.ok(f.fix && f.fix.length > 10 && f.where, 'with its entry and its fix');
    assert.equal(verdict(r, 'choreography').verdict, 'passed', 'drawn checks warn: the verdict never fails');
    assert.equal(verdict(r, 'choreography-plan').verdict, 'passed', 'a plan\'s findings warn: the verdict never fails');
  });
}

test('C21: a fault the plan now prevents is drawn by the kit against it, and the drawn check says so (the planned/view checks)', async () => {
  const r = await reviewPart(await film('short-keyword'));
  assert.ok(warnings(r).some(f => /^planned: "go" is on screen at [\d.]+ s in the plan, and the kit draws no mark by that name$/.test(f.what)));
});

test('C15: each label the planner placed is measured as the kit draws it — the recorded ink equals the planned box within 1 px', async () => {
  // the kit's own draw, recorded on a canvas at the world's scale (the sheet's: sheet mode draws the world at 1, the camera
  // then lays the sheet down), so what is compared is the ink the kit paints, with no camera's resampling in between
  const {createCanvas} = await import('@napi-rs/canvas'), {recordPaint} = await import('../src/drawn/record.mjs');
  const f = await film(), plan = f.choreographyPlans[0].plan, {at} = f.choreography[0].planned;
  const world = stopsKit.story.compile(withFault(recipe, null).story, {where: 'the story', choreography: {plan, at}});
  const canvas = createCanvas(1600, 900), ctx = canvas.getContext('2d');
  for (const c of plan.callouts) {
    const t = c.whole + .05, {tape} = recordPaint(canvas, () => world.draw(ctx, t, null, at(t))), mark = tape.marks().find(m => m.id === c.id);
    assert.ok(c.box.every((x, i) => Math.abs(x - mark.box[i]) <= 1), `${c.id}: planned ${JSON.stringify(c.box)}, drawn ${JSON.stringify(mark.box)} (world px)`);
    ctx.reset();
  }
});

test('C3, C25: storyreel check on the example as a project — clean reads clean; a short phrase warns on the plan; log --why answers from the plan\'s own record', async t => {
  const {readInputs, check, log} = await import('../src/tools.mjs'), {tempDir} = await import('./tmp.mjs');
  const project = fileURLToPath(new URL('./fixtures/choreography-planned/', import.meta.url));
  const out = tempDir('choreo-planned', t), clean = await check(await readInputs({cwd: project, out}));
  assert.match(clean, /^clean — nothing to fix · 1 piece of advice\nthe whole film: 0\.00–6\.44 s of 6\.44 s — read: .*, choreography, choreography-plan\n/);
  assert.match(clean, /\nchoreography: story — why each thing is where and when it is: storyreel log --run \S+ --why callouts --choreography story/);
  assert.doesNotMatch(clean, /drift/);
  const why = await log({cwd: project, out, run: 1, why: 'callouts', choreography: 'story'});
  assert.match(why, /^callouts = \[\{"id":"name-a",.*"why":"below \\"a\\": the first place clear"\}/);
  assert.match(why, /\nplace \(place#\d+\) \[wrote: stands, callouts, placeFindings\]/);
  const short = await check(await readInputs({cwd: project, out: tempDir('choreo-short', t), short: 'true'}));
  assert.match(short, /^clean — no errors · 1 warning on the plan(?: · \d+ warnings? on what the kit draws)?(?: · \d+ pieces? of advice)?\n/);
  assert.match(short, /\nwarn \d:\d\d\.\d–\d:\d\d\.\d trip · the plan warns: schedule: "hero" needs \d\.\d\d s to reach "b"; its phrase lasts 0\.\d\d s, so it lands \d\.\d\d s after it ends · at story\.choreography\.pieces\[0\] · fix: name a longer phrase in at, or a stop nearer\n/);
  await assert.rejects(log({cwd: project, out, run: 1, why: 'callouts', choreography: 'stages[1]'}), {message: /^run 1 has no plan for "stages\[1\]": its planned worlds are story$/});
});

test('C26: a film without the key hands out nothing of a plan, and its review asks no plan check', async () => {
  const {compileExample} = await import('./golden.mjs');
  const f = await compileExample('choreography-by-hand');
  assert.equal(f.choreographyPlans, undefined);
  assert.equal(f.choreography[0].planned, undefined);
  const r = await reviewPart(f);
  assert.ok(!verdict(r, 'choreography-plan'));
  assert.ok(!r.ran.includes('choreography-plan'));
});

// ── the fix round (PR #146 review): S1 and the small items ──

/** The example kit drawing against the plan in one way: `change(now)` is what its draw is handed instead of the plan. */
const liar = change => ({...stopsKit, story: {...stopsKit.story, compile(spec, context) {
  const world = stopsKit.story.compile(spec, context);
  return {...world, draw: (ctx, t, spot, now) => world.draw(ctx, t, spot, change(now))};
}}});
const lied = async change => reviewPart(await compileFilm({storyboard, timings: evenTimings(storyboard, {tail: 1.2}), recipe, kits: [liar(change)], root: dir}));
const drawnWords = r => r.findings.filter(f => f.what.startsWith('drawn: ')).map(f => f.what);

test('S1: a piece or label drawn away from its planned box, or at an alpha of its own, is said once, where it is worst', async () => {
  const up = await lied(now => ({...now, pieces: now.pieces.map(p => ({...p, box: [p.box[0], p.box[1] - 200, p.box[2], p.box[3] - 200]}))}));
  assert.deepEqual(drawnWords(up).length, 1);
  assert.match(drawnWords(up)[0], /^drawn: "hero" is drawn at \[\d+, -?\d+, \d+, -?\d+\] at \d+(\.\d)? s, and the plan puts it at \[\d+, \d+, \d+, \d+\] under the frame's view \{z: 1\.35, tx: -280, ty: -264\.5\} \(27\d(\.\d)? px apart, at most 3\.5\): the kit draws it away from its plan$/);
  const aside = await lied(now => ({...now, labels: now.labels.map(l => (l.id === 'name-b' ? {...l, ink: {...l.ink, origin: [l.ink.origin[0] - 300, l.ink.origin[1] + 40]}} : l))}));
  assert.ok(drawnWords(aside).some(w => /^drawn: "name-b" is drawn at .* \(\d{3}(\.\d)? px apart, at most 3\.5\): the kit draws it away from its plan$/.test(w)), JSON.stringify(drawnWords(aside)));
  const faint = await lied(now => ({...now, pieces: now.pieces.map(p => ({...p, alpha: p.alpha * .3}))}));
  assert.ok(drawnWords(faint).some(w => /^drawn: "hero" is drawn at alpha 0\.3 at [\d.]+ s, and the plan has it at 1 \(0\.7 apart, at most 0\.02\): the kit draws it at an alpha of its own$/.test(w)), JSON.stringify(drawnWords(faint)));
  assert.equal(faint.findings.find(f => f.what.startsWith('drawn: "hero" is drawn at alpha')).fix, 'draw "hero" at the alpha the plan hands the draw (now\'s alpha), with an opaque colour');
});

for (const width of WIDTHS) test(`S1: the clean example draws every piece and label where the plan puts them: no drawn: finding, its names sized ${width} × the fixed table (the kit camera's own: choreography-kit-camera.test.mjs, C17)`, async () => {
  assert.deepEqual(drawnWords(await reviewPart(await film(null, width))), []);
});

test('small: the plan\'s notes about still stretches the drawn check judged are left out; a kit that does not mark keeps them', async () => {
  for (const width of WIDTHS) {
    const r = await reviewPart(await film(null, width));
    assert.deepEqual(r.findings.filter(f => f.kind === 'choreography-plan-note').map(f => f.what), [], `${width} × as wide`);
    assert.equal(verdict(r, 'choreography-plan').summary, 'planned: story (the sheet, clean in one pass)', `${width} × as wide`);
  }
  const unmarked = {...stopsKit, story: {...stopsKit.story, marks: false}};
  const u = await reviewPart(await compileFilm({storyboard, timings: evenTimings(storyboard, {tail: 1.2}), recipe, kits: [unmarked], root: dir}));
  assert.ok(u.findings.some(f => f.kind === 'choreography-plan-note' && f.what.startsWith('schedule: the plan changes nothing from')));
});

test('small: a planned sheet-mode world is laid under StoryReel\'s camera — no "a zoom applied inside owned" note while it is on screen', async () => {
  // the rule on its own (drawn/check.mjs · unseenOf): a mark whose digest changes at each sample while its box scales
  const {unseenOf} = await import('../src/drawn/check.mjs');
  const frames = [0, .1, .2, .3, .4].map((t, k) => ({t, view: {z: 1 + k / 10, tx: 0, ty: 0}, marks: [{id: 'badge-b', owner: 'b', role: 'badge', box: [100, 100, 100 + 30 * (1 + k / 10), 100 + 30 * (1 + k / 10)], alpha: 1, kind: 'path', sig: `s${k}`}]}));
  const places = {sceneEntry: () => 'story'}, window = {from: 0, to: .4}, zoom = h => h.what.includes('changes its drawing at every sample its box scales');
  assert.equal(unseenOf({choreography: [{name: 'story', kit: 'stops', overlay: false}]}, frames, {window, places}).filter(zoom).length, 1, 'a kit\'s own world: said, as in 0.53.0');
  const planned = {choreography: [{name: 'story', kit: 'stops', overlay: false, planned: {mode: 'sheet', until: 6}}]};
  assert.equal(unseenOf(planned, frames, {window, places}).filter(zoom).length, 0, 'a planned sheet world: StoryReel applies its camera, the fix could not be done');
  const kitCamera = {choreography: [{name: 'story', kit: 'map', overlay: false, planned: {mode: 'kit', until: 6}}]};
  assert.equal(unseenOf(kitCamera, frames, {window, places}).filter(zoom).length, 1, 'a kit camera applies its own view: still said');
});
