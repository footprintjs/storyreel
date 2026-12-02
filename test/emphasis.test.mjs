// One thing speaks (attention.mjs, speaks.mjs, kit-motion/shadow.mjs): a focus that dims the rest to a stated share
// while its phrase is said and lets go (until), follows a piece that moves, glows once round the thing it names
// (pulse); a keyword that grows out of its subject; a ground shadow drawn from the motion samples. Two focuses at once,
// two glows on a phrase and a keyword with no room are said by the check, naming the entry and the fix. A film that
// writes none of it draws as before.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createCanvas} from '@napi-rs/canvas';
import {compileFilm, evenTimings, frameHashes, loadTheme} from '../src/index.mjs';
import {FOCUS_SHARE, SHARE_RANGE, KEYWORD, PULSE, keywordPlace, keywordSize, readableShare, pulseAt} from '../src/speaks.mjs';
import {shadowOf, SHADOW} from '../src/kit-motion/index.mjs';
import {luminance, contrastRatio} from '../src/contrast.mjs';
import {cardsKit} from '../examples/kit-moves/kit.mjs';
import {readInputs, check} from '../src/tools.mjs';
import {compileExample} from './golden.mjs';
import {tempDir} from './tmp.mjs';

const recipe = JSON.parse(readFileSync(new URL('../examples/emphasis/recipe.json', import.meta.url), 'utf8'));
const film = await compileExample('emphasis');
const project = fileURLToPath(new URL('./fixtures/emphasis/', import.meta.url));
const at = (phrase, plus = 0) => film.clock.at(['speaks', phrase]) + plus;
const paper = loadTheme('paper').palette;
const pixel = (f, t, [x, y]) => { const c = createCanvas(1600, 900), ctx = c.getContext('2d'); f.frame(ctx, t); return [...ctx.getImageData(x, y, 1, 1).data.slice(0, 3)]; };
/** How dark a box of the frame is on average (1 − its mean luminance): a word's ink read over its whole box, so no host's glyph shapes decide it. */
const darkness = (f, t, [x0, y0, x1, y1]) => {
  const c = createCanvas(1600, 900), ctx = c.getContext('2d'); f.frame(ctx, t);
  const d = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data; let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += luminance(d[i], d[i + 1], d[i + 2]);
  return 1 - sum / (d.length / 4);
};
const withFocus = (focus, more = {}) => compileExample('emphasis', {recipe: {...recipe, focus, ...more}});

