/**
 * A path as a list of commands with exact numbers — the recorder's copy of what a context or a Path2D is building, so a
 * mark's box comes from the very geometry the canvas fills, and its digest from numbers the canvas never rounded.
 *
 *   const log = new PathLog();
 *   log.moveTo(T, 10, 10); log.arc(T, 50, 50, 20, 0, Math.PI);   // each command's points taken through T (a DOMMatrix-like {a, b, c, d, e, f})
 *   log.into(p)      → the same commands written into a native path p (strokes, clips: Skia's own geometry)
 *   log.bounds()     → its tight box: end points and each curve's extremes, no native path made
 *   log.points()     → every point of the path, in order (for the digest)
 *
 * WHY its own list and not a shadow Path2D: Skia keeps a path's points as 32-bit floats (1234.56789 is kept as 1234.5679),
 * so a digest read back from it would change when a piece moves by a fraction of a pixel. Points are kept here as the
 * doubles the kit passed, taken through the transform in force when each command was given — what the canvas does —
 * and arcs and ellipses become cubic Béziers of at most 45° (the radial error is under 5 millionths of the radius: 0.005 px
 * on a 1,000 px circle), so one path is one kind of list whatever transform it was built under.
 */

/** The commands a log holds: M x y, L x y, Q cx cy x y, C c1x c1y c2x c2y x y, Z. */
const apply = (T, x, y) => [T.a * x + T.c * y + T.e, T.b * x + T.d * y + T.f];
const finite = (...v) => v.every(Number.isFinite);
const TAU = 2 * Math.PI;

