/**
 * Reviewing a part by reading it, so a reviewer (or a model) reads first and looks at a frame only to confirm.
 * The picture is read as text — every line a frame draws (fillText / strokeText) with its box in output pixels
 * and the alpha it was drawn at (wordsAt) — and fingerprinted, a few times a second over the part; then checks
 * name what is wrong, with times: words under the captions while a caption shows, words over other words, words
 * cut off at the frame's edge, a picture frozen for a while — and a director's checks on the whole: a hook in the
 * first 3 s, not too much to read at once, real silences (a breath before the peak), something new every few
 * seconds while the picture moves, and — for a part made to loop — an end that comes round to its start.
 *
 * Three checks answer with a VERDICT (verdict.mjs: passed, failed, or not run — decided with decide(), so the record
 * keeps the rule, the values and the thresholds): no slideshow (the shots move inside themselves: slideshow.mjs), the
 * drawn parts hold together (geometry.mjs) and every number on screen has a source (claims.mjs). A verdict check that
 * does not fit the part is reported as not run, never as passed.
 *
 * The review is a footprintjs flowchart, so it leaves its own record — what was read, which checks ran and why
 * (the selector's evidence), what each found:
 *
 *   read-part     the part's window and facts; the picture read and fingerprinted once, and its frozen stretches
 *                 found, for every check
 *   pick-checks   a selector: each check is a strategy, run as its own subflow, picked by what the part has
 *                 (a caption band, words, enough length to stand still); a check of your own has the same shape
 *   <check>       reads the shared samples, names what it finds (or the error it threw, carried out)
 *   report        the findings merged into spans, with the scene each starts in
 *
 * reviewPart is the facade: one call, a report as data and as text, the timeline, and the record. A check that
 * throws fails the review, naming it, so "nothing found" always means every check picked has run. Text drawn into
 * a scratch picture (a crossfade's ghost) is not read, and a drawing that is not text is seen only as the picture
 * changing or not (the still, hook and loop checks).
 */
import {createCanvas} from '@napi-rs/canvas';
import {flowChart, narrative, select} from 'footprintjs';
import {compileLayout} from './layout.mjs';
import {frameHashes} from './pins.mjs';
import {greyOf} from './finished.mjs';
import {partScenes, partWindow, partTimeline, timelineText} from './render.mjs';
import {clockTenths} from './clock.mjs';
import {oneLine} from './oneline.mjs';
import {verdictChart, verdictsText, readVerdict} from './verdict.mjs';
import {withRecord} from './runlog.mjs';
import {differsMeasure, differsReached, differsSummary, labelMark, ownFigureLines, saidBeat, DIFFERS_VERDICT, DECLARING_CLAIMS_VERDICT} from './differs.mjs';
import {overlapOf} from './zones.mjs';
import {slideshowOf, pacedRule, slideshowVerdict} from './slideshow.mjs';
import {geometryOf, breakText, GEOMETRY_VERDICT} from './geometry.mjs';
import {purityOf, PURITY_FINDING, PURITY_FIX, PURITY_VERDICT} from './purity.mjs';
import {wordContrast, wordArea, needs, faintWords, contrastWhat, contrastFix, CONTRAST_VERDICT} from './contrast.mjs';
import {claimsCount, unsourcedClaims, claimFix, drawnClaims, drawnLines, lingeringExamples, lingerWhat, lingerFix, HOLD, CLAIMS_VERDICT} from './claims.mjs';
import {placesOf} from './fix/places.mjs';
import {wordClear, wordInto} from './fix/words.mjs';
import {wordsOverDrawings, drawingsOffFrame} from './fix/drawings.mjs';
import {droppedShots, dropsIn, worldNotes, notesIn} from './fix/told.mjs';
import {cutText, quote, unmarked, LINE_MOST, WHERE_MOST, FIX_MOST} from './fix/text.mjs';
import {beatFix, holdsFix, geometryFix} from './fix/say.mjs';
import {wordsIn, readingPace} from './reading.mjs';
import {isDecorative, isCode} from './decorative.mjs';
import {watching} from './drawn/watch.mjs';
import {choreographyOf, choreographySummary, marksDrawing, readDrawnPart, CHOREOGRAPHY_VERDICT} from './drawn/check.mjs';
import {planMeasure, planSummary, PLAN_VERDICT} from './choreography/findings.mjs';

/**
 * The words a frame draws at t: [{text, box: [x0, y0, x1, y1], alpha, decorative?, code?, differs?}] (decorative: drawn inside
 * decorative.mjs · decorative, which only the claims check leaves out; code: inside decorative.mjs · code, whose numbers
 * the claims check reads as code writes them; differs: a scene's label on how it differs, differs.mjs · asLabel), in the layout's output pixels (or on the
 * 1600×900 frame). A kit draws on its world's own sheet, which the film then lays on the frame under the camera,
 * so the words are followed from canvas to canvas: each line is noted on the canvas it is drawn on, and carried
 * (box and alpha mapped) wherever that canvas is drawn. The 2D context's drawing calls are watched only while
 * this frame is painted (it paints synchronously), then put back.
 */
export function wordsAt(film, t, {layout = null} = {}) {
  return readFrame(film, t, {layout}).words;
}

/** The frame at t read once: its words (wordsAt) and the canvas it was painted on, its pixels the finished frame (until the next read). */
function readFrame(film, t, {layout = null} = {}) {
  const canvas = readingCanvas(layout?.width ?? 1600, layout?.height ?? 900), ctx = canvas.getContext('2d');
  return {words: readWords(canvas, () => { if (layout) layout.picture(ctx, t); else film.frame(ctx, t); }), canvas};
}

/**
 * The contrast of each word of a frame, measured on its pixels (contrast.mjs): each word fully drawn (alpha 1) and not
 * decorative, against the ground around it: [{text, box, ratio, needs, large}].
 */
function wordContrasts(words, canvas) {
  const shown = words.filter(w => w.alpha >= .999 && !w.decorative);
  if (!shown.length) return [];
  const {width, height} = canvas, ctx = canvas.getContext('2d');
  return shown.flatMap(w => { const area = wordArea(w.box, width, height), c = area && wordContrast(ctx.getImageData(area.x, area.y, area.w, area.h).data, width, height, w.box, undefined, area); return c ? [{text: w.text, box: w.box, ratio: c.ratio, needs: needs(c), large: c.large}] : []; });
}

/**
 * The canvas a review reads a frame on: one per size, kept, and reset before each frame (ctx.reset: cleared, its state
 * and save stack as a new canvas's), so a frame is read exactly as on a new canvas. A new canvas per frame cost a
 * native picture (5.8 MB at 1600×900, 8.3 MB at 1080p) — and a transition's blur scratch kept per canvas — that only a
 * garbage collection and a turn of the event loop give back: a review reads hundreds of moments in one go, so every one
 * was held until it ended (6 GB for a test film; the CI runner was shut down). A few sizes at most are kept.
 */
const readers = new Map();
function readingCanvas(width, height) {
  const key = `${width}x${height}`;
  if (!readers.has(key)) {
    if (readers.size >= 4) readers.delete(readers.keys().next().value);
    readers.set(key, createCanvas(width, height));
  }
  const canvas = readers.get(key);
  canvas.getContext('2d').reset();
  return canvas;
}

