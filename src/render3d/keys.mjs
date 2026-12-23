/**
 * A frame's name says everything its picture depends on, and nothing else: the shapes, the paints and the lights, where
 * each thing is and how it is bent, the holes in them, the pictures on them (by what those hold), the camera, the size, the quality, and what
 * drew it (its name and its fingerprint: two renderers may well give the same one). So two moments that look the same are
 * drawn once, an edit redraws only the frames it changes, and a frame found by its name needs no other check that it is the
 * right one.
 * The time is left out on purpose: the same picture a second later is the same picture.
 */
import {hashOf} from '../hash.mjs';

/** Changed when a frame's name must stop meaning what it did (a new part of the job that older names did not count). */
export const FRAME_FORMAT = 1;

/**
 * How many metres one unit of a scene is drawn as: a power of ten that brings its people to about a person's height. WHY:
 * a renderer's shadows and lenses are made for rooms and streets, and a scene may be written in any unit. WHY a power of
 * ten: a small change of a height never moves it, so it redraws nothing.
 */
export function metresOf(plan) {
  const tall = Math.max(0, ...plan.cast.map(c => c.height)) || Math.max(...plan.props.map(p => Math.max(...(p.size ?? [1, 1, 1])))) || 1;
  return 10 ** -Math.round(Math.log10(tall / 1.7));
}

/** What every frame of one drawing has in common, as one short name. `scene` is what a renderer is given (stages.mjs · buildShapes). */
export const setKey = (scene, {size, quality, renderer, fingerprint}) =>
  hashOf({format: FRAME_FORMAT, size, quality, renderer, fingerprint, metres: scene.metres, paints: scene.paints, objects: scene.objects, lights: scene.lights, sky: scene.sky, bright: scene.bright});

/** One frame's name. `drawn` is what frameAt gives (pictures.mjs); its time is not part of the picture. */
export const frameKey = (set, {camera, eye, near, at, lit, shown, holes, pictured}) => hashOf({set, camera, eye, near, at, lit, shown, holes, pictured});
