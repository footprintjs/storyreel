/**
 * What draws a 3D scene, as this library knows it: three things and nothing of how.
 *
 *   {name,
 *    find({signal}?) → {found: true, version, fingerprint} | {found: false, why, fix}      is it here, and which one is it
 *    draw(job)       → {trouble: null | 'why some frames are missing'}}                    the frames asked for, as files
 *
 *   job = {scene, frames: [{key, camera, eye, near?, at, lit, shown, holes, pictured}], dir, size: [w, h], quality, signal,
 *          landed(key, file)}
 *
 * `scene` is footprint-story/scene3d's built scene and each frame what `drawScene3d` gives for its moment. `at[object]` is
 * twelve numbers, its place; for a skin twelve for each of its bones (`bentBy` of footprint-story/scene3d gives its points),
 * and for a cloth its points themselves. A skin's fur is how long it is and which way it lies at each point: how many hairs
 * are drawn is the renderer's own affair, and the only thing about it that is. A frame with `near` is cut open: nothing nearer
 * to the eye than that, straight ahead, is seen, though it still throws its shadow. The picture on a
 * sheet is told by a key, and `scene.pictures[key]` is {width, height, bytes, read()}: a PNG, and its pixels. A renderer
 * writes each frame as a whole PNG of exactly `size` (8-bit RGB or RGBA, not interlaced: png.mjs) anywhere in `dir` (a
 * folder of its own) and says so with `landed(key, file)`, which never throws; from then on the file is the store's. It
 * stops when `signal` does: the caller asked it to, or a frame could not be kept. WHY nothing else: where a knee is, when
 * an eye blinks and what the camera sees are settled before a renderer is asked, so two of them draw the same scene.
 *
 * `fingerprint` changes whenever the same job could give other pixels (its version, its code, its fonts): it is part of
 * every frame's name, with the renderer's own `name`, so a frame drawn by an older renderer, or by another one, is never
 * taken for a new one.
 */
const NAME = /^[a-z][a-z0-9-]{0,30}$/;

/** How good the picture is, from quickest to best: a renderer decides what each means for it. */
export const QUALITIES = Object.freeze(['draft', 'good', 'best']);

/** The renderer given, checked for the shape above. */
export function rendererFrom(given, who = 'renderScene3d') {
  if (!given || typeof given !== 'object' || typeof given.find !== 'function' || typeof given.draw !== 'function') throw new TypeError(`${who}: renderer must be {name, find(), draw(job)}: use blenderRenderer(), sketchRenderer(), or one of your own (src/render3d/port.mjs says what each gives)`);
  if (typeof given.name !== 'string' || !NAME.test(given.name)) throw new TypeError(`${who}: a renderer's name must be a short lowercase word, not ${JSON.stringify(given.name) ?? typeof given.name}`);
  return given;
}

/** What a renderer's find() gave, checked: anything that is not a plain yes with its fingerprint is a no. */
export function foundFrom(name, found) {
  if (found?.found === true && typeof found.fingerprint === 'string' && found.fingerprint) return {found: true, version: String(found.version ?? ''), fingerprint: found.fingerprint};
  if (found?.found === true) throw new TypeError(`renderScene3d: ${name} was found but gave no fingerprint: its find() must give one that changes whenever its pictures could`);
  return {found: false, why: String(found?.why ?? `${name} is not here`), fix: String(found?.fix ?? `install ${name}, or give another renderer`)};
}
