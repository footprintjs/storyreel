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
import {QUALITIES, rendererFrom} from './port.mjs';
import {frameStore} from './store.mjs';

export {blenderRenderer} from './blender/index.mjs';
export {sketchRenderer} from './sketch/index.mjs';
export {renderChart} from './chart.mjs';
export {QUALITIES} from './port.mjs';
export {LIGHT_SETS} from './lights.mjs';

const OPTIONS = ['out', 'renderer', 'width', 'fps', 'quality', 'signal', 'onProgress'], MOST_WIDTH = 8192;

function optionsFrom(options) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('renderScene3d: say where the frames go and what draws them: renderScene3d(scene, {out, renderer})');
  for (const k of Object.keys(options)) if (!OPTIONS.includes(k)) throw new TypeError(`renderScene3d: ${JSON.stringify(k)} is not one of its options: use ${OPTIONS.join(', ')}`);
  const {out, renderer, width, fps, quality = 'good', signal, onProgress = () => {}} = options;
  if (typeof out !== 'string' || !out) throw new TypeError('renderScene3d: out must be the folder its frames are kept in, such as "out"');
  if (width !== undefined && (!Number.isInteger(width) || width < 16 || width > MOST_WIDTH || width % 2)) throw new TypeError(`renderScene3d: width must be an even number of pixels from 16 to ${MOST_WIDTH}`);
  if (fps !== undefined && !(typeof fps === 'number' && fps >= 1 && fps <= 120)) throw new TypeError('renderScene3d: fps must be a number from 1 to 120');
  if (!QUALITIES.includes(quality)) throw new TypeError(`renderScene3d: quality must be one of ${QUALITIES.join(', ')}`);
  if (typeof onProgress !== 'function') throw new TypeError('renderScene3d: onProgress must be a function, told {done, of} as frames land');
  if (signal !== undefined && (typeof signal?.addEventListener !== 'function' || typeof signal.removeEventListener !== 'function')) throw new TypeError('renderScene3d: signal must be an AbortSignal (new AbortController().signal)');
  return {out, renderer: rendererFrom(renderer), quality, signal, onProgress, asked: {...(width === undefined ? {} : {width}), ...(fps === undefined ? {} : {fps})}};
}

/** The scene as it is now, a copy: a drawing takes minutes. One that is not plain data is refused in the planner's words, which say where. */
function sceneFrom(scene) {
  try { return structuredClone(scene); } catch (e) {
    planScene3d(scene);
    throw new TypeError(`renderScene3d: a scene is plain data (numbers, text, lists): ${e.message}`);
  }
}

/**
 * Draw a scene. Gives {frames: [file per frame, in order], fps, size, drawn, kept, plan, findings, record, unsaved}: `drawn`
 * and `kept` count pictures (two moments that look the same are one), `findings` are the planner's, `unsaved` is why the
 * run is not in the log, or null. Rejects when the scene cannot be read, when there is nothing to draw with, or when the
 * renderer cannot go on: what it did draw is kept, and the failed run is in the log.
 */
export async function renderScene3d(scene, options) {
  const {out, onProgress, ...given} = optionsFrom(options);
  const run = {intent: sceneFrom(scene), ...given, storeFor: size => frameStore(out, size), drawn: new Set(), kept: new Set()};
  run.progress = () => { try { onProgress({done: run.kept.size + run.drawn.size, of: run.first.size}); } catch { /* what listens is not the drawing's to mind */ } };
  const trace = narrative(), control = controlDepRecorder();
  let pending = null, sink = null;
  try { pending = pendingRecord(out); sink = fileSink(pending); } catch { /* a record that cannot be kept never costs the drawing */ }
  const executor = new FlowChartExecutor(renderChart(run), explain(true, sink ? {sink} : {}));
  executor.attachCombinedRecorder(trace); executor.attachCombinedRecorder(control);
  let failed = null;
  try { await executor.run(); } catch (e) { failed = {error: withRecord(e, trace)}; }
  try { await sink?.close(); } catch { sink = null; }
  if (failed) { if (pending) dropPending(pending); keepFailedRun(out, 'scene', failed.error); throw failed.error; }
  const record = trace.getEntries().map(({rawValue, ...entry}) => entry), drawn = run.drawn.size, kept = run.kept.size;
  const edges = Object.fromEntries(executor.getSnapshot().commitLog.map(b => [b.runtimeStageId, control.lookup(b.runtimeStageId)]).filter(([, edge]) => edge));
  const unsaved = keepRun(out, {feature: 'scene', summary: `${run.frames.length} frames at ${run.size.join(' × ')}: ${drawn} pictures drawn, ${kept} already there`, record, ...(sink ? {kept: {file: pending, control: edges}} : {})});
  if (pending && (unsaved || !sink)) dropPending(pending);
  return {frames: run.frames, fps: run.fps, size: run.size, drawn, kept, plan: run.plan, findings: run.plan.findings, record, unsaved};
}
