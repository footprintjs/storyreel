/**
 * The recording canvas: one synchronous paint watched call by call (watch.mjs), each drawing call's real extent and
 * alpha noted on the tape of the canvas it draws on (tape.mjs), and the tapes carried from canvas to canvas wherever one
 * is stamped on another — so the frame's tape holds what was drawn on the frame, in frame pixels.
 *
 *   const {tape, trouble} = recordPaint(canvas, () => film.frame(canvas.getContext('2d'), t));
 *   tape.marks()   → [{id, owner, role, box, alpha, kind, sig, note?}]
 *
 * What is recorded: on a canvas that records on its own (a `layer(…)`, a world's sheet) every drawing call; on any other
 * canvas (the frame itself, a scratch picture) only what is drawn inside `owned(…)` and what is stamped on it from a
 * canvas that holds a record. The frame's paper, its cards and StoryReel's other drawing are the engine's, not a kit's:
 * left out, they never lie under a piece as "something unowned" (a full-frame page would stay behind every hide).
 *
 * Each call's real alpha is the context's globalAlpha × its style's alpha (a colour's own, a gradient's most opaque stop),
 * and a stamp multiplies its own globalAlpha into every mark it carries. Its box is extent.mjs's geometry (the transform,
 * the stroke, the clip, a shadow, a filter) — the painter's own. A plain canvas or an image stamped where a
 * record is kept is one mark of kind `opaque` (or `image`), at its extent, with a note; `putImageData` and a filter other
 * than one blur are `opaque` too. Anything this file fails on is kept as `trouble` and said by drawnAt: the paint itself
 * always runs exactly as it would unrecorded — every wrapper calls the real method first, with the very arguments given.
 */
import {Path2D, createCanvas} from '@napi-rs/canvas';
import {watching} from './watch.mjs';
import {PathLog, compose, apply, plain, IDENTITY, writeCommands} from './pathlog.mjs';
import {fillGeometry, nativeGeometry, strokeGeometry, quadGeometry, boxGeometry, clippedBox, union, readFilter} from './extent.mjs';
import {styleReader, idOf} from './style.mjs';
import {textInk, shadowInk} from './ink.mjs';
import {Tape} from './tape.mjs';
import {registry, withTap, insideViewOf} from './tap.mjs';