// A word's place is its quad (its box's four corners through every transform, so a rotated stamp stays a
// rotated stamp); box is the quad's axis-aligned bounds, for reading.
const corners = ([x0, y0, x1, y1]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const apply = (T, quad) => quad.map(([x, y]) => [T.a * x + T.c * y + T.e, T.b * x + T.d * y + T.f]);
const bounds = quad => [Math.min(...quad.map(p => p[0])), Math.min(...quad.map(p => p[1])), Math.max(...quad.map(p => p[0])), Math.max(...quad.map(p => p[1]))];
const clamp01 = v => Math.max(0, Math.min(1, v));
/** How opaque a fill style is: an rgba()/hsla() alpha or a #rrggbbaa alpha; a solid colour, a gradient or a pattern is opaque. */
const fillAlpha = style => { if (typeof style !== 'string') return 1; const m = /^(?:rgba|hsla)\(([^)]+)\)$/.exec(style.trim()); if (m) { const p = m[1].split(/[,/\s]+/).filter(Boolean); return p.length === 4 ? Number(p[3]) : 1; } const h = /^#[0-9a-f]{6}([0-9a-f]{2})$/i.exec(style.trim()); return h ? parseInt(h[1], 16) / 255 : 1; };
function readWords(canvas, paint) {
  const proto = Object.getPrototypeOf(canvas.getContext('2d'));
  const notes = new WeakMap(), on = c => { if (!notes.has(c)) notes.set(c, []); return notes.get(c); };
  const note = (ctx, text, x, y) => {
    const s = String(text); if (!s.trim()) return;
    const m = ctx.measureText(s), box = [x - (m.actualBoundingBoxLeft ?? 0), y - (m.actualBoundingBoxAscent ?? 0), x + (m.actualBoundingBoxRight ?? m.width), y + (m.actualBoundingBoxDescent ?? 0)];
    on(ctx.canvas).push({text: s, quad: apply(ctx.getTransform(), corners(box)), alpha: ctx.globalAlpha, ...(isDecorative(ctx) ? {decorative: true} : {}), ...(isCode(ctx) ? {code: true} : {}), ...(labelMark(ctx) ? {differs: labelMark(ctx)} : {})});
  };
  // the one watch both readers of a frame use (drawn/watch.mjs): each call noted, then made as given; all put back after the paint
  const wrappers = {
    fillText(original, [text, x, y, ...rest]) { note(this, text, x, y); return original.call(this, text, x, y, ...rest); },
    strokeText(original, [text, x, y, ...rest]) { note(this, text, x, y); return original.call(this, text, x, y, ...rest); },
    clearRect(original, [x, y, w, h]) {   // a whole canvas cleared forgets its words (a sheet is reused for every world)
      const [x0, y0, x1, y1] = bounds(apply(this.getTransform(), corners([x, y, x + w, y + h])));
      if (x0 <= 0 && y0 <= 0 && x1 >= this.canvas.width && y1 >= this.canvas.height) notes.set(this.canvas, []);
      return original.call(this, x, y, w, h);
    },
    fillRect(original, [x, y, w, h]) {   // a rectangle filled over words veils them, as much as it is opaque
      const [x0, y0, x1, y1] = bounds(apply(this.getTransform(), corners([x, y, x + w, y + h]))), a = clamp01(this.globalAlpha * fillAlpha(this.fillStyle));
      if (a > 0) for (const n of on(this.canvas)) { const [bx0, by0, bx1, by1] = bounds(n.quad); if (bx0 >= x0 - 1 && by0 >= y0 - 1 && bx1 <= x1 + 1 && by1 <= y1 + 1) n.alpha *= 1 - a; }
      return original.call(this, x, y, w, h);
    },
    drawImage(original, [src, ...args]) { return stamped.call(this, original, src, args); },
  };
  function stamped(original, src, args) {   // a canvas drawn here brings its words, mapped from its pixels to these
    const carried = src && notes.get(src);
    if (carried?.length) {
      let [sx, sy, sw, sh] = [0, 0, src.width, src.height], dx, dy, dw, dh;
      if (args.length === 2) [dx, dy, dw, dh] = [args[0], args[1], sw, sh]; else if (args.length === 4) [dx, dy, dw, dh] = args; else [sx, sy, sw, sh, dx, dy, dw, dh] = args;
      const T = this.getTransform(), kx = dw / sw, ky = dh / sh, here = on(this.canvas);
      for (const n of carried) {
        const [x0, y0, x1, y1] = bounds(n.quad); if (!(x1 > sx && x0 < sx + sw && y1 > sy && y0 < sy + sh)) continue;
        here.push({text: n.text, quad: apply(T, n.quad.map(([x, y]) => [dx + (x - sx) * kx, dy + (y - sy) * ky])), alpha: n.alpha * this.globalAlpha, ...(n.decorative ? {decorative: true} : {}), ...(n.code ? {code: true} : {}), ...(n.differs ? {differs: n.differs} : {})});
      }
    }
    return original.call(this, src, ...args);
  }
  watching([[proto, wrappers]], paint);
  const round = p => p.map(v => +v.toFixed(1));
  return (notes.get(canvas) ?? []).map(w => ({text: w.text, box: round(bounds(w.quad)), quad: w.quad.map(round), alpha: +w.alpha.toFixed(3), ...(w.decorative ? {decorative: true} : {}), ...(w.code ? {code: true} : {}), ...(w.differs ? {differs: w.differs} : {})}));
}

// Areas of convex quads, and of where two meet (Sutherland–Hodgman: one clipped by the other's edges).
const area = poly => Math.abs(poly.reduce((s, [x, y], i) => { const [u, v] = poly[(i + 1) % poly.length]; return s + x * v - u * y; }, 0)) / 2;
function meet(subject, clipper) {
  const turn = clipper.reduce((s, [x, y], i) => { const [u, v] = clipper[(i + 1) % clipper.length]; return s + x * v - u * y; }, 0) > 0 ? 1 : -1;
  let out = subject;
  for (let i = 0; i < clipper.length && out.length; i++) {
    const a = clipper[i], b = clipper[(i + 1) % clipper.length], input = out;
    const inside = p => turn * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) >= 0;
    const cut = (p, q) => { const d = (p[0] - q[0]) * (a[1] - b[1]) - (p[1] - q[1]) * (a[0] - b[0]), k = ((p[0] - a[0]) * (a[1] - b[1]) - (p[1] - a[1]) * (a[0] - b[0])) / d; return [p[0] + k * (q[0] - p[0]), p[1] + k * (q[1] - p[1])]; };
    out = [];
    input.forEach((p, j) => { const q = input[(j + 1) % input.length]; if (inside(q)) { if (!inside(p)) out.push(cut(p, q)); out.push(q); } else if (inside(p)) out.push(cut(p, q)); });
  }
  return out.length > 2 ? area(out) : 0;
}
const band = ([x, y, w, h]) => corners([x, y, x + w, y + h]);
/** A layout box [x, y, w, h] as [x0, y0, x1, y1]. */
const boxOf = ([x, y, w, h]) => [x, y, x + w, y + h];
const same = (a, b) => a.text === b.text && a.box.every((v, i) => Math.abs(v - b.box[i]) <= 4);   // drawn twice: an outline, a shadow

/**
 * A moment on the film clock to the millisecond (how frameHashes keys it), never past the film's end: rounding can
 * carry the end over it (21.299999999999997 is 21.300 to the millisecond, a moment the film never reaches).
 */
const onClock = (film, t) => Math.min(film.total, +t.toFixed(3));
/** The last moment before t: the largest number under it, near enough (one or two steps of a double below). */
const justBefore = t => t - Math.abs(t) * Number.EPSILON;
/**
 * The picture at t exactly, as the eye takes it in: drawn at the film's own size (drawn smaller, a thin line or small
 * text drops out) and averaged over cells of 4×4 pixels, RGB. Something turned a hair (an image, a card, a word) is
 * redrawn a few pixels off along its edges where nothing moved; the average loses that and keeps a jump.
 */
function cellsAt(film, t) {
  const c = readingCanvas(1600, 900); film.frame(c.getContext('2d'), t);
  const px = c.data(), cells = new Float32Array(400 * 225 * 3);
  for (let y = 0; y < 900; y++) for (let x = 0; x < 1600; x++) { const i = (y * 1600 + x) * 4, o = ((y >> 2) * 400 + (x >> 2)) * 3; cells[o] += px[i]; cells[o + 1] += px[i + 1]; cells[o + 2] += px[i + 2]; }
  return cells.map(v => v / 16);
}
/**
 * Two pictures the same to the eye: no cell more than 32 levels apart, and less than 0.02 of a level apart on average.
 * Measured over 1,800 seamless loops (cards, images, hands, dots and words turning, read at their last moment): a
 * cell at most 18.9 levels off, 0.0061 on average. A jump is far past one or the other: a 12-px dot 600 px away is
 * 221 off in a cell, a 1-px hand turned 90° is 64, a 300×120 card 32 levels bluer is 0.53 off on average.
 */
function alike(p, q) {
  let sum = 0, most = 0;
  for (let i = 0; i < p.length; i++) { const d = Math.abs(p[i] - q[i]); sum += d; if (d > most) most = d; }
  return most <= 32 && sum / p.length < .02;
}
/** The words drawn at t that the review counts (at minAlpha or more), as one text: a label's digit can change in fewer pixels than a turning card's edges are redrawn. */
const wordsSaid = (film, t, minAlpha) => wordsAt(film, t).filter(w => w.alpha >= minAlpha).map(w => w.text).sort().join('\n');

/**
 * The stretches where the picture is frozen — the same from sample to sample for `stillFor` seconds or more — as
 * [{from, to}] sample times. Found once, when the part is read, and shared: the still check names them, and the
 * stale check leaves them to it, so a frozen stretch is said once.
 */
function frozenRuns({samples, hashes, stillFor}) {
  const out = []; let run = [];
  const close = () => { if (run.length && run.at(-1) - run[0] >= stillFor) out.push({from: run[0], to: run.at(-1)}); run = []; };
  samples.forEach(({t}, i) => { if (i && hashes[t] === hashes[samples[i - 1].t]) { if (!run.length) run.push(samples[i - 1].t); run.push(t); } else close(); });
  close(); return out;
}

/** A share as a person reads it: 0.716 → "72 %". */
const pct = share => `${Math.round(share * 100)} %`;

/**
 * The checks, each a strategy: label, why (said when it is picked), when(scope) (picked when true: scope.facts
 * holds {seconds, captions, words, parts, claims, freezes?, lingers?, drawings?}), find(review) → [{kind, t, what, where?, fix?}] from the
 * shared samples: `where` the recipe entry the finding is about (review.places names it: fix/places.mjs) and `fix` the one
 * change that clears it — every built-in check gives both. Same shape for a check of your own, passed in reviewPart's
 * `checks`. find answers at once, and its hits are copied as {kind, t, what, where?, fix?} (plainHits): a find that throws or returns anything else fails the review, naming the check. review.picked says
 * which checks run beside it, so one can leave a finding to another (stale leaves a frozen picture to still). A
 * check's `what` names one stretch: hits with the same kind and `what` merge into one span.
 *
 * A VERDICT check (verdict.mjs) has measure(review) → {measured: {name: value}, hits} in place of find, and `verdict`:
 * {rules: [{when, then, label}], passed}. Its subflow measures, then decides with decide() over the measured values
 * (each on the scope by its name, for the rules' filters), then branches on the verdict; its hits are findings only
 * when it fails (they are the reasons). `notRun` says why it cannot run when it is not picked, and `summary(measured)`
 * puts the numbers in its line.
 */
/**
 * The review's numbers, as data (the skills quote them; test/skills.test.mjs holds the pages to them): reviewPart's
 * defaults — how often it reads the picture (every, s), how long a frozen picture is "nothing changes" (stillFor, s), how
 * long a finding must last (lasting, s), how opaque and how tall a word must be drawn to count (minAlpha, minHeight: a
 * share of the frame's height), how many words on screen at once are too many (maxWords), how long a real silence is
 * (minSilence, s), how often something new must come (newEvery, s) — and two thresholds of its checks: the hook is the
 * film's first `hook` seconds, and a spoken part of `breath` seconds or more needs real silences.
 */
export const REVIEW_DEFAULTS = Object.freeze({every: .25, stillFor: 5, lasting: 1, minAlpha: .5, minHeight: .011, maxWords: 35, minSilence: .8, newEvery: 5, hook: 3, breath: 30});

/**
 * The words a reader counts in a sample (the too-much-to-read check): the draws joined into lines as the claims check
 * joins them (claims.mjs · drawnLines: a word drawn token by token, as syntax colouring draws code, is one word), then
 * every run with a letter or a digit in it (reading.mjs · wordsIn: "=" is no word). Captions count: they are words on
 * screen. Code drawn inside `code()` (decorative.mjs) does not: it is studied, not read at once — the reading-time check
 * leaves it out too.
 */
