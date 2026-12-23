/**
 * The pictures a scene's sheets show: a screen, a poster, a label. A model says a picture's name (footprint-story/model3d);
 * which file that is, is told here, `{poster: 'art/poster.png'}`, or given as the bytes of a PNG.
 *
 * WHY each is known by what it holds from here on: a frame's name must say what is on its screens, so a file drawn anew
 * under the same name redraws the frames that show it and no others, and one that only moved redraws none.
 */
import {readFileSync} from 'node:fs';
import {drawScene3d} from 'footprint-story/scene3d';
import {hashBytes} from '../hash.mjs';
import {pictureIn, sizeIn} from './png.mjs';

/** The widest and highest a picture may be, in pixels. */
const MOST = 8192;

/** The pictures given, checked for what they are: names, each with a file, or bytes. WHY bytes are copied: whoever gave them may fill them anew while a scene is drawn. */
export function picturesFrom(given, who) {
  if (given === undefined) return {};
  if (!given || typeof given !== 'object' || Array.isArray(given)) throw new TypeError(`${who}: pictures must be files by the names the models call them: use {poster: 'poster.png'}`);
  for (const [name, one] of Object.entries(given)) if (!(typeof one === 'string' && one) && !(one instanceof Uint8Array)) throw new TypeError(`${who}: pictures.${name} must be a PNG file's path, or its bytes`);
  return Object.fromEntries(Object.entries(given).map(([name, one]) => [name, typeof one === 'string' ? one : new Uint8Array(one)]));
}

/** One picture read: {key, width, height, bytes, read()}, `key` its name by what it holds and `read()` its pixels. */
function pictureFor(name, one, who) {
  const from = typeof one === 'string' ? one : `the bytes of "${name}"`, refuse = why => { throw new Error(`${who}: the picture "${name}" (${from}) cannot be shown: ${why} — give an 8-bit RGB or RGBA PNG, not interlaced`); };
  let bytes = one;
  if (typeof one === 'string') try { bytes = readFileSync(one); } catch (e) { refuse(e?.code === 'ENOENT' ? 'there is no such file' : `it cannot be read (${e?.message ?? e})`); }
  return Object.freeze({key: hashBytes(bytes), ...sizeIn(bytes, refuse, MOST), bytes, read: () => pictureIn(bytes, refuse)});
}

/**
 * The pictures a built scene shows, read now: {keys: {name: key}, shown: {key: picture}}. A name a model calls and nobody
 * gave is refused; one given and not shown is left alone, for another scene of the same models may show it.
 */
export function picturesOf(built, given, who) {
  const missing = built.pictures.filter(name => !Object.hasOwn(given, name));
  if (missing.length) throw new Error(`${who}: its models show ${missing.slice(0, 8).map(n => `"${n}"`).join(', ')}${missing.length > 8 ? ` and ${missing.length - 8} more` : ''}, and no such picture is given: use pictures: {${JSON.stringify(missing[0])}: 'file.png'}`);
  const read = built.pictures.map(name => [name, pictureFor(name, given[name], who)]);
  return Object.freeze({keys: Object.freeze(Object.fromEntries(read.map(([name, one]) => [name, one.key]))), shown: Object.freeze(Object.fromEntries(read.map(([, one]) => [one.key, one])))});
}

/** One frame as a renderer is given it: drawScene3d's at `t`, each sheet's picture by its key. `camera` looks in place of the scene's own, and `near` cuts away what is nearer to it. */
export function frameAt(built, {keys}, {t, camera, near}) {
  const drawn = drawScene3d(built, t, camera);
  return {...drawn, ...(near === undefined ? {} : {near}), pictured: Object.fromEntries(Object.entries(drawn.pictured).map(([sheet, name]) => [sheet, keys[name]]))};
}
