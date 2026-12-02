/**
 * speaks — one thing speaks: the numbers and drawings behind the focus's dim share, its pulse, and the `keyword`
 * emphasis (attention.mjs reads the recipe; this module only decides places and draws). Kit-agnostic: each works from
 * the boxes a kit names in regionsAt, so a film of any kit gets them.
 *
 * WHY one module: a film that explains needs the viewer to look at one thing at a time. The tools StoryReel already had
 * (the `dim` and `spotlight` veils, the `pop` / `label` emphasis, a kit's spotlight) said WHERE; these add how much the
 * rest steps back (`share`), a short glow on the thing as its phrase lands (`pulse`), and a key word that grows out of
 * its subject (`keyword`) — each a stated number with its reason, placed the same on every host (no font is measured to
 * decide a place: see KEYWORD), and checked (attention.mjs · notes, the review's `emphasis` check).
 */
import {envelope} from './principles.mjs';
import {luminance, contrastRatio} from './contrast.mjs';

const W = 1600, H = 900;
const clamp01 = v => Math.max(0, Math.min(1, v));

/**
 * How much of its contrast the rest of the picture keeps while a focus veils it: the veils' strengths since they were
 * made (`dim` lays the paper at 0.62 over the rest, `spotlight` a dark veil at 0.58), so a film that writes no `share`
 * draws exactly as before. WHY about two fifths: the rest stays readable as context — where the subject sits, what it
 * belongs to — while only the subject reads at full strength. A film states its own between SHARE_RANGE.
 */
export const FOCUS_SHARE = Object.freeze({dim: .38, spotlight: .42});
/**
 * The shares a focus may state. WHY: under 0.15 the rest vanishes and the viewer loses where the subject sits (a cut-out
 * on a blank page); over 0.85 nothing reads as stepped back, and the focus is not seen at all.
 */
export const SHARE_RANGE = Object.freeze({least: .15, most: .85});

/**
 * The least share that keeps the theme's ink readable on its ground through a veil of `veil` colour (WCAG 4.5:1, the
 * contrast check's own bar, contrast.mjs): a word that must be read while the focus is elsewhere needs a share at least
 * this, or must be named in the key's `on`. Worked out from the theme's colours (exactly, by bisection over the share),
 * never guessed; null when even full strength does not reach it. WHY exported: the check measures the dimmed pixels and
 * says a faint word (the contrast check); this gives the fix's number before a frame is drawn.
 */
export function readableShare({ink, ground, veil = ground, need = 4.5}) {
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mix = (a, b, s) => a.map((c, i) => c * s + b[i] * (1 - s));   // a veil of b at alpha (1 − s) over a
  const [I, G, V] = [ink, ground, veil].map(rgb), ratioAt = s => contrastRatio(luminance(...mix(I, V, s)), luminance(...mix(G, V, s)));
  if (ratioAt(1) < need) return null;
  let lo = 0, hi = 1;
  for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (ratioAt(mid) >= need) hi = mid; else lo = mid; }
  return Math.ceil(hi * 100) / 100;
}

/**
 * A focus key's pulse: a short glow round the thing that speaks, once, as its phrase lands. Its envelope's rise and fall
 * (principles.mjs · envelope: a smoothstep rise, an exponential fade), its ring's distance from the thing and its width.
 * WHY these: rising over 0.08 s and gone within about 0.7 s, it is a beat, not a blinking light — it marks the moment
 * the voice names the thing and leaves the picture alone after; its ring sits 10 px out, inside the 18 px a veil spares
 * round the thing (attention.mjs · veil), so a dimmed picture never covers it.
 */
export const PULSE = Object.freeze({attack: .08, decay: .14, margin: 10, width: 10, rings: 4, most: .9});

/** The pulse's strength at its age (0 before, a quick rise, an exponential fade; 0 once under a thousandth). */
export const pulseAt = age => envelope(age, {attack: PULSE.attack, decay: PULSE.decay});

/** A soft glow round `box` (picture px), `amount` strong: rings fading outward in the colour, drawn by plain strokes (no blur filter, so every host draws the same). */
export function drawPulse(ctx, box, amount, colour) {
  if (!(amount > .001)) return;
  const [x0, y0, x1, y1] = box;
  ctx.save(); ctx.strokeStyle = colour; ctx.lineJoin = 'round';
  for (let k = 0; k < PULSE.rings; k++) {
    const out = PULSE.margin + k * PULSE.width / PULSE.rings;
    ctx.globalAlpha = PULSE.most * amount * (1 - k / PULSE.rings); ctx.lineWidth = PULSE.width / PULSE.rings + 1;
    ctx.beginPath(); ctx.roundRect(x0 - out, y0 - out, x1 - x0 + 2 * out, y1 - y0 + 2 * out, 12 + out); ctx.stroke();
  }
  ctx.restore();
}

/**
 * The `keyword` emphasis: a key word as big type that grows out of its subject.
 *   share   its type size, a share of the frame's height (0.1: 90 px on the 1600×900 sheet). WHY: big enough to read on a
 *           phone at a glance (a 1080 p frame shown 6 cm high still gives it about 6 mm), small enough not to read as a
 *           title card — it labels its subject, it does not replace the picture. Down to `least` when the word is long.
 *   gap     how far its box stands off its subject's (24 px), and `reach`, the most it may (120 px): further, and the eye
 *           does not join the word to its thing.
 *   em      the width a letter is given, a share of the size (0.68 of bold sans, wider than its average letter): the word's
 *           box is decided from the letters' count, never from a host's font, so every host places it the same; it is
 *           drawn inside that box (scaled down where a host's font runs wider), so no host draws past it.
 *   safe    where it may sit: inside the frame's margins and above the caption band (y 700, where burned-in captions
 *           sit, focus.safe's own example) — the under-captions check would say it otherwise.
 *   grow    how long it takes to grow from its subject's middle to its place (0.35 s), then holds; `leave` its fade.
 */
