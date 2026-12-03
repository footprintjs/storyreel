// The recipe's story.choreography (src/choreography/): the intent read in StoryReel's voice, the kit's side, the plan in
// the kit's draw, the plan's view as the world's own camera, what the planner could not do in storyreel check. One test
// a row of the design note's case table (docs/design/2026-12-choreography-recipe.md · 7); the example film's own rows
// (C1, C21) are in choreography-example.test.mjs, the kit camera's (C17–C19) in choreography-kit-camera.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {compileFilm, evenTimings} from '../src/index.mjs';
import {reviewPart} from '../src/review.mjs';
import {readIntent} from '../src/choreography/intent.mjs';
import {owned} from '../src/drawn.mjs';
import {makeClock} from '../src/clock.mjs';

const board = {title: 'Planned', scenes: [{id: 'trip', narration: 'The hero travels the route to the next stop, and then it answers. Look closer at the stop that answered, and see it light up, then step back again.'}]};
const timings = evenTimings(board, {tail: 1.2});
const STOPS = {a: {role: 'stop', box: [240, 410, 360, 530], ports: {out: [360, 470]}}, b: {role: 'stop', box: [1240, 410, 1360, 530], ports: {in: [1240, 470]}}};
const LABELS = [{id: 'name-a', of: 'a', text: 'Stop A'}, {id: 'name-b', of: 'b', text: 'Stop B'}];
const BEATS = [{show: 'name-a', at: ['trip', 'The hero']}, {go: 'hero', to: 'b', at: ['trip', 'travels the route to the next stop']}, {show: 'name-b', at: ['trip', 'it answers']}];
const intentOf = (more = {}) => ({pieces: [{id: 'hero', starts: 'a'}], routes: [{from: 'a', to: 'b'}], labels: LABELS, beats: BEATS, ...more});

/** A small kit that takes a plan: it declares `side` (things, pieces, text…) and draws what it is handed, marked by the plan's ids. */
function plannedKit(side = {}, {name = 'planned', marks = true, extra = {}, story = {}} = {}) {
  const declared = {things: STOPS, pieces: {hero: {role: 'hero', size: [150, 90]}}, text: {label: '600 28px sans-serif', keyword: '800 30px sans-serif'}, ...side};
  return {name, story: {context: true, marks, choreography: () => declared, ...story,
    compile: (spec, ctx) => ({hang: 1, ...extra, draw(c, t, spot, now) {
      for (const [id, th] of Object.entries(declared.things)) owned(c, {id, role: th.role, ...(th.owner ? {owner: th.owner} : {})}, () => { c.fillStyle = '#2d5c9a'; c.fillRect(th.box[0], th.box[1], th.box[2] - th.box[0], th.box[3] - th.box[1]); });
      for (const l of now.labels) if (l.alpha > 0 && !(spec.skip ?? []).includes(l.id)) owned(c, {id: l.id, role: l.role}, () => { c.globalAlpha = l.alpha; c.fillStyle = '#1d2733'; if (l.ink) { c.font = l.ink.font; c.fillText(l.text, ...l.ink.origin); } else c.fillRect(l.box[0], l.box[1], l.box[2] - l.box[0], l.box[3] - l.box[1]); });
      for (const p of now.pieces) if (p.alpha > 0) owned(c, {id: p.id, role: p.role}, () => { c.globalAlpha = p.alpha; c.fillStyle = '#c8553d'; c.fillRect(p.box[0], p.box[1], p.box[2] - p.box[0], p.box[3] - p.box[1]); });
    }})}};
}
const film = (choreography, kit = plannedKit(), more = {}) => compileFilm({storyboard: board, timings, recipe: {story: {kit: kit.name, choreography, ...(more.spec ?? {})}, ...(more.recipe ?? {})}, kits: [kit]});
const plan = f => f.choreographyPlans[0];
const warns = f => plan(f).findings.filter(x => x.level === 'warn');

