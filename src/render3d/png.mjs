/**
 * A picture read from a PNG, at once: its pixels, or a refusal that says what is wrong with it. A drawn frame from its file,
 * or a picture a scene shows (pictures.mjs) from its bytes.
 *
 * WHY our own reader: a film's frame is painted in one call, and a canvas decodes a picture later, in its own time: what is
 * drawn at once is blank. And a file is checked as it is read (its parts' own check sums), so one that was damaged on the
 * disk is refused here and never shown.
 */
import {readFileSync} from 'node:fs';
import zlib from 'node:zlib';

// Node 22.2 and newer have it; before that the pixels' own sum (inside the packed data) is the only one checked
const {crc32 = null} = zlib;
const START = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), CHANNELS = {2: 3, 6: 4};

/** The file's parts: [{type, data}], each checked against its own sum. */
function* partsOf(bytes, refuse) {
  for (let at = START.length; at < bytes.length;) {
    if (at + 12 > bytes.length) refuse('it is cut short');
    const size = bytes.readUInt32BE(at), end = at + 8 + size;
    if (end + 4 > bytes.length) refuse('it is cut short');
    if (crc32 && crc32(bytes.subarray(at + 4, end)) !== bytes.readUInt32BE(end)) refuse('it is damaged');
    yield {type: bytes.toString('latin1', at + 4, at + 8), data: bytes.subarray(at + 8, end)};
    at = end + 4;
  }
}

/** Each row put back from how it differs from the pixel to its left and the row above it (the five ways a PNG has). */
function unfiltered(raw, {width, height, channels}) {
  const across = width * channels, out = new Uint8ClampedArray(width * height * 4);
  let above = new Uint8Array(across), row = new Uint8Array(across), from = 0, to = 0;
  for (let y = 0; y < height; y++) {
    const way = raw[from++];
    for (let i = 0; i < across; i++) {
      const left = i >= channels ? row[i - channels] : 0, up = above[i];
      let v = raw[from++];
      if (way === 1) v += left;
      else if (way === 2) v += up;
      else if (way === 3) v += (left + up) >> 1;
      else if (way === 4) {
        const corner = i >= channels ? above[i - channels] : 0, p = left + up - corner, a = Math.abs(p - left), b = Math.abs(p - up), c = Math.abs(p - corner);
        v += a <= b && a <= c ? left : b <= c ? up : corner;
      }
      row[i] = v;
    }
    for (let i = 0; i < across; i += channels, to += 4) { out[to] = row[i]; out[to + 1] = row[i + 1]; out[to + 2] = row[i + 2]; out[to + 3] = channels === 4 ? row[i + 3] : 255; }
    [above, row] = [row, above];
  }
  return out;
}

/** A PNG's own size and its packed rows, every part of it looked at: {width, height, channels, packed}. */
function openedPng(given, refuse) {
  const bytes = Buffer.isBuffer(given) ? given : Buffer.from(given.buffer, given.byteOffset, given.byteLength), packed = [];
  let head = null;
  if (!bytes.subarray(0, START.length).equals(START)) refuse('it is not a PNG');
  for (const {type, data} of partsOf(bytes, refuse)) {
    if (type === 'IHDR' && data.length === 13) head = {width: data.readUInt32BE(0), height: data.readUInt32BE(4), depth: data[8], colour: data[9], laced: data[12]};
    if (type === 'IDAT') packed.push(data);
  }
  if (!(head?.width && head.height) || !packed.length) refuse('it holds no picture');
  const channels = CHANNELS[head.colour];
  if (!channels || head.depth !== 8 || head.laced) refuse('it is not 8-bit RGB or RGBA, or it is interlaced');
  return {width: head.width, height: head.height, channels, packed};
}

/** Its rows unpacked, as they were filtered: every one there, and their own sum right. */
function rowsOf({width, height, channels, packed}, refuse) {
  const across = width * channels + 1;
  let raw;
  try { raw = zlib.inflateSync(Buffer.concat(packed), {maxOutputLength: across * height + 1}); } catch { refuse('it is damaged'); }
  if (raw.length !== across * height) refuse('it does not hold every row');
  for (let at = 0; at < raw.length; at += across) if (raw[at] > 4) refuse('it is damaged');
  return raw;
}

/**
 * How large the picture in a PNG's bytes is, {width, height}; `refuse` is told what is wrong with it, and throws. No wider
 * or higher than `most`. WHY it is unpacked for that: its size stands at its start, and what is damaged further on would be
 * found while a scene is drawn, or drawn by a program that says nothing of it.
 */
export function sizeIn(bytes, refuse, most = Infinity) {
  const opened = openedPng(bytes, refuse), {width, height} = opened;
  if (width > most || height > most) refuse(`it is ${width} × ${height}, and ${most} pixels a side is the most`);
  rowsOf(opened, refuse);
  return {width, height};
}

/** The picture in a PNG's bytes: {width, height, data}, `data` four bytes a pixel (red, green, blue, alpha). */
export function pictureIn(bytes, refuse) {
  const opened = openedPng(bytes, refuse);
  return {width: opened.width, height: opened.height, data: unfiltered(rowsOf(opened, refuse), opened)};
}

/** A drawn frame's file read as a picture. */
export function readPicture(file) {
  const refuse = why => { throw new Error(`the picture ${file} cannot be shown: ${why} — remove it and run it again to draw it anew`); };
  let bytes;
  try { bytes = readFileSync(file); } catch (e) { refuse(e?.code === 'ENOENT' ? 'it is not there any more' : `it cannot be read (${e?.message ?? e})`); }
  return pictureIn(bytes, refuse);
}