export function wordsOnScreen(words) {
  const lines = drawnLines(words.filter(w => !w.code));
  return {lines, count: lines.reduce((n, l) => n + wordsIn(l), 0)};
}
/** The longest a too-much-to-read finding quotes what it counted, in characters. */
const QUOTE = 90;
/**
 * The runs of samples with more than `maxWords` words on screen, each said once — its peak's count and the words it
 * counted, quoted up to QUOTE characters, and the fix: how many words to cut — so every sample of a run is the same
 * finding. `peak` keeps the moment and the words, for the recipe entry that draws the most of them.
 */
function denseRuns(samples, maxWords) {
  const runs = [];
  samples.forEach(({t, words}, i) => {
    const seen = wordsOnScreen(words);
    if (seen.count <= maxWords) return;
    const run = runs.at(-1)?.last === i - 1 ? runs.at(-1) : (runs.push({times: [], peak: {...seen, t, words}}), runs.at(-1));
    run.times.push(t); run.last = i;
    if (seen.count > run.peak.count) run.peak = {...seen, t, words};
  });
  return runs.map(({times, peak}) => {
    const said = peak.lines.map(l => l.replace(/\s+/g, ' ').trim()).join(' / ');
    return {times, peak, what: `${peak.count} words on screen, more than ${maxWords} (captions count, code does not): "${said.length > QUOTE ? `${said.slice(0, QUOTE)}…` : said}"`,
      fix: `cut ${peak.count - maxWords} words or more, or show them in turn (a reveal on the phrases that say them)`};
  });
}

