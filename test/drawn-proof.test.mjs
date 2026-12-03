// The drawn record's proof (docs: src/drawn/README.md · The proof). Before anything reads the record, it is held to the
// pixels: for each call the design names — a path under a transform, a clipped path, stroked text, a shape with a shadow
// and blur, and a drawImage of a recording layer — the box the record keeps equals the painted extent, read from the
// very canvas the call painted on, within 1 px on every edge. And the content digest: a pure move keeps `sig`, a change of
// colour, text or inner drawing changes it.
//
// THE RULE, on every case: the recorded box is NEVER SMALLER than what was painted, beyond 1 px, on any edge. A case the
// record measures exactly is also held within 1 px the other way; a case it can only bound (a filter it cannot follow, a
// line too large to measure whole: its mark says so in its note) may be larger, never smaller. Recorded and painted are
// compared on the machine the test runs on, never against fixed numbers: Linux CI has other fonts and may lack a
// script's glyphs — a line drawn there with missing glyphs is still held to "never smaller".
import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {owned, layer} from '../src/drawn.mjs';
import {recordFrame} from '../src/drawn/frame.mjs';

const W = 900, H = 600;
/** The painted extent: every pixel with any alpha at all, [x0, y0, x1, y1] in px (x1, y1 past the last pixel). */
function painted(canvas) {
  const d = canvas.getContext('2d').getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1];
}
/** One paint recorded: the mark `id`'s record and the painted extent of the whole canvas (the paint draws only that mark). */
function measure(paint, id = 'x') {
  const canvas = createCanvas(W, H), ctx = canvas.getContext('2d');
  const frame = recordFrame(canvas, () => paint(ctx), 0);
  return {mark: frame.marks.find(m => m.id === id), frame, ink: painted(canvas)};
}
const worst = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
const PROOF = [];
/** How far a recorded box falls short of the painted one on its worst edge (0 when it covers it). */
const short = (rec, ink) => Math.max(0, rec[0] - ink[0], rec[1] - ink[1], ink[2] - rec[2], ink[3] - rec[3]);
/** The rule: never smaller beyond 1 px; within 1 px unless the record only bounds it (`bound`: a filter, or the mark's note says so). */
function holds(t, name, paint, id, {bound = false} = {}) {
  const {mark, ink} = measure(paint, id);
  assert.ok(mark, `${name}: recorded`);
  assert.ok(ink, `${name}: painted`);
  const d = worst(mark.box, ink), under = short(mark.box, ink), bounded = bound || /a bound/.test(mark.note ?? '');
  PROOF.push(`${name}: recorded [${mark.box.join(', ')}], painted [${ink.join(', ')}], largest difference ${d.toFixed(2)} px${under ? `, short by ${under.toFixed(2)}` : ''}${bounded ? ' (a bound)' : ''}`);
  t.diagnostic(PROOF.at(-1));
  assert.ok(under <= 1, `${name}: recorded ${JSON.stringify(mark.box)} is SMALLER than painted ${JSON.stringify(ink)} by ${under.toFixed(2)} px (never more than 1)`);
  if (!bounded) assert.ok(d <= 1, `${name}: recorded ${JSON.stringify(mark.box)} vs painted ${JSON.stringify(ink)} — ${d.toFixed(2)} px apart (the bound is 1)`);
  return mark;
}
const piece = (ctx, draw) => owned(ctx, {id: 'x', role: 'piece'}, draw);

test('the proof: a path under a transform (scale, rotate, translate) — filled, and stroked with mitred and round joins', t => {
  const path = c => { c.beginPath(); c.moveTo(-60, -40); c.lineTo(70, -35); c.bezierCurveTo(120, 10, 40, 80, -10, 60); c.quadraticCurveTo(-80, 50, -70, 0); c.arc(-40, -10, 30, Math.PI, 1.7 * Math.PI); c.closePath(); };
  const under = c => { c.translate(430, 300); c.rotate(0.6); c.scale(1.7, 0.8); };
  holds(t, 'path filled under translate, rotate and a non-uniform scale', ctx => piece(ctx, () => { under(ctx); path(ctx); ctx.fillStyle = '#c33'; ctx.fill(); }));
  holds(t, 'path stroked (9 px, mitred) under the same transform', ctx => piece(ctx, () => { under(ctx); path(ctx); ctx.lineWidth = 9; ctx.lineJoin = 'miter'; ctx.strokeStyle = '#236'; ctx.stroke(); }));
  holds(t, 'path stroked (14 px, round joins and caps) under the same transform', ctx => piece(ctx, () => { under(ctx); ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(0, -50); ctx.lineTo(90, 30); ctx.lineWidth = 14; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }));
  holds(t, 'an ellipse and a rounded rectangle under a rotation', ctx => piece(ctx, () => { ctx.translate(450, 280); ctx.rotate(-0.4); ctx.beginPath(); ctx.ellipse(-120, 0, 90, 40, 0.3, 0, 2 * Math.PI); ctx.roundRect(40, -60, 160, 110, [24, 8, 40, 0]); ctx.fill(); }));
});

