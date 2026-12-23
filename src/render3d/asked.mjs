/**
 * What a drawing is asked, read before anything is planned: where it keeps its frames, what draws them and how well. The film's
 * frames (index.mjs) and the check sheet (sheet/index.mjs) take these alike, so they are refused in the same words; what is one's own, it reads itself.
 */
import {planScene3d} from 'footprint-story/scene3d';
import {picturesFrom} from './pictures.mjs';
import {QUALITIES, rendererFrom} from './port.mjs';

/** The options every drawing takes. */
export const SHARED = Object.freeze(['out', 'pictures', 'renderer', 'width', 'quality', 'signal', 'onProgress']);
const MOST_WIDTH = 8192;

/** The shared options checked: {out, pictures, renderer, width?, quality, signal, onProgress}. `own` names the ones `who` reads itself, `how` is the call as it should be, `least` the narrowest it can be. */
export function askedFrom(options, who, own, how, least = 16) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError(`${who}: say where the frames go and what draws them: ${how}`);
  const known = [...SHARED, ...own];
  for (const k of Object.keys(options)) if (!known.includes(k)) throw new TypeError(`${who}: ${JSON.stringify(k)} is not one of its options: use ${known.join(', ')}`);
  const {out, renderer, width, quality = 'good', signal, onProgress = () => {}, pictures} = options;
  if (typeof out !== 'string' || !out) throw new TypeError(`${who}: out must be the folder its frames are kept in, such as "out"`);
  if (width !== undefined && (!Number.isInteger(width) || width < least || width > MOST_WIDTH || width % 2)) throw new TypeError(`${who}: width must be an even number of pixels from ${least} to ${MOST_WIDTH}`);
  if (!QUALITIES.includes(quality)) throw new TypeError(`${who}: quality must be one of ${QUALITIES.join(', ')}`);
  if (typeof onProgress !== 'function') throw new TypeError(`${who}: onProgress must be a function, told {done, of} as frames land`);
  if (signal !== undefined && (typeof signal?.addEventListener !== 'function' || typeof signal.removeEventListener !== 'function')) throw new TypeError(`${who}: signal must be an AbortSignal (new AbortController().signal)`);
  return {out, pictures: picturesFrom(pictures, who), renderer: rendererFrom(renderer, who), width, quality, signal, onProgress};
}

/** The scene as it is now, a copy: a drawing takes minutes. One that is not plain data is refused in the planner's words, which say where. */
export function sceneFrom(scene, who) {
  try { return structuredClone(scene); } catch (e) {
    planScene3d(scene);
    throw new TypeError(`${who}: a scene is plain data (numbers, text, lists): ${e.message}`);
  }
}