export const KEYWORD = Object.freeze({share: .1, least: .06, gap: 24, reach: 120, em: .68, safe: Object.freeze([40, 40, 1560, 700]), grow: .35, leave: .25});
const GRAPHEMES = new Intl.Segmenter(undefined, {granularity: 'grapheme'});
const graphemes = text => [...GRAPHEMES.segment(text)].length;

/** The box a keyword is given at a size (its letters' count × em, its size tall). */
export const keywordSize = (text, size) => [graphemes(text) * KEYWORD.em * size, size];

const inside = (b, s) => b[0] >= s[0] - 1e-9 && b[1] >= s[1] - 1e-9 && b[2] <= s[2] + 1e-9 && b[3] <= s[3] + 1e-9;
const overlaps = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/**
 * Where a keyword stands beside its subject's box (frame px): the first of above, right, below, left whose box, `gap`
 * px off the subject (slid along that side to stay in), lies inside `safe` and clear of the subject; at the largest size
 * from `share` down to `least` that fits the safe width. Returns {box, size, side, fits}: `fits` false when no side
 * has room (it is then put above, held inside the frame, and the film says so: attention.mjs · notes).
 */
export function keywordPlace(text, subject, {safe = KEYWORD.safe} = {}) {
  const most = Math.round(KEYWORD.share * H), least = Math.round(KEYWORD.least * H), across = safe[2] - safe[0];
  const size = Math.max(least, Math.min(most, Math.floor(across / (graphemes(text) * KEYWORD.em))));
  const [w, h] = keywordSize(text, size), [x0, y0, x1, y1] = subject, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, g = KEYWORD.gap;
  const slideX = x => Math.max(safe[0], Math.min(safe[2] - w, x)), slideY = y => Math.max(safe[1], Math.min(safe[3] - h, y));
  const sides = {above: [slideX(cx - w / 2), y0 - g - h], right: [x1 + g, slideY(cy - h / 2)], below: [slideX(cx - w / 2), y1 + g], left: [x0 - g - w, slideY(cy - h / 2)]};
  for (const [side, [x, y]] of Object.entries(sides)) {
    const box = [x, y, x + w, y + h];
    if (inside(box, safe) && !overlaps(box, subject) && distance(box, subject) <= KEYWORD.reach + 1e-9) return {box, size, side, fits: size * graphemes(text) * KEYWORD.em <= across};
  }
  // no side has room: above it, squeezed inside the frame's 16 px edges (drawn to that width), and said by the film
  const fw = Math.min(w, W - 32), [x, y] = [Math.max(16, Math.min(W - 16 - fw, cx - fw / 2)), Math.max(0, Math.min(H - h, y0 - g - h))];
  return {box: [x, y, x + fw, y + h], size, side: 'above', fits: false};
}
/** The gap between two boxes (0 when they touch or overlap). */
function distance(a, b) {
  const dx = Math.max(0, b[0] - a[2], a[0] - b[2]), dy = Math.max(0, b[1] - a[3], a[1] - b[3]);
  return Math.hypot(dx, dy);
}

/**
 * The keyword drawn at t (frame px): it grows from its subject's middle to its place over KEYWORD.grow (a pop's
 * overshoot on the size, `k`), holds, and fades over KEYWORD.leave before the next word. Ink letters edged in the paper,
 * as the `pop` emphasis's, scaled down to its box where a host's font runs wider.
 */
export function drawKeyword(ctx, t, word, place, subject, theme, k = 1) {
  const u = clamp01((t - word.t) / KEYWORD.grow), grow = 1 - (1 - u) ** 3, leave = 1 - clamp01((t - (word.next - KEYWORD.leave)) / KEYWORD.leave);
  if (!(grow > 0) || !(leave > 0)) return;
  const [x0, y0, x1, y1] = place.box, from = [(subject[0] + subject[2]) / 2, (subject[1] + subject[3]) / 2], to = [(x0 + x1) / 2, (y0 + y1) / 2];
  const ink = theme?.palette?.ink ?? '#23211c', bg = theme?.palette?.bg ?? '#f3eee3', font = theme?.type?.sans ?? '"Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.save(); ctx.globalAlpha *= leave * clamp01(u * 4);
  ctx.translate(from[0] + (to[0] - from[0]) * grow, from[1] + (to[1] - from[1]) * grow);
  ctx.font = `900 ${place.size}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // drawn inside its box: a host whose font runs wider than the letters' estimate draws it a little smaller, never past
  // the place decided for it (the place is decided from the letters' count, so every host places it the same)
  const fit = Math.min(1, (x1 - x0) / Math.max(1, ctx.measureText(word.text).width)), s = (.2 + .8 * grow) * k * fit; ctx.scale(s, s);
  ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(6, place.size * .12); ctx.strokeStyle = bg; ctx.strokeText(word.text, 0, 0);
  ctx.fillStyle = ink; ctx.fillText(word.text, 0, 0);
  ctx.restore();
}
