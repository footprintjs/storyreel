/**
 * storyreel check3d <scene.mjs> …: is everything in a 3D scene where it should be (render3d/sheet · checkSheet3d), as one picture and
 * its list in words. It needs no project: the file is a module that gives the scene. Its run is kept for `storyreel log`. Exit 0 when the scene
 * was checked, whatever was found (some of it may be meant), 1 when it could not be, 2 when the command line is wrong.
 */
import {existsSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {logCall} from './runlog.mjs';
import {errorText} from './oneline.mjs';

export const CHECK3D_USAGE = `storyreel check3d <scene.mjs> [--out dir] [--blender] [--quality draft] [--width 1600] [--metres n] [--json]   is everything in a 3D scene where it should be: one picture of it from four sides, at eight moments and close to the first eight faults, and what is wrong in words (render3d/sheet); it needs no project
             <scene.mjs>  a module whose \`scene\` (or its default) is what renderScene3d takes, or a function that gives it, and whose \`pictures\`, if its models show any, are their files
             --out      the folder to write in (out): <the file's name>.check.png
             --blender  drawn by Blender, with its light and shadow; left out, sketched in this process
             --quality  draft, good or best (draft)
             --width    the picture's width in pixels (1600)
             --metres   how many metres a unit of the scene is, for the lengths it tells (1)
             --json     what was found as JSON, for agents`;

const refuse = message => { console.error(`storyreel check3d: ${message}\n${CHECK3D_USAGE}`); return 2; };
const VALUES = Object.freeze({out: 'a folder', quality: 'draft, good or best', width: 'a number of pixels', metres: 'a number, such as 0.01 for a scene written in centimetres'});

/** What the command line says: {file, json, blender, given: {out, quality, width, metres}}, or {problem}. */
export function readArgs(args) {
  const out = {file: null, json: false, blender: false, given: {}};
  for (let i = 0; i < args.length; i++) {
    const flag = args[i].startsWith('--') ? args[i].slice(2) : null;
    if (flag === null) { if (out.file !== null) return {problem: `it checks one scene: ${JSON.stringify(out.file)} or ${JSON.stringify(args[i])}`}; out.file = args[i]; continue; }
    if (flag === 'json' || flag === 'blender') { out[flag] = true; continue; }
    if (!Object.hasOwn(VALUES, flag)) return {problem: `"${args[i]}" is not understood`};
    const value = args[++i], isNumber = flag === 'width' || flag === 'metres';
    if (value === undefined || value.startsWith('--') || (isNumber && !(/^\d*\.?\d+$/.test(value) && Number(value) > 0))) return {problem: `--${flag} needs ${VALUES[flag]}${value === undefined || value.startsWith('--') ? '' : `, not ${JSON.stringify(value)}`}`};
    out.given[flag] = isNumber ? Number(value) : value;
  }
  return out.file === null ? {problem: 'name the module that gives the scene'} : out;
}

/** A sheet's name from its module's: the file's without its ending, and without what a name cannot have. */
const nameOf = file => path.basename(file, path.extname(file)).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{M}\p{N} ._-]/gu, '').slice(0, 64) || 'scene';

/** The scene a module gives, and the pictures its models show; a picture's path is read beside the module. */
async function sceneIn(file) {
  const at = path.resolve(file);
  if (!existsSync(at)) throw new Error(`there is no file ${at}: name the module that gives the scene`);
  const mod = await import(pathToFileURL(at)).catch(e => { throw new Error(`${file}, or a file it brings in, cannot be read as a module: ${errorText(e)}`, {cause: e}); }), from = mod.scene ?? mod.default, call = v => (typeof v === 'function' ? v() : v), scene = await call(from), pictures = await call(mod.pictures);
  if (!scene || typeof scene !== 'object') throw new Error(`${file} gives no scene: export it, as in  export const scene = {cast, props, acts, shots, models}`);
  return {scene, pictures: pictures && Object.fromEntries(Object.entries(pictures).map(([name, one]) => [name, typeof one === 'string' ? path.resolve(path.dirname(at), one) : one]))};
}

export async function check3dCommand(args) {
  if (args.includes('--help') || args[0] === 'help') { console.log(CHECK3D_USAGE); return 0; }
  const {problem, file, json, blender, given} = readArgs(args);
  if (problem) return refuse(problem);
  try {
    const {scene, pictures} = await sceneIn(file), {checkSheet3d, blenderRenderer} = await import('./render3d/index.mjs'), out = given.out ?? 'out';
    const {file: sheet, text, findings, looked, every, unsaved} = await checkSheet3d(scene, {out, name: nameOf(file), ...given, ...(pictures ? {pictures} : {}), ...(blender ? {renderer: blenderRenderer()} : {})});
    console.log(json ? JSON.stringify({sheet, findings, looked, every}, null, 2) : `${text}\n${sheet}\nhow it was made: ${unsaved ?? logCall(out)}`);
    return 0;
  } catch (e) {
    console.error(`storyreel check3d: ${errorText(e)}`);
    return e instanceof TypeError && /^checkSheet3d: (out|width|quality|metres)/.test(e.message) ? 2 : 1;
  }
}