test('anchors become the planner\'s times: a phrase its [start, end], an offset or a written moment one number, seconds as written', () => {
  const clock = makeClock({scenes: [{id: 's', narration: 'One two {hop} three four five.'}]}, evenTimings({scenes: [{id: 's', narration: 'One two {hop} three four five.'}]}));
  const {intent} = readIntent({pieces: [], beats: [{show: 'x', at: ['s', 'three four']}, {show: 'y', at: ['s', 'three', .5]}, {show: 'z', at: ['s', '{hop}']}, {show: 'w', at: 1.25}, {show: 'v', at: {scene: 's', phrase: 'four', edge: 'end'}}]}, {clock, ends: 9});
  const [three, four] = clock.places('s', 'three four').map(p => [p.start, p.end])[0];
  assert.deepEqual(intent.beats[0].at, [three, four]);
  assert.equal(intent.beats[1].at, clock.at(['s', 'three', .5]));
  assert.equal(intent.beats[2].at, clock.at(['s', '{hop}']));
  assert.equal(intent.beats[3].at, 1.25);
  assert.equal(intent.beats[4].at, clock.at({scene: 's', phrase: 'four', edge: 'end'}));
  assert.equal(intent.ends, 9, 'left out, the planned world\'s last moment');
});

test('C2: a phrase the scene does not say is refused at its recipe path, in the clock\'s words', async () => {
  await assert.rejects(film(intentOf({beats: [BEATS[0], {go: 'hero', to: 'b', at: ['trip', 'the hero flies']}]})), {message: 'story.choreography.beats[1].at: Phrase not in trip: "the hero flies"'});
});

test('C3: a go on a phrase shorter than its need warns at its beat, with the planner\'s fix, and lands late as planned', async () => {
  const f = await film(intentOf({beats: [BEATS[0], {go: 'hero', to: 'b', at: ['trip', 'route']}, BEATS[2]]}));
  const w = warns(f).find(x => x.planner === 'schedule');
  assert.match(w.message, /^"hero" needs \d\.\d\d s to reach "b"; its phrase lasts 0\.\d\d s, so it lands \d\.\d\d s after it ends$/);
  assert.equal(w.fix, 'name a longer phrase in at, or a stop nearer');
  const r = await reviewPart(f), hit = r.findings.find(x => x.kind === 'choreography-plan' && x.what.startsWith('schedule: "hero" needs'));
  assert.equal(hit.where, 'story.choreography.pieces[0]');
  assert.equal(r.verdicts.find(v => v.check === 'choreography-plan').verdict, 'passed', 'a plan\'s warning is advice');
});

test('C4: a label with no clear place warns naming each side\'s blocker, and is placed where it overlaps least', async () => {
  // the names' sizes handed (the kit's measured: no machine's glyphs), each wider than its stop at the room's edge
  const tight = {things: {a: {role: 'stop', box: [214, 424, 306, 516], ports: {out: [306, 470]}}, b: {role: 'stop', box: [1204, 424, 1296, 516], ports: {in: [1204, 470]}}}, measured: {'name-a': [113, 30], 'name-b': [113, 30]}};
  const f = await film(intentOf(), plannedKit(tight));
  const w = warns(f).find(x => x.planner === 'callout' && x.who === 'name-a');
  assert.match(w.message, /^label "name-a" has no clear place within \d+ px of "a": below .+, above .+, right .+, left .+$/);
  const c = plan(f).plan.callouts.find(x => x.id === 'name-a');
  assert.equal(c.placed, true);
  assert.equal(c.clear, false);
});

test('C5: ports level with each other and a device between them: no one-bend way, the least-bad kept, said', async () => {
  const f = await film(intentOf(), plannedKit({things: {...STOPS, crate: {role: 'device', box: [760, 440, 840, 500]}}}));
  const w = warns(f).find(x => x.planner === 'route');
  assert.match(w.message, /^route "a→b": no way with one bend passes — the straight way: passes under device "crate"; .*all lie on the straight line, so they bend nowhere$/);
  assert.equal(plan(f).plan.routes[0].clear, false);
});

