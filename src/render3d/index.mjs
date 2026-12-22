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
import {FlowChartExecutor, narrative} from 'footprintjs';
import {explain} from 'footprintjs/explain';
import {fileSink} from 'footprintjs/sinks';
import {controlDepRecorder} from 'footprintjs/trace';
import {planScene3d} from 'footprint-story/scene3d';
import {dropPending, keepFailedRun, keepRun, pendingRecord, withRecord} from '../runlog.mjs';
import {renderChart} from './chart.mjs';
import {picturesFrom} from './pictures.mjs';
import {QUALITIES, rendererFrom} from './port.mjs';
import {frameStore} from './store.mjs';

export {blenderRenderer} from './blender/index.mjs';
export {sketchRenderer} from './sketch/index.mjs';
export {renderChart} from './chart.mjs';
export {QUALITIES} from './port.mjs';
export {LIGHT_SETS} from './lights.mjs';

const OPTIONS = ['out', 'pictures', 'renderer', 'width', 'fps', 'times', 'quality', 'keep', 'dryRun', 'signal', 'onProgress'], MOST_WIDTH = 8192, MOST_TIMES = 100000;

function optionsFrom(options) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('renderScene3d: say where the frames go and what draws them: renderScene3d(scene, {out, renderer})');
  for (const k of Object.keys(options)) if (!OPTIONS.includes(k)) throw new TypeError(`renderScene3d: ${JSON.stringify(k)} is not one of its options: use ${OPTIONS.join(', ')}`);
  const {out, renderer, width, fps, times, quality = 'good', keep = [], dryRun = false, signal, onProgress = () => {}, pictures} = options;
  if (typeof out !== 'string' || !out) throw new TypeError('renderScene3d: out must be the folder its frames are kept in, such as "out"');
  if (width !== undefined && (!Number.isInteger(width) || width < 16 || width > MOST_WIDTH || width % 2)) throw new TypeError(`renderScene3d: width must be an even number of pixels from 16 to ${MOST_WIDTH}`);
  if (fps !== undefined && !(typeof fps === 'number' && fps >= 1 && fps <= 120)) throw new TypeError('renderScene3d: fps must be a number from 1 to 120');
  if (times !== undefined && fps !== undefined) throw new TypeError('renderScene3d: give times (the moments to draw) or fps (every frame), not both');
  if (times !== undefined && !(Array.isArray(times) && times.length > 0 && times.length <= MOST_TIMES && times.every(Number.isFinite))) throw new TypeError(`renderScene3d: times must be a list of the moments to draw, in the scene's seconds, 1 to ${MOST_TIMES} of them`);
  if (!(Array.isArray(keep) && keep.every(f => typeof f === 'string'))) throw new TypeError('renderScene3d: keep must be a list of frame files another drawing still needs (its `frames`)');
  if (typeof dryRun !== 'boolean') throw new TypeError('renderScene3d: dryRun must be true (say which frames are missing, and draw none) or false');
  if (!QUALITIES.includes(quality)) throw new TypeError(`renderScene3d: quality must be one of ${QUALITIES.join(', ')}`);
  if (typeof onProgress !== 'function') throw new TypeError('renderScene3d: onProgress must be a function, told {done, of} as frames land');
  if (signal !== undefined && (typeof signal?.addEventListener !== 'function' || typeof signal.removeEventListener !== 'function')) throw new TypeError('renderScene3d: signal must be an AbortSignal (new AbortController().signal)');
  return {out, pictures: picturesFrom(pictures, 'renderScene3d'), renderer: rendererFrom(renderer), quality, signal, onProgress, keep: [...keep], dryRun, times: times === undefined ? null : [...times], asked: {...(width === undefined ? {} : {width}), ...(fps === undefined ? {} : {fps}), ...(times === undefined ? {} : {moments: times.length})}};
}

/** The scene as it is now, a copy: a drawing takes minutes. One that is not plain data is refused in the planner's words, which say where. */
function sceneFrom(scene) {
  try { return structuredClone(scene); } catch (e) {
    planScene3d(scene);
    throw new TypeError(`renderScene3d: a scene is plain data (numbers, text, lists): ${e.message}`);
  }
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
  const {out, onProgress, ...given} = optionsFrom(options);
  const run = {intent: sceneFrom(scene), ...given, storeFor: size => frameStore(out, size), drawn: new Set(), kept: new Set()};
  run.progress = () => { try { onProgress({done: run.kept.size + run.drawn.size, of: run.first.size}); } catch { /* what listens is not the drawing's to mind */ } };
  const trace = narrative(), control = controlDepRecorder(), {dryRun} = run;
  let pending = null, sink = null;
  if (!dryRun) try { pending = pendingRecord(out); sink = fileSink(pending); } catch { /* a record that cannot be kept never costs the drawing */ }
  const executor = new FlowChartExecutor(renderChart(run), explain(true, sink ? {sink} : {}));
  executor.attachCombinedRecorder(trace); executor.attachCombinedRecorder(control);
  let failed = null;
  try { await executor.run(); } catch (e) { failed = {error: withRecord(e, trace)}; }
  try { await sink?.close(); } catch { sink = null; }
  if (failed) { if (pending) dropPending(pending); if (!dryRun) keepFailedRun(out, 'scene', failed.error); throw failed.error; }
  const record = trace.getEntries().map(({rawValue, ...entry}) => entry), drawn = run.drawn.size, kept = run.kept.size;
  const made = {frames: run.frames, fps: run.fps, size: run.size, drawn, kept, missing: run.missing.length, renderer: {name: run.renderer.name, version: run.found.version}, plan: run.plan, findings: run.plan.findings, record};
  if (dryRun) return {...made, unsaved: null};
  const edges = Object.fromEntries(executor.getSnapshot().commitLog.map(b => [b.runtimeStageId, control.lookup(b.runtimeStageId)]).filter(([, edge]) => edge));
  const unsaved = keepRun(out, {feature: 'scene', summary: `${run.frames.length} frames at ${run.size.join(' × ')}: ${drawn} pictures drawn, ${kept} already there`, record, ...(sink ? {kept: {file: pending, control: edges}} : {})});
  if (pending && (unsaved || !sink)) dropPending(pending);
  return {...made, unsaved};
}
