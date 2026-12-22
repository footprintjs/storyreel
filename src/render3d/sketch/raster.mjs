/**
 * Faces onto a frame, each pixel showing what is nearest there.
 *
 * WHY by the pixel and not the furthest face first: which of two faces is behind the other can differ from place to place
 * (a lid over what it covers), and a hole shows what is behind it, wherever that was in the list.
 */
import {createRequire} from 'node:module';
import {faceOn} from './faces.mjs';

const {createCanvas} = createRequire(import.meta.url)('@napi-rs/canvas');
/** How many dots a pixel is worked out from, each way: edges are smooth. */
const FINE = 2;
const FONTS = {plain: 'Helvetica, Arial, sans-serif', mono: 'Menlo, Consolas, monospace'}, LEAST_EM = 8, MOST_EM = 512, WIDEST = 8192, TALL = 1.5;
/** What is painted flat on a face stands this share of its distance before it. */
const BEFORE = 1 + 1e-4;
/** The most pictures and words held ready, in dots. */
const HELD = 64e6;

const parts = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
/** A face's colour, [red, green, blue]: the paint as lit, and toward its own brightest as it glows. `lift` is how far a glow whitens it. */
export function colourOf(paint, light, glow, lift = 0.35) { const g = Math.min(1, glow); return parts(paint.colour).map(v => Math.min(255, v * light * (1 - g) + (v + (255 - v) * lift) * g)); }

/** What a painter keeps from one frame to the next: the sides of the solids, its dots, and pictures and words ready to be put on a face. */
export const sketchbook = () => ({sides: new Map(), dots: null, ready: new Map(), held: 0});

function dotsFor(book, w, h) {
  const n = w * h * FINE * FINE;
  if (book.dots?.near.length !== n) book.dots = {near: new Float32Array(n), rgb: new Float32Array(n * 3)};
  return book.dots;
}

/** A picture and its halves, each half as large again: [{width, height, data}]. WHY: a large one shown small would sparkle. */
function halvesOf(picture) {
  const out = [picture];
  while (out.at(-1).width > 1 && out.at(-1).height > 1 && Math.max(out.at(-1).width, out.at(-1).height) > 4) {
    const {width: w, height: h, data} = out.at(-1), W = w >> 1, H = h >> 1, half = new Uint8ClampedArray(W * H * 4);
    for (let y = 0, to = 0; y < H; y++) for (let x = 0; x < W; x++, to += 4) {
      const at = [(2 * y * w + 2 * x) * 4, (2 * y * w + 2 * x + 1) * 4, ((2 * y + 1) * w + 2 * x) * 4, ((2 * y + 1) * w + 2 * x + 1) * 4], a = at.map(i => data[i + 3]), sum = a[0] + a[1] + a[2] + a[3];
      for (let c = 0; c < 3; c++) half[to + c] = sum ? at.reduce((n, i, j) => n + data[i + c] * a[j], 0) / sum : 0;
      half[to + 3] = sum / 4;
    }
    out.push({width: W, height: H, data: half});
  }
  return out;
}

/** Something made once and held while it is used: the oldest go when there is too much. */
function readied(book, key, make) {
  let one = book.ready.get(key);
  if (one) book.ready.delete(key); else { one = make(); one.dots = one.levels.reduce((n, l) => n + l.width * l.height, 0); book.held += one.dots; }
  book.ready.set(key, one);
  for (const [k, old] of book.ready) { if (book.held <= HELD || k === key) break; book.ready.delete(k); book.held -= old.dots; }
  return one;
}