test('C6: a stop a route leaves with no ports is refused naming the intent\'s field; a device with none, on no route, is accepted', async () => {
  await assert.rejects(film(intentOf(), plannedKit({things: {...STOPS, a: {role: 'stop', box: [240, 410, 360, 530]}}})), {message: /^story\.choreography\.routes\[0\]\.from: stop "a" has no port "out" — name one of its ports \(it has none: give it ports\)$/});
  const f = await film(intentOf(), plannedKit({things: {...STOPS, bench: {role: 'device', box: [700, 700, 800, 760]}}}));
  assert.ok(plan(f).plan);
});

const CLOSE = {close: 'b', at: ['trip', 'Look closer'], until: ['trip', 'step back again'], why: 'the stop that answered'};
const closed = more => film(intentOf({beats: [...BEATS, CLOSE]}), plannedKit(), more);
const viewAt = (f, t) => compileView(f, t);
async function compileView(f, t) { const {drawnAt} = await import('../src/drawn/frame.mjs'); return drawnAt(f, t).view; }

test('C7: a camera focus key of the author\'s own while the story is on screen: the plan\'s close stands back, home stays, the plan warns', async () => {
  const f = await closed({recipe: {focus: {strategy: 'camera', keys: [{at: ['trip', 'see it light'], on: 'wide'}]}}});
  const p = plan(f).plan.pushes[0], w = warns(f).find(x => x.planner === 'camera');
  assert.equal(w.message, `the plan's closes do not play: focus.keys[0] moves the camera while the story is on screen (a film has one camera), so close-b (${p.at.toFixed(1)}–${p.backEnd.toFixed(1)} s) stands back and home stays the story's framing`);
  assert.equal(w.fix, 'leave the camera keys out (focus.keys[0]), or the close beats');
  assert.deepEqual(await viewAt(f, p.at + p.inSeconds + .1), plan(f).plan.framings.home, 'home, not the close');
  const r = await reviewPart(f);
  assert.equal(r.findings.find(x => x.what.startsWith('camera: the plan\'s closes')).where, 'focus.keys[0]');
});

