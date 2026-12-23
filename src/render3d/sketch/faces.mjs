/**
 * A scene as flat faces, as the camera sees them: what the sketch renderer paints (raster.mjs). Each solid becomes its
 * sides, each side seen from outside is put where it lands on the frame, with how near it is at every point of it.
 */
import {BENDS, bentSides} from './bends.mjs';

const NEAR = 1e-2, SIDES = 12, STEPS = 6, CORNER = 4;
/** A block as round as this share of its least side is drawn round where it is this many pixels across. WHY not always: a scene has thousands of them, and a small one looks the same. Then where between the flat and the edge a rounding is bent once more: half way round it. */
const ROUND = 0.3, ROUND_FROM = 40, HALF_WAY = Math.tan(Math.PI / 8);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** A point through twelve numbers: where x, y and z go, then where zero is. */
const through = (m, [x, y, z]) => [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]];
/** One place inside another: `b`'s numbers seen through `a`. */
const inside = (a, b) => [...[0, 3, 6].flatMap(i => [a[0] * b[i] + a[3] * b[i + 1] + a[6] * b[i + 2], a[1] * b[i] + a[4] * b[i + 1] + a[7] * b[i + 2], a[2] * b[i] + a[5] * b[i + 1] + a[8] * b[i + 2]]), ...through(a, b.slice(9))];

/** The camera as the frame sees it: a point's side, height and depth, and where that lands in pixels (the shot door's own rule). */
export function lensOf({camera, eye, near = NEAR}, [w, h]) {
  const forward = unit(sub(camera.target, eye)), right = unit(cross(forward, [0, 1, 0])), up = cross(right, forward), k = camera.focal * h;
  const cx = w / 2 + w * camera.shift[0], cy = h / 2 - h * camera.shift[1];
  return {eye, near, k, cx, cy, seen: p => { const d = sub(p, eye); return [dot(d, right), dot(d, up), dot(d, forward)]; }, onto: ([x, y, z]) => [cx + k * x / z, cy - k * y / z]};
}

const CORNERS = [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]], BOX = [[0, 1, 2, 3], [5, 4, 7, 6], [1, 5, 6, 2], [4, 0, 3, 7], [3, 2, 6, 7], [4, 5, 1, 0]];
/** A sheet's outline, its corners rounded. */
function outlineOf({size: [w, h], round: r}) {
  return [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].flatMap(([sx, sy, from]) => (r > 0 ? Array.from({length: CORNER + 1}, (_, i) => (from + 90 * i / CORNER) * Math.PI / 180) : [null])
    .map(a => [sx * (w / 2 - r) + (a === null ? 0 : r * Math.cos(a)), sy * (h / 2 - r) + (a === null ? 0 : r * Math.sin(a)), 0]));
}
/** A block's sides with its edges round: a net over each of the six, its lines where the rounding is and none where it is flat, and what lies past the middle of a rounding pulled in to it. */
export function roundSidesOf({size, round}) {
  const half = size.map(v => v / 2), flat = half.map(v => Math.max(0, v - round)), out = [];
  const on = at => { const q = at.map((v, i) => Math.max(-flat[i], Math.min(flat[i], v))), d = sub(at, q), l = Math.hypot(...d); return l < 1e-12 ? at : q.map((v, i) => v + d[i] / l * round); };
  const lines = half.map((h, i) => { const up = [flat[i], flat[i] + (h - flat[i]) * HALF_WAY, h]; return [...up.map(v => -v).reverse(), ...(flat[i] > 0 ? up : up.slice(1))]; });
  for (const out3 of [0, 1, 2]) for (const way of [-1, 1]) {
    const [u, v] = [(out3 + 1) % 3, (out3 + 2) % 3], place = (a, b) => { const p = [0, 0, 0]; p[out3] = way * half[out3]; p[u] = a; p[v] = b; return on(p); };
    for (let i = 1; i < lines[u].length; i++) for (let j = 1; j < lines[v].length; j++) out.push([place(lines[u][i - 1], lines[v][j - 1]), place(lines[u][i], lines[v][j - 1]), place(lines[u][i], lines[v][j]), place(lines[u][i - 1], lines[v][j])]);
  }
  return out;
}

/** A solid's sides in its own space: lists of corners. A turned one is told in a few steps: it is a sketch. */
export function sidesOf(solid) {
  if (solid.kind === 'sheet') return [outlineOf(solid)];
  if (solid.kind === 'block') { const corners = CORNERS.map(c => c.map((v, i) => v * solid.size[i] / 2)); return BOX.map(f => f.map(i => corners[i])); }
  const line = solid.outline, step = Math.max(1, Math.ceil((line.length - 1) / STEPS)), kept = line.filter((_, i) => i % step === 0 || i === line.length - 1), n = Math.min(SIDES, solid.sides), out = [];
  const on = ([r, y], a) => [r * Math.sin(a), y, r * Math.cos(a)], turn = 2 * Math.PI / n;
  for (let i = 1; i < kept.length; i++) for (let k = 0; k < n; k++) out.push([on(kept[i - 1], k * turn), on(kept[i - 1], (k + 1) * turn), on(kept[i], (k + 1) * turn), on(kept[i], k * turn)]);
  return out;
}

/** What of a side is in front of the camera: cut where it crosses the plane `near` before the eye. */
function before(points, near) {
  if (points.every(p => p[2] >= near)) return points;
  return points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length], here = p[2] >= near ? [p] : [];
    if ((p[2] >= near) === (q[2] >= near)) return here;
    const u = (near - p[2]) / (q[2] - p[2]);
    return [...here, p.map((v, j) => v + (q[j] - v) * u)];
  });
}

