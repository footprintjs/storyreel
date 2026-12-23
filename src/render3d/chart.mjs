// chart — a 3D scene drawn, as a footprintjs flowchart: wiring only (the stages are stages.mjs).
//
//   plan the scene (footprint-story's own chart, mounted whole) → build its shapes → read its pictures → find what draws → is it here?
//     → missing | name each frame
//     → see what is missing → what next? → draw ⟲ see what is missing | stuck | done
//
// It is two halves, for the check sheet (sheet/chart.mjs) plans and draws the same way and looks the scene over between them.
// The planner is mounted, not called, so "why did shot 3 cut" and "why were 40 frames drawn again" are read back from one record.
import {flowChart} from 'footprintjs';
import {scene3dFlow} from 'footprint-story/scene3dflow';
import {buildShapes, readPictures, findRenderer, decideFound, refuseMissing, nameFrames, seeMissing, decideNext, drawPass, refuseStuck, collect} from './stages.mjs';

export const QUIET = Object.freeze({info() {}, warn() {}, error() {}, log() {}, debug() {}});

/** The first half: the scene planned and its shapes built. `run`: {who, intent, pictures, asked: {fps, width}, times, quality, renderer, keep, dryRun, storeFor(size), signal, onProgress}, and where the stages leave the scene and its frames. */
export const planSteps = run => flowChart('what was asked', s => { s.asked = run.asked; s.quality = run.quality; }, 'asked', {description: 'The size, the frames a second and the quality asked for'})
  .addSubFlowChartNext('plan', scene3dFlow(), 'plan the scene', {inputMapper: () => ({intent: run.intent}), outputMapper: out => ({plan: out.plan})})
  .addFunction('build its shapes', buildShapes(run), 'shapes', 'The scene as solids and paints, and how many frames');

/** The second half, added to a chart whose stages have built the scene (`run.built`) and said what to draw (`run.views`): every view drawn, or there already, and `run.frames` their files in order. */
export const drawSteps = (chart, run) => chart
  .addFunction('read its pictures', readPictures(run), 'pictures', 'What its screens and posters show, each known by what it holds')
  .addFunction('find what draws', findRenderer(run), 'find', 'Whether the renderer is here, and which version')
  .addDeciderFunction('is it here', decideFound(run), 'here', 'Go on, or say what to install')
  .addFunctionBranch('missing', 'say why it cannot start', refuseMissing(run), 'Nothing to draw with, or asked to stop already: the run ends with what to do')
  .addFunctionBranch('found', 'name each frame', nameFrames(run), 'Each frame named by everything it shows, so the same picture is drawn once')
  .setDefault('missing').end()
  .addFunction('see what is missing', seeMissing(run), 'look', 'The pictures the store does not have yet; before it is done, every one is looked at again')
  .addDeciderFunction('what next', decideNext(run), 'next', 'Draw some more, stop, or finish')
  .addFunctionBranch('draw', 'draw the next frames', drawPass(run), 'One pass of the renderer: each frame kept as it lands', {loopTo: 'look'})
  .addFunctionBranch('stuck', 'say why it stopped', refuseStuck(run), 'It cannot go on: how far it came and why')
  .addFunctionBranch('done', 'put them in order', collect(run), 'The frames in order, each the file that shows its moment')
  .setDefault('draw').end();

/** The chart of one drawing: a scene's frames. */
export const renderChart = run => drawSteps(planSteps(run), run).setLogger(QUIET).build();
