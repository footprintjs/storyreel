// chart — a check sheet of a 3D scene, as a footprintjs flowchart: wiring only (the stages are stages.mjs and the drawing's own).
//
//   plan the scene → build its shapes → is everything where it should be (footprint-story's own chart, mounted whole)
//     → choose what to show → [draw it, the steps a film's frames take: ../chart.mjs · drawSteps] → lay it on one sheet
import {checkScene3dFlow} from 'footprint-story/scene3dflow';
import {QUIET, drawSteps, planSteps} from '../chart.mjs';
import {chooseViews, laySheet} from './stages.mjs';

/** The chart of one sheet. `run` is a drawing's (../chart.mjs), and {title, file, metres, sheet: its width in pixels}. */
export function sheetChart(run) {
  const looked = planSteps(run)
    .addSubFlowChartNext('check', checkScene3dFlow(() => run.built), 'look it over', {inputMapper: () => ({asked: {metres: run.metres}}), outputMapper: out => ({report: out.report})})
    .addFunction('choose what to show', chooseViews(run), 'views', 'Four sides, moments through the film’s own camera, and the first eight faults from close by');
  return drawSteps(looked, run).addFunction('lay it on one sheet', laySheet(run), 'sheet', 'The pictures in rows, each with its words').setLogger(QUIET).build();
}