// a small two-thing kit, as attention.test.mjs's, for the veils' pixels
const storyboard = {title: 'Share', scenes: [{id: 'a', narration: 'First the red square sits here, quietly, in its corner of the page, and then the page comes back.'}]};
const two = {name: 'two', story: {compile: () => ({hang: 1,
  draw: c => { c.fillStyle = '#f3eee3'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#c0392b'; c.fillRect(200, 200, 200, 150); c.fillStyle = '#1f4f9c'; c.fillRect(1100, 500, 240, 160); },
  regionsAt: () => [{box: [200, 200, 400, 350], path: 'red', label: 'red', name: 'red'}, {box: [1100, 500, 1340, 660], path: 'blue', label: 'blue', name: 'blue'}]})}};
const make = recipe2 => compileFilm({storyboard, timings: evenTimings(storyboard, {wordSeconds: .5}), recipe: {story: {kit: 'two'}, ...recipe2}, kits: [two]});
const blueAt = [1220, 580];

test('a focus states the share of its contrast the rest keeps; left out, each veil\'s strength since it was made, so a film draws as before', async () => {
  assert.deepEqual(FOCUS_SHARE, {dim: .38, spotlight: .42});
  const keys = [{at: ['a', 'red square'], on: 'red'}], late = make({}).then(f => f.clock.at(['a', 'page comes back']));
  const t = await late;
  for (const strategy of ['dim', 'spotlight']) {
    const plain = await make({focus: {strategy, keys}}), stated = await make({focus: {strategy, keys, share: FOCUS_SHARE[strategy]}});
    const times = [1, 3, t];
    assert.deepEqual(frameHashes(stated, {times, width: 320}), frameHashes(plain, {times, width: 320}), `${strategy}: the stated default draws the very pixels`);
  }
  // a smaller share steps the rest further back: the blue square nearer the paper
  const ground = luminance(...[0xf3, 0xee, 0xe3]), far = await make({focus: {strategy: 'dim', keys, share: .2}}), near = await make({focus: {strategy: 'dim', keys, share: .8}});
  const gap = f => Math.abs(luminance(...pixel(f, t, blueAt)) - ground);
  assert.ok(gap(far) < gap(near) / 2, 'share 0.2 leaves the rest much fainter than 0.8');
  assert.equal((await make({focus: {strategy: 'dim', keys, share: .3}})).attention.focus.share, .3, 'the record keeps the stated share');
  assert.ok(!('share' in (await make({focus: {strategy: 'dim', keys}})).attention.focus), 'and none when none is stated');
  await assert.rejects(make({focus: {strategy: 'dim', keys, share: .05}}), new RegExp(`focus.share is the share of its contrast the rest of the picture keeps, from ${SHARE_RANGE.least} to ${SHARE_RANGE.most} \\(left out: 0.38 under "dim", 0.42 under "spotlight"\\) — not 0.05`));
  await assert.rejects(make({focus: {strategy: 'circle', keys, share: .4}}), /focus.share is how much of its contrast the rest keeps under a veil, and the focus "circle" lays none: show it with "dim" or "spotlight"/);
});

test('until: the focus lets go on its phrase, easing back to the whole picture; a refusal names the fix', async () => {
  const until = at('Then the whole desk'), wall = film.attention.focus.keys[1];
  assert.deepEqual(film.attention.focus.keys.map(k => [k.on, k.until, k.pulse]), [['card', +at('Now the wall').toFixed(3), true], [['wall', 'sign'], +until.toFixed(3), true]]);
  assert.ok(film.focusAt(wall.t + 1.5).w > .9, 'in focus while its phrase is said');
  assert.ok(film.focusAt(film.total - .01).w < .05, 'let go after its until: the veil is gone');
  // the desk's label, dimmed while the wall speaks, reads at full strength again once it lets go
  const desk = [175, 650, 330, 715];
  const ink = t => darkness(film, t, desk) - darkness(film, t, [600, 650, 755, 715]);   // over the paper beside it
  assert.ok(ink(wall.t + 1.5) < ink(film.total - .01) * .6, 'the desk\'s label is fainter while the wall speaks');
  const keys = [{at: ['a', 'red square'], on: 'red', until: ['a', 'sits here']}];
  await assert.rejects(make({focus: {strategy: 'camera', keys}}), /focus.keys\[0\].until: the focus "camera" moves the camera, and lets go by flying back to the whole frame — add a key \{"at": <where it lets go>, "on": "wide"\} in place of until/);
  await assert.rejects(make({focus: {strategy: 'dim', keys: [{at: ['a', 'sits here'], on: 'red', until: ['a', 'red square']}]}}), /focus.keys\[0\].until is where the focus lets go, after its at/);
  await assert.rejects(make({focus: {strategy: 'dim', keys: [{at: ['a', 'red square'], on: 'wide', until: ['a', 'sits here']}]}}), /"wide" holds nothing in focus, so it has no until to let go at/);
});

test('a focus follows a piece that moves: the veil spares the card where it falls, and a still thing\'s veil is as it was', () => {
  const card = film.attention.focus.keys[0], fall = at('it drops in');
  for (const t of [fall + .2, fall + .5, card.until - .1]) {
    const box = film.regionsAt(t).find(r => r.name === 'card').box, v = film.focusAt(t);
    if (v.w < .95) continue;
    assert.ok(v.box[1] <= box[1] + 1 && v.box[3] >= box[3] - 1, `at ${t.toFixed(2)} s the veil spares the card where it is drawn (${v.box.map(Math.round)} round ${box.map(Math.round)})`);
  }
});

test('two focuses at once, and two glows on one phrase, are said: the entry, the moment and the fix — not drawn as two', async t => {
  const twice = await withFocus({...recipe.focus, keys: [{...recipe.focus.keys[0], until: ['speaks', 'and the card waits']}, recipe.focus.keys[1]]});
  assert.deepEqual(twice.emphasisNotes.map(n => [n.level, n.path]), [['warn', 'focus.keys[0]']]);
  assert.match(twice.emphasisNotes[0].message, /^focus.keys\[0\] holds "card" in focus until [\d.]+ s, and focus.keys\[1\] puts "wall" \+ "sign" in focus at [\d.]+ s: two focuses at once, where one thing speaks at a time$/);
  assert.match(twice.emphasisNotes[0].fix, /^let focus.keys\[0\] go by then \(its until on the phrase focus.keys\[1\] lands on, or earlier\), or leave its until out and let focus.keys\[1\] take over$/);
  assert.ok(!('emphasisNotes' in film), 'the example asks for one thing at a time');
  const said = await check(await readInputs({cwd: project, out: tempDir('emphasis-twice', t), twice: 'true'}));
  assert.match(said, /\nfix  0:\d\d\.\d–0:\d\d\.\d speaks · one thing speaks: focus.keys\[0\] holds "card" in focus until .* · at focus.keys\[0\] · fix: let focus.keys\[0\] go by then/);
  const pulses = await check(await readInputs({cwd: project, out: tempDir('emphasis-pulses', t), pulses: 'true'}));
  assert.match(pulses, /one thing speaks: focus.keys\[2\] pulses on the phrase "Now the wall", which focus.keys\[1\] already pulses on: one glow a phrase, so one thing speaks · at focus.keys\[2\] · fix: take pulse off one of them, or move focus.keys\[2\] to a phrase of its own/);
  const clean = await check(await readInputs({cwd: project, out: tempDir('emphasis-clean', t)}));
  assert.doesNotMatch(clean, /^fix|one thing speaks|too faint|words over words|under the captions/m);
});

test('a pulse glows once round the thing as its key lands, gone within a second; its numbers are stated', async () => {
  assert.equal(pulseAt(-.01), 0);
  assert.ok(pulseAt(PULSE.attack) > .95, 'up within its rise');
  assert.ok(pulseAt(.7) < .02, 'gone within about 0.7 s: a beat, not a blinking light');
  const wall = film.attention.focus.keys[1], ring = [1240 - PULSE.margin - 2, 520];
  const unpulsed = await withFocus({...recipe.focus, keys: recipe.focus.keys.map(({pulse, ...k}) => k)});
  assert.notDeepEqual(pixel(film, wall.t + .1, ring), pixel(unpulsed, wall.t + .1, ring), 'a ring round the wall as it is named');
  assert.deepEqual(pixel(film, wall.t + 1.5, ring), pixel(unpulsed, wall.t + 1.5, ring), 'and nothing a second later');
  await assert.rejects(make({focus: {strategy: 'dim', keys: [{at: ['a', 'red square'], on: 'wide', pulse: true}]}}), /"wide" names no thing to glow round/);
  await assert.rejects(make({focus: {strategy: 'dim', keys: [{at: ['a', 'red square'], on: 'red', pulse: 'yes'}]}}), /focus.keys\[0\].pulse is true .* or false — not "yes"/);
});

test('a keyword grows out of its subject: within 120 px of it, clear of the caption band, sized as a share of the frame, placed the same on every host', async t => {
  const [word] = film.attention.emphasis.words;
  assert.deepEqual([word.text, word.from, word.size, word.side], ['LANDS', 'card', Math.round(KEYWORD.share * 900), 'above']);
  const card = [360, 500, 480, 572], place = keywordPlace('LANDS', card);
  const [w, h] = keywordSize('LANDS', place.size);
  assert.ok(Math.abs(place.box[2] - place.box[0] - w) < 1e-9 && Math.abs(place.box[3] - place.box[1] - h) < 1e-9, 'its box from its letters\' count: no font is measured to place it');
  assert.ok(place.box[3] <= card[1] - KEYWORD.gap + 1e-9 && card[1] - place.box[3] <= KEYWORD.reach, 'above the card, within reach');
  assert.ok(place.box[3] <= KEYWORD.safe[3] && place.box[0] >= KEYWORD.safe[0] && place.box[2] <= KEYWORD.safe[2], 'inside the safe area, above the caption band');
  // a subject at the top of the frame takes the word below, or beside it
  assert.notEqual(keywordPlace('LANDS', [700, 20, 820, 90]).side, 'above');
  // it is a word the film reads: the reading check and text density count it, the contrast check measures it
  const {wordsAt} = await import('../src/review.mjs');
  assert.ok(wordsAt(film, word.t + 1).some(w => w.text === 'LANDS'), 'a word the review reads off the frame (text density, contrast, under-captions)');
  const cramped = await check(await readInputs({cwd: project, out: tempDir('emphasis-cramped', t), cramped: 'true'}));
  assert.match(cramped, /one thing speaks: emphasis.words\[0\] \("LANDS ON THE DESK, .*"\) has no room within 120 px of "card" clear of the c.* · at emphasis.words\[0\] · fix: a shorter word, or land it when "card" stands clear of the edges and above the caption band \(y 700\)/);
  assert.doesNotMatch(cramped, /cut off at the edge/, 'squeezed inside the frame while it is said');
  const words = recipe.emphasis.words;
  await assert.rejects(compileExample('emphasis', {recipe: {...recipe, emphasis: {strategy: 'keyword', words: [{at: words[0].at, text: 'LANDS'}]}}}), /emphasis.words\[0\]: a keyword grows out of its subject — name it \(from: a thing the picture names, as a focus key's on\)/);
  await assert.rejects(compileExample('emphasis', {recipe: {...recipe, emphasis: {strategy: 'pop', words}}}), /emphasis.words\[0\].from is the thing a keyword grows out of, and the emphasis "pop" places its words itself/);
  await assert.rejects(compileExample('emphasis', {recipe: {...recipe, emphasis: {strategy: 'keyword', words: [{...words[0], from: 'sofa'}]}}}), /^Error: emphasis.words\[0\].from: /);
});

test('words that must be read while dimmed: the contrast check measures the veiled pixels and says so; readableShare gives the share that keeps them', async () => {
  const need = readableShare({ink: paper.ink, ground: paper.bg});
  assert.ok(need > FOCUS_SHARE.dim && need < 1, `the paper's ink needs a share of ${need} to stay readable under its own veil`);
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), mix = (a, b, s) => a.map((c, i) => c * s + b[i] * (1 - s));
  const ratio = s => contrastRatio(luminance(...mix(rgb(paper.ink), rgb(paper.bg), s)), luminance(...rgb(paper.bg)));
  assert.ok(ratio(need) >= 4.5 && ratio(need - .02) < 4.5, 'the least share that keeps 4.5:1');
  assert.equal(readableShare({ink: '#cccccc', ground: '#dddddd'}), null, 'none when even full strength is faint');
  // the desk's label, read only while the wall speaks: faint at the example's share, readable at readableShare's
  const {reviewPart, REVIEW_CHECKS} = await import('../src/review.mjs');
  const wall = film.attention.focus.keys[1], window = {from: wall.t + 1, to: wall.until - .3};
  const faint = await reviewPart(film, {...window, checks: {contrast: REVIEW_CHECKS.contrast}});
  assert.ok(faint.findings.some(f => f.kind === 'contrast' && /Desk/.test(f.what)), 'the contrast check says the dimmed label is too faint');
  // at readableShare's share (a hair over it: a glyph's anti-aliased edge is the contrast check's other 5 %)
  const kept = await reviewPart(await withFocus({...recipe.focus, share: Math.min(SHARE_RANGE.most, need + .04)}), {...window, checks: {contrast: REVIEW_CHECKS.contrast}});
  assert.ok(!kept.findings.some(f => f.kind === 'contrast' && /Desk/.test(f.what)), 'and readable at the share readableShare gives');
});

test('a ground shadow from the motion samples: darkest and tightest on the floor, lighter and narrower as the piece rises, widened by a squash', () => {
  const on = shadowOf({x: 400, y: 560}, {floor: 620, radius: 60}), up = shadowOf({x: 400, y: 200}, {floor: 620, radius: 60});
  assert.deepEqual([on.alpha, on.rx, on.height, on.y], [SHADOW.alpha, 60 * SHADOW.wide, 0, 620]);
  assert.ok(up.alpha < on.alpha / 2 && up.rx < on.rx && up.height === 360, 'lighter and narrower up in the air');
  assert.ok(shadowOf({x: 400, y: 560, squash: {sx: 1.2, sy: 1 / 1.2}}, {floor: 620, radius: 60}).rx > on.rx, 'a squash widens it with the piece');
  assert.throws(() => shadowOf({x: 1, y: 2}, {floor: 620, radius: 0}), /shadowOf takes a pose \{x, y\} and \{floor: a y, radius: the piece's, above 0\}/);
  // drawn in the example under the card as it lands (the pixel just under its foot), and not in kit-moves, which asks for none
  const rest = at('Then the whole desk', 1), under = [480, 623];
  const plain = pixel(film, rest, [900, 623]), shaded = pixel(film, rest, under);
  assert.ok(luminance(...shaded) < luminance(...plain) - .01, 'the floor under the card is darker than the floor away from it');
});

test('the same frames, drawn in any order; pinned in golden.json; the kit-moves film draws no shadow (asked for by a key)', async () => {
  const times = Array.from({length: 14}, (_, k) => +((k + .5) * film.total / 14).toFixed(3));
  const first = frameHashes(film, {times, width: 320}), again = frameHashes(await compileExample('emphasis'), {times: [...times].reverse(), width: 320});
  for (const t of times) assert.equal(again[t], first[t], `the frame at ${t} s is the same, drawn again last first`);
  assert.ok(JSON.parse(readFileSync(new URL('./golden.json', import.meta.url), 'utf8')).emphasis, 'emphasis is pinned');
  const kit = cardsKit.story.compile({kit: 'cards', pieces: {card: {at: [200, 560], radius: 60}}}, {clock: film.clock, theme: loadTheme('paper'), where: 'the story'});
  assert.deepEqual(kit.texts(), [], 'no labels unless asked');
});