/**
 * A flat side, its corners as the camera sees them, on the frame: {points, near, far}, or null when nothing of it is there.
 * `near` is [a, b, c]: at the pixel (x, y) it is 1 / (a x + b y + c) away. WHY so: that is exact for a flat side however it
 * leans, and the larger is the nearer.
 */
export function faceOn({near, k, cx, cy, onto}, seen) {
  const points = before(seen, near);
  if (points.length < 3) return null;
  const n = cross(sub(seen[2], seen[0]), sub(seen.at(-1), seen[1])), off = dot(n, seen[0]);
  if (Math.abs(off) < 1e-12 * Math.hypot(...n)) return null;   // seen exactly edge on
  return {points: points.map(onto), near: [n[0] / (k * off), -n[1] / (k * off), (n[2] + (n[1] * cy - n[0] * cx) / k) / off], far: Math.max(...points.map(p => p[2]))};
}

/**
 * One frame's faces: {paint, glow, show, light, points, near, far, hole} each, and for a sheet and for letters `flat`, the
 * space they lie in as the camera sees it: {origin, right, up}. A sheet has its `size` and the `picture` it shows, letters
 * {text, align, font, at, across, down}, the last three on the frame. A `hole` is the ball of nothing in what a side is of.
 */
export function facesOf(scene, frame, size, sides = new Map()) {
  const lens = lensOf(frame, size), out = [], sun = unit([-0.45, 0.8, 0.55]), lightOf = n => 0.42 + 0.58 * Math.max(0, dot(n, sun));
  for (const o of scene.objects) {
    const place = frame.at[o.name], paint = scene.paints[o.paint], show = (frame.shown[o.name] ?? 1) * paint.show, open = frame.holes?.[o.name];
    if (!place || show <= 0) continue;
    const hole = open ? {at: lens.seen(open.at), r: open.r, wide: open.wide, glow: open.glow, paint: scene.paints[o.hole.edge] ?? paint} : null, same = {paint, glow: frame.lit[o.name] ?? paint.glow, show, hole};
    if (BENDS.includes(o.solids[0].kind)) {
      bentSides(o.solids[0], place, paint, scene.paints, sides, (world, own) => {
        const way = cross(sub(world[2], world[0]), sub(world[3], world[1])), toEye = sub(lens.eye, world[0]), away = dot(way, toEye) <= 0;
        // a cloth has two sides; a skin is seen from outside, and through a hole in it from inside
        if (dot(way, way) < 1e-18 || (away && !hole && o.solids[0].kind === 'skin')) return;
        const face = faceOn(lens, world.map(lens.seen));
        if (face) out.push({...same, ...face, paint: own, glow: own === paint ? same.glow : own.glow, light: lightOf(unit(away ? way.map(v => -v) : way))});
      });
      continue;
    }
    for (const s of o.solids) {
      const m = inside(place, s.m), spread = (a, b) => { const [origin, x, y] = [[0, 0, 0], [a, 0, 0], [0, b, 0]].map(p => lens.seen(through(m, p))); return {origin, right: sub(x, origin), up: sub(y, origin), ends: [origin, x, y]}; };
      if (s.kind === 'letters') {
        const {ends, ...flat} = spread(s.size, s.size);
        if (ends.some(p => p[2] < lens.near)) continue;
        const [zero, x, y] = ends.map(lens.onto);
        out.push({...same, far: flat.origin[2], light: 1, flat, text: s.text, align: s.align, font: s.font, at: zero, across: [x[0] - zero[0], x[1] - zero[1]], down: [zero[0] - y[0], zero[1] - y[1]]});
        continue;
      }
      if (!sides.has(s)) sides.set(s, {plain: sidesOf(s), round: s.kind === 'block' && s.round >= Math.min(...s.size) * ROUND ? roundSidesOf(s) : null});
      const middle = through(m, s.kind === 'turned' ? [0, (s.outline[0][1] + s.outline.at(-1)[1]) / 2, 0] : [0, 0, 0]);
      const {plain, round} = sides.get(s), isBig = round && lens.k * Math.max(...s.size.map((v, i) => v * Math.hypot(...m.slice(i * 3, i * 3 + 3)))) > ROUND_FROM * lens.seen(middle)[2];
      for (const side of isBig ? round : plain) {
        const world = side.map(p => through(m, p)), way = cross(sub(world[2], world[0]), sub(world.at(-1), world[1]));
        if (dot(way, way) < 1e-18) continue;
        // which way is out: away from the solid's middle, whichever way its corners run; a sheet is seen from both sides
        const toEye = sub(lens.eye, world[0]), out3 = unit(dot(way, s.kind === 'sheet' ? toEye : sub(world[0], middle)) < 0 ? way.map(v => -v) : way);
        // the inside of a solid is seen through the hole in it, and only so
        if (dot(out3, toEye) <= 0 && !hole) continue;
        const face = faceOn(lens, world.map(lens.seen));
        if (!face) continue;
        const {ends: _, ...flat} = s.kind === 'sheet' ? spread(1, 1) : {};
        out.push({...same, ...face, light: lightOf(out3), ...(s.kind === 'sheet' ? {flat, size: s.size, picture: frame.pictured?.[o.name] ?? null} : {})});
      }
    }
  }
  return out;
}
