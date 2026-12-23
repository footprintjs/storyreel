/**
 * The check sheet: one picture that shows whether a 3D scene is right, before its film is drawn.
 *
 *   import {checkSheet3d} from 'footprint-storyreel/render3d';
 *   const {file, text} = await checkSheet3d(scene, {out: 'out'});
 *
 * It shows the scene from four sides, eight moments through the film's own camera, and each fault from close by, with what is wrong
 * and what to do: what floats, what sinks in or goes through, which parts have come loose. WHY a sheet: a cup 2 cm over a table
 * and a hand inside a chest are easy to miss in a film and hard to miss here, and it costs twenty small pictures. See README.md beside this file.
 */
import path from 'node:path';
import {askedFrom, sceneFrom} from '../asked.mjs';
import {runKept} from '../run.mjs';
import {sketchRenderer} from '../sketch/index.mjs';
import {frameStore} from '../store.mjs';
import {outputFolder} from '../../files.mjs';
import {sheetChart} from './chart.mjs';
import {tileOf} from './paper.mjs';

export {sheetChart} from './chart.mjs';

const WHO = 'checkSheet3d', USUAL = Object.freeze({name: 'scene', width: 1600, quality: 'draft', metres: 1}), LEAST = 640, NAME = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,63}$/u;

/**
 * Check a scene and draw its sheet, `<out>/<name>.check.png`. Gives {file, text, findings, looked, every, drawn, kept, renderer, plan, record, unsaved}:
 * `text` is the list in words, `findings` the same as data, the worst first, `looked` the moments looked at and `every` the longest
 * stretch between two of them. The sketch draws it when no `renderer` is given. `width` is the sheet's, in pixels. `metres` is how
 * many a unit of the scene is, for the lengths it tells: 1, unless said. WHY not worked out: a scene of one phone says nothing of how big it is.
 */
export async function checkSheet3d(scene, options) {
  const given = options && typeof options === 'object' && !Array.isArray(options) ? {...USUAL, ...options, renderer: options.renderer ?? sketchRenderer()} : options;
  const {out, width, ...shared} = askedFrom(given, WHO, ['name', 'metres'], "checkSheet3d(scene, {out: 'out'})"), {name, metres} = given;
  if (width < LEAST) throw new TypeError(`${WHO}: width is the sheet's, four pictures across: at least ${LEAST} pixels`);
  if (typeof name !== 'string' || !NAME.test(name)) throw new TypeError(`${WHO}: name must be a file's name of 1 to 64 letters, digits, spaces, dots and dashes, not ${JSON.stringify(name)}`);
  if (!(typeof metres === 'number' && Number.isFinite(metres) && metres > 0)) throw new TypeError(`${WHO}: metres must be how many metres a unit of the scene is, above 0: 1 when it is written in metres, 0.01 in centimetres`);
  const run = {who: WHO, intent: sceneFrom(scene, WHO), ...shared, title: name, metres, sheet: width, asked: {width: tileOf(width)}, times: [], keep: [], dryRun: false, storeFor: size => frameStore(out, size), file: path.join(outputFolder(out, []), `${name}.check.png`)};
  const {record, unsaved} = await runKept(sheetChart(run), {out, feature: 'check-scene', said: () => run.text.split('\n')[0]});
  return {file: run.file, text: run.text, findings: run.findings, looked: run.report.looked, every: run.report.every, drawn: run.drawn.size, kept: run.kept.size, renderer: {name: run.renderer.name, version: run.found.version}, plan: run.plan, record, unsaved};
}