export const REVIEW_CHECKS = Object.freeze({
  'under-captions': {label: 'Words under the captions', why: 'the layout shows captions', when: s => s.facts.captions,
    find: ({samples, layout, places, width, height}) => samples.flatMap(({t, words}) => !layout.captionAt(t) ? [] : words.filter(w => meet(w.quad, band(layout.boxes.captions)) > .05 * area(w.quad))
      .map(w => ({kind: 'under-captions', t, what: quote(w.text), ...wordClear(places, t, w, boxOf(layout.boxes.captions), [0, 0, width, height], 'the captions', {ways: ['up'], others: words.filter(o => o !== w).map(o => o.box)})})))},
  'words-overlap': {label: 'Words over words', why: 'the part draws words', when: s => s.facts.words > 0,
    // The word drawn second lies on top: it is the one to move, clear of the first.
    find: ({samples, places, width, height}) => samples.flatMap(({t, words}) => words.flatMap((a, i) => words.slice(i + 1).filter(b => !same(a, b) && meet(a.quad, b.quad) > .2 * Math.min(area(a.quad), area(b.quad)))
      .map(b => ({kind: 'words-overlap', t, what: `${quote(a.text)} and ${quote(b.text)}`, ...wordClear(places, t, b, a.box, [0, 0, width, height], `${quote(a.text)} (${cutText(places.wordEntry(t, a).path, WHERE_MOST)})`, {others: words.filter(o => o !== a && o !== b).map(o => o.box)})}))))},
  'cut-off': {label: 'Words cut off at the edge', why: 'the part draws words', when: s => s.facts.words > 0,
    find: ({samples, places, width, height}) => samples.flatMap(({t, words}) => words.filter(w => w.quad.some(([x, y]) => x < -2 || y < -2 || x > width + 2 || y > height + 2))
      .map(w => ({kind: 'cut-off', t, what: quote(w.text), ...wordInto(places, t, w, [0, 0, width, height])})))},
  hook: {label: `A hook in the first ${REVIEW_DEFAULTS.hook} s`, why: 'the part starts the film', when: s => s.facts.from === 0 && s.facts.seconds >= REVIEW_DEFAULTS.hook,
    find: ({samples, hashes, places}) => {
      const first = samples.filter(x => x.t <= REVIEW_DEFAULTS.hook + 1e-9);
      if (!(first.length > 1 && first.every(x => hashes[x.t] === hashes[first[0].t]))) return [];
      const fix = `make something move before ${REVIEW_DEFAULTS.hook} s: ${beatFix(places, 0, REVIEW_DEFAULTS.hook, {at: 0, what: 'a drawing or a camera move'})}`, where = places.sceneEntry(0);
      return first.map(x => ({kind: 'hook', t: x.t, what: `nothing moves in the first ${REVIEW_DEFAULTS.hook} s`, where, fix}));
    }},
  'text-density': {label: 'Too much to read at once', why: 'the part draws words', when: s => s.facts.words > 0,
    find: ({samples, maxWords, places}) => denseRuns(samples, maxWords).flatMap(run => {
      // where: the entry that draws the most of the words at the run's peak
      const by = new Map(); for (const w of run.peak.words) { const p = places.wordEntry(run.peak.t, w).path; by.set(p, (by.get(p) ?? 0) + 1); }
      const where = [...by].sort((a, b) => b[1] - a[1])[0]?.[0] ?? places.sceneEntry(run.peak.t);
      return run.times.map(t => ({kind: 'text-density', t, what: run.what, where, fix: run.fix}));
    })},
  silences: {label: 'Real silences', why: 'the part is spoken and long enough to need a breath', when: s => s.facts.spoken && s.facts.seconds >= REVIEW_DEFAULTS.breath,
    find: ({film, window, samples, minSilence, places}) => {
      // The pauses between spoken words (scene tails included) with no effect sound in them.
      const said = film.timings.scenes.flatMap((sc, i) => (sc.words ?? []).map(w => [film.clock.offsets[i] + w.start, film.clock.offsets[i] + w.end]))
        .filter(([a, b]) => b > window.from && a < window.to).sort((x, y) => x[0] - y[0]);
      const sounds = (film.sounds ?? []).map(s => s.time), soundless = (from, to) => !sounds.some(t => t > from - .1 && t < to), isQuiet = (from, to) => to - from >= minSilence && soundless(from, to), quiet = [];
      for (let i = 1; i < said.length; i++) { const [from, to] = [said[i - 1][1], said[i][0]]; if (isQuiet(from, to)) quiet.push([from, to]); }
      if (quiet.length >= 2) return [];
      // The fix: the longest pauses that are not yet silences, each made a pacing hold (the voice's own file, not the recipe's).
      const fix = holdsFix(places, window.from, window.to, {need: 2 - quiet.length, seconds: minSilence, quiet: isQuiet, soundless});
      return samples.map(({t}) => ({kind: 'silences', t, what: `${quiet.length ? 'only one real silence' : 'no real silence'} (${minSilence} s or more with nothing playing)`, where: 'pacing.holds', fix}));
    }},
  // The picture moves, but nothing new comes (a frozen picture is the still check's).
  stale: {label: 'Nothing new', why: 'the part is long enough to need something new every few seconds', when: s => s.facts.seconds > s.facts.newEvery,
    find: ({film, window, samples, newEvery, frozen, picked, places}) => {
      // What is new: a scene starting, a beat landing (the recipe acting on a phrase), a word that was not on screen a
      // moment before. A gap runs from one new moment (or the window's edge) to the next and holds the samples between
      // them: a new moment's own sample shows something new, so it is in no gap; the window's edges are in one.
      const ms = t => +t.toFixed(3), inside = t => t >= window.from - 1e-6 && t <= window.to + 1e-6;
      const fresh = new Set([...film.clock.offsets, ...(film.beats ?? []).filter(b => !saidBeat(b)).map(b => b.t)].filter(inside).map(ms));   // (a phrase a scene only names shows nothing new: differs.mjs)
      samples.forEach((x, i) => { if (i && x.words.some(w => !samples[i - 1].words.some(p => p.text === w.text))) fresh.add(ms(x.t)); });
      // A frozen picture is the still check's to name when it runs, so a frozen stretch is said once.
      const left = picked.includes('still') ? frozen : [], quiet = t => !fresh.has(ms(t)) && !left.some(r => t >= r.from && t <= r.to);
      const edges = [...new Set([ms(window.from), ...fresh, ms(window.to)])].sort((a, b) => a - b), out = [];
      for (let i = 1; i < edges.length; i++) {
        const [a, b] = [edges[i - 1], edges[i]];
        if (!(b - a > newEvery)) continue;
        const what = `nothing new for ${(b - a).toFixed(1)} s since ${clockTenths(a)} (no scene, no beat, no new words)`;   // its own words: two gaps never merge into one span
        const where = places.sceneEntry(a), fix = beatFix(places, a, b);
        out.push(...samples.filter(x => x.t >= a - 1e-9 && x.t <= b + 1e-9 && quiet(x.t)).map(x => ({kind: 'stale', t: x.t, what, where, fix})));
      }
      return out;
    }},
  loop: {label: 'The loop seam', why: 'the part is made to loop', when: s => s.facts.loop && s.facts.seconds > .1,
    find: ({film, part, minAlpha, places}) => {
      // A clip that loops goes from its end straight to its start: what it shows at its end must be what it shows at its
      // start (motion that runs on comes round to where it began), or the loop jumps. The part is its own scenes, not
      // their handles. Its end is read at its last moment (justBefore) — a frame is a pure function of time, so that is
      // the picture the part ends on, never one after the cut (the next scene, a handle); read a millisecond early, a
      // dot circling at 18 px a second has moved on — and the two ends are compared as the eye takes them in (cellsAt,
      // alike) and as words (wordsSaid).
      const end = Math.max(part.from, justBefore(part.to));
      if (wordsSaid(film, part.from, minAlpha) === wordsSaid(film, end, minAlpha) && alike(cellsAt(film, part.from), cellsAt(film, end))) return [];
      const t = onClock(film, Math.max(part.from, part.to - .001));   // said in the part's last millisecond, so in its own scene
      return [{kind: 'loop', t, what: 'the end is not the start: the loop jumps', where: places.sceneEntry(t),
        fix: `end on the picture it starts with: what moves must be back by ${clockTenths(part.to)} where it was at ${clockTenths(part.from)}, or trim the part to whole cycles`}];
    }},
  // A camera's freeze (camerawork.mjs) holds the picture while the voice goes on: a drawing the voice names under it
  // arrives only when the freeze ends, and a mouth on screen stays still while its speaker talks.
  'frozen-voice': {label: 'A freeze over the voice', why: 'the part has a camera freeze', when: s => (s.facts.freezes ?? 0) > 0,
    find: ({film, window, samples}) => freezesIn(film, window).flatMap(f => {
      const said = frozenWords(film, f), held = (film.beats ?? []).filter(b => b.t > f.at && b.t < f.until && drawsSomething(b.path)), named = held.map(b => `"${b.path}"`);
      const what = [...(named.length ? [`the voice names ${[...new Set(named)].join(', ')} while the picture is frozen (it appears when the freeze ends)`] : []), ...(said ? [`a mouth stays still while ${said} speaks`] : [])].join('; ');
      if (!what) return [];
      // The fix: the freeze ends before the first thing it holds back, or that thing waits for the freeze.
      const first = held.length ? Math.min(...held.map(b => b.t)) : null;
      const fix = first !== null ? `end the freeze before ${clockTenths(first)} (its until), or key ${[...new Set(named)].join(', ')} after ${clockTenths(f.until)}` : `move the freeze off the line: end it before the voice speaks, or start it after ${clockTenths(f.until)}`;
      const inside = samples.filter(x => x.t >= f.at && x.t < f.until);
      return (inside.length ? inside : [{t: Math.max(window.from, Math.min(window.to, f.at))}]).map(x => ({kind: 'frozen-voice', t: x.t, what: `${f.path} from ${clockTenths(f.at)}: ${what}`, where: f.path, fix}));
    })},
  // The picture is frozen: the same frame for stillFor seconds or more.
  still: {label: 'Nothing changes', why: 'the part is long enough to stand still', when: s => s.facts.seconds >= s.facts.stillFor,
    find: ({samples, frozen, places}) => frozen.flatMap(({from, to}) => {
      const what = `the picture does not change for ${(to - from).toFixed(1)} s from ${clockTenths(from)}`;   // its own words: two stretches never merge into one span
      const where = places.sceneEntry(from), fix = beatFix(places, from, to, {what: 'something alive (a move, a drawing, a reveal)'});
      return samples.filter(x => x.t >= from && x.t <= to).map(x => ({kind: 'still', t: x.t, what, where, fix}));
    })},
  // The shots do not move inside themselves (slideshow.mjs). Stale's opposite, not its double: stale asks whether
  // anything NEW comes (a scene, a beat, a word) while the picture moves; this asks whether the picture MOVES between the
  // new things — a code stage that reveals a line every few seconds is never stale and can still be a slide. Its
  // findings are the dead stretches; a frozen one is the still check's to name when it runs (as stale leaves it), so it
  // is said once — but it still counts as dead.
  slideshow: {label: 'No slideshow', why: 'the part is long enough to hold a shot', notRun: 'the part is too short to hold a shot (stillFor)',
    when: s => s.facts.seconds >= s.facts.stillFor,
    measure: ({film, window, every, samples, greys, frozen, picked, places}) => {
      // held to the film's pace (its recipe's: a lesson's when it names none)
      const {rule, spare} = pacedRule(film);
      const m = slideshowOf(film, {from: window.from, to: window.to, every, rule, spare, times: samples.map(x => x.t), frameAt: t => greys.get(t)});
      const left = picked.includes('still') ? frozen : [], named = t => left.some(r => t >= r.from - 1e-9 && t < r.to - 1e-9);
      const fix = `give the shot motion inside it at least every ${rule.hold} s: a camera move, or a drawing or a reveal keyed on its phrases`, at = (s, t) => ({where: s.path ?? places.sceneEntry(t), fix});
      const dead = m.deadShots.flatMap(s => s.deadAt.filter(t => !named(t)).map(t => ({kind: 'slideshow', t, what: `${s.where} holds still: ${pct(s.deadShare)} of its ${s.seconds.toFixed(1)} s is dead (still for more than ${rule.hold} s at a time)`, ...at(s, t)})));
      // A deck (slides swapped every few seconds) holds no stretch past `hold`: its findings are its still steps.
      const deck = m.stillShare > rule.still ? m.stillShots.flatMap(s => s.stillAt.filter(t => !named(t) && !s.deadAt.includes(t)).map(t => ({kind: 'slideshow', t, what: `${s.where} is still ${pct(s.stillShare)} of its ${s.seconds.toFixed(1)} s, in stretches of ${rule.hold} s or less (a deck of slides)`, ...at(s, t)}))) : [];
      return {measured: {shots: m.shots, seconds: m.seconds, still: m.still, stillShare: m.stillShare, dead: m.dead, deadShare: m.deadShare,
        deadShots: m.deadShots.map(({where, scene, seconds, dead, deadShare}) => ({where, scene, seconds, dead, deadShare}))}, hits: [...dead, ...deck]};
    },
    summary: m => `${pct(m.deadShare)} of ${m.seconds.toFixed(1)} s dead, ${pct(m.stillShare)} still${m.deadShots.length ? `; held still: ${m.deadShots.map(s => `${s.where} ${pct(s.deadShare)}`).join(', ')}` : ''}`,
    verdict: film => slideshowVerdict(pacedRule(film).pace)},
  // The drawn parts hold together (geometry.mjs): for a kit that gives its parts, a mounted end stays on, a pair kept
  // apart never crosses, a planted part does not slide.
  geometry: {label: 'Drawn parts hold together', why: 'a kit on screen gives its parts', notRun: 'no kit on screen gives its parts (parts(t))',
    when: s => s.facts.parts > 0,
    measure: ({film, window}) => {
      const g = geometryOf(film, {from: window.from, to: window.to});
      return {measured: {moments: g.samples, parts: g.parts, checks: g.checked.mounts + g.checked.pairs + g.checked.planted, broken: g.worst.length, worst: g.worst},
        hits: g.breaks.map(b => ({kind: 'geometry', t: b.t, what: breakText(b), where: b.path, fix: geometryFix(b)}))};
    },
    summary: m => `${m.parts} parts at ${m.moments} moments${m.broken ? `; ${m.worst.slice(0, 3).map(w => `${w.text}${w.px !== undefined ? ` (${w.px} px at ${clockTenths(w.t)})` : ` (at ${clockTenths(w.t)})`}`).join('; ')}${m.broken > 3 ? `; and ${m.broken - 3} more` : ''}` : ''}`,
    verdict: GEOMETRY_VERDICT},
  // Each moment draws the same picture, whatever was drawn before (purity.mjs): a few samples drawn again, last first.
  pure: {label: 'Every moment draws the same', why: 'the part has moments to draw again', notRun: 'the part has fewer than two moments to draw again',
    when: s => s.facts.samples >= 2,
    measure: ({film, samples, hashes, places}) => {
      const p = purityOf(film, {times: samples.map(x => x.t), hashes, width: 160});
      return {measured: {moments: p.moments, changed: p.changed.length, at: p.changed}, hits: p.changed.map(t => ({kind: 'pure', t, what: PURITY_FINDING, where: places.sceneEntry(t), fix: PURITY_FIX}))};
    },
    summary: m => `${m.moments} moments drawn again${m.changed ? `; ${m.changed} gave another picture, first at ${clockTenths(m.at[0])}` : ''}`,
    verdict: PURITY_VERDICT},
  // Every word read stands out from what is behind it (contrast.mjs): WCAG's 4.5:1, 3:1 for large words, measured on
  // the frame's own pixels at every sample.
  contrast: {label: 'Words stand out', why: 'the part draws words', notRun: 'the part draws no word to read',
    when: s => s.facts.words > 0,
    measure: ({samples, places}) => {
      const {words, low, unseen, closest} = faintWords(samples), lowest = low.reduce((m, w) => (m === null || w.ratio < m.ratio ? w : m), null);
      const word = w => (w ? {text: w.text, ratio: w.ratio, needs: w.needs, t: w.t} : null);
      // the evidence, item by item: each faint word (the first FAINT_KEPT, the rest counted: faintNotListed) and the closest call
      return {measured: {words, unseen, low: low.length, lowest: word(lowest), closest: word(closest), faint: low.slice(0, FAINT_KEPT).map(word), ...(low.length > FAINT_KEPT ? {faintNotListed: low.length - FAINT_KEPT} : {})},
        hits: low.map(w => ({kind: 'contrast', t: w.t, what: contrastWhat(w), where: places.wordEntry(w.t, w).path, fix: contrastFix(w)}))};
    },
    summary: m => `${m.words} word${m.words === 1 ? '' : 's'} measured${m.unseen ? ` (${m.unseen} never seen: clipped or not revealed)` : ''}${m.low ? `; ${m.low} too faint, the faintest "${m.lowest.text}" ${m.lowest.ratio}:1 at ${clockTenths(m.lowest.t)}` : ''}`,
    verdict: CONTRAST_VERDICT},
  // Every number on screen has a source (claims.mjs): a fact the storyboard names, or an example scene. The numbers are
  // the film's declared ones on screen during the part (their [at, to] meets it) and every number the samples' words
  // draw that none of them holds (claims.mjs · drawnClaims: the words read once, for every check — no second drawing).
  claims: {label: 'Every number has a source', why: 'the film lists the numbers it shows', notRun: 'the film does not list the numbers it shows (compileFilm lists them as film.claims)',
    when: s => s.facts.claims,
    measure: ({film, window, drawn, places, samples}) => {
      const declared = film.claims.numbers.filter(c => c.at <= window.to + 1e-6 && c.to >= window.from - 1e-6);
      const claims = {...film.claims, numbers: [...declared, ...drawn]}, open = unsourcedClaims(claims);
      // where: the recipe entry that shows the number; a number said aloud is the scene's narration, one only drawn (no
      // entry lists it) is the entry drawing the picture then
      const ids = film.timings.scenes.map(sc => sc.id), t0 = c => Math.max(c.at, window.from);
      const drawnAt = c => {   // a number only drawn: the entry under the word that draws it, at the sample nearest its moment
        const x = samples.reduce((best, y) => (Math.abs(y.t - t0(c)) < Math.abs(best.t - t0(c)) ? y : best), samples[0]), w = x?.words.find(v => String(v.text).includes(c.number));
        return w ? places.wordEntry(x.t, w).path : places.sceneEntry(t0(c));
      };
      const claimWhere = c => (c.path === 'captions' && ids.includes(c.scene) ? `storyboard.scenes[${ids.indexOf(c.scene)}].narration` : c.path === 'drawn' ? drawnAt(c) : c.path && c.path !== 'captions' ? c.path : places.sceneEntry(t0(c)));
      return {measured: {...claimsCount(claims), drawn: drawn.length, ...(film.differs?.length ? {ownFigures: ownFigureLines(differsReached(film, window).map(x => x.d), film.lang ?? null)} : {}), unsourcedNumbers: open.map(c => ({number: c.number, scene: c.scene, path: c.path, at: c.at}))},
        hits: open.map(c => ({kind: 'claims', t: Math.max(c.at, window.from), what: `${quote(c.number)} (${c.path === 'captions' ? 'said' : 'shown'} in scene ${c.scene}) has no source`, where: claimWhere(c), fix: claimFix(c)}))};
    },
    summary: m => (m.numbers ? `${m.numbers} number${m.numbers === 1 ? '' : 's'} on screen: ${m.sourced} sourced${m.unverified ? ` (${m.unverified} on a source nobody can follow: unverified)` : ''}, ${m.examples} in example scenes${m.factsGiven ? `, ${m.unsourced} with no source` : `, ${m.open - m.sourced} unchecked`}` : ''),
    verdict: film => (film.differs?.length ? DECLARING_CLAIMS_VERDICT : CLAIMS_VERDICT)},
  // A scene that differs from the real thing says how, on screen or in the voice (differs.mjs). Only a film that declares
  // one is asked (`asked`): any other film's verdicts stay as they were.
  differs: {label: 'Says how it differs from the real thing', why: 'a scene in the part declares it differs from the real thing', notRun: 'no scene in the part declares it differs from the real thing',
    asked: film => Boolean(film.differs?.length),
    when: s => s.facts.differs > 0,
    measure: ({film, window, part, layout, minAlpha}) => {
      // What sits over the picture (the review reads the picture alone): the title band, and the app's UI. (A layout's boxes are [x, y, width, height].)
      const corners = ([x, y, w, h]) => [x, y, x + w, y + h], over = [...(layout?.boxes.header ? [{name: 'title band', rect: corners(layout.boxes.header)}] : []), ...(layout?.ui?.zones ?? [])];
      return differsMeasure(film, part, {wordsAt: t => wordsAt(film, t, {layout}), heardIn: window, frameBox: layout ? corners(layout.boxes.film) : [0, 0, 1600, 900], minAlpha, pace: readingPace(film.recipe?.reading),
        coveredBy: box => over.find(z => overlapOf(box, z.rect))?.name ?? null});
    },
    summary: differsSummary,
    verdict: DIFFERS_VERDICT},
  // An example line that stays up into a scene that is not example data keeps its label (claims.mjs · labelSpans): beside
  // a real number there, the label seems to cover it too (claims.mjs · lingeringExamples). Said while both are on screen.
  'example-lingers': {label: 'Example data over real numbers', why: 'an example line stays up into a scene that is not example data', when: s => (s.facts.lingers ?? 0) > 0,
    find: ({film, samples, lingers}) => lingers.filter(g => g.numbers.length).flatMap(g => {
      const ex = film.timings.scenes.findIndex(sc => sc.id === g.example);
      const what = lingerWhat(g), where = g.paths?.[0] ?? `storyboard.scenes[${ex}]`, fix = lingerFix(g, clockTenths(g.from)), both = t => t >= g.from - 1e-9 && t <= g.to + 1e-9 && g.numbers.some(c => t >= c.at - 1e-9 && t <= c.to + 1e-9);
      return samples.filter(x => both(x.t)).map(x => ({kind: 'example-lingers', t: x.t, what, where, fix}));
    })},
  // Two checks on what a kit draws (fix/drawings.mjs): the whiteboard and the paper say which of their regions are
  // drawings (Region.drawing), so words laid over one, and one run off its sheet, are named by their recipe entry.
  'words-over-drawing': {label: 'Words over a drawing', why: 'the part draws words and a kit says where its drawings are', when: s => s.facts.words > 0 && (s.facts.drawings ?? 0) > 0,
    find: wordsOverDrawings},
  'drawing-off-frame': {label: 'A drawing off the frame', why: 'a kit says where its drawings are', when: s => (s.facts.drawings ?? 0) > 0,
    find: drawingsOffFrame},
  // What footprint-story's critics found in a world's moves (kits/isometric/motion.mjs), in a whiteboard's drawings
  // (kits/whiteboard/sketch.mjs: pen-lifts, stroke-order, hatch-gaps, pace) and in the focus camera's flights between shots
  // (flight/steps.mjs): each names its entry (a motion entry, a focus key) and the fix, over the samples
  // the move spans (held: spans · held). Its level is the critic's own, mapped onto the reel's (MOTION_KINDS): a critic's
  // `warn` (a body through the floor, a camera that loses its subject) is a finding to fix, so a check never reads clean
  // over it; only its `note` is advice. WHY one check: a camera's flight is a move too, read by the same kind of critic.
  motion: {label: 'Moves that read wrong', why: 'a world moves its pieces by intent, a whiteboard draws by hand, or the focus flies the camera between shots', when: s => (s.facts.motions ?? 0) + (s.facts.flights ?? 0) > 0,
    find: ({film, window, samples}) => motionsIn(film, window).flatMap(f => {
      const at = samples.filter(x => x.t >= f.from - 1e-9 && x.t <= f.to + 1e-9).map(x => x.t);
      const kind = MOTION_KINDS[f.level] ?? 'motion';   // a level footprint-story adds later is a finding to fix until it is mapped
      const what = `${f.level === 'accepted' ? 'accepted: ' : ''}${f.critic}: ${f.what}`;
      return (at.length ? at : [Math.max(window.from, f.from)]).map(t => ({kind, t, what, where: f.path, ...(f.level === 'accepted' ? {} : {fix: f.fix})}));
    })},
  // A key the director left out (director/framing.mjs, moods.mjs; film.director.dropped), at the moment it would have
  // landed (fix/told.mjs): a shot the rules asked for and the voice's timing lost (`director`, a fix, with the seconds
  // that keep it), or one the director's own grammar held back (`director-note`, advice). WHY: the reason lived only in
  // the film's record, and the author asked for a director and does not get that shot.
  director: {label: 'What the director left out', why: 'the recipe has a director, and it left a key out', when: s => (s.facts.dropped ?? 0) > 0, find: droppedShots},
  // What a world's kit says of the world it built (film.kitNotes: kits/isometric/notes.mjs — a wire behind a block, a name
  // that does not fit its top, a face whose grain was thinned; a whiteboard's strokes past its budget), at the first
  // moment the world is on screen (fix/told.mjs), named by its entry with the kit's own fix: a `warn` asks for a fix
  // (`world`), an `info` is advice (`world-note`). WHY: a map's warning that lives only on the film is one nobody reads.
  world: {label: 'What a world says of itself', why: 'a world\'s kit says something of the world it built', when: s => (s.facts.worldNotes ?? 0) > 0, find: worldNotes},
  // What the film says of its emphasis (attention.mjs · notes, film.emphasisNotes): two focuses at once, two pulses on
  // one phrase, a keyword with no room beside its subject — each at its moment, naming the entry and the fix. A `warn`
  // asks for a fix (`emphasis`). WHY: one thing speaks at a time; a recipe that asks for two is a fault the author fixes.
  emphasis: {label: 'One thing speaks', why: 'the recipe\'s focus or emphasis asks for two things at once, or a word has no room', when: s => (s.facts.emphasisNotes ?? 0) > 0,
    find: ({film, window}) => emphasisIn(film, window).map(n => ({kind: n.level === 'warn' ? 'emphasis' : 'emphasis-note', t: Math.max(window.from, n.t), what: n.message, where: n.path, fix: n.fix}))},
  // What a kit draws, as the drawn record holds it (drawn/check.mjs): footprint-story's choreography critics over the
  // marks a kit names with owned(…) — one mover at a time, labels clear, a part following its owner, a resting piece
  // beside its stop, routes, the home frame, the hero's size, key words held, rests. Asked only by a film whose kit says
  // it marks its drawing (`marks: true`), so every other film is as it was. ADVICE: an advisory verdict — its findings are
  // listed whatever it answers, and it answers only passed or not run (decision 7: drawn checks warn, never fail).
  choreography: {label: 'The stage keeps its choreography', why: 'a world\'s kit marks what it draws (owned)', notRun: 'the part has no moment to sample', advice: true,
    asked: marksDrawing, when: s => s.facts.seconds >= 0,
    read: ({film, window}) => readDrawnPart(film, window),
    measure: ({film, window, places, read}) => choreographyOf(film, read.choreography, {window, places}),
    summary: choreographySummary, verdict: CHOREOGRAPHY_VERDICT},
  // What the planner could not do as the recipe asked (choreography/findings.mjs): a phrase too short for its move, a
  // label with no clear place, a route with no one-bend way, the plan's closes standing back for the author's camera —
  // each at its entry in story.choreography and its moment. Asked only by a film whose recipe plans a world. ADVICE, as
  // the drawn check is: it answers passed or not run, and lists what it found whatever it answers.
  'choreography-plan': {label: 'The plan keeps what was asked', why: 'the recipe plans a world (story.choreography)', notRun: 'nothing in the part is planned', advice: true,
    asked: film => Boolean(film.choreographyPlans?.length), when: s => s.facts.seconds >= 0,
    measure: ({film, window}) => planMeasure(film, window), summary: planSummary, verdict: PLAN_VERDICT},
});
/** The film's emphasis notes whose moment lies in the window (a note at the window's end belongs to the next part). */
const emphasisIn = (film, window) => (film.emphasisNotes ?? []).filter(n => n.t >= window.from - 1e-9 && n.t < window.to - 1e-9);

