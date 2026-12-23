/**
 * What bends, as sides for the sketch (faces.mjs): a skin where its bones have it, in its own colours as they run into one
 * another, and a cloth where its points are. Fur is not drawn: a sketch shows where a body is, not how it feels.
 */
import {bentBy} from 'footprint-story/scene3d';

export const BENDS = Object.freeze(['skin', 'cloth']);
const LEVELS = 24, parts = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), hexOf = rgb => `#${rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/** A skin's paint at each of its faces, by its first corner. In steps, so that a skin has tens of colours and not thousands. */
function tintsOf({points, faces, paints, painted}, paintsBy) {
  const own = paints.map(name => paintsBy[name]), rgb = own.map(p => parts(p.colour)), many = painted.of.length / (points.length / 3), made = new Map();
  return Array.from({length: faces.length / 4}, (_, f) => {
    const from = faces[f * 4] * many, shares = Array.from({length: many}, (_, k) => [painted.of[from + k], Math.round(painted.share[from + k] * LEVELS)]).filter(s => s[1] > 0), key = shares.join(' ');
    if (!made.has(key)) { const all = shares.reduce((n, s) => n + s[1], 0), mixed = of => shares.reduce((n, [p, much]) => n + of(p) * much, 0) / all; made.set(key, {...own[shares[0][0]], colour: hexOf([0, 1, 2].map(c => mixed(p => rgb[p][c]))), glow: mixed(p => own[p].glow)}); }
    return made.get(key);
  });
}

/** The corners of a cloth's faces, four numbers each. */
const weave = ({across, down}) => Array.from({length: (across - 1) * (down - 1)}, (_, f) => { const i = f % (across - 1) + Math.floor(f / (across - 1)) * across; return [i + across, i + across + 1, i + 1, i]; }).flat();

/** Each side of a skin or a cloth at a frame: `each(corners, paint)`, the corners in the scene and seen from outside. `numbers` is what the frame says of it (footprint-story/scene3d), `kept` what is worked out once. */
export function bentSides(solid, numbers, paint, paintsBy, kept, each) {
  if (!kept.has(solid)) kept.set(solid, solid.kind === 'skin' ? {faces: solid.faces, tints: tintsOf(solid, paintsBy)} : {faces: weave(solid), tints: null});
  const {faces, tints} = kept.get(solid), points = solid.kind === 'skin' ? bentBy(solid, numbers) : numbers, corner = i => [points[i * 3], points[i * 3 + 1], points[i * 3 + 2]];
  for (let f = 0; f < faces.length; f += 4) each([corner(faces[f]), corner(faces[f + 1]), corner(faces[f + 2]), corner(faces[f + 3])], tints ? tints[f / 4] : paint);
}