export class PathLog {
  constructor() { this.cmds = []; this.cur = null; this.start = null; }
  /** A copy whose commands are this one's, each point taken through T (a Path2D drawn under a transform). */
  mapped(T) {
    const out = new PathLog();
    for (const [op, ...v] of this.cmds) {
      const pts = [];
      for (let i = 0; i < v.length; i += 2) pts.push(...apply(T, v[i], v[i + 1]));
      out.cmds.push([op, ...pts]);
    }
    out.cur = this.cur && apply(T, ...this.cur); out.start = this.start && apply(T, ...this.start);
    return out;
  }
  /** Another log's commands appended (a Path2D's addPath), each point through T. */
  append(other, T) { const m = other.mapped(T); this.cmds.push(...m.cmds); this.cur = m.cur; this.start = m.start; }
  reset() { this.cmds = []; this.cur = null; this.start = null; }
  get empty() { return this.cmds.length === 0; }
  moveTo(T, x, y) { if (!finite(x, y)) return; const p = apply(T, x, y); this.cmds.push(['M', ...p]); this.cur = p; this.start = p; }
  /** A line to a point, or (no current point) a move there — the canvas's own rule. */
  lineTo(T, x, y) { if (!finite(x, y)) return; if (!this.cur) { this.moveTo(T, x, y); return; } const p = apply(T, x, y); this.cmds.push(['L', ...p]); this.cur = p; }
  quadraticCurveTo(T, cx, cy, x, y) {
    if (!finite(cx, cy, x, y)) return;
    if (!this.cur) this.moveTo(T, cx, cy);
    const c = apply(T, cx, cy), p = apply(T, x, y); this.cmds.push(['Q', ...c, ...p]); this.cur = p;
  }
  bezierCurveTo(T, c1x, c1y, c2x, c2y, x, y) {
    if (!finite(c1x, c1y, c2x, c2y, x, y)) return;
    if (!this.cur) this.moveTo(T, c1x, c1y);
    const c1 = apply(T, c1x, c1y), c2 = apply(T, c2x, c2y), p = apply(T, x, y); this.cmds.push(['C', ...c1, ...c2, ...p]); this.cur = p;
  }
  closePath() { if (!this.cur) return; this.cmds.push(['Z']); this.cur = this.start; }
  rect(T, x, y, w, h) {
    if (!finite(x, y, w, h)) return;
    this.moveTo(T, x, y); this.lineTo(T, x + w, y); this.lineTo(T, x + w, y + h); this.lineTo(T, x, y + h); this.closePath();
    this.moveTo(T, x, y);
  }
  arc(T, x, y, r, a0, a1, ccw = false) { this.ellipse(T, x, y, r, r, 0, a0, a1, ccw); }
  /**
   * An ellipse's arc, by the canvas's rules: a line from the current point to its start (or a move there), a sweep of a
   * whole turn at most, clockwise unless ccw. Its points are cubic Béziers of at most 45° on the unit circle, mapped onto
   * the ellipse and then through T.
   */
  ellipse(T, x, y, rx, ry, rot, a0, a1, ccw = false) {
    if (!finite(x, y, rx, ry, rot, a0, a1) || rx < 0 || ry < 0) return;
    let sweep = a1 - a0;
    if (!ccw && sweep >= TAU) sweep = TAU;
    else if (ccw && -sweep >= TAU) sweep = -TAU;
    else {
      sweep %= TAU;
      if (!ccw && sweep < 0) sweep += TAU;
      if (ccw && sweep > 0) sweep -= TAU;
    }
    const cos = Math.cos(rot), sin = Math.sin(rot);
    const on = (ux, uy) => { const px = ux * rx, py = uy * ry; return [x + px * cos - py * sin, y + px * sin + py * cos]; };
    const first = on(Math.cos(a0), Math.sin(a0));
    if (this.cur) this.lineTo(T, ...first); else this.moveTo(T, ...first);
    const n = Math.max(1, Math.ceil(Math.abs(sweep) / (Math.PI / 4) - 1e-12)), step = sweep / n, k = 4 / 3 * Math.tan(step / 4);
    for (let i = 0; i < n; i++) {
      const t0 = a0 + i * step, t1 = t0 + step, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
      this.bezierCurveTo(T, ...on(c0 - k * s0, s0 + k * c0), ...on(c1 + k * s1, s1 - k * c1), ...on(c1, s1));
    }
  }
  /**
   * arcTo by the canvas's rules, worked in the coordinates the call is given in (the current point taken back through
   * T's inverse): a line to (x1, y1) when the corner is degenerate, else a line to the first tangent point and the arc.
   */
  arcTo(T, x1, y1, x2, y2, r) {
    if (!finite(x1, y1, x2, y2, r) || r < 0) return;
    if (!this.cur) { this.moveTo(T, x1, y1); return; }
    const inv = invert(T); if (!inv) return;
    const [x0, y0] = apply(inv, ...this.cur);
    const ax = x0 - x1, ay = y0 - y1, bx = x2 - x1, by = y2 - y1, la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    const cross = ax * by - ay * bx;
    if (la === 0 || lb === 0 || r === 0 || Math.abs(cross) < 1e-12 * la * lb) { this.lineTo(T, x1, y1); return; }
    const cosT = (ax * bx + ay * by) / (la * lb), half = Math.acos(Math.max(-1, Math.min(1, cosT))) / 2, d = r / Math.tan(half);
    const t1 = [x1 + ax / la * d, y1 + ay / la * d], t2 = [x1 + bx / lb * d, y1 + by / lb * d];
    // the centre lies along the corner's bisector, r / sin(half) from it
    const ux = ax / la + bx / lb, uy = ay / la + by / lb, lu = Math.hypot(ux, uy), h = r / Math.sin(half);
    const cx = x1 + ux / lu * h, cy = y1 + uy / lu * h;
    const s = Math.atan2(t1[1] - cy, t1[0] - cx), e = Math.atan2(t2[1] - cy, t2[0] - cx);
    this.ellipse(T, cx, cy, r, r, 0, s, e, cross > 0);
  }
  /** roundRect by the canvas's rules: radii a number, a {x, y}, or a list of one to four of them. */
  roundRect(T, x, y, w, h, radii = 0) {
    if (!finite(x, y, w, h)) return;
    const list = (Array.isArray(radii) ? radii : [radii]).map(r => (typeof r === 'number' ? {x: r, y: r} : {x: Number(r?.x ?? 0), y: Number(r?.y ?? 0)}));
    if (!list.length || list.length > 4 || !list.every(r => finite(r.x, r.y) && r.x >= 0 && r.y >= 0)) return;
    const [tl, tr, br, bl] = list.length === 1 ? [list[0], list[0], list[0], list[0]] : list.length === 2 ? [list[0], list[1], list[0], list[1]]
      : list.length === 3 ? [list[0], list[1], list[2], list[1]] : list;
    // a negative width or height flips the rectangle; radii scale down together when they do not fit (the spec's rule)
    const x0 = Math.min(x, x + w), y0 = Math.min(y, y + h), W = Math.abs(w), H = Math.abs(h);
    const f = Math.min(1, W / (tl.x + tr.x || 1), W / (bl.x + br.x || 1), H / (tl.y + bl.y || 1), H / (tr.y + br.y || 1));
    const [a, b, c, d] = [tl, tr, br, bl].map(r => ({x: r.x * f, y: r.y * f}));
    this.moveTo(T, x0 + a.x, y0);
    this.lineTo(T, x0 + W - b.x, y0); if (b.x || b.y) this.ellipse(T, x0 + W - b.x, y0 + b.y, b.x, b.y, 0, -Math.PI / 2, 0);
    this.lineTo(T, x0 + W, y0 + H - c.y); if (c.x || c.y) this.ellipse(T, x0 + W - c.x, y0 + H - c.y, c.x, c.y, 0, 0, Math.PI / 2);
    this.lineTo(T, x0 + d.x, y0 + H); if (d.x || d.y) this.ellipse(T, x0 + d.x, y0 + H - d.y, d.x, d.y, 0, Math.PI / 2, Math.PI);
    this.lineTo(T, x0, y0 + a.y); if (a.x || a.y) this.ellipse(T, x0 + a.x, y0 + a.y, a.x, a.y, 0, Math.PI, 1.5 * Math.PI);
    this.closePath(); this.moveTo(T, x, y);
  }
  /** The commands written into a native path `p` (a pooled one: pool.mjs), for Skia's geometry: strokes, clips. */
  into(p) { return writeCommands(this.cmds, p); }
  /** The tight box of every point the path passes through (a curve's true extremes, not its control points), or null. */
  bounds() { return commandBounds(this.cmds); }
  /** Every point, in order, with its command letter: [[op, x, y], …] (a curve's control points included). */
  points() {
    const out = [];
    for (const [op, ...v] of this.cmds) { if (op === 'Z') out.push(['Z']); for (let i = 0; i < v.length; i += 2) out.push([op, v[i], v[i + 1]]); }
    return out;
  }
}

