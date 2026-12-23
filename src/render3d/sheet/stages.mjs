/** What each stage of a check sheet does (the chart, chart.mjs, is wiring only). As the drawing's own stages, each writes on the scope what it found, in numbers and words, and leaves the bulky things on `run`. */
import {writeOutput} from '../../files.mjs';
import {faultsOf, momentsOf, sidesOf} from './views.mjs';
import {findingsOf, textOf, verdictOf} from './words.mjs';
import {sheetOf} from './paper.mjs';

/** What was found put in one list, and the views that show it: four sides, moments through the film's camera, and each of the first faults from close by. */
export const chooseViews = run => s => {
  run.report = structuredClone(s.$getValue('report')); run.findings = findingsOf(run.plan, run.report);
  run.views = [...sidesOf(run.plan), ...momentsOf(run.plan), ...faultsOf(run.findings)];
  s.verdict = verdictOf(run.findings, run.report); s.found = run.findings.map((f, i) => `${i + 1}. ${f.message}`).join(' ') || 'nothing'; s.views = run.views.length;
};

/** The pictures on one sheet, written whole or not at all. */
export const laySheet = run => async s => {
  const png = await sheetOf({title: run.title, cells: run.views.map((view, i) => ({...view, file: run.frames[i]})), findings: run.findings, report: run.report, size: run.size, width: run.sheet});
  writeOutput(run.file, png); run.text = textOf(run.findings, run.report);
  s.file = run.file; s.bytes = png.length;
};
