/**
 * footprint-storyreel/drawn — what a kit draws, as a record the checks can read (src/drawn/README.md).
 *
 *   owned(ctx, {id, owner?, role}, fn)   name a piece: everything fn draws on ctx is the mark id, in its role
 *   layer(ctx, w, h)                     an offscreen canvas whose drawing keeps its names when stamped
 *   drawnAt(film, t)                     one frame of the record: {t, view: {z, tx, ty}, marks: [{id, owner, role, box, alpha, kind, sig, note?}]}
 *   DRAWN_ROLES                          the roles a mark may have (footprint-story/choreography's list)
 */
export {owned, layer, readMark, LAYER_MOST, LAYER_MOST_AREA} from './drawn/owned.mjs';
export {drawnAt} from './drawn/frame.mjs';
export {DRAWN_ROLES} from 'footprint-story/choreography';
