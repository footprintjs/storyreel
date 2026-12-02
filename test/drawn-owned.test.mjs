// owned(…) and layer(…): what a kit may hand them, what they record, what they never leave changed — and what a frame
// drawn without a record pays for them (nothing but the save and restore around each piece).
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createCanvas, Path2D} from '@napi-rs/canvas';
import {owned, layer, readMark, DRAWN_ROLES} from '../src/drawn.mjs';
import {recordFrame} from '../src/drawn/frame.mjs';
import {registry} from '../src/drawn/tap.mjs';
import {readDrawn} from 'footprint-story/choreography';

const record = paint => { const c = createCanvas(400, 300); return recordFrame(c, () => paint(c.getContext('2d')), 0); };
// the state as the painter uses it: the transform, alpha and width as read, the fill and the clip by painting a pixel (the
// canvas's own fillStyle getter answers a style set inside a save() even after its restore — the painter does not)
const stateOf = ctx => {
  const T = ctx.getTransform(), {a, b, c, d, e, f} = T;
  ctx.save(); ctx.resetTransform(); ctx.globalAlpha = 1; ctx.clearRect(0, 0, 10, 10); ctx.fillRect(2, 2, 1, 1); const px = [...ctx.getImageData(2, 2, 1, 1).data]; ctx.restore();
  return {T: [a, b, c, d, e, f], alpha: ctx.globalAlpha, width: ctx.lineWidth, px};
};

