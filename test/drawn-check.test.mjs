// The review's choreography check (src/drawn/check.mjs) on the example kit (test/fixtures/choreography-hand: the hand-timed kit 0.53.0 shipped as the example): the clean film is
// clean, each deliberate fault gives its critic's finding — worded at its moment and its entry, as advice — and a film
// that does not ask, marks nothing, or hands an unreadable record is said so, never passed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {compileFilm, evenTimings} from '../src/index.mjs';
import {reviewPart, findingsText} from '../src/review.mjs';
import {problemsOf, checkText} from '../src/check/index.mjs';
import {owned} from '../src/drawn.mjs';
import {sampleTimes, planOf, SAMPLE_RATE} from '../src/drawn/check.mjs';
import {stopsKit, FAULTS} from './fixtures/choreography-hand/kit.mjs';
import {compileExample} from './golden.mjs';

const dir = fileURLToPath(new URL('./fixtures/choreography-hand/', import.meta.url));
const read = f => JSON.parse(readFileSync(dir + f, 'utf8')), storyboard = read('storyboard.json');
const film = (story = {}, kits = [stopsKit]) => compileFilm({storyboard, timings: evenTimings(storyboard, {tail: 1.2}), recipe: {story: {...read('recipe.json').story, ...story}}, kits, root: dir});
const choreo = r => r.verdicts.find(v => v.check === 'choreography');
const drawnFindings = r => r.findings.filter(f => f.kind.startsWith('choreography'));
/** The check's reply for a review, as storyreel check words it (src/check: the problems, then the reply). */
function reply(r) {
  const problems = problemsOf({review: {findings: r.findings, lines: r.findings.map(f => findingsText([f])), verdicts: r.verdicts}});
  const errors = problems.filter(p => p.level === 'error').length;
  return checkText({verdict: errors ? 'fix' : 'clean', errors, advice: problems.length - errors, stopped: null, problems,
    notRun: r.verdicts.filter(v => v.verdict === 'not run').map(v => `${v.label}: ${v.why}`), since: {first: true}}, {all: true});
}

test('the clean example: every critic that has something to judge runs, and none finds anything', async () => {
  const r = await reviewPart(await film());
  const v = choreo(r);
  assert.equal(v.verdict, 'passed');
  assert.equal(v.summary, `98 frames at ${SAMPLE_RATE} a second, 11 named pieces; not run: keyword-hold (no key word is drawn), said-again (there are no lines (lines: [{text, at?, words?}, …])), one-name (there is no glossary (glossary: {thing: [name, …]}))`);
  assert.deepEqual(drawnFindings(r), []);
  assert.ok(r.ran.includes('choreography'));
});

/** What each fault must make its critic say (the words that matter; the rest of the line is the critic's own). */
const EXPECT = {
  'badge-early': /^quiet-stage: "badge-b" changes while "hero" travels \(0\.3–3\.7 s, settled 3\.89 s\)$/,
  'label-over-stop': /^labels-clear: label "name-b" lies over stop "stop-b" \(\d+ % of the plate\)$/,
  'rest-on-stop': /^rest-beside: "hero" rests on stop "stop-b": the stop shows \d+ % and its badge \d+ % \(each needs 90 %\)$/,
  'no-plug': /^route-shape: route "route" has no plug at "b\.in"/,
  'plugs-black': /^owner-alpha: part "plug-a" of "route" drawn at 0\.80 while its owner is at 0\.07$/,
  stray: /^stray-after-hide: after "route" hides at 4\.5 s, 2 of its marks remain \("plug-a" and "plug-b"\)$/,
  'stop-off-frame': /^home-frame: stop "stop-b" sits 16 px past the safe area's right edge under "home"$/,
  'small-hero': /^hero-size: the hero is 120 px wide at 0\.0 s \(needs 170\)$/,
  'short-keyword': /^keyword-hold: "GO" held 0\.33 s \(needs 1\.00: the reading law, at least 1 s\)$/,
  'long-hold': /^rests: still 1\.33 s in the opening \(at 1\.6 s; the first 6 s hold no still stretch of 0\.5 s or more\)$/,
};

