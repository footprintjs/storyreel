// The drawn record's bounds: what a kit (or a hostile run of draws) can make the recorder hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas, Path2D} from '@napi-rs/canvas';
import {shadowInk, scratchSize, scratchArea, fits, MOST_AREA, MOST_SIDE} from '../src/drawn/ink.mjs';
import {layer, LAYER_MOST, LAYER_MOST_AREA} from '../src/drawn.mjs';

const proto = Object.getPrototypeOf(createCanvas(1, 1).getContext('2d'));
const originals = {getImageData: proto.getImageData, fill: proto.fill, fillText: proto.fillText, strokeText: proto.strokeText};
const bar = (w, h) => { const p = new Path2D(); p.rect(10, 10, w, h); return p; };

test('the scratch canvas: a wide request then a tall one never allocates wide × tall — the canvas actually made stays under the area cap', () => {
  const N = MOST_SIDE - 40;   // near the side cap, with the shadow's room
  const shade = {colour: '#000', blur: 2, dx: 0, dy: 0, alpha: 1};
  assert.ok(shadowInk(bar(N, 1), [10, 10, 10 + N, 11], shade, originals), 'N × 1 measured');
  assert.ok(scratchArea() <= MOST_AREA, `after N × 1: ${scratchArea()} px`);
  assert.ok(shadowInk(bar(1, N), [10, 10, 11, 10 + N], shade, originals), '1 × N measured');
  assert.ok(scratchArea() <= MOST_AREA, `after 1 × N: ${scratchArea()} px (wide × tall would be ${(N + 20) ** 2})`);
  // the rule itself
  assert.deepEqual(scratchSize([N, 20], 20, N), [20, N], 'growing both would pass the cap: a fresh w × h');
  assert.deepEqual(scratchSize([300, 100], 200, 400), [300, 400], 'growing both stays under the cap: grown together');
  assert.deepEqual(scratchSize([300, 400], 200, 100), [300, 400], 'large enough: kept');
  assert.ok(!fits(MOST_SIDE + 1, 1) && !fits(1, MOST_SIDE + 1) && !fits(2001, 2001) && fits(2000, 2000), 'each side and the area capped');
  // a request past a cap is never drawn: its bound is given (never smaller than the ink)
  const big = shadowInk(bar(MOST_SIDE + 100, 3), [10, 10, MOST_SIDE + 110, 13], shade, originals);
  assert.ok(big[0] <= 10 && big[2] >= MOST_SIDE + 110 && scratchArea() <= MOST_AREA, 'past the side cap: the reach as the box, nothing allocated past the cap');
});

test('a layer: each side at most LAYER_MOST and its area at most LAYER_MOST_AREA, refused in words', () => {
  const ctx = createCanvas(4, 4).getContext('2d');
  assert.throws(() => layer(ctx, LAYER_MOST, LAYER_MOST), /a layer holds at most 16777216 pixels — not 8192 × 8192/);
  assert.throws(() => layer(ctx, LAYER_MOST + 1, 1), /w is the layer's width in whole pixels, 1 to 8192 — not 8193/);
  assert.throws(() => layer(ctx, 10, 0.5), /h is the layer's height in whole pixels/);
  const ok = layer(ctx, LAYER_MOST, LAYER_MOST_AREA / LAYER_MOST);
  assert.equal(ok.width * ok.height, LAYER_MOST_AREA);
});
