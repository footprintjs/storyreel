/**
 * cards — a small kit that draws its own pieces, and moves them by intent (`footprint-storyreel/kit-motion` ·
 * planMoves). The recipe says only what happens: the card falls onto the desk, slides along the line with a wind-up
 * and a follow-through, and slides again until the wall stops it. footprint-story decides each move's model, duration
 * and curve; the kit hands it the card's starting point, the desk's floor line and the wall's box, and draws the card
 * where `poseAt` puts it. Everything a film reads of a moving world — the critics' findings for `storyreel check`, the
 * run for `log --why --motion`, the record's per-move keys — comes from `moves.world` and `moves.summary`.
 */
import {planMoves} from 'footprint-storyreel/kit-motion';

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
  return {
    hang: 1,
    ...moves.world,                                   // motionRun, motionFindings, motionIntents: what check and log read
    summary: {motions: moves.summary},                // the record keeps each move's piece, do, model, start and seconds
    draw(ctx, t) {
      ctx.fillStyle = paper; ctx.fillRect(0, 0, 1600, 900);
      ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(160, FLOOR); ctx.lineTo(WALL.x, FLOOR); ctx.stroke();
      ctx.fillStyle = ink; ctx.fillRect(WALL.x, WALL.y, WALL.w, WALL.h);
      const [x0, y0, x1, y1] = cardBox(t);
      ctx.fillStyle = card; ctx.strokeStyle = ink; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = accent; ctx.fillRect(x0 + 18, y0 + 18, (x1 - x0) * .45, 10);
    },
    regionsAt(t) {
      return [{box: cardBox(t), path: 'pieces.card', label: 'card', name: 'card'}, {box: [WALL.x, WALL.y, WALL.x + WALL.w, WALL.y + WALL.h], path: 'wall', label: 'wall', name: 'wall'}];
    },
  };
}}};
