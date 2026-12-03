// What the drawn record cannot see is never passed in silence: a world's overlay drawn on the frame outside owned(…), a
// plain canvas stamped over a stop, a mark only bounded (a filter, putImageData), a zoom applied inside owned(…) — each is
// a choreography note naming the pieces. And a record asked for from inside a draw, or a draw that answers with a promise,
// is refused in words.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createCanvas} from '@napi-rs/canvas';
import {compileFilm, evenTimings} from '../src/index.mjs';
import {reviewPart} from '../src/review.mjs';
import {owned, drawnAt} from '../src/drawn.mjs';
import {stopsKit} from './fixtures/choreography-hand/kit.mjs';

const dir = fileURLToPath(new URL('./fixtures/choreography-hand/', import.meta.url));
const storyboard = JSON.parse(readFileSync(dir + 'storyboard.json', 'utf8')), recipe = JSON.parse(readFileSync(dir + 'recipe.json', 'utf8'));
/** The example kit with one thing added to its world. */
const withWorld = (name, extra) => ({name, story: {...stopsKit.story, compile(spec, context) { return extra(stopsKit.story.compile(spec, context)); }}});
const film = kit => compileFilm({storyboard, timings: evenTimings(storyboard, {tail: 1.2}), recipe: {story: {...recipe.story, kit: kit.name}}, kits: [kit], root: dir});
const notes = r => r.findings.filter(f => f.kind === 'choreography-note').map(f => f.what);
const label = ctx => { ctx.fillStyle = '#1d2733'; ctx.font = '600 34px sans-serif'; ctx.fillText('Stop B', 1210, 482); };

test('an overlay drawn on the frame outside owned(…) is said: the check names the world and that it is not read', async () => {
  const r = await reviewPart(await film(withWorld('lid', w => ({...w, overlay: ctx => label(ctx)}))));
  assert.ok(notes(r).includes('story (lid) draws an overlay on the frame: drawing on the frame outside owned(…) is not read'), JSON.stringify(notes(r)));
  assert.match(r.verdicts.find(v => v.check === 'choreography').summary, /not read: story's overlay \(drawing on the frame outside owned\(…\) is not read\)/);
  // the same label inside owned is judged
  const marked = await reviewPart(await film(withWorld('lid2', w => ({...w, draw(ctx, t) { w.draw(ctx, t); owned(ctx, {id: 'over', role: 'label'}, () => label(ctx)); }}))));
  assert.ok(marked.findings.some(f => /^labels-clear: label "over" lies over stop "stop-b"/.test(f.what)));
});

test('a plain canvas stamped over a stop is a note naming the piece: judged by its box only, with the fix', async () => {
  const plain = createCanvas(120, 60); plain.getContext('2d').fillRect(0, 0, 120, 60);
  const r = await reviewPart(await film(withWorld('flat', w => ({...w, draw(ctx, t) { w.draw(ctx, t); owned(ctx, {id: 'sign', role: 'label'}, () => ctx.drawImage(plain, 1190, 440)); }}))));
  const said = r.findings.find(f => f.kind === 'choreography-note' && f.what.startsWith('seen by its box only: "sign"'));
  assert.ok(said, JSON.stringify(notes(r)));
  assert.equal(said.what, 'seen by its box only: "sign" — a plain offscreen canvas: what is drawn on it is unseen; the critics judged them by their box alone');
  assert.equal(said.fix, 'make it with layer(ctx, w, h)');
});

test('a zoom applied inside owned(…) is named: the piece\'s drawing changes at every sample its box scales', async () => {
  const zoomKit = {name: 'zoom', story: {marks: true, context: true, compile: () => ({hang: 1, draw(ctx, t) {
    owned(ctx, {id: 'ground', role: 'ground'}, () => { ctx.fillStyle = '#eee'; ctx.fillRect(0, 0, 1600, 900); });
    owned(ctx, {id: 'hero', role: 'hero'}, () => { const z = 1 + t / 4; ctx.translate(800, 450); ctx.scale(z, z); ctx.fillStyle = '#c33'; ctx.fillRect(-90, -50, 180, 100); });
  }})}};
  const r = await reviewPart(await film(zoomKit));
  assert.ok(notes(r).some(w => /^"hero" changes its drawing at every sample its box scales \(\d+ samples\): a zoom applied inside owned\(…\)/.test(w)), JSON.stringify(notes(r)));
});

test('a record asked for from inside a draw, and a draw that answers with a promise, are refused in words', async () => {
  let inner = null;
  const nosy = {name: 'nosy', story: {marks: true, context: true, compile: () => ({hang: 1, draw(ctx, t) { owned(ctx, {id: 'p', role: 'piece'}, () => ctx.fillRect(10, 10, 20, 20)); if (t > 1 && !inner) { try { drawnAt(nosyFilm, 0); } catch (e) { inner = e.message; } } }})}};
  const nosyFilm = await film(nosy);
  drawnAt(nosyFilm, 2);
  assert.match(inner, /^drawnAt: the frame at 0 s was asked for while another frame is being recorded \(from inside a kit's draw\?\) — record frames one after another/);
  const later = {name: 'later', story: {marks: true, context: true, compile: () => ({hang: 1, async draw(ctx) { owned(ctx, {id: 'p', role: 'piece'}, () => ctx.fillRect(10, 10, 20, 20)); }})}};
  const laterFilm = await film(later);
  assert.throws(() => drawnAt(laterFilm, 1), /could not be recorded — the world's draw returned a promise: a frame is painted in one call/);
});
