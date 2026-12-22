// A drawn picture read back at once (src/render3d/png.mjs): every way a renderer may write one, and every way a file can be wrong.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, truncateSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {createCanvas} from '@napi-rs/canvas';
import {readPicture, sizeIn} from '../src/render3d/png.mjs';
import {tempDir} from './tmp.mjs';

// The sum of a part, worked out here on its own (Node 22.0 and 22.1 have no zlib.crc32).
const TABLE = Array.from({length: 256}, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = bytes => { let c = 0xffffffff; for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const part = (type, data) => { const body = Buffer.concat([Buffer.from(type, 'latin1'), data]), size = Buffer.alloc(4), sum = Buffer.alloc(4); size.writeUInt32BE(data.length); sum.writeUInt32BE(crc(body)); return Buffer.concat([size, body, sum]); };
const START = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Any small picture, as bytes: no two pixels near each other alike, so a wrong neighbour shows. */
const pixel = (x, y, c) => (x * 37 + y * 91 + c * 53 + x * y * 7) % 256;

/** A PNG written the long way: row y in way `ways[y]`, its pixels in `pieces` parts, with parts of no interest between. */
function written({width, height, channels, ways, depth = 8, laced = 0, colour = channels === 4 ? 6 : 2, pieces = 1, rows = height}) {
  const at = (x, y, c) => (x < 0 || y < 0 ? 0 : pixel(x, y, c)), raw = [];
  for (let y = 0; y < rows; y++) {
    const way = ways[y % ways.length]; raw.push(way);
    for (let x = 0; x < width; x++) for (let c = 0; c < channels; c++) {
      const left = at(x - 1, y, c), up = at(x, y - 1, c), corner = x && y ? at(x - 1, y - 1, c) : 0, p = left + up - corner;
      const near = [left, up, corner].reduce((best, v) => (Math.abs(p - v) < Math.abs(p - best) ? v : best), left);
      raw.push((at(x, y, c) - [0, left, up, (left + up) >> 1, near][way] + 512) % 256);
    }
  }
  const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head.set([depth, colour, 0, 0, laced], 8);
  const packed = zlib.deflateSync(Buffer.from(raw)), each = Math.ceil(packed.length / pieces);
  return Buffer.concat([START, part('IHDR', head), part('tEXt', Buffer.from('Software\0a renderer')), ...Array.from({length: pieces}, (_, i) => part('IDAT', packed.subarray(i * each, (i + 1) * each))), part('IEND', Buffer.alloc(0))]);
}
const file = (t, bytes) => { const f = path.join(tempDir('png', t), 'a.png'); writeFileSync(f, bytes); return f; };

test('every way a row is written, with and without see-through, in one part or several, is the picture it was', t => {
  for (const channels of [3, 4]) for (const ways of [[0], [1], [2], [3], [4], [4, 3, 2, 1, 0]]) for (const pieces of [1, 3]) {
    const width = 7, height = 6, {data, ...size} = readPicture(file(t, written({width, height, channels, ways, pieces})));
    assert.deepEqual(size, {width, height});
    const wanted = []; for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) for (let c = 0; c < 4; c++) wanted.push(c < channels ? pixel(x, y, c) : 255);
    assert.deepEqual([...data], wanted, `${channels} channels, ways ${ways}, ${pieces} parts`);
  }
});

test('what a canvas writes is read as what it drew', t => {
  const c = createCanvas(64, 36), x = c.getContext('2d');
  const wash = x.createLinearGradient(0, 0, 64, 36); wash.addColorStop(0, '#e2733a'); wash.addColorStop(1, '#1b2330');
  x.fillStyle = wash; x.fillRect(0, 0, 64, 36); x.fillStyle = '#7fe0ff'; x.beginPath(); x.arc(30, 18, 9, 0, 7); x.fill();
  assert.deepEqual([...readPicture(file(t, c.toBuffer('image/png'))).data], [...x.getImageData(0, 0, 64, 36).data]);
});

test('a file that is not a whole plain picture is refused, with why and what to do, and never shown', t => {
  const good = written({width: 40, height: 30, channels: 3, ways: [4]}), damaged = Buffer.from(good), sums = typeof zlib.crc32 === 'function';
  damaged[good.length >> 1] ^= 0x40;
  const cut = file(t, good); truncateSync(cut, good.length - 20);
  for (const [f, why] of [[cut, /cut short/], [file(t, damaged), sums ? /damaged/ : /cannot be shown/], [file(t, Buffer.from('not a picture')), /not a PNG/], [path.join(tempDir('png', t), 'gone.png'), /not there any more/],
    [file(t, Buffer.concat([START, part('IEND', Buffer.alloc(0))])), /holds no picture/], [file(t, written({width: 4, height: 4, channels: 3, ways: [0], rows: 3})), /every row/], [file(t, written({width: 4, height: 4, channels: 3, ways: [0], rows: 9})), /damaged|every row/],
    [file(t, written({width: 4, height: 4, channels: 3, ways: [0], laced: 1})), /interlaced/], [file(t, written({width: 4, height: 4, channels: 3, ways: [0], depth: 16})), /8-bit/], [file(t, written({width: 4, height: 4, channels: 1, ways: [0], colour: 3})), /8-bit RGB or RGBA/]]) {
    assert.throws(() => readPicture(f), e => why.test(e.message) && /remove it and run it again/.test(e.message) && e.message.includes(f), String(why));
  }
  assert.equal(readFileSync(file(t, good)).length, good.length);
});

test('the size of a picture is given only when the whole of it can be shown, though its parts\' sums are right', () => {
  const said = bytes => { try { return sizeIn(bytes, why => { throw new Error(why); }, 100); } catch (e) { return e.message; } }, one = {width: 4, height: 3, channels: 3, ways: [0]};
  const made = (head, rows) => Buffer.concat([START, part('IHDR', head), part('IDAT', rows), part('IEND', Buffer.alloc(0))]), head = (w, h) => { const b = Buffer.alloc(13); b.writeUInt32BE(w, 0); b.writeUInt32BE(h, 4); b.set([8, 2], 8); return b; };
  assert.deepEqual(said(written(one)), {width: 4, height: 3});
  assert.equal(said(made(head(4, 3), Buffer.from('no rows at all'))), 'it is damaged'); assert.equal(said(made(head(4, 3), zlib.deflateSync(Buffer.alloc(20)))), 'it does not hold every row');
  assert.equal(said(made(head(4, 3), zlib.deflateSync(Buffer.alloc(39, 9)))), 'it is damaged', 'a row written in no way there is');
  for (const [w, h] of [[0, 3], [4, 0]]) assert.equal(said(made(head(w, h), zlib.deflateSync(Buffer.alloc(0)))), 'it holds no picture');
  assert.equal(said(made(head(4, 3).subarray(0, 6), zlib.deflateSync(Buffer.alloc(39)))), 'it holds no picture', 'a head cut short');
  assert.equal(said(written({...one, width: 101})), 'it is 101 × 3, and 100 pixels a side is the most');
});
