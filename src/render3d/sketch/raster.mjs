/**
 * Faces onto a frame, each pixel showing what is nearest there.
 *
 * WHY by the pixel and not the furthest face first: which of two faces is behind the other can differ from place to place
 * (a lid over what it covers), and a hole shows what is behind it, wherever that was in the list.
 *
 * WHY a few rows at a time: what is kept for every dot is then no more for a large frame than for a small one, and stays
 * where the processor has it at hand.
 */
import {createRequire} from 'node:module';
import {faceOn} from './faces.mjs';

const {createCanvas} = createRequire(import.meta.url)('@napi-rs/canvas');
/** How many dots a pixel is worked out from, each way (edges are smooth), and how many rows of dots are painted at a time. */
const FINE = 2, BAND = 64;
const FONTS = {plain: 'Helvetica, Arial, sans-serif', mono: 'Menlo, Consolas, monospace'}, LEAST_EM = 8, MOST_EM = 512, WIDEST = 8192, TALL = 1.5;
/** What is painted flat on a face stands this share of its distance before it. */
const BEFORE = 1 + 1e-4;
/** The most pictures and words held ready from one frame to the next, in dots. */
const HELD = 64e6;

const parts = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
/** A colour as one number: a dot is one write, not three. */
const packed = ([r, g, b]) => Math.round(r) | Math.round(g) << 8 | Math.round(b) << 16;
/** A face's colour, [red, green, blue]: the paint as lit, and toward its own brightest as it glows. `lift` is how far a glow whitens it. */
export function colourOf(paint, light, glow, lift = 0.35) { const g = Math.min(1, glow); return parts(paint.colour).map(v => Math.min(255, v * light * (1 - g) + (v + (255 - v) * lift) * g)); }

/** What a painter keeps from one frame to the next: the sides of the solids, its dots, its page (index.mjs), and pictures and words ready to be put on a face. */
export const sketchbook = () => ({sides: new Map(), dots: null, page: null, ready: new Map(), held: 0});

function dotsFor(book, W) {
  if (book.dots?.near.length !== W * BAND) book.dots = {near: new Float32Array(W * BAND), rgb: new Uint32Array(W * BAND)};
  return book.dots;
}

/** A picture halved `times` over, or as often as it can be. WHY: a large one shown small would sparkle. */
function halved(picture, times) {
  let {width: w, height: h, data} = picture;
  for (let n = 0; n < times && w > 1 && h > 1 && Math.max(w, h) > 4; n++) {
    const W = w >> 1, H = h >> 1, half = new Uint8ClampedArray(W * H * 4);
    for (let y = 0, to = 0; y < H; y++) for (let x = 0; x < W; x++, to += 4) {
      const i = (2 * y * w + 2 * x) * 4, j = i + w * 4, a = data[i + 3], b = data[i + 7], c = data[j + 3], d = data[j + 7], sum = a + b + c + d;
      // each by how much of it there is: what is clear has no colour to give
      if (sum) for (let k = 0; k < 3; k++) half[to + k] = (data[i + k] * a + data[i + 4 + k] * b + data[j + k] * c + data[j + 4 + k] * d) / sum;
      half[to + 3] = sum / 4;
    }
    [w, h, data] = [W, H, half];
  }
  return {width: w, height: h, data};
}

/** Something made once and held while it is used: the oldest go when there is too much. */
function readied(book, key, make) {
  let one = book.ready.get(key);
  if (one) book.ready.delete(key); else { one = make(); book.held += one.width * one.height; }
  book.ready.set(key, one);
  for (const [k, old] of book.ready) { if (book.held <= HELD || k === key) break; book.ready.delete(k); book.held -= old.width * old.height; }
  return one;
}

/** Words as a picture of their own, as large as they are seen: {width, height, data}, and its box in the type's size. */
function wordsOf(book, face) {
  const tall = Math.hypot(...face.down) * FINE, em = Math.max(LEAST_EM, Math.min(MOST_EM, 2 ** Math.ceil(Math.log2(Math.max(1, tall)))));
  return readied(book, `${face.font} ${em} ${face.text}`, () => {
    const ask = createCanvas(1, 1).getContext('2d'); ask.font = fontOf(face, 100);
    const wide = Math.max(0.01, ask.measureText(face.text).width / 100) + 0.2, size = Math.min(em, WIDEST / wide), width = Math.ceil(wide * size), height = Math.ceil(TALL * size), canvas = createCanvas(width, height), ctx = canvas.getContext('2d');
    ctx.font = fontOf(face, size); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff'; ctx.fillText(face.text, width / 2, height / 2);
    return {width, height, data: ctx.getImageData(0, 0, width, height).data, wide: width / size, tall: height / size};
  });
}
export const fontOf = ({font}, size) => `${size}px ${FONTS[font]}`;