/** Words as a picture of their own, as large as they are seen: its box in the type's size, {x0, x1, y}. */
function wordsOf(book, face) {
  const tall = Math.hypot(...face.down) * FINE, em = Math.max(LEAST_EM, Math.min(MOST_EM, 2 ** Math.ceil(Math.log2(Math.max(1, tall)))));
  return readied(book, `${face.font} ${em} ${face.text}`, () => {
    const ask = createCanvas(1, 1).getContext('2d'); ask.font = `100px ${FONTS[face.font]}`;
    const wide = Math.max(0.01, ask.measureText(face.text).width / 100) + 0.2, size = Math.min(em, WIDEST / wide), width = Math.ceil(wide * size), height = Math.ceil(TALL * size), canvas = createCanvas(width, height), ctx = canvas.getContext('2d');
    ctx.font = `${size}px ${FONTS[face.font]}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff'; ctx.fillText(face.text, width / 2, height / 2);
    return {levels: [{width, height, data: ctx.getImageData(0, 0, width, height).data}], wide: width / size, tall: height / size};
  });
}

/** What is on a flat face: {levels, x0, y0, wide, tall} in the face's own units, `y0` its top; null for a sheet with a plain paint. */
function shownOn(book, face, pictures) {
  if (face.text !== undefined) { const {levels, wide, tall} = wordsOf(book, face); return {levels, wide, tall, x0: face.align === 'middle' ? -wide / 2 : face.align === 'right' ? 0.1 - wide : -0.1, y0: tall / 2}; }
  if (!face.picture) return null;
  const [wide, tall] = face.size, picture = pictures[face.picture], {levels} = readied(book, face.picture, () => ({levels: halvesOf(picture.read())}));
  return {levels, wide, tall, x0: -wide / 2, y0: tall / 2};
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Runs over the dots of a face: `each(i, x, y, near)` for every one of them. */
function over({points, near: [a, b, c]}, W, H, each) {
  let top = Infinity, low = -Infinity;
  for (const p of points) { top = Math.min(top, p[1] * FINE); low = Math.max(low, p[1] * FINE); }
  for (let y = Math.max(0, Math.ceil(top - 0.5)), last = Math.min(H - 1, Math.ceil(low - 0.5) - 1); y <= last; y++) {
    const Y = (y + 0.5) / FINE;
    let from = Infinity, to = -Infinity;
    for (let i = 0; i < points.length; i++) {
      const p = points[i], q = points[i + 1 === points.length ? 0 : i + 1];
      if ((p[1] <= Y) === (q[1] <= Y)) continue;
      const x = (p[0] + (Y - p[1]) * (q[0] - p[0]) / (q[1] - p[1])) * FINE;
      from = Math.min(from, x); to = Math.max(to, x);
    }
    const row = y * W, base = b * Y + c;
    for (let x = Math.max(0, Math.ceil(from - 0.5)), end = Math.min(W - 1, Math.ceil(to - 0.5) - 1); x <= end; x++) { const X = (x + 0.5) / FINE; each(row + x, X, Y, a * X + base); }
  }
}

/** A face of one colour with nothing seen through it. */
function fill(face, {near, rgb}, W, H) {
  const [r, g, b] = colourOf(face.paint, face.light, face.glow);
  over(face, W, H, (i, _x, _y, d) => { if (d > near[i]) { near[i] = d; rgb[i * 3] = r; rgb[i * 3 + 1] = g; rgb[i * 3 + 2] = b; } });
}

/** A face that is seen through somewhere: one that is not all there, that has a hole, or that shows a picture or words. */
function lay(face, on, {near, rgb}, {k, cx, cy}, W, H) {
  const plain = colourOf(face.paint, face.light, face.glow, on && face.text === undefined ? 0 : undefined), {hole, show} = face, rim = hole?.wide > 0 ? colourOf(hole.paint, 1, hole.glow) : null, ahead = face.flat ? BEFORE : 1;
  let at = null;
  if (on) {
    const {origin, right, up} = face.flat, rr = dot(right, right), uu = dot(up, up), ru = dot(right, up), det = rr * uu - ru * ru, [p, q] = [face.points[0], face.points[Math.floor(face.points.length / 2)]];
    // the half that has about a dot of its own for each dot of the frame
    const seen = Math.hypot(q[0] - p[0], q[1] - p[1]) * FINE, own = Math.hypot(on.levels[0].width, on.levels[0].height), {width, height, data} = on.levels[Math.max(0, Math.min(on.levels.length - 1, Math.floor(Math.log2(own / Math.max(1, seen)))))];
    if (det > 0) at = (x, y, z) => {
      const d = [x - origin[0], y - origin[1], z - origin[2]], a = dot(d, right), b = dot(d, up), u = ((a * uu - b * ru) / det - on.x0) / on.wide, v = (on.y0 - (b * rr - a * ru) / det) / on.tall;
      return u < 0 || v < 0 || u >= 1 || v >= 1 ? -1 : (Math.floor(v * height) * width + Math.floor(u * width)) * 4;
    };
    if (at) at.data = data;
  }
  const g = Math.min(1, face.glow), lit = face.light * (1 - g) + g;
  over(face, W, H, (i, X, Y, d) => {
    if (d * ahead <= near[i]) return;
    const z = 1 / d, x = (X - cx) / k * z, y = (cy - Y) / k * z;
    let [r, gr, b] = plain, a = show;
    if (at) {
      const n = at(x, y, z), clear = n < 0 ? 0 : at.data[n + 3] / 255;
      if (face.text !== undefined) a *= clear;
      else { r += (at.data[n] * lit - r) * clear; gr += (at.data[n + 1] * lit - gr) * clear; b += (at.data[n + 2] * lit - b) * clear; }
    }
    if (hole) {
      const off = Math.hypot(x - hole.at[0], y - hole.at[1], z - hole.at[2]);
      if (off < hole.r) return;
      if (rim && off < hole.r + hole.wide) [r, gr, b] = rim;
    }
    if (a <= 0) return;
    const j = i * 3;
    rgb[j] += (r - rgb[j]) * a; rgb[j + 1] += (gr - rgb[j + 1]) * a; rgb[j + 2] += (b - rgb[j + 2]) * a;
    if (a > 0.5) near[i] = d * ahead;
  });
}

/** The faces painted, as the frame's own pixels: four bytes each. */
export function rasterOf(faces, {sky, pictures = {}}, lens, [w, h], book) {
  const W = w * FINE, H = h * FINE, dots = dotsFor(book, w, h), {near, rgb} = dots, [r, g, b] = parts(sky), through = [];
  near.fill(0);
  for (let i = 0; i < rgb.length; i += 3) { rgb[i] = r; rgb[i + 1] = g; rgb[i + 2] = b; }
  for (const f of faces) if (f.show >= 1 && !f.hole && !f.flat) fill(f, dots, W, H); else through.push(f);
  for (const f of through.sort((a, b) => b.far - a.far)) {
    const on = f.flat ? shownOn(book, f, pictures) : null;
    if (f.points) { lay(f, on, dots, lens, W, H); continue; }
    // words have the face their own size gives them
    const {origin, right, up} = f.flat, corner = (x, y) => origin.map((v, i) => v + right[i] * x + up[i] * y), face = faceOn(lens, [corner(on.x0, on.y0 - on.tall), corner(on.x0 + on.wide, on.y0 - on.tall), corner(on.x0 + on.wide, on.y0), corner(on.x0, on.y0)]);
    if (face) lay({...f, ...face}, on, dots, lens, W, H);
  }
  const out = new Uint8ClampedArray(w * h * 4), share = 1 / (FINE * FINE);
  for (let y = 0, to = 0; y < h; y++) for (let x = 0; x < w; x++, to += 4) {
    for (let c = 0; c < 3; c++) { let sum = 0; for (let v = 0; v < FINE; v++) for (let u = 0; u < FINE; u++) sum += rgb[((y * FINE + v) * W + x * FINE + u) * 3 + c]; out[to + c] = sum * share; }
    out[to + 3] = 255;
  }
  return out;
}