/** The inverse of an affine transform {a, b, c, d, e, f}, or null when it has none (a scale of 0 draws nothing). */
export function invert(T) {
  const det = T.a * T.d - T.b * T.c;
  if (!Number.isFinite(det) || Math.abs(det) < 1e-12) return null;
  return {a: T.d / det, b: -T.b / det, c: -T.c / det, d: T.a / det, e: (T.c * T.f - T.d * T.e) / det, f: (T.b * T.e - T.a * T.f) / det};
}
/** Two affine transforms composed: first P, then Q (Q × P). */
export const compose = (Q, P) => ({a: Q.a * P.a + Q.c * P.b, b: Q.b * P.a + Q.d * P.b, c: Q.a * P.c + Q.c * P.d, d: Q.b * P.c + Q.d * P.d, e: Q.a * P.e + Q.c * P.f + Q.e, f: Q.b * P.e + Q.d * P.f + Q.f});
export const IDENTITY = Object.freeze({a: 1, b: 0, c: 0, d: 1, e: 0, f: 0});
/** A transform as plain numbers (a DOMMatrix read once). */
export const plain = M => ({a: M.a, b: M.b, c: M.c, d: M.d, e: M.e, f: M.f});
export {apply};

/** Commands [[op, …numbers]] written into a native path `p`; returns p. */
export function writeCommands(cmds, p) {
  for (const [op, ...v] of cmds) {
    if (op === 'M') p.moveTo(v[0], v[1]); else if (op === 'L') p.lineTo(v[0], v[1]); else if (op === 'Q') p.quadraticCurveTo(...v);
    else if (op === 'C') p.bezierCurveTo(...v); else p.closePath();
  }
  return p;
}

/**
 * The tight box of commands: every end point, and each curve's extremes where its derivative is 0 (one root for a
 * quadratic, up to two for a cubic, per axis) — so no native path is made for a fill's box. Null for no points.
 */
export function commandBounds(cmds) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, px = 0, py = 0;
  const add = (x, y) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
  for (const [op, ...v] of cmds) {
    if (op === 'M' || op === 'L') { add(v[0], v[1]); [px, py] = v; continue; }
    if (op === 'Q') {
      const [cx, cy, x, y] = v;
      add(x, y);
      for (const [p0, p1, p2, axis] of [[px, cx, x, 0], [py, cy, y, 1]]) {
        const d = p0 - 2 * p1 + p2;
        if (d !== 0) { const t = (p0 - p1) / d; if (t > 0 && t < 1) { const u = 1 - t, X = u * u * px + 2 * u * t * cx + t * t * x, Y = u * u * py + 2 * u * t * cy + t * t * y; add(X, Y); } }
        void axis;
      }
      [px, py] = [x, y]; continue;
    }
    if (op === 'C') {
      const [c1x, c1y, c2x, c2y, x, y] = v;
      add(x, y);
      const at = t => { const u = 1 - t; return [u * u * u * px + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x, u * u * u * py + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y]; };
      for (const [p0, p1, p2, p3] of [[px, c1x, c2x, x], [py, c1y, c2y, y]]) {
        // B'(t)/3 = a t² + b t + c
        const a = -p0 + 3 * p1 - 3 * p2 + p3, b = 2 * (p0 - 2 * p1 + p2), c = p1 - p0;
        const roots = Math.abs(a) < 1e-12 ? (Math.abs(b) < 1e-12 ? [] : [-c / b]) : (() => { const disc = b * b - 4 * a * c; if (disc < 0) return []; const q = Math.sqrt(disc); return [(-b + q) / (2 * a), (-b - q) / (2 * a)]; })();
        for (const t of roots) if (t > 0 && t < 1) add(...at(t));
      }
      [px, py] = [x, y];
    }
  }
  return x1 >= x0 ? [x0, y0, x1, y1] : null;
}