/**
 * A critic's level (footprint-story/human · FINDING_LEVELS) as the kind of finding the reel gives it: `motion` asks for a
 * fix, `motion-note` is advice, and `motion-accepted` (a critic its entry names in `accept`) is shown as accepted, advice.
 */
export const MOTION_KINDS = Object.freeze({warn: 'motion', note: 'motion-note', accepted: 'motion-accepted'});
/** The critics' findings of the film's moving worlds (film.motionRuns) and its focus's flights (film.cameraRuns) whose moves reach the window. */
const motionsIn = (film, window) => [...(film.motionRuns ?? []), ...(film.cameraRuns ?? [])].flatMap(m => m.findings ?? []).filter(f => f.to >= window.from - 1e-9 && f.from <= window.to + 1e-9);

/** The camera's freezes that reach the window: {path, at, until}. */
const freezesIn = (film, window) => (film.camera?.moves ?? []).filter(m => m.move === 'freeze' && m.played !== 'off' && m.until > window.from && m.at < window.to);
/**
 * A beat whose recipe entry draws something in the picture a freeze holds: not a camera word, a note, a read, the
 * poster or a recall — and not the emphasis, the focus or a guess card, which are drawn on the voice's clock (film.mjs ·
 * frame), so a freeze never holds them.
 */
