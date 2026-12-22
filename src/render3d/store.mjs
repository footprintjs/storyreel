/**
 * Where drawn frames are kept: `<out>/.storyreel/render3d/<name>.png`, each under the name that says what it shows
 * (keys.mjs). A frame is in the store whole or not at all: a renderer draws into a folder of its own, and a file is moved
 * here only once it is a complete PNG of the size asked for. So a renderer that is stopped half way, or stops itself, costs
 * the frames it had not finished and no others.
 *
 *   frameStore(out, size) → {dir, file(key), has(key), take(key, from), workFolder(), prune(used)}
 */
import {closeSync, fstatSync, lstatSync, openSync, readSync, readdirSync, realpathSync, rmSync} from 'node:fs';
import path from 'node:path';
import {outputFolder, writeOutput} from '../files.mjs';
import {makeScratch, sweepScratch} from '../scratch.mjs';

export const FRAMES = Object.freeze(['.storyreel', 'render3d']);
/** The most the store keeps, in bytes: past it the oldest frames go, never one the last drawing used. */
export const FRAMES_MOST = 4 * 1024 ** 3;
/** A frame younger than this (ms) is never dropped: another drawing into the same folder may be waiting for its last one. */
export const FRAMES_YOUNG = 60 * 60 * 1000;

const KEY = /^[0-9a-f]{16}$/, WORK = 'work';
const START = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
const END = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);

/** Whether `file` lies in the folder `dir`, links followed: a store moves what it takes, so it takes only a renderer's own. */
export function isInside(dir, file) {
  const from = path.relative(realpathSync(dir), realpathSync(path.dirname(file)));
  return !path.isAbsolute(from) && from.split(path.sep)[0] !== '..';
}

/**
 * The [width, height] of a whole PNG file a film can show (8-bit RGB or RGBA, not interlaced: png.mjs), or null: one of
 * another kind or cut short, one that is not a plain file or cannot be read, or no file at all.
 */
export function pngSize(file) {
  if (!lstatSync(file, {throwIfNoEntry: false})?.isFile()) return null;
  let fd;
  try { fd = openSync(file, 'r'); } catch { return null; }
  try {
    const {size} = fstatSync(fd), head = Buffer.alloc(29), tail = Buffer.alloc(END.length);
    if (size < head.length + tail.length || readSync(fd, head, 0, head.length, 0) !== head.length || readSync(fd, tail, 0, tail.length, size - tail.length) !== tail.length) return null;
    const plain = head[24] === 8 && (head[25] === 2 || head[25] === 6) && head[28] === 0;
    return plain && head.subarray(0, START.length).equals(START) && tail.equals(END) ? [head.readUInt32BE(16), head.readUInt32BE(20)] : null;
  } finally { closeSync(fd); }
}

/** The store in `out`, for frames of `size`. */
export function frameStore(out, [w, h]) {
  const dir = outputFolder(out, FRAMES), fits = file => { const seen = pngSize(file); return seen !== null && seen[0] === w && seen[1] === h; };
  sweepScratch(dir, WORK);
  const file = key => { if (!KEY.test(key)) throw new Error(`frameStore: ${JSON.stringify(key)} is not a frame's name`); return path.join(dir, `${key}.png`); };
  return {
    dir, file,
    has: key => fits(file(key)),
    /** A drawn file moved in under its name; false, and left where it is, when it is not a whole picture of the size. */
    take(key, from) { if (!fits(from)) return false; writeOutput(file(key), {move: from}); return true; },
    /** A new folder for one renderer to draw in, inside the store's (so a finished frame moves by a rename). */
    workFolder: () => makeScratch(dir, WORK),
    /** Drop the oldest frames until the store holds at most `most` bytes; never one of `used`, nor a young one. Gives how many went. */
    prune(used, most = FRAMES_MOST, now = Date.now()) {
      const kept = new Set(used), all = readdirSync(dir).filter(n => n.endsWith('.png') && KEY.test(n.slice(0, -4))).map(n => ({key: n.slice(0, -4), st: lstatSync(path.join(dir, n), {throwIfNoEntry: false})})).filter(x => x.st?.isFile());
      let bytes = all.reduce((sum, x) => sum + x.st.size, 0), gone = 0;
      for (const x of all.filter(y => !kept.has(y.key) && now - y.st.mtimeMs > FRAMES_YOUNG).sort((a, b) => a.st.mtimeMs - b.st.mtimeMs)) {
        if (bytes <= most) break;
        rmSync(file(x.key), {force: true}); bytes -= x.st.size; gone++;
      }
      return gone;
    },
  };
}