test('the proof: a clipped path — a rotated shape kept to a circle drawn under another transform', t => {
  holds(t, 'path filled inside a clip', ctx => piece(ctx, () => {
    ctx.save(); ctx.translate(400, 300); ctx.scale(1.2, 1.2); ctx.beginPath(); ctx.arc(0, 0, 110, 0, 2 * Math.PI); ctx.clip(); ctx.restore();
    ctx.translate(380, 260); ctx.rotate(0.35); ctx.fillStyle = '#284'; ctx.fillRect(-40, -200, 260, 160);
  }));
  holds(t, 'path stroked inside two clips (a rectangle, then an even-odd ring)', ctx => piece(ctx, () => {
    ctx.beginPath(); ctx.rect(200, 120, 420, 300); ctx.clip();
    ctx.beginPath(); ctx.arc(420, 280, 200, 0, 2 * Math.PI); ctx.arc(420, 280, 120, 0, 2 * Math.PI); ctx.clip('evenodd');
    ctx.beginPath(); ctx.moveTo(100, 100); ctx.lineTo(700, 450); ctx.lineWidth = 30; ctx.stroke();
  }));
});

test('the proof: stroked text — plain, mitred (the default join) and round, and magnified', t => {
  holds(t, 'text stroked, 6 px mitred', ctx => piece(ctx, () => { ctx.font = 'bold 64px sans-serif'; ctx.lineWidth = 6; ctx.strokeText('AVMW kg!', 120, 300); }));
  holds(t, 'text stroked, 8 px round, centred on a middle baseline', ctx => piece(ctx, () => { ctx.font = 'italic 56px serif'; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText('Hello, gyp', 450, 300); }));
  holds(t, 'text filled and stroked, magnified 2.3 × and moved', ctx => piece(ctx, () => { ctx.translate(60, 140); ctx.scale(2.3, 2.3); ctx.font = '700 40px sans-serif'; ctx.lineWidth = 3; ctx.fillText('WAVE', 20, 80); ctx.strokeText('WAVE', 20, 80); }));
  holds(t, 'text squeezed to a maxWidth, stroked', ctx => piece(ctx, () => { ctx.font = '60px sans-serif'; ctx.lineWidth = 4; ctx.lineJoin = 'bevel'; ctx.strokeText('a long line squeezed', 100, 300, 300); }));
  holds(t, 'text stroked, turned 0.3 rad (its ink, not its turned box)', ctx => piece(ctx, () => { ctx.translate(450.4, 300.7); ctx.rotate(0.3); ctx.font = 'bold 50px sans-serif'; ctx.lineWidth = 4; ctx.strokeText('Hello', -80, 0); }));
});

test('the proof: text another font draws part of — a second script, a symbol, an emoji, a missing first font — and right-to-left text at every alignment', t => {
  const line = (font, text, extra = () => {}) => ctx => piece(ctx, () => { ctx.font = font; extra(ctx); ctx.fillText(text, 50, 300); });
  for (const text of ['Stop A — محطة', 'Price: 5 €', 'Go 🚀 now', '東京 Station']) holds(t, `"${text}", 600 34px sans-serif`, line('600 34px sans-serif', text));
  holds(t, '"A漢字😀ب" in a font that is not there, then sans-serif', line('48px "NoSuchFont", sans-serif', 'A漢字😀ب'));
  holds(t, '"Stop A — محطة", stroked 4 px mitred', ctx => piece(ctx, () => { ctx.font = '600 34px sans-serif'; ctx.lineWidth = 4; ctx.strokeText('Stop A — محطة', 50, 300); }));
  for (const align of ['start', 'end', 'left', 'right', 'center']) {
    for (const text of ['مرحبا abc', 'abc']) holds(t, `rtl "${text}", textAlign ${align}`, ctx => piece(ctx, () => { ctx.font = '48px sans-serif'; ctx.direction = 'rtl'; ctx.textAlign = align; ctx.fillText(text, 450, 300); }));
  }
});