const drawsSomething = path => Boolean(path) && !/^(camera|notes|poster|recalls|emphasis|focus|guesses|storyboard)\b/.test(path) && !/\.reads\[/.test(path);
/** Who speaks while a freeze holds a mouth of theirs on screen (sampled 10 times a second), or null. */
function frozenWords(film, f) {
  for (let t = f.at; t < f.until; t += .1) {
    const sp = film.clock.speaking?.(t);
    if (sp && (film.mouthsAt?.(t) ?? []).some(m => m.who === (sp.speaker ?? null))) return sp.speaker ? `"${sp.speaker}"` : 'the narrator';
  }
  return null;
}

const LABEL = {'under-captions': 'under the captions', 'words-overlap': 'words over words', 'cut-off': 'cut off at the edge', still: 'nothing changes', hook: 'no hook', 'text-density': 'too much to read', silences: 'no breath', stale: 'nothing new', loop: 'the loop jumps', 'frozen-voice': 'a freeze over the voice',
  slideshow: 'held still', geometry: 'the drawing breaks', pure: 'drawn differently twice', contrast: 'too faint to read', differs: 'does not say how it differs', claims: 'no source', 'example-lingers': 'example data over real numbers',
  'words-over-drawing': 'words over a drawing', 'drawing-off-frame': 'a drawing off the frame', motion: 'a move that reads wrong', 'motion-note': 'a note on a move', 'motion-accepted': 'a move accepted as written',
  director: 'left out by the director', 'director-note': 'held back by the director', world: 'its world warns', 'world-note': 'its world notes', emphasis: 'one thing speaks', 'emphasis-note': 'emphasis advice',
  choreography: 'what the kit draws warns', 'choreography-note': 'a note on what the kit draws', 'choreography-plan': 'the plan warns', 'choreography-plan-note': 'a note on the plan'};
/** How many faint words the contrast verdict keeps as evidence, each with its ratio (low counts them all). */
export const FAINT_KEPT = 50;

/** What a verdict check's scope keeps for itself: never a measured value's name. */
const MACHINERY = new Set(['hits', 'failed', 'measured', 'verdict', 'why', 'summary']);
export {verdictsText};
export {purityOf, PURITY_VERDICT} from './purity.mjs';
export {wordContrast, luminance, contrastRatio, faintWords, CONTRAST, CONTRAST_VERDICT} from './contrast.mjs';
export {readDiffers, timeWords, analogyWords, DIFFERS_VERDICT, DIFFERS_MOST, DIFFERS_SAID_MOST, DIFFERS_TIME_MOST} from './differs.mjs';
/**
 * The findings as lines, each one line (oneLine: a scene id, a word or a path from the film never starts another):
 * "1:21.5–1:23.0 chapters · under the captions: \"requests in\" · at stages[2].title · fix: move it 48 up". `at` is the
 * recipe entry the finding is about and `fix` the one change that clears it — said when the finding has them (every
 * built-in check gives both; a check of your own may leave them out).
 */
export const findingsText = findings => findings.map(findingLine).join('\n');
/**
 * One finding's line, at most LINE_MOST characters (the check's row): the time, scene and label, then its words, then
 * `· at <where> · fix: <fix>` — the part an editor acts on, so it keeps its room and `what` is cut first. Every field is
 * cut and made one line on its own, the reply's field mark (" · ") escaped inside it: no field can end early or forge one.
 */
function findingLine(f) {
  const field = (text, most) => oneLine(unmarked(cutText(text, most)));
  const head = `${clockTenths(f.from)}–${clockTenths(f.to)} ${field(f.scene ?? '', 40)} · ${LABEL[f.kind] ?? field(f.kind, 40)}: `;
  const tail = `${f.where ? ` · at ${field(f.where, WHERE_MOST)}` : ''}${f.fix ? ` · fix: ${field(f.fix, FIX_MOST)}` : ''}`;
  // the most of the words that fit once escaped: an escape (a middle dot, a quote) makes a line longer than its words, so
  // the cut is searched for — the longest one whose escaped form fits — never shortened back past the first escape
  const most = Math.max(24, LINE_MOST - head.length - tail.length);
  let lo = 1, hi = most;
  while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (field(f.what, mid).length <= most) lo = mid; else hi = mid - 1; }
  const what = field(f.what, lo);
  const line = `${head}${what}${tail}`;
  return line.length <= LINE_MOST ? line : `${head}${what}${tail.slice(0, LINE_MOST - head.length - what.length - 1)}…`;
}

/** The findings that are advice, not errors (a held title can be right): listed after the rest in a summary. */
const ADVICE = new Set(['still', 'stale', 'slideshow', 'hook', 'motion-note', 'motion-accepted', 'director-note', 'world-note', 'emphasis-note', 'choreography', 'choreography-note', 'choreography-plan', 'choreography-plan-note']);
/** How many findings a summary lists in full (the rest are counted). */
export const SUMMARY_TOP = 5;
/**
 * A review said short, for a reader who pays for every word (an agent): the counts first, then the verdicts that did not
 * pass with why (a verdict passed is named only), then the first SUMMARY_TOP findings — errors before advice — each
 * with its fix. Nothing is hidden that changes what to do: the rest of the findings are counted, and `more` says how to
 * list them all. r: what reviewPart returns.
 */
export function reviewSummary(r, {more = 'the full review lists every one'} = {}) {
  const n = r.findings.length, byLabel = new Map();
  for (const f of r.findings) byLabel.set(LABEL[f.kind] ?? f.kind, (byLabel.get(LABEL[f.kind] ?? f.kind) ?? 0) + 1);
  const counts = n ? `${n} finding${n === 1 ? '' : 's'}: ${[...byLabel].map(([label, k]) => `${k} ${label}`).join(', ')}` : 'nothing found';
  const other = (r.verdicts ?? []).filter(v => v.verdict !== 'passed');
  const tally = ['passed', 'failed', 'not run'].map(v => [v, (r.verdicts ?? []).filter(x => x.verdict === v).length]).filter(([, k]) => k);
  const verdicts = tally.length ? `verdicts: ${tally.map(([v, k]) => `${k} ${v}`).join(', ')}` : '';
  const top = [...r.findings].sort((a, b) => ADVICE.has(a.kind) - ADVICE.has(b.kind) || a.from - b.from).slice(0, SUMMARY_TOP);
  return [`${counts}${verdicts ? ` · ${verdicts}` : ''}`, ...(other.length ? [verdictsText(other)] : []), ...(top.length ? [findingsText(top)] : []),
    ...(n > top.length ? [`… ${n - top.length} more finding${n - top.length === 1 ? '' : 's'}: ${more}`] : [])].join('\n');
}

/**
 * What a check found, as plain {kind, t, what, where?, fix?}: all the review's record can copy and its report reads.
 * Anything else is refused, saying what find returned instead — a promise (a check reads the shared samples and answers
 * at once), no list, a hit without its name, its time or its words, or a `where` (the recipe entry) or `fix` (the change)
 * that is not words.
 */
function plainHits(hits, says = SAYS.find) {
  if (typeof hits?.then === 'function') { Promise.resolve(hits).catch(() => {}); throw new Error(`${says.promise}: a check reads the shared samples and returns its hits, [{kind, t, what}]`); }
  if (!Array.isArray(hits)) throw new Error(`${says.list}, [{kind, t, what}], not ${hits === null ? 'null' : typeof hits}`);
  return Array.from(hits, (h, i) => {   // every slot, a hole too (map would pass it by)
    const wrong = h == null ? 'there is none (an empty slot)' : typeof h.kind !== 'string' ? 'kind must be a name (a string)' : !Number.isFinite(h.t) ? 't must be seconds on the film clock' : typeof h.what !== 'string' ? 'what must be words (a string)'
      : h.where !== undefined && typeof h.where !== 'string' ? 'where must be the recipe entry, as words (a string)' : h.fix !== undefined && typeof h.fix !== 'string' ? 'fix must be words (a string)' : null;
    if (wrong) throw new Error(`${says.hit} ${i}: ${wrong}; a hit is {kind, t, what, where?, fix?}`);
    // where and fix are the film's words as much as ours: cut, so a hit (and the record that copies it) is small whatever the film
    return {kind: h.kind, t: h.t, what: cutText(h.what, LINE_MOST), ...(h.where ? {where: cutText(h.where, WHERE_MOST)} : {}), ...(h.fix ? {fix: cutText(h.fix, FIX_MOST)} : {})};
  });
}

/** Who answered with the hits, in plainHits's refusals: a check's find, or a verdict check's measure. */
const SAYS = Object.freeze({find: {promise: 'find returned a promise', list: 'find must return a list of hits', hit: "find's hit"},
  measure: {promise: "measure's hits are a promise", list: "measure's hits must be a list of hits", hit: "measure's hit"}});
/**
 * Hits on sample times → spans of the same thing (its kind and its words), each with the scene it starts in; a word's
 * span shorter than `lasting` is passing (a fade, a page turning) and dropped — never a hit of a picture check, of the
 * record's own spans (an example line beside real numbers: when the lines are up, not a frame), or of a verdict (`held`:
 * a reason). A span's recipe entry is the one most of its hits name (the first on a tie) and its fix that entry's first:
 * a region that comes and goes over a word mid-span (a flash, a panel sliding in) never splits it, so no piece of it is
 * lost to `lasting`.
 */
