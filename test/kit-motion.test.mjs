// Motion by intent for a kit that draws its own pieces (src/kit-motion: planMoves, on the one path the isometric kit's
// blocks take, core.mjs): the recipe says what happens, footprint-story decides each move, the kit draws the piece where
// poseAt puts it. Its findings reach `storyreel check` under the kit's scene naming the entry and the fix, `accept`
// keeps a finding as meant, the record keeps each move's keys, and `log --why --motion` answers from the run's record.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {planIntents, sampleMove} from 'footprint-story/human';
import {frameHashes, loadTheme} from '../src/index.mjs';
import {planMoves, MOVE_DOS, KIT_FRAME, momentsOf} from '../src/kit-motion/index.mjs';
import {MOTION_DOS} from '../src/kits/isometric/index.mjs';
import {cardsKit} from '../examples/kit-moves/kit.mjs';
import {readInputs, check, log} from '../src/tools.mjs';
import {compileExample} from './golden.mjs';
import {tempDir} from './tmp.mjs';

const dir = fileURLToPath(new URL('../examples/kit-moves/', import.meta.url));
const recipe = JSON.parse(readFileSync(dir + 'recipe.json', 'utf8'));
const film = await compileExample('kit-moves');
const theme = loadTheme('paper');
const project = fileURLToPath(new URL('./fixtures/kit-moves/', import.meta.url));
const world = (spec, where = 'the story') => cardsKit.story.compile(spec, {clock: film.clock, theme, where});
const story = world(recipe.story);
const at = (phrase, plus = 0) => film.clock.at(['desk', phrase]) + plus;
const close = (a, b, what, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${what}: ${a} is not ${b}`);
const pieces = {card: {at: [360, -120], radius: 60}, ball: {at: [200, 560], radius: 40, shape: 'ball'}};
// the example kit's floor line and wall (examples/kit-moves/kit.mjs)
const WALL = {x: 1240, y: 420, w: 50, h: 200};
const plan = (motion, more = {}) => planMoves(motion, {pieces, floor: 620, boxes: [WALL], where: 'stage s', kit: 'cards', clock: film.clock, ...more});

test('the record names each move\'s model, how it was chosen, its reason and its seconds: footprint-story\'s own data, as the isometric kit\'s', () => {
  const moves = plan(recipe.story.motion);
  assert.deepEqual(moves.record.map(r => [r.path, r.piece, r.do, r.model, r.by, r.wrappers]), [
    ['motion[0]', 'card', 'fall', 'bounce', 'named', []],
    ['motion[1]', 'card', 'slide', 'coulomb', 'usual', ['anticipate', 'follow-through']],
    ['motion[2]', 'card', 'slide', 'coulomb', 'usual', []]]);
  assert.match(moves.record[2].reason, /until its boxes\[0\] stops it dead after [\d.]+ s/, 'the wall stops the second slide: footprint-story read the kit\'s box');
  assert.equal(moves.record[0].at, +at('A card drops').toFixed(3), 'it begins at its anchor');
  // the summary keeps the few words of each, beside the world's entry in the compile's record
  assert.deepEqual(story.summary.motions.map(m => Object.keys(m)), [0, 1, 2].map(() => ['piece', 'do', 'model', 'at', 'seconds']));
  // the moves are footprint-story's: planIntents over the intents handed it gives the very seconds and reasons recorded
  const again = planIntents(story.motionIntents, {frame: [...KIT_FRAME]});
  assert.deepEqual(again.durations.map(d => +d.seconds.toFixed(3)), moves.record.map(m => m.seconds));
  assert.deepEqual(again.moves.map(m => m.reason), moves.record.map(m => m.reason));
  assert.deepEqual(film.motionRuns.map(m => [m.name, m.kit, m.findings.length]), [['story', 'cards', 0]], 'the film reads the kit\'s moves as a moving world');
  assert.deepEqual(MOVE_DOS && Object.keys(MOVE_DOS), Object.keys(MOTION_DOS), 'a drawn piece takes the isometric kit\'s eight words');
});

test('poses in the kit\'s own px: at rest before, straight down onto the floor, a wind-up and a follow-through, stopped dead at the wall', () => {
  const moves = plan(recipe.story.motion), [fall, slide, bump] = moves.plans, pose = t => moves.poseAt('card', t);
  assert.deepEqual(pose(fall.start - 0.01), {x: 360, y: -120}, 'its starting point until its first move');
  close(pose(fall.start + fall.seconds).y, 620 - 60, 'it rests its radius above the floor');
  for (const t of momentsOf(fall)) close(pose(t).x, 360, `straight down at ${t}`);
  // a bounce squashes it at a landing, its area kept
  const squashes = momentsOf(fall).map(t => pose(t).squash).filter(Boolean);
  assert.ok(squashes.some(s => s.sx > 1.05), 'flattened at a landing');
  for (const s of squashes) close(s.sx * s.sy, 1, 'its area kept', 1e-9);
  // the wind-up pulls back before it goes; the follow-through carries past 900 and swings back
  const xs = momentsOf(slide).map(t => pose(t).x);
  assert.ok(Math.min(...xs) < 360 - 20, 'it winds back first');
  assert.ok(Math.max(...xs) > 900 + 20, 'it carries on past its rest');
  close(pose(slide.start + slide.seconds).x, 900, 'and comes back to rest at to');
  // the second slide is stopped dead by the wall (x 1240): its body's edge at the wall's face
  close(pose(bump.start + bump.seconds).x, 1240 - 60, 'stopped where its edge meets the wall');
  assert.deepEqual(pose(film.total), pose(bump.start + bump.seconds), 'and stays there');
  assert.deepEqual(moves.plans[1].at(0), moves.plans[1].at(slide.start), 'a plan holds at its start before it');
  // nothing turns a sliding card: no angle is handed to the kit
  assert.ok(momentsOf(slide).every(t => !('angle' in pose(t))));
});

test('a roll turns by distance / radius and keeps its turn; a hang hands its rope, pin first; a move starts where the last ended', () => {
  const moves = plan([{piece: 'ball', do: 'roll', to: [700, 560]}, {piece: 'ball', do: 'slide', to: [900, 560], at: 9}, {piece: 'card', do: 'hang', from: [600, 100], at: 2}, {piece: 'card', do: 'settle', to: [900, 300], at: 12}], {boxes: []});
  const [roll, slide, hang, settle] = moves.plans;
  close(moves.poseAt('ball', roll.start + roll.seconds).angle, 500 / 40, 'distance / radius');
  close(moves.poseAt('ball', slide.start + slide.seconds / 2).angle, 500 / 40, 'its turn is kept while it slides');
  close(moves.poseAt('ball', slide.start).x, 700, 'the slide starts where the roll ended');
  const swing = moves.poseAt('card', hang.start + hang.seconds / 2);
  assert.deepEqual(swing.rope[0], [600, 100], 'the rope is drawn from the pin');
  assert.deepEqual([swing.rope.at(-1)[0], swing.rope.at(-1)[1]], [swing.x, swing.y], 'to the piece\'s point');
  assert.ok(Math.abs(moves.poseAt('card', settle.start).x - 600) < 5, 'the settle begins under the pin, where the swing came to rest');
  close(moves.poseAt('card', settle.start + settle.seconds).x, 900, 'and ends at to');
});

test('a kit\'s boxes are read by footprint-story\'s contact critic: a throw through the wall is a finding naming the entry and the fix; accept keeps it as meant', async () => {
  const {THROUGH} = await import('./fixtures/kit-moves/storyreel.config.mjs');
  const through = plan([...recipe.story.motion, THROUGH]), kept = plan([...recipe.story.motion, {...THROUGH, accept: ['contact']}]);
  assert.deepEqual(through.findings.map(f => [f.path, f.critic, f.level]), [['motion[3]', 'contact', 'warn']]);
  assert.match(through.findings[0].what, /^at [\d.]+ s it goes [\d.]+ px into a box — it passes through something solid$/);
  assert.match(through.findings[0].fix, /raise its path/);
  assert.deepEqual(kept.findings.map(f => [f.path, f.critic, f.level]), [['motion[3]', 'contact', 'accepted']]);
  assert.throws(() => plan([{...THROUGH, at: 0, accept: ['arc']}]), /^Error: stage s: cards motion\[0\] \("card"\): accept names "arc", which its move \(ballistic\) is not checked by — its critics are spacing, contact$/);
  // the same move with no boxes passes through nothing: contact reads only what the kit hands it
  assert.deepEqual(plan([{...THROUGH, at: 0}], {boxes: []}).findings, []);
});

test('refusals name the entry and the fix', () => {
  const cases = [
    [[{piece: 'card', do: 'fall', wobble: 1}], /^Error: stage s: cards motion\[0\] takes piece, do, at, to, from, floor, speed, wrap, model, accept — not "wobble"$/],
    [[{piece: 'cube', do: 'fall'}], /cards motion\[0\]: piece names the piece that moves — the pieces are card, ball; not "cube"/],
    [[{piece: 'card', do: 'fly'}], /\("card"\): do says what the piece does, "fall", "throw", "hang", "settle", "reach", "roll", "slide" or "tumble" \(footprint-story's words\) — not "fly"/],
    [[{piece: 'card', do: 'write'}], /do "write" moves a pen's point along a line, not a piece/],
    [[{piece: 'card', do: 'throw'}], /a throw needs to, where it ends: \[x, y\] in the kit's px/],
    [[{piece: 'card', do: 'fall', to: [1, 2]}], /a fall takes no to — it falls straight down onto its floor: take to out/],
    [[{piece: 'card', do: 'slide'}], /a slide takes to, where it comes to rest \(\[x, y\]\), or speed, how fast it sets off \(px a second, \+ right\) — one of them$/],
    [[{piece: 'card', do: 'slide', to: [1, 2], speed: 3}], /— one of them, not both$/],
    [[{piece: 'card', do: 'settle', to: [1, 2], speed: 3}], /a settle takes no speed — only a slide or a roll sets off at a speed/],
    [[{piece: 'card', do: 'hang'}], /a hang needs from, the pin it hangs from/],
    [[{piece: 'card', do: 'settle', to: [1, 2], from: [3, 4]}], /a settle takes no from — it starts where the piece is/],
    [[{piece: 'card', do: 'settle', to: [1, 2], floor: 3}], /a settle takes no floor — only a fall lands on one/],
    [[{piece: 'card', do: 'settle', to: 'desk'}], /to is where the piece's point ends, \[x, y\] in the kit's px — not "desk"/],
    [[{piece: 'card', do: 'settle', to: [1, 2], at: 'soon'}], /at is when the move begins, an anchor .* or seconds on the film's clock — not "soon"/],
    [[{piece: 'card', do: 'settle', to: [1, 2], at: ['desk', 'no such words']}], /^Error: stage s: cards motion\[0\] \("card"\): at: /],
    [[{piece: 'card', do: 'settle', to: [1, 2], wrap: [{wrapper: 'wobble'}]}], /^Error: stage s: cards motion\[0\] \("card"\)'s wrap\[0\] is \{wrapper, …its options\}/],
    [[{piece: 'card', do: 'settle', to: [1, 2], model: 'min-jerk'}], /^Error: stage s: cards motion\[0\] \("card"\): the model "min-jerk" is for a reach/],
    [[{piece: 'card', do: 'settle', to: [1, 2]}, {piece: 'card', do: 'settle', to: [5, 5]}], /motion\[1\] \("card"\): it begins at 0 s, as motion\[0\] does — a piece makes one move at a time: anchor one later/],
    [[{piece: 'card', do: 'settle', to: [1, 2]}, {piece: 'card', do: 'settle', to: [5, 5], at: 0.1}], /motion\[1\] \("card"\): it begins at 0\.1 s, while motion\[0\] still moves "card" until [\d.]+ s \(footprint-story planned it [\d.]+ s\) — anchor it at [\d.]+ s or later/],
    [{piece: 'card'}, /cards motion is a list of moves, \[\{"piece": "card", "do": "fall"\}\]/],
    [Array.from({length: 65}, () => ({piece: 'card', do: 'fall'})), /cards motion holds at most 64 moves .* this one has 65 — split the moves across two stages/],
  ];
  for (const [motion, message] of cases) assert.throws(() => plan(motion), message, JSON.stringify(motion).slice(0, 80));
  assert.throws(() => plan([{piece: 'card', do: 'fall'}], {floor: null}), /a fall lands on a floor: give its floor \(a y in the kit's px\), or the kit's own \(planMoves options: floor\)/);
  assert.throws(() => planMoves([{piece: 'card', do: 'roll', to: [9, 9]}], {pieces: {card: [1, 2]}, where: 'stage s', kit: 'cards'}), /a roll turns the piece about its middle, so it needs the piece's radius — give it in the kit's pieces \(\{"card": \{"at": \[1, 2\], "radius": 40\}\}\)/);
  assert.throws(() => planMoves([{piece: 'card', do: 'fall', at: ['desk', 'A card']}], {pieces, floor: 600, where: 'stage s', kit: 'cards'}), /at is an anchor, and planMoves was given no clock to read it/);
  assert.throws(() => planMoves([], {pieces: {card: {at: [1]}}, where: 'stage s', kit: 'cards'}), /^Error: stage s: cards pieces\.card: at is where the piece's point starts, \[x, y\] in the kit's px — not \[1\]$/);
  assert.throws(() => planMoves([], {pieces: {card: {at: [1, 2], radius: 0}}, where: 'stage s', kit: 'cards'}), /radius is the piece's half height in px, 1 or more — not 0/);
  assert.throws(() => planMoves([], {boxes: [{x: 1, y: 1, w: 0, h: 3}], where: 'stage s', kit: 'cards'}), /boxes are the solid things in the picture/);
});

test('a kit with no motion hands out nothing: no run, no findings, each piece at its starting point; the film is as it was', async () => {
  for (const list of [undefined, []]) {
    const moves = planMoves(list, {pieces, where: 'stage s', kit: 'cards'});
    assert.deepEqual(moves.world, {});
    assert.equal(moves.run, null);
    assert.deepEqual(moves.poseAt('card', 3), {x: 360, y: -120});
  }
  const still = world({...recipe.story, motion: undefined});
  assert.ok(!('motionRun' in still) && !('motionFindings' in still), 'nothing is handed out');
  const plain = await compileExample('kit-moves', {recipe: {...recipe, story: {...recipe.story, motion: undefined}}});
  assert.ok(!('motionRuns' in plain), 'the film has no motion runs');
});

test('a check runs the kit\'s moves through footprint-story\'s chart: clean, a contact through the wall is a fix naming the entry, an accepted one reads clean; log --why --motion answers', async t => {
  const out = tempDir('kit-motion-why', t);
  const said = await check(await readInputs({cwd: project, out}));
  assert.match(said, /^clean — nothing to fix/);
  assert.doesNotMatch(said, /drift|not kept/);
  assert.ok(said.includes('--why duration-0 --motion story'));
  assert.match(await log({cwd: project, out, run: '1', why: 'duration-1', motion: 'story'}), /^duration-1 = \{"seconds":[\d.]+,"plane":"side",.*"wrappers":"anticipate, follow-through","planned":[\d.]+\}\nwrap \(wrap#3\)/);
  assert.match(await log({cwd: project, out, run: '1', why: 'model-0', motion: 'story'}), /^model-0 = \{"model":"bounce","family":"fall","by":"named",/);
  const through = await check(await readInputs({cwd: project, out: tempDir('kit-motion-through', t), through: 'true'}));
  assert.match(through, /\nfix  0:\d\d\.\d–0:\d\d\.\d desk · a move that reads wrong: contact: at [\d.]+ s it goes [\d.]+ px into a box — it passes through something solid · at story\.motion\[3\] · fix: raise its path/);
  const accepted = await check(await readInputs({cwd: project, out: tempDir('kit-motion-accept', t), accept: 'true'}));
  assert.match(accepted, /^clean — nothing to fix/);
  assert.match(accepted, /\nnote 0:\d\d\.\d–0:\d\d\.\d desk · a move accepted as written: accepted: contact: .* · at story\.motion\[3\]\n/);
  const still = await check(await readInputs({cwd: project, out: tempDir('kit-motion-still', t), still: 'true'}));
  assert.doesNotMatch(still, /motions?[: ]/);
});

test('the same moves give the same frames, drawn in any order; the frames are pinned in golden.json', async () => {
  const times = Array.from({length: 14}, (_, k) => +((k + 0.5) * film.total / 14).toFixed(3));
  const first = frameHashes(film, {times, width: 320}), again = frameHashes(await compileExample('kit-moves'), {times: [...times].reverse(), width: 320});
  for (const t of times) assert.equal(again[t], first[t], `the frame at ${t} s is the same, drawn again last first`);
  const golden = JSON.parse(readFileSync(new URL('./golden.json', import.meta.url), 'utf8'));
  assert.ok(golden['kit-moves'], 'kit-moves is pinned');
  // the moves sampled are footprint-story's own samples: the kit draws nothing it worked out itself
  const moves = plan(recipe.story.motion), [fall] = moves.plans, alone = planIntents([story.motionIntents[0]]).moves[0];
  const s = sampleMove(alone, 0.3);
  assert.deepEqual([moves.poseAt('card', fall.start + 0.3).x, moves.poseAt('card', fall.start + 0.3).y], [s.x, s.y]);
});