for (const [fault, critic] of Object.entries(FAULTS)) {
  test(`a fault per critic — ${fault}: ${critic} finds it, worded at its moment and entry, as advice with its fix`, async () => {
    const r = await reviewPart(await film({fault}));
    const mine = drawnFindings(r).filter(f => f.what.startsWith(`${critic}: `));
    assert.ok(mine.some(f => EXPECT[fault].test(f.what)), `${critic}: ${JSON.stringify(drawnFindings(r).map(f => f.what))}`);
    for (const f of mine) {
      assert.equal(f.kind, 'choreography', 'a critic\'s warning is the kind choreography');
      assert.equal(f.where, 'story', 'named by the entry drawing there');
      assert.ok(f.fix && f.fix.length > 10, 'with its fix');
      assert.ok(f.from >= 0 && f.from <= r.window.to, 'at a moment of the part');
    }
    assert.equal(choreo(r).verdict, 'passed', 'drawn checks warn: the verdict never fails');
    // in the check's reply it warns ("warn"): never an error, and the verdict line never says there is nothing to fix
    const said = reply(r);
    assert.match(said, new RegExp(`\\nwarn \\d:\\d\\d\\.\\d–\\d:\\d\\d\\.\\d trip · what the kit draws warns: ${critic}: `));
    assert.doesNotMatch(said.split('\n')[0], /^fix|nothing to fix/, 'no error from a drawn check, and never "nothing to fix" over a warning');
    assert.match(said.split('\n')[0], /^clean — no errors · \d+ warnings? on what the kit draws/);
  });
}

test('the moment of a finding is its own measure\'s: the long hold is said at 1.6 s, the late plugs at 4.5 s', async () => {
  const hold = drawnFindings(await reviewPart(await film({fault: 'long-hold'}))).find(f => f.what.startsWith('rests: '));
  assert.equal(+hold.from.toFixed(1), 1.6);
  const plugs = drawnFindings(await reviewPart(await film({fault: 'plugs-black'}))).filter(f => f.what.startsWith('owner-alpha: '));
  assert.ok(plugs.length && plugs.every(f => Math.abs(f.from - 4.5) < .1), plugs.map(f => f.from).join(', '));
});