test('a mark is refused before anything is drawn, naming the fix: names, roles, fields, getters, proxies', () => {
  const ctx = createCanvas(10, 10).getContext('2d'), never = () => assert.fail('fn ran');
  assert.throws(() => owned(ctx, {id: 'p', role: 'bogus'}, never), new RegExp(`^Error: owned\\(ctx, \\{id, owner\\?, role\\}, fn\\): role is one of ${DRAWN_ROLES.join(', ')} — not "bogus"$`));
  assert.throws(() => owned(ctx, {id: 'p', role: 'Hero'}, never), /not "Hero" \(write "hero"\)$/);
  assert.throws(() => owned(ctx, {id: '', role: 'hero'}, never), /id is the piece's name, 1 to 128 letters with none hidden — not ""/);
  assert.throws(() => owned(ctx, {id: 'a​b', role: 'hero'}, never), /none hidden/);
  assert.throws(() => owned(ctx, {id: 'x'.repeat(129), role: 'hero'}, never), /1 to 128 letters/);
  assert.throws(() => owned(ctx, {id: 7, role: 'hero'}, never), /not 7/);
  assert.throws(() => owned(ctx, {id: 'p', owner: 3, role: 'part'}, never), /owner is the name of the mark this one belongs to/);
  assert.throws(() => owned(ctx, {id: 'p', owner: 'p', role: 'part'}, never), /"p" cannot be its own owner/);
  assert.throws(() => owned(ctx, {id: 'p', role: 'hero', colour: 'red'}, never), /the mark takes id, owner and role — not "colour"/);
  assert.throws(() => owned(ctx, {get id() { return 'p'; }, role: 'hero'}, never), /id is read as a stored value, and this one is a getter \(code, never run\)/);
  assert.throws(() => owned(ctx, new Proxy({}, {ownKeys() { throw new Error('trap'); }}), never), /the mark could not be read \(trap\)/);
  assert.throws(() => owned(ctx, null, never), /the mark is \{id, owner\?, role\} — not null/);
  assert.throws(() => owned({}, {id: 'p', role: 'hero'}, never), /ctx is the canvas context the piece is drawn on/);
  assert.throws(() => owned(ctx, {id: 'p', role: 'hero'}, 'draw'), /fn is a function that draws "p" on ctx/);
  assert.deepEqual(readMark({id: 'p', role: 'part', owner: 'q'}), {id: 'p', owner: 'q', role: 'part'});
});

test('owned leaves the context as it found it — when fn throws, leaves saves open, or restores past its own', () => {
  const ctx = createCanvas(10, 10).getContext('2d');
  ctx.translate(3, 4); ctx.globalAlpha = .5; ctx.fillStyle = '#123456';
  const before = stateOf(ctx);
  const mess = () => { ctx.translate(50, 50); ctx.globalAlpha = .1; ctx.fillStyle = '#ff0000'; ctx.lineWidth = 9; ctx.beginPath(); ctx.rect(0, 0, 0.1, 0.1); ctx.clip(); };
  assert.throws(() => owned(ctx, {id: 'p', role: 'hero'}, () => { mess(); throw new Error('the kit broke'); }), /^Error: the kit broke$/, 'the kit\'s own error goes on');
  assert.deepEqual(stateOf(ctx), before, 'after a throw');
  assert.throws(() => owned(ctx, {id: 'p', role: 'hero'}, () => { ctx.save(); ctx.save(); mess(); throw new Error('again'); }), /again/);
  assert.deepEqual(stateOf(ctx), before, 'after a throw with two saves left open');
  owned(ctx, {id: 'p', role: 'hero'}, () => { ctx.restore(); ctx.restore(); mess(); });
  assert.deepEqual(stateOf(ctx), before, 'a restore past its own saves is ignored');
  ctx.restore();   // the caller's own save stack is its own: one restore here pops nothing of owned's
  assert.equal(owned(ctx, {id: 'p', role: 'hero'}, () => 42), 42, 'fn\'s answer is returned');
  // under a record too, and the record still reads
  const f = record(c => { assert.throws(() => owned(c, {id: 'p', role: 'hero'}, () => { c.fillRect(10, 10, 20, 20); c.save(); throw new Error('mid-draw'); })); c.fillStyle = '#000'; owned(c, {id: 'q', role: 'piece'}, () => c.fillRect(50, 50, 10, 10)); });
  assert.deepEqual(f.marks.map(m => [m.id, m.box]), [['p', [10, 10, 30, 30]], ['q', [50, 50, 60, 60]]]);
  assert.throws(() => owned(ctx, {id: 'p', role: 'hero'}, async () => {}), /fn drew "p" and returned a promise: a frame is painted in one call/);
});

test('the record follows the style the painter uses after a restore (the getter does not)', () => {
  const f = record(c => {
    c.fillStyle = 'rgba(0,0,0,0.6)';
    owned(c, {id: 'inside', role: 'piece'}, () => { c.fillStyle = '#ff0000'; c.fillRect(0, 0, 10, 10); });
    owned(c, {id: 'after', role: 'piece'}, () => c.fillRect(20, 0, 10, 10));   // painted at 0.6 alpha (153/255), black
  });
  assert.equal(f.marks.find(m => m.id === 'after').alpha, 0.6);
  assert.notEqual(f.marks.find(m => m.id === 'after').sig, f.marks.find(m => m.id === 'inside').sig);
});

test('nested marks: an inner mark belongs to the outer one unless it names its owner; what it draws is its own', () => {
  const f = record(c => owned(c, {id: 'route', role: 'route'}, () => {
    c.fillRect(0, 0, 100, 10);
    owned(c, {id: 'plug', role: 'part'}, () => c.fillRect(90, 0, 20, 20));
    owned(c, {id: 'tag', owner: 'stop', role: 'badge'}, () => c.fillRect(200, 0, 5, 5));
    c.fillRect(0, 50, 10, 10);
  }));
  assert.deepEqual(f.marks.map(m => [m.id, m.owner, m.role, m.box]), [['route', null, 'route', [0, 0, 100, 60]], ['plug', 'route', 'part', [90, 0, 110, 20]], ['tag', 'stop', 'badge', [200, 0, 205, 5]]]);
  assert.equal(readDrawn([f]).length, 1, 'readDrawn reads it');
});

test('unowned drawing: on a layer it is a mark with no name (never invisible); on the frame it is StoryReel\'s, not recorded', () => {
  const f = record(c => {
    c.fillRect(0, 0, 400, 300);   // the frame's own page: not a kit's
    const L = layer(c, 100, 100), l = L.getContext('2d');
    l.fillStyle = 'rgba(0,0,0,0.4)'; l.fillRect(10, 10, 30, 30);   // outside any mark, on a layer
    owned(l, {id: 'p', role: 'piece'}, () => l.fillRect(50, 50, 10, 10));
    c.drawImage(L, 100, 100);
  });
  assert.deepEqual(f.marks.map(m => [m.id, m.owner, m.role, m.box, m.alpha]), [[null, null, null, [110, 110, 140, 140], 0.4], ['p', null, 'piece', [150, 150, 160, 160], 0.4]]);
  assert.equal(readDrawn([f])[0].marks.length, 2);
});

test('what the record cannot see is opaque, said in a note: a plain canvas, a cached layer, putImageData, a filter', () => {
  const f = record(c => {
    const plain = createCanvas(40, 40); plain.getContext('2d').fillRect(0, 0, 40, 40);
    const cached = layer(c, 40, 40);   // made and never drawn within this frame
    owned(c, {id: 'a', role: 'piece'}, () => c.drawImage(plain, 10, 10));
    owned(c, {id: 'b', role: 'piece'}, () => c.drawImage(cached, 60, 10));
    owned(c, {id: 'c', role: 'piece'}, () => c.putImageData(c.createImageData(20, 20), 110, 10));
    owned(c, {id: 'd', role: 'piece'}, () => { c.filter = 'contrast(150%)'; c.fillRect(150, 10, 20, 20); });
    owned(c, {id: 'e', role: 'piece'}, () => { c.filter = 'blur(2px)'; c.fillRect(200, 10, 20, 20); });
  });
  const by = Object.fromEntries(f.marks.map(m => [m.id, m]));
  assert.deepEqual([by.a.kind, by.a.box], ['opaque', [10, 10, 50, 50]]);
  assert.match(by.a.note, /a plain offscreen canvas: what is drawn on it is unseen — make it with layer\(ctx, w, h\)/);
  assert.match(by.b.note, /a layer drawn before this frame was recorded/);
  assert.deepEqual([by.c.kind, by.c.box], ['opaque', [110, 10, 130, 30]]);
  assert.match(by.c.note, /putImageData/);
  assert.equal(by.d.kind, 'opaque'); assert.match(by.d.note, /filter "contrast\(150%\)"/);
  assert.equal(by.e.kind, 'path', 'a lone blur is followed: its box grows by its reach');
  assert.deepEqual(by.e.box, [194, 4, 226, 36]);
});

test('a count that explodes is refused in words, never cut short; one name with two roles is refused', () => {
  assert.throws(() => record(c => { for (let i = 0; i < 4100; i++) owned(c, {id: `p${i}`, role: 'piece'}, () => c.fillRect(i % 400, 0, 1, 1)); }),
    /^Error: drawnAt: the frame at 0 s draws 4100 marks, more than the 4096 the drawn record holds — draw small pieces inside one owned\(…\) each group$/);
  assert.throws(() => record(c => { owned(c, {id: 'p', role: 'piece'}, () => c.fillRect(0, 0, 1, 1)); owned(c, {id: 'p', owner: 'q', role: 'piece'}, () => c.fillRect(5, 0, 1, 1)); }),
    /"p" is drawn twice in one frame, as a piece and as a piece of "q" — one name, one owner and role/);
  const same = record(c => { owned(c, {id: 'p', role: 'piece'}, () => c.fillRect(0, 0, 10, 10)); owned(c, {id: 'p', role: 'piece'}, () => c.fillRect(50, 50, 10, 10)); });
  assert.deepEqual(same.marks.map(m => [m.id, m.box]), [['p', [0, 0, 60, 60]]], 'one name drawn twice with one role is one mark');
});

test('a render without a record pays nothing for it: the context is exactly as shipped, owned asks one empty slot, and the pixels are the same', () => {
  const proto = Object.getPrototypeOf(createCanvas(1, 1).getContext('2d')), pathProto = Path2D.prototype;
  const shipped = Object.fromEntries(Object.getOwnPropertyNames(proto).map(n => [n, Object.getOwnPropertyDescriptor(proto, n)]));
  const shippedPath = Object.fromEntries(Object.getOwnPropertyNames(pathProto).map(n => [n, Object.getOwnPropertyDescriptor(pathProto, n)]));
  const draw = c => { owned(c, {id: 'hero', role: 'hero'}, () => { c.fillStyle = '#c33'; c.beginPath(); c.arc(100, 100, 40, 0, 7); c.fill(); c.font = '30px sans-serif'; c.fillText('Hi', 80, 110); }); c.fillRect(200, 50, 30, 30); };
  const plain = createCanvas(300, 200);
  // a tap that would count every call while nothing records: it is never asked
  let asked = 0;
  const slot = registry();
  assert.equal(slot.tap, null, 'no record asked: the slot is empty');
  draw(plain.getContext('2d'));
  assert.equal(asked, 0);
  for (const [n, d] of Object.entries(shipped)) assert.deepEqual(Object.getOwnPropertyDescriptor(proto, n), d, `${n} untouched outside a record`);
  for (const [n, d] of Object.entries(shippedPath)) assert.deepEqual(Object.getOwnPropertyDescriptor(pathProto, n), d, `Path2D.${n} untouched outside a record`);
  // the same paint recorded draws the same pixels: recording only listens
  const recorded = createCanvas(300, 200);
  const f = recordFrame(recorded, () => draw(recorded.getContext('2d')), 0);
  assert.equal(f.marks.length, 1);
  const hash = c => createHash('sha256').update(c.data()).digest('hex');
  assert.equal(hash(recorded), hash(plain), 'byte-identical pixels with and without a record');
  for (const [n, d] of Object.entries(shipped)) assert.deepEqual(Object.getOwnPropertyDescriptor(proto, n), d, `${n} put back after a record`);
  assert.equal(slot.tap, null, 'the slot is empty again');
});