const sample = createCanvas(1, 1).getContext('2d');
const CTX = Object.getPrototypeOf(sample), PATH = Path2D.prototype, GRADIENT = Object.getPrototypeOf(sample.createLinearGradient(0, 0, 1, 1));
const r2 = v => Math.round(v * 100) / 100;
const isCanvas = o => o !== null && typeof o === 'object' && typeof o.getContext === 'function';
const PATH_CALLS = ['moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'closePath'];
const RESHAPES = ['transform', 'stroke', 'op', 'simplify', 'asWinding', 'round', 'trim', 'dash'];

/** Paint once with every call watched: {tape: the canvas's record, trouble: why the record failed, or null}. */
export function recordPaint(canvas, paint) {
  const reg = registry(), tapes = new WeakMap(), states = new WeakMap(), logs = new WeakMap(), stops = new WeakMap();
  const originals = {clearRect: CTX.clearRect, fillRect: CTX.fillRect, getImageData: CTX.getImageData, strokeText: CTX.strokeText, fillText: CTX.fillText, fill: CTX.fill};
  const styles = styleReader(originals, stops);
  let trouble = null, busy = false;
  // the recorder's own work: never itself recorded (its scratch paths and canvases), and a failure kept, not thrown
  const safely = fn => {
    if (busy || trouble) return undefined;
    busy = true;
    try { return fn(); } catch (e) { trouble = String(e?.message ?? e).slice(0, 300); return undefined; } finally { busy = false; }
  };
  const tapeOf = c => { let t = tapes.get(c); if (!t) { t = new Tape({records: reg.layers.has(c)}); tapes.set(c, t); } return t; };
  // a tape is made only where something is recorded: a layer, a canvas a mark was opened on, one a record was stamped on —
  // so a plain canvas drawn on without a mark has none, and its stamp is one opaque mark
  const wanted = c => reg.layers.has(c) || Boolean(tapes.get(c)?.wanted);
  // The styles in force, kept here: the canvas's own fillStyle and strokeStyle getters answer the style set inside a
  // save() even after its restore() (the painter uses the restored one), so the record follows sets and restores itself.
  // A context first met mid-frame starts from what its getters say.
  const stateOf = ctx => { let s = states.get(ctx); if (!s) { s = {log: new PathLog(), clip: null, stack: [], fill: ctx.fillStyle, stroke: ctx.strokeStyle}; states.set(ctx, s); } return s; };
  const fillOf = ctx => stateOf(ctx).fill, strokeOf_ = ctx => stateOf(ctx).stroke;
  // The transform in force, read from the canvas once and kept until a call changes it: every getTransform is a native
  // object the canvas library frees only when the event loop turns, and a frame asks for it at nearly every call.
  const at = ctx => { const s = stateOf(ctx); return (s.T ??= plain(ctx.getTransform())); };
  const moved = ctx => { stateOf(ctx).T = null; };
  const strokeOf = ctx => ({lineWidth: ctx.lineWidth, lineCap: ctx.lineCap, lineJoin: ctx.lineJoin, miterLimit: ctx.miterLimit, dash: ctx.getLineDash(), dashOffset: ctx.lineDashOffset});
  const strokeSaid = s => `w${r2(s.lineWidth)} ${s.lineCap} ${s.lineJoin} ${r2(s.miterLimit)} [${s.dash.map(r2).join(',')}] ${r2(s.dashOffset)}`;

  /**
   * A path drawn now, in device px: {cmds (exact commands, or null for a Path2D the record did not watch), native, M,
   * points, said} — from a Path2D's log, the context's own log, or Skia's copy of an unwatched Path2D.
   */
  const devicePath = (p, M) => {
    const log = logs.get(p);
    if (log) { const m = log.mapped(M); return {cmds: m.cmds, points: m.points(), said: 'path'}; }
    const svg = p.toSVGString();
    return {cmds: null, native: p, M, points: [['P', M.e, M.f]], said: `path2d ${svg.length}:${hash(svg)}`};
  };
  const contextPath = ctx => { const log = stateOf(ctx).log; return {cmds: log.cmds.slice(), points: log.points(), said: 'path'}; };
  const fillOfPath = (g, rule) => (g.cmds ? fillGeometry(g.cmds, rule) : nativeGeometry(g.native, g.M, rule));
  const writer = g => (g.cmds ? p => writeCommands(g.cmds, p) : p => { p.addPath(g.native, g.M); return p; });
  const canvasBox = ctx => [0, 0, ctx.canvas.width, ctx.canvas.height];
  /** The context's shadow, when it paints one: {colour, blur, dx, dy}, else null. */
  const shadowOf = ctx => (styles.colour(ctx.shadowColor).alpha > 0 && (ctx.shadowBlur > 0 || ctx.shadowOffsetX || ctx.shadowOffsetY)
    ? {colour: ctx.shadowColor, blur: ctx.shadowBlur, dx: ctx.shadowOffsetX, dy: ctx.shadowOffsetY} : null);

  /** One drawing call noted on its canvas's tape (when that canvas records now). */
  function note(ctx, {kind, geometry, alpha, said, points, note: why = null, clip = true}) {
    if (!wanted(ctx.canvas)) return;
    const tape = tapeOf(ctx.canvas), s = stateOf(ctx), notes = why ? [why] : [], within = clip ? s.clip : null;
    if (ctx.globalCompositeOperation !== 'source-over') notes.push(`drawn with globalCompositeOperation "${ctx.globalCompositeOperation}": the box is where it drew, not what it left`);
    const filter = clip ? readFilter(ctx.filter, canvasBox(ctx)) : readFilter('none');
    if (filter.opaque) { notes.push(filter.opaque); kind = 'opaque'; }
    let box = clippedBox(geometry, within);
    const shade = clip ? shadowOf(ctx) : null;
    if (shade && alpha > 0 && geometry?.box) {   // a shadow is cast by the whole shape, then clipped with it
      const cast = shadowInk(geometry.path(), geometry.box, {...shade, alpha}, originals);
      if (cast) box = union(box, clippedBox(boxGeometry(cast), within));
    }
    const grownBox = box && filter.grow(box);
    if (grownBox && grownBox !== box) box = clippedBox(boxGeometry(grownBox), within);
    tape.call({kind, box, alpha: Math.max(0, Math.min(1, alpha)), said, points, note: notes.join('; ')}, at(ctx));
  }

  /** A canvas or image stamped (drawImage): its record carried, or — where a record is kept — one opaque mark. */
  function stamp(ctx, [src, ...a]) {
    if (!src || !(src.width > 0 && src.height > 0)) return;
    const W = src.width, H = src.height;
    let sx = 0, sy = 0, sw = W, sh = H, dx, dy, dw, dh;
    if (a.length === 2) [dx, dy, dw, dh] = [a[0], a[1], W, H]; else if (a.length === 4) [dx, dy, dw, dh] = a; else if (a.length >= 8) [sx, sy, sw, sh, dx, dy, dw, dh] = a; else return;
    if (![sx, sy, sw, sh, dx, dy, dw, dh].every(Number.isFinite) || !sw || !sh || !dw || !dh) return;
    if (sw < 0) { sx += sw; sw = -sw; } if (sh < 0) { sy += sh; sh = -sh; } if (dw < 0) { dx += dw; dw = -dw; } if (dh < 0) { dy += dh; dh = -dh; }
    const kx = dw / sw, ky = dh / sh, M = compose(at(ctx), {a: kx, b: 0, c: 0, d: ky, e: dx - sx * kx, f: dy - sy * ky});   // source px → this canvas
    const shown = [Math.max(0, sx), Math.max(0, sy), Math.min(W, sx + sw), Math.min(H, sy + sh)];   // what of the source the stamp shows
    if (!(shown[0] < shown[2] && shown[1] < shown[3])) return;
    const s = stateOf(ctx), from = isCanvas(src) ? tapes.get(src) : undefined;
    if (from) {
      // A stamp carries the source's marks, each as the direct path draws a shape: kept to the clip in force, grown by the
      // filter's reach and by the stamp's own shadow (measured as a shape's is, from the mark's box: never smaller), its
      // alpha times the stamp's, a composite mode or a filter other than one blur said in its note.
      const tape = tapeOf(ctx.canvas), filter = readFilter(ctx.filter, canvasBox(ctx)), shade = shadowOf(ctx), notes = [];
      if (ctx.globalCompositeOperation !== 'source-over') notes.push(`stamped with globalCompositeOperation "${ctx.globalCompositeOperation}": the box is where it drew, not what it left`);
      if (filter.opaque) notes.push(filter.opaque.replace(/^drawn/, 'stamped'));
      // A mark on the source is the source's pixels it touched (its box out to whole pixels); a stamp that resamples them
      // (smoothing on, and anything but a whole-pixel move at scale 1) spreads each pixel half a source pixel further.
      const resampled = ctx.imageSmoothingEnabled !== false && !(M.a === 1 && M.b === 0 && M.c === 0 && M.d === 1 && Number.isInteger(M.e) && Number.isInteger(M.f));
      const spread = resampled ? 0.5 : 0;
      // A sheet whose kit applied a view inside it (a kit-camera world, tap.mjs · insideView): its marks are kept as drawn —
      // not out to whole pixels, not cut at the sheet's edge — as a sheet-mode world's marks are, whose sheet holds the
      // whole world: the sheet is the frame here, and its pixels and edges under a moving view would move the world's boxes
      // (1 ÷ zoom px a frame, or a piece sliding out of view) where nothing moved. Within the record's 1 px rule.
      const exact = reg.worlds.has(src) && insideViewOf(src) !== null;
      const place = b => {
        const c = exact ? [b[0] - spread, b[1] - spread, b[2] + spread, b[3] + spread]
          : [Math.max(Math.floor(b[0]) - spread, shown[0]), Math.max(Math.floor(b[1]) - spread, shown[1]), Math.min(Math.ceil(b[2]) + spread, shown[2]), Math.min(Math.ceil(b[3]) + spread, shown[3])];
        if (!(c[0] <= c[2] && c[1] <= c[3])) return null;
        const g = quadGeometry(M, c);
        let box = clippedBox(g, s.clip);
        if (shade && ctx.globalAlpha > 0) { const cast = shadowInk(g.path(), g.box, {...shade, alpha: ctx.globalAlpha}, originals); if (cast) box = union(box, clippedBox(boxGeometry(cast), s.clip)); }
        const grownBox = box && filter.grow(box);
        return grownBox && grownBox !== box ? clippedBox(boxGeometry(grownBox), s.clip) : box;
      };
      tape.carry(from, {place, alpha: ctx.globalAlpha, map: M, notes});
      if (reg.worlds.has(src)) { const v = insideViewOf(src); tape.views.push({M: v ? compose(M, {a: v.z, b: 0, c: 0, d: v.z, e: v.tx, f: v.ty}) : M, alpha: ctx.globalAlpha}); }
      return;
    }
    const canvas = isCanvas(src), kind = canvas ? 'opaque' : 'image';
    const why = !canvas ? null : reg.layers.has(src) ? 'a layer drawn before this frame was recorded (a cache): what is on it is unseen — draw it within the frame'
      : 'a plain offscreen canvas: what is drawn on it is unseen — make it with layer(ctx, w, h)';
    note(ctx, {kind, geometry: quadGeometry(M, shown), alpha: ctx.globalAlpha, said: `${kind} ${canvas ? `${W}x${H}` : `${idOf(src)} ${W}x${H}`} [${shown.map(r2).join(',')}] ${r2(kx)}x${r2(ky)}`,
      points: [['I', ...apply(M, shown[0], shown[1])]], note: why});
  }

  const after = (fn) => function (original, args) { const out = original.apply(this, args); if (!busy) safely(() => fn(this, args, out)); return out; };
  const pathCalls = Object.fromEntries(PATH_CALLS.map(name => [name, after((ctx, args) => stateOf(ctx).log[name](...(name === 'closePath' ? [] : [at(ctx)]), ...args))]));
  const ctxWrappers = {
    ...pathCalls,
    beginPath: after(ctx => stateOf(ctx).log.reset()),
    save: after(ctx => { const s = stateOf(ctx); s.stack.push({clip: s.clip, fill: s.fill, stroke: s.stroke, T: s.T}); }),
    restore: after(ctx => { const s = stateOf(ctx); if (s.stack.length) Object.assign(s, s.stack.pop()); }),
    ...Object.fromEntries(['translate', 'rotate', 'scale', 'transform', 'setTransform', 'resetTransform'].map(name => [name, after(moved)])),
    'set fillStyle': after(ctx => { stateOf(ctx).fill = ctx.fillStyle; }),
    'set strokeStyle': after(ctx => { stateOf(ctx).stroke = ctx.strokeStyle; }),
    reset: after(ctx => { states.delete(ctx); tapes.get(ctx.canvas)?.clear(); }),
    clip: after((ctx, args) => {
      const [g, rule] = args[0] instanceof Path2D ? [devicePath(args[0], at(ctx)), args[1]] : [contextPath(ctx), args[0]];
      const s = stateOf(ctx);   // a clip is kept as data (its commands), never as a native path: see pool.mjs
      s.clip = [...(s.clip ?? []), g.cmds ? {cmds: g.cmds, rule} : {native: g.native, M: g.M, rule}];
    }),
    fill: after((ctx, args) => {
      if (!wanted(ctx.canvas)) return;
      const [g, rule] = args[0] instanceof Path2D ? [devicePath(args[0], at(ctx)), args[1]] : [contextPath(ctx), args[0]];
      const style = styles.of(fillOf(ctx));
      note(ctx, {kind: 'path', geometry: fillOfPath(g, rule), alpha: ctx.globalAlpha * style.alpha, said: `fill ${style.said} ${rule ?? 'nonzero'} ${g.said}`, points: g.points});
    }),
    stroke: after((ctx, args) => {
      if (!wanted(ctx.canvas)) return;
      const M = at(ctx), g = args[0] instanceof Path2D ? devicePath(args[0], M) : contextPath(ctx), style = styles.of(strokeOf_(ctx)), s = strokeOf(ctx);
      note(ctx, {kind: 'path', geometry: strokeGeometry(writer(g), s, M), alpha: ctx.globalAlpha * style.alpha, said: `stroke ${style.said} ${strokeSaid(s)} ${g.said}`, points: g.points});
    }),
    fillRect: after((ctx, [x, y, w, h]) => {
      if (!wanted(ctx.canvas) || ![x, y, w, h].every(Number.isFinite)) return;
      const M = at(ctx), box = [Math.min(x, x + w), Math.min(y, y + h), Math.max(x, x + w), Math.max(y, y + h)], style = styles.of(fillOf(ctx));
      note(ctx, {kind: 'path', geometry: quadGeometry(M, box), alpha: ctx.globalAlpha * style.alpha, said: `fillRect ${style.said}`, points: [[0, 1], [2, 1], [2, 3], [0, 3]].map(([i, j]) => ['R', ...apply(M, box[i], box[j])])});
    }),
    strokeRect: after((ctx, [x, y, w, h]) => {
      if (!wanted(ctx.canvas) || ![x, y, w, h].every(Number.isFinite)) return;
      const M = at(ctx), log = new PathLog(), style = styles.of(strokeOf_(ctx)), s = strokeOf(ctx);
      log.rect(M, x, y, w, h);
      note(ctx, {kind: 'path', geometry: strokeGeometry(p => log.into(p), s, M), alpha: ctx.globalAlpha * style.alpha, said: `strokeRect ${style.said} ${strokeSaid(s)}`, points: log.points()});
    }),
    clearRect: after((ctx, [x, y, w, h]) => {
      if (![x, y, w, h].every(Number.isFinite)) return;
      const b = quadGeometry(at(ctx), [x, y, x + w, y + h]).box;
      const tape = reg.layers.has(ctx.canvas) ? tapeOf(ctx.canvas) : tapes.get(ctx.canvas);   // a layer cleared begins this frame's record
      if (!tape) return;
      if (b[0] <= 0 && b[1] <= 0 && b[2] >= ctx.canvas.width && b[3] >= ctx.canvas.height) tape.clear(); else tape.cleared(b);
    }),
    fillText: after((ctx, args) => text(ctx, args, false)),
    strokeText: after((ctx, args) => text(ctx, args, true)),
    drawImage: after((ctx, args) => stamp(ctx, args)),
    putImageData: after((ctx, [img, dx, dy, ...dirty]) => {
      const tape = tapes.get(ctx.canvas) ?? (reg.layers.has(ctx.canvas) ? tapeOf(ctx.canvas) : null);
      if (!tape || !(tape.wanted || tape.entries.length) || !img) return;   // pixels put over a record change what it shows
      let [x0, y0, x1, y1] = [dx, dy, dx + img.width, dy + img.height];
      if (dirty.length >= 4 && dirty.every(Number.isFinite)) { const [ix, iy, iw, ih] = dirty; [x0, y0, x1, y1] = [dx + Math.max(0, ix), dy + Math.max(0, iy), dx + Math.min(img.width, ix + iw), dy + Math.min(img.height, iy + ih)]; }
      if (!(x1 > x0 && y1 > y0)) return;
      const was = tape.records; tape.records = true;   // putImageData ignores the transform, the clip and the alpha
      try {
        note(ctx, {kind: 'opaque', geometry: boxGeometry([x0, y0, x1, y1]), alpha: 1, said: `putImageData ${img.width}x${img.height}`, points: [['I', x0, y0]],
          note: 'pixels put with putImageData: the record keeps where, not what', clip: false});
      } finally { tape.records = was; }
    }),
    createLinearGradient: after((ctx, args, g) => { if (g) stops.set(g, []); }),
    createRadialGradient: after((ctx, args, g) => { if (g) stops.set(g, []); }),
    createConicGradient: after((ctx, args, g) => { if (g) stops.set(g, []); }),
  };
  ctxWrappers.drawCanvas = ctxWrappers.drawImage;

  function text(ctx, [words, x, y, maxWidth], stroked) {
    if (!wanted(ctx.canvas) || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const said = String(words), s = strokeOf(ctx), style = styles.of(stroked ? strokeOf_(ctx) : fillOf(ctx)), M = at(ctx);
    const ink = textInk(ctx, said, x, y, {maxWidth: Number.isFinite(maxWidth) ? maxWidth : undefined, stroke: stroked ? s : null, M}, originals);
    const fonts = ['font', 'textAlign', 'textBaseline', 'direction', 'letterSpacing', 'wordSpacing', 'fontKerning', 'fontStretch', 'fontVariantCaps'].map(n => ctx[n]).join(' ');
    note(ctx, {kind: 'text', geometry: ink.box ? boxGeometry(ink.box) : null, note: ink.note ?? null, alpha: ctx.globalAlpha * style.alpha, said: `${stroked ? `strokeText ${strokeSaid(s)}` : 'fillText'} ${JSON.stringify(said)} ${fonts} ${maxWidth ?? ''} ${style.said}`,
      points: [['T', ...apply(M, x, y)]]});
  }

  // a Path2D's commands, logged when it is built while the frame is recorded (one built before is read as Skia keeps it)
  const logOf = p => { if (!logs.has(p)) logs.set(p, p.toSVGString() === '' ? new PathLog() : null); return logs.get(p); };
  const pathWrappers = {
    ...Object.fromEntries(PATH_CALLS.map(name => [name, after((p, args) => logOf(p)?.[name](...(name === 'closePath' ? [] : [IDENTITY]), ...args))])),
    addPath: after((p, [other, M]) => { const mine = logOf(p), theirs = other && logs.get(other); if (mine && theirs) mine.append(theirs, M ? plain(M) : IDENTITY); else logs.set(p, null); }),
    ...Object.fromEntries(RESHAPES.map(name => [name, after(p => logs.set(p, null))])),
  };
  const gradientWrappers = {addColorStop: after((g, [at, colour]) => { stops.get(g)?.push([Number(at), String(colour)]); })};

  const tap = {
    open: (ctx, spec) => safely(() => tapeOf(ctx.canvas).open(spec, at(ctx))) ?? null,
    close: (ctx, token) => { if (token) safely(() => tapeOf(ctx.canvas).close(token)); },
    /** What the paint did that the record cannot keep (a kit's draw that returned a promise): kept, and said by drawnAt. */
    refuse: words => { trouble ??= String(words).slice(0, 300); },
  };
  watching([[CTX, ctxWrappers], [PATH, pathWrappers], [GRADIENT, gradientWrappers]], () => withTap(tap, paint));
  return {tape: tapeOf(canvas), trouble};
}

/** A short, stable digest of words (a Path2D's SVG form when its commands were not watched). */
function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}