test('what storyreel check says of the example with a fault: the verdict line, then the drawn findings as notes', async () => {
  const said = reply(await reviewPart(await film({fault: 'plugs-black'})));
  assert.match(said, /^clean — no errors · 2 warnings on what the kit draws\n/);
  assert.match(said, /\nwarn 0:04\.5–0:04\.5 trip · what the kit draws warns: owner-alpha: part "plug-a" of "route" drawn at 0\.80 while its owner is at 0\.07 · at story · fix: draw the part inside its owner's mark so it fades as one group\n/);
});

test('a kit that says it marks but marks nothing: not run, in words — never passed', async () => {
  const blank = {name: 'blank', story: {marks: true, compile: () => ({hang: 1, draw(ctx) { ctx.fillStyle = '#eee'; ctx.fillRect(0, 0, 1600, 900); }})}};
  const r = await reviewPart(await film({kit: 'blank'}, [blank]));
  const v = choreo(r);
  assert.equal(v.verdict, 'not run');
  assert.equal(v.why, 'the kit marks nothing: draw each piece inside owned(ctx, {id, role}, fn) (footprint-storyreel/drawn)');
  assert.match(reply(r), /\nnot run · The stage keeps its choreography: the kit marks nothing: draw each piece inside owned\(ctx, \{id, role\}, fn\)/);
  assert.deepEqual(drawnFindings(r), []);
});

test('a record that cannot be read is not run, its refusal listed with the fix — the review itself does not fail', async () => {
  const twice = {name: 'twice', story: {marks: true, compile: () => ({hang: 1, draw(ctx) {
    owned(ctx, {id: 'p', role: 'piece'}, () => ctx.fillRect(10, 10, 50, 50));
    owned(ctx, {id: 'p', role: 'stop'}, () => ctx.fillRect(100, 10, 50, 50));
  }})}};
  const r = await reviewPart(await film({kit: 'twice'}, [twice]));
  assert.equal(choreo(r).verdict, 'not run');
  assert.match(choreo(r).why, /^the drawn record could not be judged/);
  const [f] = drawnFindings(r);
  assert.match(f.what, /^the drawn record was not judged: the frame at 0 s: "p" is drawn twice in one frame, as a piece and as a stop — one name, one owner and role: name the two pieces apart, or draw both with one owner and role$/);
  assert.match(f.fix, /name each once/);
});

test('a film whose kit does not say marks: true is not asked: no check, no verdict, no line — as it was', async () => {
  for (const name of ['kit-moves', 'emphasis', 'hello']) {
    const r = await reviewPart(await compileExample(name), {to: 3});
    assert.ok(!choreo(r), `${name}: no choreography verdict`);
    assert.ok(!r.ran.includes('choreography'));
    assert.ok(!JSON.stringify(r.record).includes('choreography'), `${name}: the review's record never names it`);
  }
  // marks must be said plainly
  const odd = {...stopsKit, name: 'odd', story: {...stopsKit.story, marks: 'yes'}};
  await assert.rejects(film({kit: 'odd'}, [odd]), /The story kit "odd" declares marks: "yes"; marks is true/);
});

test('the sampling: 15 a second to the millisecond, each later than the last, the part\'s end held to the film\'s; plans joined', () => {
  assert.deepEqual(sampleTimes({from: 0, to: .3}, 10), [0, .067, .133, .2, .267]);
  assert.deepEqual(sampleTimes({from: 9.9, to: 10}, 10), [9.9, 9.967, 10]);
  assert.deepEqual(planOf({}), {});
  assert.deepEqual(planOf({choreography: [{given: {plan: {routes: [1], film: 'overview'}, framings: {home: 1}}}, {given: {plan: {routes: [2], film: 'drill-down'}, framings: {home: 2, close: 3}}}]}),
    {plan: {routes: [1, 2], film: 'overview'}, framings: {home: 1, close: 3}});
});

test('storyreel check on the example as a project: clean reads clean; a fault is advice naming the entry and the fix; a kit that marks nothing is not run', async t => {
  const {readInputs, check} = await import('../src/tools.mjs'), {tempDir} = await import('./tmp.mjs');
  const project = fileURLToPath(new URL('./fixtures/choreography/', import.meta.url));
  const clean = await check(await readInputs({cwd: project, out: tempDir('choreo-clean', t)}));
  assert.match(clean, /^clean — nothing to fix\nthe whole film: 0\.00–6\.44 s of 6\.44 s — read: .*, choreography\n/);
  assert.doesNotMatch(clean, /kit draws|choreography:/);
  const fault = await check(await readInputs({cwd: project, out: tempDir('choreo-fault', t), fault: 'plugs-black'}));
  assert.match(fault, /^clean — no errors · 2 warnings on what the kit draws\n/);
  assert.match(fault, /\nwarn 0:04\.5–0:04\.5 trip · what the kit draws warns: owner-alpha: part "plug-a" of "route" drawn at 0\.80 while its owner is at 0\.07 · at story · fix: draw the part inside its owner's mark so it fades as one group\n/);
  const blank = await check(await readInputs({cwd: project, out: tempDir('choreo-blank', t), blank: 'true'}));
  assert.match(blank, /\nnot run · The stage keeps its choreography: the kit marks nothing: draw each piece inside owned\(ctx, \{id, role\}, fn\) \(footprint-storyreel\/drawn\)\n/);
});

test('the verdict line: drawn warnings counted on their own and never "nothing to fix"; with none, every word as before', async () => {
  const {verdictLine} = await import('../src/check/index.mjs');
  assert.equal(verdictLine({verdict: 'clean', errors: 0, advice: 2}), 'clean — nothing to fix · 2 pieces of advice', 'no drawn warning: as it always was');
  assert.equal(verdictLine({verdict: 'clean', errors: 0, advice: 0}), 'clean — nothing to fix');
  assert.equal(verdictLine({verdict: 'fix', errors: 1, advice: 1}), 'fix 1 — 1 error, 1 piece of advice');
  assert.equal(verdictLine({verdict: 'clean', errors: 0, advice: 3, warnings: 2}), 'clean — no errors · 2 warnings on what the kit draws · 1 piece of advice');
  assert.equal(verdictLine({verdict: 'clean', errors: 0, advice: 1, warnings: 1}), 'clean — no errors · 1 warning on what the kit draws');
  assert.equal(verdictLine({verdict: 'fix', errors: 2, advice: 3, warnings: 2}), 'fix 2 — 2 errors, 2 warnings on what the kit draws, 1 piece of advice');
});
