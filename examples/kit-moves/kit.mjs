/**
 * cards — a small kit that draws its own pieces, and moves them by intent (`footprint-storyreel/kit-motion` ·
 * planMoves). The recipe says only what happens: the card falls onto the desk, slides along the line with a wind-up
 * and a follow-through, and slides again until the wall stops it. footprint-story decides each move's model, duration
 * and curve; the kit hands it the card's starting point, the desk's floor line and the wall's box, and draws the card
 * where `poseAt` puts it. Everything a film reads of a moving world — the critics' findings for `storyreel check`, the
 * run for `log --why --motion`, the record's per-move keys — comes from `moves.world` and `moves.summary`.
 *
 * Two keys more, for the emphasis example (examples/emphasis): `shadow: true` draws a soft ground shadow under the card
 * that moves with it and tightens as it lands (kit-motion · shadowOf: drawing only, its height read from the motion
 * samples), and `labels: [{name, text, at: [x, y]}]` writes words the film reads (texts) and names (regionsAt), so a
 * focus can dim them and the checks can measure them.
 */
import {planMoves, shadowOf, drawShadow} from 'footprint-storyreel/kit-motion';

/** The desk's floor line and the wall at its end, in the kit's px on the 1600×900 frame. */
const FLOOR = 620, WALL = Object.freeze({x: 1240, y: 420, w: 50, h: 200});

export const cardsKit = {name: 'cards', story: {context: true, compile(spec, {clock, theme, where}) {
  const moves = planMoves(spec.motion, {pieces: spec.pieces, floor: FLOOR, boxes: [WALL], clock, where, kit: 'cards'});
  const ink = theme.palette.ink, paper = theme.palette.bg, card = theme.palette.card ?? '#fffdf8', accent = theme.palette.accent ?? '#2d5c9a';
  // footprint-story moves a piece as a body of its radius about its point: the card is drawn as wide as that body, so it
  // touches the floor and the wall exactly where footprint-story says it does (resting `radius` above the floor line)
  const r = spec.pieces.card.radius, CARD = {w: 2 * r, h: 1.2 * r};
  /** The card's box on the frame at t: its point is its middle; a squash flattens it about its foot, its area kept. */
  const cardBox = (t) => {
    const p = moves.poseAt('card', t), sx = p.squash?.sx ?? 1, sy = p.squash?.sy ?? 1, w = CARD.w * sx, h = CARD.h * sy, foot = p.y + r;
    return [p.x - w / 2, foot - h, p.x + w / 2, foot];
  };
  const labels = (spec.labels ?? []).map((l, i) => {
    if (!l || typeof l.text !== 'string' || !Array.isArray(l.at) || l.at.length !== 2 || !l.at.every(Number.isFinite)) throw new Error(`${where}: cards labels[${i}] is {name?, text, at: [x, y]} — not ${JSON.stringify(l).slice(0, 60)}`);
    return {name: l.name ?? null, text: l.text, at: l.at, path: `labels[${i}]`};
  });
  const font = theme.type?.sans ?? 'sans-serif', LABEL = 44;
  // a label's box: estimated from its letters (0.62 of the size each), so every host frames it the same
  const labelBox = (l) => [l.at[0], l.at[1] - LABEL * .8, l.at[0] + l.text.length * LABEL * .62, l.at[1] + LABEL * .25];
  return {
    hang: 1,
    ...moves.world,                                   // motionRun, motionFindings, motionIntents: what check and log read
    summary: {motions: moves.summary},                // the record keeps each move's piece, do, model, start and seconds
    draw(ctx, t) {
      ctx.fillStyle = paper; ctx.fillRect(0, 0, 1600, 900);
      ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(160, FLOOR); ctx.lineTo(WALL.x, FLOOR); ctx.stroke();
      ctx.fillStyle = ink; ctx.fillRect(WALL.x, WALL.y, WALL.w, WALL.h);
      ctx.fillStyle = ink; ctx.font = `700 ${LABEL}px ${font}`; ctx.textBaseline = 'alphabetic';
      for (const l of labels) ctx.fillText(l.text, l.at[0], l.at[1]);
      if (spec.shadow) drawShadow(ctx, shadowOf(moves.poseAt('card', t), {floor: FLOOR, radius: r}), ink);
      const [x0, y0, x1, y1] = cardBox(t);
      ctx.fillStyle = card; ctx.strokeStyle = ink; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = accent; ctx.fillRect(x0 + 18, y0 + 18, (x1 - x0) * .45, 10);
    },
    regionsAt(t) {
      return [{box: cardBox(t), path: 'pieces.card', label: 'card', name: 'card'}, {box: [WALL.x, WALL.y, WALL.x + WALL.w, WALL.y + WALL.h], path: 'wall', label: 'wall', name: 'wall'},
        ...labels.map((l) => ({box: labelBox(l), path: l.path, label: l.text, ...(l.name ? {name: l.name} : {})}))];
    },
    texts() { return labels.map((l) => ({text: l.text, from: 0, to: Infinity, path: l.path})); },
  };
}}};
