/**
 * scene3d — a 3D scene as a world of a film: written as data, planned by `footprint-story/scene3d`, timed by the voice,
 * and drawn by a renderer (Blender, or a sketch) before the film is.
 *
 *   import {scene3dKit} from 'footprint-storyreel/kits/scene3d';
 *   import {blenderRenderer} from 'footprint-storyreel/render3d';
 *   await makeFilm({storyboard, recipe, kits: [scene3dKit({models: {lamp}, renderer: blenderRenderer()})], …});
 *
 *   {"type": "world", "scene": "light", "enter": "iris", "world": {"kit": "scene3d",
 *     "props": [{"name": "lamp", "model": "lamp"}],
 *     "acts": [{"who": "lamp", "at": ["light", "switched on"], "set": {"on": 1}, "seconds": 0.4}],
 *     "shots": [{"on": "lamp", "from": {"azimuth": 20, "elevation": 15}, "size": 0.6, "drift": "in"}]}}
 *
 * A render makes the pictures of exactly the moments it shows, as wide as it shows them, and keeps each under a name that
 * says all it shows: a second render draws none, and an edit only what it changed. Wherever no render runs (a check, the
 * studio), the scene is sketched as it is asked for. See README.md beside this file.
 */
import {buildScene3d, planScene3d, poseAt} from 'footprint-story/scene3d';
import {hashOf} from '../../hash.mjs';
import {frameAt, picturesFrom, picturesOf} from '../../render3d/pictures.mjs';
import {QUALITIES, rendererFrom} from '../../render3d/port.mjs';
import {paintSketch, sketchbook, sketchRenderer} from '../../render3d/sketch/index.mjs';
import {sceneOf} from '../../render3d/stages.mjs';
import {filmPictures} from './pictures.mjs';
import {sceneFor} from './read.mjs';
import {notesOf, regionsOf, textsOf} from './seen.mjs';

const OPTIONS = ['models', 'pictures', 'renderer', 'quality', 'width', 'dir', 'onProgress'], FRAME = [1600, 900];

/** The scene planned, its shapes built, and how it is asked for: at a film second, on its own clock. */
function planned(spec, {clock, shown, where}, models, pictures) {
  const scene = sceneFor(spec, {clock, shown, where}, models);
  let plan;
  try { plan = planScene3d(scene); } catch (e) { throw new Error(`${where}: ${e.message}`, {cause: e}); }
  const built = buildScene3d(plan, models), sheets = picturesOf(built, pictures, where);
  return {scene, plan: built.plan, sheets, drawing: sceneOf(built, sheets), drawnAt: t => frameAt(built, sheets, {t}), local: t => Math.round((t - shown.from) * 1000) / 1000};
}