test('C8: a camera move by name, or a push note, over the story: the same, naming the move or the note', async () => {
  const moved = await closed({recipe: {camera: [{move: 'pan', at: ['trip', 'see it light'], amount: 40}]}});
  assert.match(warns(moved).find(x => x.planner === 'camera').message, /^the plan's closes do not play: camera\[0\] \(pan\) moves the camera while the story is on screen/);
  const pushed = await closed({recipe: {notes: [{note: 'push in', push: {at: [800, 450], zoom: 1.2, from: ['trip', 'The hero'], to: ['trip', 'route']}}]}});
  assert.match(warns(pushed).find(x => x.planner === 'camera').message, /^the plan's closes do not play: the push note "push in" moves the camera/);
});

test('C9: an attention-only focus (a dim, a pulse) competes with nothing: the close plays, no camera warning', async () => {
  const f = await closed({recipe: {focus: {strategy: 'dim', keys: [{at: ['trip', 'see it light'], on: 'wide'}]}}});
  assert.equal(warns(f).filter(x => x.planner === 'camera').length, 0);
  const p = plan(f).plan.pushes[0];
  assert.deepEqual(await viewAt(f, p.at + p.inSeconds + .1), plan(f).plan.framings[p.framing], 'the drawn record\'s view is the close');
});

test('C10: a kit without marks: true is planned and drawn; the plan check says the drawing is not checked against it', async () => {
  const f = await film(intentOf(), plannedKit({}, {marks: false}));
  const note = plan(f).findings.find(x => x.planner === 'check' && x.level === 'note');
  assert.equal(note.message, 'the drawing is not checked against the plan: the kit "planned" does not say marks: true, so the review cannot read what it draws');
  const r = await reviewPart(f);
  assert.ok(!r.verdicts.some(v => v.check === 'choreography'), 'the drawn check is not asked, as for any kit that marks nothing');
  assert.equal(r.verdicts.find(v => v.check === 'choreography-plan').verdict, 'passed');
});

test('C11, C12, C13: a kit that declares nothing, one compiled without its context, one returning a plan of its own — refused, each with the fix', async () => {
  const bare = {name: 'bare', story: {context: true, compile: () => ({hang: 1, draw() {}})}};
  await assert.rejects(film(intentOf(), bare), {message: 'story.choreography: the kit "bare" declares nothing to plan with — a kit that takes a plan says what it draws still beside its compile: choreography: spec => ({things, pieces, text})'});
  await assert.rejects(film(intentOf(), plannedKit({}, {story: {context: false}})), {message: /^the story: the kit "planned"'s choreography: a kit that takes a plan is compiled with its context \(context: true beside compile\)/});
  await assert.rejects(film(intentOf(), plannedKit({}, {extra: {choreography: {plan: {}}}})), {message: /^the story: the kit "planned" returns a choreography of its own, and the recipe plans this world \(story\.choreography\) — one plan a world/});
  await assert.rejects(film(intentOf(), plannedKit({}, {extra: {cameraMoves: [{from: 1, to: 2}]}})), {message: /returns cameraMoves, and the recipe plans this world .*the plan's pushes are its camera — leave cameraMoves out$/});
});

test('C14: sheet mode — a thing off the sheet is refused, naming it and both fixes; a label with no font for its role is refused', async () => {
  await assert.rejects(film(intentOf(), plannedKit({things: {...STOPS, b: {role: 'stop', box: [1540, 410, 1660, 530], ports: {in: [1540, 470]}}}})),
    {message: 'the story: the kit "planned"\'s choreography.things.b.box [1540, 410, 1660, 530] lies off the 1600 × 900 sheet: in sheet mode the world is the sheet and nothing past it is drawn — move it onto the sheet, or say camera: "kit" with a room that holds it'});
  await assert.rejects(film(intentOf(), plannedKit({text: {}})), {message: 'the story: the kit "planned"\'s choreography.text.label: the intent places the label "name-a", so the kit names the font it draws labels in ("600 28px sans-serif")'});
});

test('C16: sheet mode — home showing the frame past the sheet\'s edge warns, naming the kit camera as the fix', async () => {
  const wide = {things: {a: {role: 'stop', box: [10, 410, 130, 530], ports: {out: [130, 470]}}, b: {role: 'stop', box: [1470, 410, 1590, 530], ports: {in: [1470, 470]}}}};
  const w = warns(await film(intentOf(), plannedKit(wide))).find(x => x.planner === 'camera');
  assert.match(w.message, /^the view "home" \{z: 0\.\d+, tx: [-\d.]+, ty: [-\d.]+\} shows the frame past the sheet's edge \((left|right|top|bottom) \d+ px.*\): in sheet mode nothing is drawn past the sheet, so the paper shows there$/);
  assert.match(w.fix, /^say camera: "kit" with a room larger than the sheet/);
});

test('C20: a planned label the kit never draws is said by the drawn check, with the id and the fix', async () => {
  const r = await reviewPart(await film(intentOf(), plannedKit(), {spec: {skip: ['name-b']}}));
  const hit = r.findings.find(x => x.what.startsWith('planned: "name-b"'));
  assert.match(hit.what, /^planned: "name-b" is on screen at \d+(\.\d)? s in the plan, and the kit draws no mark by that name$/);
  assert.equal(hit.fix, 'draw it inside owned(ctx, {id: "name-b", role: "label"}, …), at the box the plan hands the draw');
  assert.equal(hit.kind, 'choreography');
});

test('C22: hostile values are refused naming the entry and the field — a getter never run, a list past its bound, NaN, an anchor\'s shape', async () => {
  // the intent's reader never runs a getter (a recipe as a whole is copied as text by the compile before any entry is read,
  // as every recipe entry is: the reader is held to it on its own)
  let ran = false;
  const sly = intentOf({beats: [{show: 'name-a', get at() { ran = true; return ['trip', 'The hero']; }}]});
  assert.throws(() => readIntent(sly, {clock: makeClock(board, timings), ends: 9}), {message: 'story.choreography.beats[0].at is a getter — write the value itself (a getter is never run)'});
  assert.equal(ran, false);
  await assert.rejects(film(intentOf({beats: Array.from({length: 5000}, () => BEATS[0])})), {message: 'story.choreography.beats is a list of at most 4096 — not 5000'});
  await assert.rejects(film(intentOf({beats: [{show: 'name-a', at: NaN}]})), {message: /^story\.choreography\.beats\[0\]\.at is a phrase \["scene", "words"\], .* — not NaN/});
  await assert.rejects(film(intentOf({beats: [{show: 'name-a', at: ['trip', 42]}]})), {message: /^story\.choreography\.beats\[0\]\.at is a phrase .* — not \["trip",42\]$/});
  await assert.rejects(film(intentOf({beats: [{go: 'hero', to: 'b', at: ['trip', 'route'], seconds: NaN}]})), {message: /^story\.choreography\.beats\[0\]\.seconds /});
  await assert.rejects(film(intentOf({beats: [{show: 'name-a', go: 'hero', at: 1}]})), {message: /^story\.choreography\.beats\[0\] has 2 verbs/});
  assert.throws(() => readIntent(new Map(), {clock: makeClock(board, timings), ends: 9}), {message: /^story\.choreography is not plain data \(a Map object\)/});
  await assert.rejects(film({beats: []}), {message: 'story.choreography: the intent needs pieces: what travels and where each starts, [{id, starts}]'});
});

test('C23: __proto__ and constructor as ids are read as data; no prototype is touched', async () => {
  const intent = JSON.parse('{"pieces": [{"id": "hero", "starts": "a"}], "routes": [{"from": "a", "to": "b"}], "labels": [{"id": "__proto__", "of": "a", "text": "Stop A"}, {"id": "constructor", "of": "b", "text": "Stop B"}], "beats": [{"show": "__proto__", "at": ["trip", "The hero"]}, {"go": "hero", "to": "b", "at": ["trip", "travels the route to the next stop"]}, {"show": "constructor", "at": ["trip", "it answers"]}]}');
  const f = await film(intent);
  assert.deepEqual(plan(f).plan.callouts.map(c => c.id), ['__proto__', 'constructor']);
  assert.equal(Object.getPrototypeOf({}).polluted, undefined);
  assert.equal(typeof ({}).constructor, 'function');
});

test('C24: accept keeps a planner\'s finding as a note, its reason in the plan', async () => {
  const f = await film(intentOf({beats: [BEATS[0], {go: 'hero', to: 'b', at: ['trip', 'route']}, BEATS[2]], accept: [{critic: 'schedule', who: 'hero', because: 'a quick dash is meant'}]}));
  assert.equal(warns(f).filter(x => x.planner === 'schedule' && x.who === 'hero').length, 0);
  assert.ok(plan(f).findings.some(x => x.planner === 'schedule' && x.who === 'hero' && x.level === 'note'));
});

test('C27: a world stage with choreography is refused, saying why the story only', async () => {
  const f = compileFilm({storyboard: {scenes: [{id: 'one', narration: 'First.'}, {id: 'two', narration: 'Second.'}]}, timings: evenTimings({scenes: [{id: 'one', narration: 'First.'}, {id: 'two', narration: 'Second.'}]}),
    recipe: {story: {kit: 'whiteboard', items: []}, stages: [{type: 'world', scene: 'two', world: {kit: 'planned'}, choreography: intentOf()}]}, kits: [plannedKit()]});
  await assert.rejects(f, {message: /^stage two: choreography plans the story's world only, for now — the planner judges a film's opening \(its first seconds, on the film's clock\), and a stage's world is not in it/});
});

test('C28: a planned kit with depth layers: drawLayer is handed the plan at t too', async () => {
  const seen = [];
  const kit = plannedKit({}, {extra: {layers: [{name: 'back', depth: 3}, {name: 'front', depth: 1}], drawLayer: (c, t, layer, spot, now) => seen.push([layer, now?.t])}});
  const f = await film(intentOf(), kit, {recipe: {camera: [{move: 'orbit', at: ['trip', 'see it light'], seconds: 1}]}});
  const {drawnAt} = await import('../src/drawn/frame.mjs');
  drawnAt(f, f.camera.moves[0].at + .5);
  assert.ok(seen.length >= 2 && seen.every(([, t]) => Number.isFinite(t)), JSON.stringify(seen.slice(0, 3)));
});

test('the plan at t in the draw: a flight\'s middle is on the way, travelling; the drawn hero is there within 1 px', async () => {
  const f = await film(intentOf()), p = plan(f).plan, m = p.movers[0], t = +((m.leaves + m.arrives) / 2).toFixed(3);
  const {drawnAt} = await import('../src/drawn/frame.mjs');
  const frame = drawnAt(f, t), hero = frame.marks.find(x => x.id === 'hero'), v = frame.view;
  const {choreographyAt} = await import('footprint-story/choreography'), now = choreographyAt(p, t).pieces[0];
  assert.equal(now.travelling, true);
  const want = [now.box[0] * v.z + v.tx, now.box[1] * v.z + v.ty, now.box[2] * v.z + v.tx, now.box[3] * v.z + v.ty];
  assert.ok(want.every((x, i) => Math.abs(x - hero.box[i]) <= 1 + v.z), `${JSON.stringify(hero.box)} beside ${JSON.stringify(want)}`);
});

// ── the fix round (PR #146 review): B1, S2, S3 ──

const twoScenes = {title: 'Planned, then a page', scenes: [...board.scenes, {id: 'rule', narration: 'That is the idea: one mover at a time, and the stop answers after.'}]};
const withStage = (choreography, kit = plannedKit()) => compileFilm({storyboard: twoScenes, timings: evenTimings(twoScenes, {tail: 1.2}),
  recipe: {story: {kit: kit.name, choreography}, stages: [{type: 'code', scene: 'rule', title: 'The rule', code: {file: 'hello/rule.ts'}}]}, kits: [kit], root: new URL('../examples/', import.meta.url).pathname});

for (const width of [1, 1.15, 1.3]) test(`B1: a story followed by a stage — the drawn check judges the plan only while the story is on screen: no word about what a later picture does not draw (its names sized ${width} × the fixed table)`, async () => {
  // the example film, with a second scene drawn as a code page (the probe of the review); sizes fixed: test/fixtures/sizes.mjs
  const {stopsKit: kit} = await import('../examples/choreography/kit.mjs'), {readFileSync} = await import('node:fs'), {sized, EXAMPLE_SIZES} = await import('./fixtures/sizes.mjs');
  const stopsKit = sized(kit, EXAMPLE_SIZES, width);
  const ex = new URL('../examples/choreography/', import.meta.url), read = n => JSON.parse(readFileSync(new URL(n, ex), 'utf8'));
  const sb = read('storyboard.json'), recipe = read('recipe.json');
  sb.scenes.push({id: 'rule', narration: 'That is the idea: one mover at a time, and the stop answers after.'});
  const f = await compileFilm({storyboard: sb, timings: evenTimings(sb, {tail: 1.2}), recipe: {...recipe, stages: [{type: 'code', scene: 'rule', title: 'The rule', code: {file: 'hello/rule.ts'}}]}, kits: [stopsKit], root: new URL('../examples/', import.meta.url).pathname});
  const story = plan(f).until;
  assert.ok(story < f.total - 3, `the story ends at ${story} s of ${f.total}`);
  const r = await reviewPart(f), said = r.findings.filter(x => x.kind === 'choreography' || x.kind === 'choreography-plan');
  assert.deepEqual(said.map(x => x.what), [], 'no planned:, view:, drawn: or critic warning about the page after the story');
  assert.match(r.verdicts.find(v => v.check === 'choreography').summary, /^9\d frames at 15 a second/, 'the samples judged are the story\'s');
});

test('B1: a time past the story\'s screen time is refused at its path, naming the scene it lands in', async () => {
  const late = intentOf({beats: [...BEATS, {close: 'b', at: ['trip', 'it answers'], until: ['rule', 'That is the idea'], why: 'x'}]});
  await assert.rejects(withStage(late), {message: /^story\.choreography\.beats\[3\]\.until: \["rule","That is the idea"\] falls at \d+\.\d\d s, in scene "rule" — the story is on screen 0\.00–\d+\.\d\d s: anchor it on a phrase the story's own scenes say$/});
  await assert.rejects(withStage(intentOf({beats: [...BEATS, {show: 'name-a', at: ['rule', 'one mover']}]})), {message: /^story\.choreography\.beats\[3\]\.at: \["rule","one mover"\] falls at \d+\.\d\d s, in scene "rule"/});
  await assert.rejects(withStage(intentOf({ends: ['rule', 'after']})), {message: /^story\.choreography\.ends: \["rule","after"\] falls at \d+\.\d\d s, in scene "rule"/});
});

test('S3: a kit font the canvas cannot read, and a label of a million characters, are refused at their own field', async () => {
  await assert.rejects(film(intentOf(), plannedKit({text: {label: 'not a font at all'}})), {message: 'the story: the kit "planned"\'s choreography.text.label is a canvas font, "600 28px sans-serif" — not "not a font at all" (the canvas reads no font in it)'});
  const t0 = performance.now();
  await assert.rejects(film(intentOf({labels: [{id: 'name-a', of: 'a', text: 'x'.repeat(1e6)}, LABELS[1]]})), {message: 'story.choreography.labels[0].text is a label\'s words, at most 200 characters — not 1000000: write a shorter label'});
  assert.ok(performance.now() - t0 < 200, 'refused before anything measures it');
});

test('S2: sheet mode, a sheet hung under 1 — the plan\'s view is cut to the hung sheet, and a view past its edge is said', async () => {
  const {drawnAt} = await import('../src/drawn/frame.mjs'), sheet = [240, 142.5, 1360, 772.5];
  const f = await film(intentOf({beats: [...BEATS, CLOSE]}), plannedKit({}, {extra: {hang: .7}}));
  const p = plan(f).plan.pushes[0], frame = drawnAt(f, p.at + p.inSeconds + .1);
  for (const m of frame.marks) assert.ok(m.box[0] >= sheet[0] - 1 && m.box[1] >= sheet[1] - 1 && m.box[2] <= sheet[2] + 1 && m.box[3] <= sheet[3] + 1, `"${m.id}" at ${JSON.stringify(m.box)} spills past the hung sheet ${JSON.stringify(sheet)}`);
  const wide = {things: {a: {role: 'stop', box: [10, 410, 130, 530], ports: {out: [130, 470]}}, b: {role: 'stop', box: [1470, 410, 1590, 530], ports: {in: [1470, 470]}}}};
  const w = warns(await film(intentOf(), plannedKit(wide, {extra: {hang: .7}}))).find(x => x.planner === 'camera');
  assert.match(w.message, /^the view "home" \{z: 0\.\d+, tx: [-\d.]+, ty: [-\d.]+\} shows the sheet's hung box \(hang 0\.7\) past the sheet's edge \(.+ px of the sheet\): in sheet mode nothing is drawn past the sheet, so the paper shows there$/);
});