test('the proof: a shape with a shadow and its blur — the shadow in frame pixels, whatever the transform', t => {
  holds(t, 'rectangle with a blurred shadow', ctx => piece(ctx, () => { ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 12; ctx.shadowOffsetX = 14; ctx.shadowOffsetY = 9; ctx.fillStyle = '#e94'; ctx.fillRect(300, 200, 220, 140); }));
  holds(t, 'circle with a blurred shadow under a scale (the offset and blur are not scaled)', ctx => piece(ctx, () => { ctx.scale(1.8, 1.8); ctx.shadowColor = '#000'; ctx.shadowBlur = 25; ctx.shadowOffsetX = -20; ctx.beginPath(); ctx.arc(250, 160, 60, 0, 2 * Math.PI); ctx.fill(); }));
  holds(t, 'stroke with a shadow cut by a clip', ctx => piece(ctx, () => { ctx.beginPath(); ctx.rect(0, 0, 500, 600); ctx.clip(); ctx.shadowColor = 'rgba(20,40,200,0.8)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 30; ctx.lineWidth = 10; ctx.strokeRect(300, 150, 300, 200); }));
});

test('the proof: drawImage of a recording layer — its marks keep their names, real boxes and alpha (the stamp\'s alpha multiplied in)', t => {
  const fillLayer = L => { const c = L.getContext('2d'); owned(c, {id: 'x', role: 'piece'}, () => { c.globalAlpha = 0.8; c.fillStyle = '#36c'; c.beginPath(); c.arc(150, 100, 70, 0, 2 * Math.PI); c.fill(); c.font = 'bold 30px sans-serif'; c.fillStyle = '#fff'; c.fillText('stop', 115, 110); }); };
  const stamped = holds(t, 'a layer stamped moved, scaled and at half alpha', ctx => { const L = layer(ctx, 300, 200); fillLayer(L); ctx.translate(120, 80); ctx.scale(1.3, 1.3); ctx.globalAlpha = 0.5; ctx.drawImage(L, 10, 20); });
  // the canvas keeps globalAlpha in 8 bits (0.5 is 127/255): the record multiplies the alphas the canvas paints with
  const held = a => { const c = createCanvas(1, 1).getContext('2d'); c.globalAlpha = a; return c.globalAlpha; };
  assert.equal(stamped.alpha, +(held(0.8) * held(0.5)).toFixed(3), 'the mark\'s own alpha (0.8) × the stamp\'s (0.5)');
  holds(t, 'a layer stamped through a source rectangle (its left half) and resized', ctx => { const L = layer(ctx, 300, 200); fillLayer(L); ctx.drawImage(L, 0, 0, 150, 200, 200, 100, 300, 300); });
  for (const [z, off] of [[1, 0.5], [0.5, 0], [0.7, 0.3], [2, 0], [3, 0.25], [4, 0]]) {
    holds(t, `a layer stamped at zoom ${z}, moved ${off} px off the pixel grid`, ctx => { const L = layer(ctx, 200, 120), c = L.getContext('2d'); owned(c, {id: 'x', role: 'piece'}, () => c.fillRect(40.3, 30.6, 100, 50)); ctx.translate(20 + off, 10 + off); ctx.scale(z, z); ctx.drawImage(L, 0, 0); });
  }
  holds(t, 'a layer stamped with a blurred shadow, offset 80 px', ctx => { const L = layer(ctx, 200, 200), c = L.getContext('2d'); owned(c, {id: 'x', role: 'piece'}, () => c.fillRect(10, 10, 50, 50)); ctx.shadowColor = '#000'; ctx.shadowBlur = 10; ctx.shadowOffsetX = 80; ctx.drawImage(L, 100, 100); }, 'x', {bound: true});
  holds(t, 'a layer stamped through a clip', ctx => { const L = layer(ctx, 200, 200), c = L.getContext('2d'); owned(c, {id: 'x', role: 'piece'}, () => c.fillRect(10, 10, 150, 150)); ctx.beginPath(); ctx.rect(0, 0, 180, 600); ctx.clip(); ctx.drawImage(L, 100, 100); });
  holds(t, 'a layer stamped through a drop-shadow filter (a bound)', ctx => { const L = layer(ctx, 200, 200), c = L.getContext('2d'); owned(c, {id: 'x', role: 'piece'}, () => c.fillRect(0, 0, 100, 100)); ctx.filter = 'drop-shadow(30px 30px 2px black)'; ctx.drawImage(L, 100, 100); }, 'x', {bound: true});
  holds(t, 'a shape drawn through a drop-shadow filter (a bound)', ctx => piece(ctx, () => { ctx.filter = 'drop-shadow(30px 30px 2px black)'; ctx.fillRect(100, 100, 100, 100); }), 'x', {bound: true});
  holds(t, 'a layer inside a layer, each stamped', ctx => { const inner = layer(ctx, 300, 200), outer = layer(ctx, 600, 400); fillLayer(inner); const o = outer.getContext('2d'); o.drawImage(inner, 50, 40, 450, 300); ctx.drawImage(outer, 100, 60); });
});

test('the proof\'s companion: what over-reports and by how much (never under) — a layer stamped turned keeps its turned box', t => {
  // A mark carried from a layer is a box on the layer: stamped turned, it keeps the bounds of that turned box, which the
  // ink does not fill to the corners. Measured here, said in the README, never smaller than the ink.
  for (const [name, paint] of [['a layer stamped turned 0.5 rad', ctx => { const L = layer(ctx, 300, 200), c = L.getContext('2d'); owned(c, {id: 'x', role: 'piece'}, () => { c.beginPath(); c.arc(150, 100, 70, 0, 2 * Math.PI); c.fill(); }); ctx.translate(450, 300); ctx.rotate(0.5); ctx.drawImage(L, -150, -100); }]]) {
    const {mark, ink} = measure(paint);
    const over = Math.max(ink[0] - mark.box[0], ink[1] - mark.box[1], mark.box[2] - ink[2], mark.box[3] - ink[3]);
    t.diagnostic(`${name}: recorded [${mark.box.join(', ')}], painted [${ink.join(', ')}], over by at most ${over.toFixed(2)} px`);
    for (const i of [0, 1]) assert.ok(mark.box[i] <= ink[i] + 1, `${name}: never smaller (edge ${i})`);
    for (const i of [2, 3]) assert.ok(mark.box[i] >= ink[i] - 1, `${name}: never smaller (edge ${i})`);
  }
});

test('the content digest: a pure move keeps sig; a change of colour, text or inner drawing changes it; alpha is its own field', () => {
  const badge = ({x = 0, y = 0, by = 'translate', colour = '#c33', words = 'B1', extra = false, alpha = 1} = {}) => ctx => {
    ctx.globalAlpha = alpha;
    if (by === 'translate') ctx.translate(x, y);
    const dx = by === 'translate' ? 0 : x, dy = by === 'translate' ? 0 : y;
    owned(ctx, {id: 'x', role: 'badge'}, () => {
      ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(100 + dx, 100 + dy, 30, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif'; ctx.fillText(words, 86 + dx, 108 + dy);
      if (extra) { ctx.beginPath(); ctx.moveTo(70 + dx, 140 + dy); ctx.lineTo(130 + dx, 140 + dy); ctx.stroke(); }
    });
  };
  const at = o => measure(badge(o)).mark;
  const home = at();
  assert.equal(at({x: 213.37, y: 87.25}).sig, home.sig, 'moved by a translate: same sig');
  assert.equal(at({x: 213.37, y: 87.25, by: 'coordinates'}).sig, home.sig, 'moved by its own coordinates: same sig');
  assert.notDeepEqual(at({x: 213.37, y: 87.25}).box, home.box, 'the box moved');
  assert.notEqual(at({colour: '#3c3'}).sig, home.sig, 'another colour: another sig');
  assert.notEqual(at({words: 'B2'}).sig, home.sig, 'other words: another sig');
  assert.notEqual(at({extra: true}).sig, home.sig, 'more drawing inside: another sig');
  const faded = at({alpha: 0.4});
  assert.equal(faded.sig, home.sig, 'faded as a whole: the sig keeps; the alpha says it');
  assert.equal(faded.alpha, 0.4);
  // a move under a camera (a layer stamped scaled and moved) keeps it too
  const onLayer = (x, z) => measure(ctx => { const L = layer(ctx, 400, 300); badge({x})(L.getContext('2d')); ctx.translate(50, 20); ctx.scale(z, z); ctx.drawImage(L, 0, 0); }).mark.sig;
  assert.equal(onLayer(10, 1), onLayer(120, 0.7), 'moved on its layer and the layer zoomed: same sig');
});

test('the proof\'s figures, all together (the README quotes this list)', t => {
  assert.ok(PROOF.length >= 40);
  t.diagnostic(PROOF.join('\n'));
});