/** The world: `spec` the recipe's entry, `context` the kit context, `options` the kit's. */
export function compileScene3d(spec, context, {models, pictures: given = {}, renderer, quality, width, dir, onProgress}) {
  const {shown, where} = context, {scene, plan, sheets, drawing, drawnAt, local} = planned(spec, context, models, given), book = sketchbook();
  // the pictures as they are now: a render draws the ones the film was compiled with
  const read = Object.fromEntries(Object.entries(sheets.keys).map(([name, key]) => [name, sheets.shown[key].bytes]));
  const pictures = filmPictures({scene, pictures: read, shown, renderer, quality, width, dir, onProgress, from: hashOf({plan, sheets: sheets.keys, paints: drawing.paints, objects: drawing.objects, lights: drawing.lights, sky: drawing.sky})});
  const film = t => shown.from + t;
  let texts = null;
  return {
    hang: 1,
    /** It is a picture itself: drawn as fine as the frame (film/world-drawing.mjs). */
    sharp: true,
    sounds: [],
    pictures: {from: pictures.from, make: pictures.make, key: pictures.key},
    notes: notesOf(plan, shown, where),
    /** The camera of the scene is the scene's own: a push or a camera move takes turns with its flights. */
    cameraMoves: plan.camera.flatMap(s => (s.do === 'fly' && s.landed > s.at ? [{from: film(s.at), to: film(s.landed)}] : [])),
    summary: Object.freeze({renderer: renderer.name, quality, seconds: plan.seconds, cast: plan.cast.length, props: plan.props.length, objects: drawing.objects.length, findings: plan.findings.length,
      shots: Object.freeze(plan.camera.map(s => Object.freeze({at: +film(s.at).toFixed(3), on: s.on.join(' + '), do: s.do, why: s.reason})))}),
    draw(ctx, t, spot, made) { if (!pictures.draw(ctx, t, made)) paintSketch(ctx, drawing, drawnAt(local(t)), FRAME, book); },
    regionsAt: t => regionsOf(plan, local(t)),
    texts: () => (texts ??= textsOf(plan, drawing, plan.seconds, drawnAt)).map(l => ({...l, from: film(l.from), to: l.to >= plan.seconds ? Infinity : film(l.to)})),
    mouthsAt: t => { const {cast} = poseAt(plan, local(t)), speakers = new Set(scene.words.map(w => w.speaker ?? null)); return plan.cast.filter(c => c.speaks || speakers.has(c.name)).map(c => ({who: speakers.has(c.name) ? c.name : null, open: cast[c.name].mouth.open})); },
  };
}

/**
 * The kit: pass it in `kits`; a world stage or the story names it (`kit: 'scene3d'`).
 *
 *   models      what things look like, by the name a thing calls its `model` (footprint-story/model3d)
 *   pictures    what their screens and posters show, by the name a paint calls its `picture`: PNG files, {desktop: 'desktop.png'}
 *   renderer    what draws the pictures: blenderRenderer(…), or sketchRenderer() (flat faces: the default, for a draft)
 *   quality     'draft', 'good' (the usual) or 'best'
 *   width       pixels across a picture, even; left out, as fine as the render shows it
 *   dir         the folder its pictures are kept in, when several videos share them; left out, the video's own
 *   onProgress  told {done, of} as pictures land
 */
export function scene3dKit(options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('scene3dKit: give its options as an object: scene3dKit({models, renderer})');
  for (const k of Object.keys(options)) if (!OPTIONS.includes(k)) throw new TypeError(`scene3dKit: ${JSON.stringify(k)} is not one of its options: use ${OPTIONS.join(', ')}`);
  const {models = {}, renderer = sketchRenderer(), quality = 'good', width, dir, onProgress} = options;
  if (!models || typeof models !== 'object' || Array.isArray(models)) throw new TypeError('scene3dKit: models must be {name: model}: use the shapes of footprint-story/model3d');
  if (!QUALITIES.includes(quality)) throw new TypeError(`scene3dKit: quality must be one of ${QUALITIES.join(', ')}`);
  if (width !== undefined && !(Number.isInteger(width) && width >= 16 && width <= 8192 && width % 2 === 0)) throw new TypeError('scene3dKit: width must be an even number of pixels from 16 to 8192');
  if (dir !== undefined && !(typeof dir === 'string' && dir)) throw new TypeError('scene3dKit: dir must be the folder its pictures are kept in, such as "out/scene"');
  if (onProgress !== undefined && typeof onProgress !== 'function') throw new TypeError('scene3dKit: onProgress must be a function, told {done, of} as pictures land');
  const given = picturesFrom(options.pictures, 'scene3dKit');
  let copied;
  try { copied = structuredClone(models); } catch (e) { throw new TypeError(`scene3dKit: models must be plain data, with no function in it (${e.message}): call what makes one, and give what it returns`, {cause: e}); }
  const own = {models: copied, pictures: given, renderer: rendererFrom(renderer), quality, width, dir, onProgress};
  return {name: 'scene3d', story: {context: true, pictures: true, compile: (spec, context) => compileScene3d(spec, context, own)}, sources: {entry: () => [new URL('./index.mjs', import.meta.url)]}};
}
