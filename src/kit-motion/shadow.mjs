/**
 * shadow — a soft ground shadow under a moving piece: drawing only. Its place and size come from the piece's pose (the
 * motion samples, index.mjs · poseAt), never from a timeline of its own, so it falls, lands and slides exactly with the
 * piece and cannot drift from it.
 *
 *   shadowOf(pose, {floor, radius}) → {x, y, rx, ry, alpha, height}     drawShadow(ctx, shadow, colour)
 *
 * WHY: a piece in the air with nothing under it reads as stuck on the picture, not over the ground; a shadow that
 * spreads and fades as the piece rises, and tightens and darkens as it comes down, says how high it is and when it lands
 * — the cue the eye reads before the landing itself. The numbers (SHADOW) are ours, each with its reason.
 */

/**
 * The shadow's numbers.
 *   alpha   how dark it is with the piece on the floor (0.28 of the colour): a shadow, never read as an object of its own.
 *   wide    its half width with the piece on the floor, a share of the piece's radius (1.1: just wider than the body, as
 *           a soft light casts it); `spread` how much narrower it gets at height (to 0.6 of the radius far up).
 *   flat    its height, a share of its width (0.22): the ground seen at a low angle, as a side-on picture shows it.
 *   fade    the height, in radii, at which it is half as near (3): within about a body's own size of rising it is clearly
 *           lighter; ten radii up it is a faint smudge. `near = 1 / (1 + height / (fade × radius))`.
 *   soft    the share of its width over which its edge fades out (a radial fall-off; no blur filter, so every host draws
 *           the same pixels).
 */
export const SHADOW = Object.freeze({alpha: .28, wide: 1.1, spread: .5, flat: .22, fade: 3, soft: .55});

/**
 * Where the shadow lies and how it looks: centred under the piece's point on the floor line; `height` how far the
 * piece's underside is above the floor (its point `radius` above it when it rests), never below 0 (a piece below its
 * floor casts as if resting). A squash widens it with the piece (its `sx`).
 */
export function shadowOf(pose, {floor, radius}) {
  if (!pose || !Number.isFinite(floor) || !(radius > 0)) throw new Error(`shadowOf takes a pose {x, y} and {floor: a y, radius: the piece's, above 0} — not ${JSON.stringify({pose, floor, radius})}`);
  const height = Math.max(0, floor - (pose.y + radius)), near = 1 / (1 + height / (SHADOW.fade * radius)), sx = pose.squash?.sx ?? 1;
  const rx = radius * (SHADOW.wide - SHADOW.spread * (1 - near)) * sx;
  return Object.freeze({x: pose.x, y: floor, rx, ry: rx * SHADOW.flat, alpha: SHADOW.alpha * near, height});
}

/** The shadow drawn: a flat ellipse in `colour` (#rrggbb, the theme's ink), dark in its middle and fading out at its edge. */
export function drawShadow(ctx, shadow, colour = '#23211c') {
  if (!(shadow.alpha > .002)) return;
  const hex = /^#[0-9a-f]{6}$/i.test(colour) ? colour : '#23211c', [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  ctx.save(); ctx.translate(shadow.x, shadow.y); ctx.scale(1, shadow.ry / shadow.rx);
  const fill = ctx.createRadialGradient(0, 0, 0, 0, 0, shadow.rx);
  fill.addColorStop(0, `rgba(${r},${g},${b},${shadow.alpha.toFixed(4)})`);
  fill.addColorStop(1 - SHADOW.soft, `rgba(${r},${g},${b},${(shadow.alpha * .8).toFixed(4)})`);
  fill.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(0, 0, shadow.rx, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
