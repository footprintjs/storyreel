/**
 * A scene as flat faces on the frame: what the sketch renderer paints. Each solid becomes its sides, each side seen from
 * outside is put where the camera sees it, and the furthest are painted first.
 *
 * WHY by a face's furthest corner and not its middle: a floor or a wall reaches far behind what stands on it, so it is
 * painted before it, though its middle may be nearer.
 */
const NEAR = 1e-2, SIDES = 12, STEPS = 6;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** A point through twelve numbers: where x, y and z go, then where zero is. */
const through = (m, [x, y, z]) => [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]];
/** One place inside another: `b`'s numbers seen through `a`. */
const inside = (a, b) => [...[0, 3, 6].flatMap(i => [a[0] * b[i] + a[3] * b[i + 1] + a[6] * b[i + 2], a[1] * b[i] + a[4] * b[i + 1] + a[7] * b[i + 2], a[2] * b[i] + a[5] * b[i + 1] + a[8] * b[i + 2]]), ...through(a, b.slice(9))];

/** The camera as the frame sees it: a point's side, height and depth, and where that lands in pixels (the shot door's own rule). */
export function lensOf({camera, eye}, [w, h]) {
  const forward = unit(sub(camera.target, eye)), right = unit(cross(forward, [0, 1, 0])), up = cross(right, forward), k = camera.focal * h;
  const cx = w / 2 + w * camera.shift[0], cy = h / 2 - h * camera.shift[1];
  return {eye, seen: p => { const d = sub(p, eye); return [dot(d, right), dot(d, up), dot(d, forward)]; }, onto: ([x, y, z]) => [cx + k * x / z, cy - k * y / z]};
}

const CORNERS = [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]], BOX = [[0, 1, 2, 3], [5, 4, 7, 6], [1, 5, 6, 2], [4, 0, 3, 7], [3, 2, 6, 7], [4, 5, 1, 0]];
/** A solid's sides in its own space: lists of corners. A turned one is told in a few steps: it is a sketch. */
export function sidesOf(solid) {
  if (solid.kind === 'block') { const corners = CORNERS.map(c => c.map((v, i) => v * solid.size[i] / 2)); return BOX.map(f => f.map(i => corners[i])); }
  const line = solid.outline, step = Math.max(1, Math.ceil((line.length - 1) / STEPS)), kept = line.filter((_, i) => i % step === 0 || i === line.length - 1), n = Math.min(SIDES, solid.sides), out = [];
  const on = ([r, y], a) => [r * Math.sin(a), y, r * Math.cos(a)], turn = 2 * Math.PI / n;
  for (let i = 1; i < kept.length; i++) for (let k = 0; k < n; k++) out.push([on(kept[i - 1], k * turn), on(kept[i - 1], (k + 1) * turn), on(kept[i], (k + 1) * turn), on(kept[i], k * turn)]);
  return out;
}

/** What of a side is in front of the camera: cut where it crosses the plane just before the eye. */
function before(points) {
  if (points.every(p => p[2] >= NEAR)) return points;
  return points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length], here = p[2] >= NEAR ? [p] : [];
    if ((p[2] >= NEAR) === (q[2] >= NEAR)) return here;
    const u = (NEAR - p[2]) / (q[2] - p[2]);
    return [...here, p.map((v, j) => v + (q[j] - v) * u)];
  });
}

/** One frame's faces, furthest first: {far, paint, glow, show, light, points} or, for letters, {…, text, across, down, at}. */
export function facesOf(scene, frame, size, sides = new Map()) {
  const lens = lensOf(frame, size), out = [], sun = unit([-0.45, 0.8, 0.55]);
  for (const o of scene.objects) {
    const place = frame.at[o.name], paint = scene.paints[o.paint], show = (frame.shown[o.name] ?? 1) * paint.show;
    if (!place || show <= 0) continue;
    const same = {paint, glow: frame.lit[o.name] ?? paint.glow, show};
    for (const s of o.solids) {
      const m = inside(place, s.m);
      if (s.kind === 'letters') {
        const [at, right, up] = [[0, 0, 0], [s.size, 0, 0], [0, s.size, 0]].map(p => lens.seen(through(m, p)));
        if (at[2] < NEAR || right[2] < NEAR || up[2] < NEAR) continue;
        const zero = lens.onto(at), x = lens.onto(right), y = lens.onto(up);
        out.push({...same, far: at[2] - 1e-3, light: 1, text: s.text, align: s.align, font: s.font, at: zero, across: [x[0] - zero[0], x[1] - zero[1]], down: [zero[0] - y[0], zero[1] - y[1]]});
        continue;
      }
      if (!sides.has(s)) sides.set(s, sidesOf(s));
      const middle = through(m, s.kind === 'block' ? [0, 0, 0] : [0, (s.outline[0][1] + s.outline.at(-1)[1]) / 2, 0]);
      for (const side of sides.get(s)) {
        const world = side.map(p => through(m, p)), way = cross(sub(world[2], world[0]), sub(world[3], world[1]));
        if (dot(way, way) < 1e-18) continue;
        // which way is out: away from the solid's middle, whichever way its corners run
        const out3 = unit(dot(way, sub(world[0], middle)) < 0 ? way.map(v => -v) : way);
        if (dot(out3, sub(lens.eye, world[0])) <= 0) continue;
        const points = before(world.map(lens.seen));
        if (points.length < 3) continue;
        out.push({...same, far: Math.max(...points.map(p => p[2])), light: 0.42 + 0.58 * Math.max(0, dot(out3, sun)), points: points.map(lens.onto)});
      }
    }
  }
  return out.sort((a, b) => b.far - a.far);
}