/** The picture on a sheet, at the size that has about a dot of its own for each dot of the frame. */
function pictureOn(book, face, pictures) {
  const picture = pictures[face.picture], [p, q] = [face.points[0], face.points[Math.floor(face.points.length / 2)]];
  const seen = Math.hypot(q[0] - p[0], q[1] - p[1]) * FINE, times = Math.max(0, Math.floor(Math.log2(Math.hypot(picture.width, picture.height) / Math.max(1, seen))));
  return readied(book, `picture ${times} ${face.picture}`, () => halved(picture.read(), times));
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * What is on a flat face, and where: {width, height, data, U, V, u, v}, or null for a sheet with a plain paint. A point p
 * of the camera's space is `U · p + u` across it and `V · p + v` down it, from 0 to 1.
 */
function shownOn(book, face, pictures) {
  const words = face.text !== undefined;
  if (!words && !face.picture) return null;
  const on = words ? wordsOf(book, face) : pictureOn(book, face, pictures), [wide, tall] = words ? [on.wide, on.tall] : face.size;
  const x0 = !words || face.align === 'middle' ? -wide / 2 : face.align === 'right' ? 0.1 - wide : -0.1;
  const {origin, right, up} = face.flat, rr = dot(right, right), uu = dot(up, up), ru = dot(right, up), det = rr * uu - ru * ru;
  if (!(det > 0)) return null;
  const U = right.map((r, i) => (r * uu - up[i] * ru) / det / wide), V = right.map((r, i) => (r * ru - up[i] * rr) / det / tall);
  return {width: on.width, height: on.height, data: on.data, U, V, u: -dot(origin, U) - x0 / wide, v: 0.5 - dot(origin, V), box: [x0, tall, wide]};
}

/** Runs over a face's rows of dots in a band that starts at row `top`: `each(i, x, end, X, Y)`, `i` its first dot, X and Y where that is in pixels. */
function rows({points, high, low}, W, top, each) {
  for (let y = Math.max(top, high), last = Math.min(top + BAND - 1, low); y <= last; y++) {
    const Y = (y + 0.5) / FINE;
    let from = Infinity, to = -Infinity;
    for (let i = 0; i < points.length; i++) {
      const p = points[i], q = points[i + 1 === points.length ? 0 : i + 1];
      if ((p[1] <= Y) === (q[1] <= Y)) continue;
      const x = (p[0] + (Y - p[1]) * (q[0] - p[0]) / (q[1] - p[1])) * FINE;
      if (x < from) from = x;
      if (x > to) to = x;
    }
    const x = Math.max(0, Math.ceil(from - 0.5)), end = Math.min(W - 1, Math.ceil(to - 0.5) - 1);
    if (x <= end) each((y - top) * W + x, end - x + 1, (x + 0.5) / FINE, Y);
  }
}

/** A colour laid on what is `under` it, as much of it as `a` says. */
function mixed(under, r, g, b, a) {
  const R = under & 255, G = under >>> 8 & 255, B = under >>> 16;
  return (R + (r - R) * a + 0.5) | (G + (g - G) * a + 0.5) << 8 | (B + (b - B) * a + 0.5) << 16;
}

/** A face of one colour: what it covers is gone, or seen through it when it is not all there. */
function fill(face, {near, rgb}, W, top) {
  const {show, near: [a, b, c]} = face, whole = packed(colourOf(face.paint, face.light, face.glow)), step = a / FINE;
  if (show >= 1) { rows(face, W, top, (i, n, X, Y) => { for (let d = a * X + b * Y + c, end = i + n; i < end; i++, d += step) if (d > near[i]) { near[i] = d; rgb[i] = whole; } }); return; }
  // in 256ths, red and blue side by side in one number: a wide pane is laid on millions of dots
  const much = Math.round(show * 256), rest = 256 - much, rb = (whole & 0xff00ff) * much + 0x800080, g = (whole >>> 8 & 255) * much + 128, hides = show > 0.5;
  rows(face, W, top, (i, n, X, Y) => {
    for (let d = a * X + b * Y + c, end = i + n; i < end; i++, d += step) if (d > near[i]) {
      const under = rgb[i];
      rgb[i] = ((under & 0xff00ff) * rest + rb) >>> 8 & 0xff00ff | ((under >>> 8 & 255) * rest + g) & 0xff00;
      if (hides) near[i] = d;
    }
  });
}

/**
 * A face that has a hole in it, or something on it (`on`: a picture, or words). Gives how many dots of it are seen.
 *
 * A dot at (X, Y) is 1 / d away, and there the camera's space is ((X - cx) / k, (cy - Y) / k, 1) / d: so what is on the
 * face is found from two sums that grow evenly along a row.
 */
function lay(face, on, {near, rgb}, {k, cx, cy}, W, top) {
  const {hole, show, near: [a, b, c]} = face, words = face.text !== undefined, ahead = face.flat ? BEFORE : 1, g = Math.min(1, face.glow), lit = face.light * (1 - g) + g;
  const [red, green, blue] = colourOf(face.paint, face.light, face.glow, on && !words ? 0 : undefined), rim = hole?.wide > 0 ? colourOf(hole.paint, 1, hole.glow) : null;
  const {U, V, u: u0, v: v0, data, width, height} = on ?? {U: [0, 0, 0], V: [0, 0, 0], u: 0, v: 0}, [hx, hy, hz] = hole?.at ?? [0, 0, 0], open = hole ? hole.r ** 2 : 0, edge = rim ? (hole.r + hole.wide) ** 2 : 0;
  const step = a / FINE, across = U[0] / k / FINE, down = V[0] / k / FINE;
  let seen = 0;
  rows(face, W, top, (i, n, X, Y) => {
    const sx = (X - cx) / k, sy = (cy - Y) / k;
    let d = a * X + b * Y + c, p = U[0] * sx + U[1] * sy + U[2], q = V[0] * sx + V[1] * sy + V[2];
    for (let m = 0; m < n; m++, i++, d += step, p += across, q += down) {
      if (d * ahead <= near[i]) continue;
      const z = 1 / d;
      let r = red, gr = green, bl = blue, much = show;
      if (on) {
        // a dot can stand on the very edge, a hair outside it: nothing of the picture is there
        const u = p * z + u0, v = q * z + v0, j = u >= 0 && v >= 0 && u < 1 && v < 1 ? ((v * height | 0) * width + (u * width | 0)) * 4 : -1, there = j < 0 ? 0 : data[j + 3] / 255;
        if (words) { if (there === 0) continue; much *= there; }
        else if (there > 0) { r += (data[j] * lit - r) * there; gr += (data[j + 1] * lit - gr) * there; bl += (data[j + 2] * lit - bl) * there; }
      }
      if (hole) {
        const off = ((sx + m / FINE / k) * z - hx) ** 2 + (sy * z - hy) ** 2 + (z - hz) ** 2;
        if (off < open) continue;
        if (off < edge) [r, gr, bl] = rim;
      }
      rgb[i] = much >= 1 ? (r + 0.5) | (gr + 0.5) << 8 | (bl + 0.5) << 16 : mixed(rgb[i], r, gr, bl, much); seen++;
      if (much > 0.5) near[i] = d * ahead;
    }
  });
  return seen;
}

/** What paints a face in a band: words have the face their own size gives them. Null when nothing of it is on the frame. */
function painterOf(book, f, pictures, lens, H) {
  const on = f.flat ? shownOn(book, f, pictures) : null;
  let face = f;
  if (f.text !== undefined) {
    if (!on) return null;
    const {origin, right, up} = f.flat, [x0, tall, wide] = on.box, corner = (x, y) => origin.map((v, i) => v + right[i] * x + up[i] * y);
    const own = faceOn(lens, [corner(x0, -tall / 2), corner(x0 + wide, -tall / 2), corner(x0 + wide, tall / 2), corner(x0, tall / 2)]);
    if (!own) return null;
    face = {...f, ...own};
  }
  let high = Infinity, low = -Infinity;
  for (const [, y] of face.points) { high = Math.min(high, y); low = Math.max(low, y); }
  face = {...face, high: Math.max(0, Math.ceil(high * FINE - 0.5)), low: Math.min(H - 1, Math.ceil(low * FINE - 0.5) - 1)};
  if (face.high > face.low) return null;
  return {face: f, high: face.high, low: face.low, seen: 0, paint: on || face.hole || face.flat ? (dots, W, top) => lay(face, on, dots, lens, W, top) : (dots, W, top) => (fill(face, dots, W, top), 0)};
}

/** When a face goes on: first those that hide what is behind them, then words, then what is seen through, and of that the furthest first. */
const turnOf = f => (f.show < 1 ? 2 : f.text === undefined ? 0 : 1);

/** The faces painted into `out`, the frame's own pixels, four bytes each. Gives the words of which something is seen. */
export function rasterOf(faces, {sky, pictures = {}}, lens, [w, h], book, out) {
  const W = w * FINE, H = h * FINE, dots = dotsFor(book, W), {near, rgb} = dots, blank = packed(parts(sky));
  const order = [...faces].sort((a, b) => turnOf(a) - turnOf(b) || (turnOf(a) === 2 ? b.far - a.far : 0)), painters = order.map(f => painterOf(book, f, pictures, lens, H)).filter(Boolean);
  for (let top = 0; top < H; top += BAND) {
    near.fill(0); rgb.fill(blank);
    for (const p of painters) if (p.high < top + BAND && p.low >= top) p.seen += p.paint(dots, W, top);
    // a pixel is its four dots' middle: red and blue are added side by side in one number, green in another
    for (let y = 0, last = Math.min(BAND, H - top) / FINE, to = top / FINE * w * 4; y < last; y++) for (let i = y * FINE * W, end = i + W; i < end; i += FINE, to += 4) {
      const p = rgb[i], q = rgb[i + 1], r = rgb[i + W], s = rgb[i + W + 1], rb = (p & 0xff00ff) + (q & 0xff00ff) + (r & 0xff00ff) + (s & 0xff00ff) + 0x20002;
      out[to] = rb >>> 2 & 255; out[to + 1] = ((p >>> 8 & 255) + (q >>> 8 & 255) + (r >>> 8 & 255) + (s >>> 8 & 255) + 2) >>> 2; out[to + 2] = rb >>> 18 & 255; out[to + 3] = 255;
    }
  }
  return painters.filter(p => p.face.text !== undefined && p.seen).map(p => p.face);
}
