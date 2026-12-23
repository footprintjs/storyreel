/**
 * render3d — a 3D scene drawn as pictures, frame by frame, and only the frames that need it.
 *
 *   import {renderScene3d, blenderRenderer, sketchRenderer} from 'footprint-storyreel/render3d';
 *   const {frames, fps, plan} = await renderScene3d(scene, {out: 'out', renderer: blenderRenderer(), width: 1280});
 *
 * `scene` is what `footprint-story/scene3d` plans: who is in it, what is said, what they do, where the camera goes, and
 * what things look like. The planner decides every pose and view; the renderer only draws them. A frame is kept in `out`
 * under a name that says all it shows, so a second run draws nothing and an edit draws only what it changed. The run is
 * kept for `storyreel log`. See README.md beside this file.
 */
import {askedFrom, sceneFrom} from './asked.mjs';
import {renderChart} from './chart.mjs';
import {runKept} from './run.mjs';
import {frameStore} from './store.mjs';

export {blenderRenderer} from './blender/index.mjs';
export {sketchRenderer} from './sketch/index.mjs';
export {renderChart} from './chart.mjs';
export {QUALITIES} from './port.mjs';
export {LIGHT_SETS} from './lights.mjs';
export {checkSheet3d, sheetChart} from './sheet/index.mjs';

const WHO = 'renderScene3d', OWN = ['fps', 'times', 'keep', 'dryRun'], MOST_TIMES = 100000;

function optionsFrom(options) {
  const {width, ...shared} = askedFrom(options, WHO, OWN, 'renderScene3d(scene, {out, renderer})'), {fps, times, keep = [], dryRun = false} = options;
  if (fps !== undefined && !(typeof fps === 'number' && fps >= 1 && fps <= 120)) throw new TypeError('renderScene3d: fps must be a number from 1 to 120');
  if (times !== undefined && fps !== undefined) throw new TypeError('renderScene3d: give times (the moments to draw) or fps (every frame), not both');
  if (times !== undefined && !(Array.isArray(times) && times.length > 0 && times.length <= MOST_TIMES && times.every(Number.isFinite))) throw new TypeError(`renderScene3d: times must be a list of the moments to draw, in the scene's seconds, 1 to ${MOST_TIMES} of them`);
  if (!(Array.isArray(keep) && keep.every(f => typeof f === 'string'))) throw new TypeError('renderScene3d: keep must be a list of frame files another drawing still needs (its `frames`)');
  if (typeof dryRun !== 'boolean') throw new TypeError('renderScene3d: dryRun must be true (say which frames are missing, and draw none) or false');
  return {...shared, keep: [...keep], dryRun, times: times === undefined ? null : [...times], asked: {...(width === undefined ? {} : {width}), ...(fps === undefined ? {} : {fps}), ...(times === undefined ? {} : {moments: times.length})}};
}

/**
 * Draw a scene. Gives {frames: [file per frame, in order], fps, size, drawn, kept, missing, plan, findings, record, unsaved}:
 * `drawn` and `kept` count pictures (two moments that look the same are one), `findings` are the planner's, `unsaved` is why
 * the run is not in the log, or null. Rejects when the scene cannot be read, when there is nothing to draw with, or when the
 * renderer cannot go on: what it did draw is kept, and the failed run is in the log.
 *
 * `pictures` are what the scene's sheets show, `{poster: 'poster.png'}` by the names its models call them: a PNG's path or its
 * bytes. `times` draws those moments of the scene in place of every frame: a few to look at, or a film's own (a moment before 0 or
 * past the end is the scene waiting there). `dryRun` draws none: `frames` are where each would be, `missing` how many are not
 * there yet, and nothing is written in the log. `keep` names frames of another drawing into the same folder, which are never
 * dropped to make room.
 */
export async function renderScene3d(scene, options) {
  const {out, ...given} = optionsFrom(options), run = {who: WHO, intent: sceneFrom(scene, WHO), ...given, storeFor: size => frameStore(out, size)};
  const {record, unsaved} = await runKept(renderChart(run), {out, feature: 'scene', kept: !run.dryRun, said: () => `${run.frames.length} frames at ${run.size.join(' × ')}: ${run.drawn.size} pictures drawn, ${run.kept.size} already there`});
  return {frames: run.frames, fps: run.fps, size: run.size, drawn: run.drawn.size, kept: run.kept.size, missing: run.missing.length, renderer: {name: run.renderer.name, version: run.found.version}, plan: run.plan, findings: run.plan.findings, record, unsaved};
}