function spans(film, hits, every, lasting) {
  // a move's finding is held too: it is the record's (a critic measured the whole move), not a word seen for a while
  // and so is a key the director left out and a world's note: a moment the record names, not a word seen for a while
  const held = new Set(['still', 'hook', 'silences', 'stale', 'loop', 'example-lingers', 'motion', 'motion-note', 'motion-accepted', 'director', 'director-note', 'world', 'world-note', 'emphasis', 'emphasis-note', 'choreography', 'choreography-note', 'choreography-plan', 'choreography-plan-note', ...hits.filter(h => h.held).map(h => h.kind)]);
  const groups = new Map();
  for (const h of hits) { const k = `${h.kind}\u0000${h.what}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(h); }
  const sceneAt = t => { let id = null; film.timings.scenes.forEach((s, i) => { if (film.clock.offsets[i] <= t + 1e-6) id = s.id; }); return id; };
  /** The entry most of a span's hits name, and the fix its first hit gave: {where?, fix?}. */
  const saidOf = (group, from, to) => {
    const inside = group.filter(h => h.t >= from - 1e-9 && h.t <= to + 1e-9).sort((a, b) => a.t - b.t), counts = new Map();
    for (const h of inside) counts.set(h.where ?? '', (counts.get(h.where ?? '') ?? 0) + 1);
    const where = [...counts].reduce((best, x) => (x[1] > best[1] ? x : best), ['', 0])[0], first = inside.find(h => (h.where ?? '') === where);
    return {...(where ? {where} : {}), ...(first?.fix ? {fix: first.fix} : {})};
  };
  const out = [];
  for (const [k, group] of groups) {
    const [kind, what] = k.split('\u0000'), ts = [...new Set(group.map(h => h.t))].sort((a, b) => a - b);
    let from = ts[0], last = ts[0];
    for (const t of ts.slice(1)) { if (t - last > every * 1.5) { out.push({kind, from, to: last, what, ...saidOf(group, from, last)}); from = t; } last = t; }
    out.push({kind, from, to: last, what, ...saidOf(group, from, last)});
  }
  return out.filter(f => held.has(f.kind) || f.to - f.from + every >= lasting - 1e-9).sort((a, b) => a.from - b.from || a.kind.localeCompare(b.kind)).map(f => ({...f, scene: sceneAt(f.from)}));
}

/**
 * Review a part of the film (or all of it) by reading it. part: {scenes, handles?} (render.mjs · partWindow), or
 * from/to on the film clock; layout: the render's layout spec (read at the format's own size, whatever its scale).
 * Words count when drawn at `minAlpha` (0.5) or more and for `lasting` seconds (1) or more — shorter is a fade or a
 * page turning; the picture is frozen when unchanged for `stillFor` seconds (5: the still check); more than
 * `maxWords` (35) words on screen at once is too much to read; a real silence is a pause of `minSilence` seconds (0.8)
 * with nothing playing; text smaller than `minHeight` of the frame (0.011: 12 px at 1080) is texture, not reading, and
 * is not counted; something new (a scene, a beat, a word not on screen a moment before) should come at least every
 * `newEvery` seconds (5) while the picture moves (the stale check); `loop: true` says the part is made to loop: the
 * picture at the end of its own scenes (a part's handles are not the part), read at its last moment, must be the
 * picture at their start. Motion that steps rather than runs (a flipbook, a blink, a part drawn on twos) is read one
 * drawing short of coming round — its last moment still shows its last drawing — so such a loop reads as a jump even
 * when it loops cleanly: look at a strip of the seam before changing it.
 * A window past the film's ends is held to the film. A check that fails (it throws, or answers with anything but
 * what it should) fails the review: one error names every check that failed and why.
 * Returns {window, facts, findings, text, verdicts, verdictText, timeline, ran, record, notes}: notes, what could not be
 * read (the film's regions, when they threw); findings [{kind, from, to, scene,
 * what, where?, fix?}] on the film clock (where: the recipe entry; fix: the change), text as lines; verdicts [{check, label, verdict, why, measured, summary?}] — every verdict
 * check, in order, 'not run' when it did not fit the part — and verdictText as lines; the part's timeline (scenes and
 * beats), the checks that ran, and the review's own footprintjs record (each verdict's decide() evidence in it).
 */
export async function reviewPart(film, {part = null, from = 0, to = film.total, layout = null, every = REVIEW_DEFAULTS.every, stillFor = REVIEW_DEFAULTS.stillFor, lasting = REVIEW_DEFAULTS.lasting,
  minAlpha = REVIEW_DEFAULTS.minAlpha, minHeight = REVIEW_DEFAULTS.minHeight, maxWords = REVIEW_DEFAULTS.maxWords, minSilence = REVIEW_DEFAULTS.minSilence, newEvery = REVIEW_DEFAULTS.newEvery,
  loop = false, checks = REVIEW_CHECKS} = {}) {
  if (!(Number.isFinite(newEvery) && newEvery > 0)) throw new Error(`review: newEvery must be seconds, more than 0, not ${JSON.stringify(newEvery)}`);
  // What is read: a part with its handles, or from/to held to the film as a render's is (no moment past its ends).
  const window = part ? partWindow(film, part) : {from: Math.max(0, from), to: Math.min(film.total, to)};
  if (!(window.from <= window.to)) throw new Error(`review: nothing to read in ${window.from.toFixed(2)}–${window.to.toFixed(2)} s: from must come before to, inside the film (0–${film.total.toFixed(2)} s)`);
  // The part itself, its own scenes without the handles and exactly where they lie (what a loop comes round on: rounded
  // to the millisecond, a scene paced to 10 µs is read inside its neighbour); the window when no part is named.
  const own = part ? partScenes(film, part) : window;
  const framed = layout ? compileLayout(film, (({scale, ...rest}) => rest)(layout)) : null;
  for (const [id, c] of Object.entries(checks)) {
    if (!c || typeof c.when !== 'function' || typeof c.label !== 'string' || (typeof c.find !== 'function' && !(typeof c.measure === 'function' && c.verdict))) throw new Error(`review check "${id}" must be {label, why?, when(scope), find(review)} — or, answering with a verdict, {label, why?, notRun?, when(scope), measure(review), verdict: {rules, passed} or verdict(film) giving them}`);
  }
  // a verdict may depend on the film (the slideshow's on its pace): read for this film, once
  checks = Object.fromEntries(Object.entries(checks).filter(([, c]) => c.asked?.(film) ?? true).map(([id, c]) => [id, typeof c.verdict === 'function' ? {...c, verdict: c.verdict(film)} : c]));
  for (const [id, c] of Object.entries(checks)) if (typeof c.find !== 'function') {
    readVerdict(c.verdict, `review check "${id}": verdict`);
    if (c.advice && c.verdict.rules.some(r => r.then === 'failed')) throw new Error(`review check "${id}" is advice (advice: true): its verdict answers passed or not run, never failed — a rule chooses 'failed'`);
  }
  // places: where a finding is in the recipe (fix/places.mjs: the film's own regions and pointAt), for every check's where and fix
  const review = {film, window, part: own, layout: framed, width: framed?.width ?? 1600, height: framed?.height ?? 900, every, stillFor, maxWords, minSilence, newEvery, minAlpha, samples: [], hashes: {}, greys: new Map(), frozen: [], drawn: [], lingers: [], picked: [], read: {},
    places: placesOf(film, framed)};
  let findings = [];
  const read = async s => {
    const times = []; for (let t = window.from; t <= window.to + 1e-9; t += every) times.push(onClock(film, t));
    // Only what is on screen counts: a word the camera has framed out is not shown (its box misses the frame).
    // What is on screen counts. While the film's camera is pushed in (its focus), a word with less than half of it in
    // the frame has been framed out — a camera crops the page — and is not shown; at the camera's rest every word
    // that reaches the frame counts, so a word running off the edge of the layout is still cut off.
    const W = framed?.width ?? 1600, H = framed?.height ?? 900, inside = b => Math.max(0, Math.min(b[2], W) - Math.max(b[0], 0)) * Math.max(0, Math.min(b[3], H) - Math.max(b[1], 0));
    const shown = (w, zoomed) => inside(w.box) >= (zoomed ? .5 * Math.max(1, (w.box[2] - w.box[0]) * (w.box[3] - w.box[1])) : 1e-6);
    // Text smaller than `minHeight` of the frame (1.1 %: 12 px at 1080) cannot be read: it is texture (a photo of a page), not reading.
    const legible = w => w.box[3] - w.box[1] >= minHeight * H;
    // A mark with no letter or digit ("-", ".") has a short ink box, however big its type: it is kept apart (`marks`), for
    // the claims check to join to the digits it touches (claims.mjs · drawnLines), and is no word for the other checks.
    const mark = w => !/[\p{L}\p{N}]/u.test(w.text);
    // A sample's words; a review sample's also measured for contrast on the very pixels the frame drew (`contrasts`).
    const sampleAt = (t, measure = false) => {
      const zoomed = (film.focusAt?.(t)?.z ?? 1) > 1.001 || (film.cameraAt?.(t)?.z ?? 1) > 1.001, frame = readFrame(film, t, {layout: framed});
      const drawn = frame.words.filter(w => w.alpha >= minAlpha && shown(w, zoomed)), words = drawn.filter(legible);
      return {t, words, marks: drawn.filter(w => !legible(w) && mark(w)), zoomed, ...(measure ? {contrasts: wordContrasts(words, frame.canvas)} : {})};
    };
    review.samples = times.map(t => sampleAt(t, true));
    // frameHashes keys a moment by its millisecond, and the film's end can sit a hair under its own (21.2999…97 is
    // 21.300): the hashes are keyed by each sample's own time, so a check reads hashes[t].
    // The same drawing gives each sample's grey levels (finished.mjs · greyOf), for the slideshow check.
    const greys = new Map(), pictures = frameHashes(film, {times, width: 160, each: (t, ctx) => greys.set(t, greyOf(ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data))});
    review.greys = greys;
    review.hashes = Object.fromEntries(times.map(t => [t, pictures[+t.toFixed(3)]]));
    review.frozen = frozenRuns(review);
    // The numbers the picture draws that no declared line holds (claims.mjs · drawnClaims), read once from the samples'
    // words and marks, and where an example line lingers into a real scene beside numbers: for the claims checks.
    // The claims check times a number's hold in seconds (claims.mjs · HOLD), so it reads every HOLD.step or finer
    // whatever `every` is — the review's own reads when they are that fine — and reads a moment again where it must.
    if (film.claims) {
      const ids = film.timings.scenes.map(sc => sc.id), both = x => [...x.words, ...(x.marks ?? [])], steps = [];
      if (every > HOLD.step + 1e-9) for (let t = window.from; t <= window.to + 1e-9; t += HOLD.step) steps.push(onClock(film, t));
      const reads = steps.length ? steps.map(sampleAt) : review.samples;
      review.drawn = drawnClaims(reads.map(x => ({t: x.t, words: both(x)})), {claims: film.claims, sceneOf: t => film.clock.locate(t).index, scenes: ids, wordsAt: t => (t > film.total + 1e-9 ? [] : both(sampleAt(onClock(film, t)))), lang: film.lang ?? null});   // nothing is up after the film's end
      review.lingers = lingeringExamples({labels: film.claims.labels, numbers: [...film.claims.numbers, ...review.drawn]},
        {scenes: film.timings.scenes.map((sc, i) => ({from: film.clock.offsets[i], to: film.clock.offsets[i] + sc.duration})), examples: film.claims.examples, ids})
        .filter(g => g.from < window.to - 1e-6 && g.to > window.from + 1e-6);
    }
    // A kit that gives its parts (geometry.mjs) at a sample: one whose parts(t) throws gives them too, so the geometry
    // check is picked and names the error.
    const drawsParts = t => { try { return (film.partsAt?.(t) ?? []).length > 0; } catch { return true; } };
    // The samples where a kit says it draws something (a region marked drawing): the two drawing checks read them.
    const drawings = times.filter(t => review.places.regions(t).some(r => r.drawing)).length;
    s.facts = {from: window.from, to: window.to, seconds: +(window.to - window.from).toFixed(3), stillFor, newEvery, loop: Boolean(loop), captions: Boolean(framed?.boxes.captions), samples: times.length, words: review.samples.reduce((n, x) => n + x.words.length, 0),
      spoken: film.timings.scenes.some((sc, i) => (sc.words ?? []).some(w => film.clock.offsets[i] + w.end > window.from && film.clock.offsets[i] + w.start < window.to)),
      parts: times.filter(drawsParts).length, claims: Boolean(film.claims), ...(drawings ? {drawings} : {}),
      ...(freezesIn(film, window).length ? {freezes: freezesIn(film, window).length} : {}), ...(film.differs?.length ? {differs: differsReached(film, own).length} : {}), ...(review.lingers.length ? {lingers: review.lingers.length} : {}),
      ...(film.motionRuns?.length ? {motions: film.motionRuns.length} : {}), ...(film.cameraRuns?.length ? {flights: film.cameraRuns.length} : {}),
      ...(dropsIn(film, window).length ? {dropped: dropsIn(film, window).length} : {}), ...(notesIn(film, window).length ? {worldNotes: notesIn(film, window).length} : {}),
      ...(emphasisIn(film, window).length ? {emphasisNotes: emphasisIn(film, window).length} : {})};
    // A check that reads the picture its own way (`read(review)`, asynchronous: the choreography check's drawn record) reads
    // it here, once, before any check is picked — where the event loop may turn — and finds it as review.read[id].
    for (const [id, c] of Object.entries(checks)) if (typeof c.read === 'function') review.read[id] = await c.read(review);
    s.ran = []; s.hits = []; s.failed = []; s.verdicts = [];
  };
  // The picks go on the review too, so a check can leave a finding to another that runs. A when() that throws is a
  // failure, not a check that does not fit: select() records it as unmatched and goes on, so it is carried out here.
  // So is a when() that answers with a promise, which select() would take for yes.
  const answers = c => s => {
    const fits = c.when(s);
    if (typeof fits?.then === 'function') { Promise.resolve(fits).catch(() => {}); throw new Error('when returned a promise: a check says at once whether it fits the part (true or false)'); }
    return fits;
  };
  const pick = s => {
    const picked = select(s, Object.entries(checks).map(([id, c]) => ({when: answers(c), then: id, label: c.why ?? c.label})));
    review.picked = picked.branches;
    s.failed = picked.evidence.rules.filter(r => r.matchError !== undefined).map(r => ({id: r.branch, message: r.matchError}));
    return picked;
  };
  // A check that throws, or finds what the record cannot keep (plainHits), is carried out as a failure too: left to the
  // selector, its error would be contained — the check missing from `ran`, the review clean.
  const told = e => { try { return e instanceof Error ? e.message : String(e); } catch { return 'a thrown value that cannot be printed'; } };
  const runCheck = (id, c) => async s => { try { s.hits = plainHits(c.find(review)); } catch (e) { s.failed = [{id, message: told(e)}]; } };
  // A verdict check's measure: each measured value on the scope by its name (the rules' filters read them), its hits
  // (plainHits), its summary — and `measured: true` only once all of that has worked, so a failure is never a pass.
  const runVerdict = (id, c) => async s => {
    try {
      const m = c.measure(review);
      if (typeof m?.then === 'function') { Promise.resolve(m).catch(() => {}); throw new Error('measure returned a promise: a check measures the shared samples and answers at once, {measured, hits}'); }
      if (!m || typeof m !== 'object' || !m.measured || typeof m.measured !== 'object' || Array.isArray(m.measured)) throw new Error('measure must return {measured: {name: value}, hits?: [{kind, t, what}]}');
      for (const [k, v] of Object.entries(m.measured)) { if (MACHINERY.has(k)) throw new Error(`measure's measured has ${k}, a name the verdict keeps for itself (${[...MACHINERY].join(', ')})`); s[k] = v; }
      s.hits = plainHits(m.hits ?? [], SAYS.measure);
      if (c.summary) s.summary = String(c.summary(m.measured));
      s.measured = true;
    } catch (e) { s.failed = [{id, message: told(e)}]; }
  };
  // What a verdict check answers, for the review: its verdict, why, what it measured; its hits are findings only when it
  // failed (they are the reasons), held whatever their length.
  // An advisory verdict (`advice: true`: the choreography check's) lists its hits whatever it answers: they are advice, never its reasons for failing.
  const verdictOut = (id, c) => out => ({hits: out.verdict === 'failed' || c.advice ? (out.hits ?? []).map(h => ({...h, held: true})) : [], ran: [id], failed: out.failed ?? [],
    verdicts: [{check: id, label: c.label, verdict: out.verdict ?? 'not run', why: out.why ?? '', measured: Object.fromEntries(Object.entries(out).filter(([k]) => !MACHINERY.has(k))), ...(out.summary ? {summary: out.summary} : {})}]});
  // The engine's own lines (an error it contained, say) are kept for the report, never printed: stdout is where a
  // tool's answer goes (an MCP client reads it as the answer).
  const engine = [], heard = (message, detail) => { engine.push(detail?.error === undefined ? String(message) : `${message} ${told(detail.error)}`); };
  let chart = flowChart('read-part', read, 'read-part', 'The part read as text and fingerprinted, once for every check')
    .addSelectorFunction('pick-checks', pick, 'pick-checks', 'Each check that fits the part');
  for (const [id, c] of Object.entries(checks)) {
    chart = typeof c.find === 'function'
      ? chart.addSubFlowChartBranch(id, flowChart(c.label, runCheck(id, c), id).build(), c.label, {outputMapper: out => ({hits: out.hits ?? [], ran: [id], failed: out.failed ?? []})})
      : chart.addSubFlowChartBranch(id, verdictChart({name: c.label, id, measure: runVerdict(id, c), verdict: c.verdict, description: c.why ?? c.label}), c.label, {outputMapper: verdictOut(id, c)});
  }
  const built = chart.end().addFunction('report', async s => { findings = spans(film, s.hits ?? [], every, lasting); s.findings = findings.length; }, 'report', 'The findings as spans, each with its scene')
    .setLogger({info: heard, warn: heard, error: heard, log() {}, debug() {}}).build();
  const trace = narrative();
  let run;
  try { run = await built.recorder(trace).run(); } catch (e) { throw withRecord(e, trace); }
  const state = run?.state ?? run?.sharedState ?? {}, failed = [...(state.failed ?? [])], ran = new Set(state.ran ?? []);
  // A check picked that neither ran nor failed was lost on the way (its result never reached the review): a failure too.
  for (const id of review.picked) if (!ran.has(id) && !failed.some(f => f.id === id)) failed.push({id, message: `it did not finish${engine.length ? ` (the engine: ${engine.join('; ')})` : ''}`});
  if (failed.length) throw withRecord(new Error(`review: ${failed.length > 1 ? `${failed.length} checks` : 'a check'} failed, so the review is incomplete — ${failed.map(f => `"${f.id}": ${f.message}`).join('; ')}`), trace);
  // Every verdict check answers, in the order the checks are listed: one that did not fit the part is not run, never passed.
  const answered = new Map((state.verdicts ?? []).map(v => [v.check, v]));
  const verdicts = Object.entries(checks).filter(([, c]) => typeof c.find !== 'function')
    .map(([id, c]) => answered.get(id) ?? {check: id, label: c.label, verdict: 'not run', why: c.notRun ?? `it does not fit the part (${c.why ?? c.label})`, measured: {}});
  // What the review could not read, said rather than silently left out: the film's regions, when they threw (every
  // finding is then named by its scene, and the drawing checks find nothing).
  const trouble = review.places.trouble(), notes = trouble ? [`regions not read: ${trouble} — findings name no entry smaller than the picture, and the drawing checks saw no drawing`] : [];
  return {window, facts: state.facts ?? null, findings, text: findingsText(findings), verdicts, verdictText: verdictsText(verdicts), timeline: timelineText(partTimeline(film, window)), ran: state.ran ?? [], record: trace.getEntries(), notes};
}
