/**
 * Blender as what draws a 3D scene (port.mjs): finds it, writes the job as a file, runs `scene.py` in it, and passes each
 * frame on as it lands. Nothing about the scene is decided here or in the Python: it places the shapes it is given.
 *
 *   blenderRenderer({blender?, processes?, fonts?, bloom?})
 *
 *     blender    the program, when it is not on the PATH or in its usual place (or set STORYREEL_BLENDER)
 *     processes  how many Blenders draw at once (1): two finish sooner when the machine has little else to do
 *     fonts      {plain, mono}: font files for a scene's letters; Blender's own letters when left out
 *     bloom      how much very bright things spill light, 0 … 1 (0.15)
 *
 * Blender runs with its factory settings: a person's own preferences and add-ons never change a frame.
 */
import {readFileSync} from 'node:fs';
import {createInterface} from 'node:readline';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {writeOutput} from '../../files.mjs';
import {hashOf, hashBytes} from '../../hash.mjs';
import {spawned, startError, stopProgram} from '../../spawned.mjs';

const SCENE = new URL('scene.py', import.meta.url), CODE = [SCENE, new URL('shapes.py', import.meta.url), new URL('look.py', import.meta.url), new URL('soft.py', import.meta.url)];
/** The oldest Blender whose drawing engine and mesh calls the Python uses. */
export const OLDEST = Object.freeze([4, 2]);
/** Where Blender is when it is not on the PATH. */
const USUAL = {darwin: ['/Applications/Blender.app/Contents/MacOS/Blender'], linux: ['/snap/bin/blender', '/usr/local/blender/blender'], win32: []};
/** What each quality means here: `quick` is Blender's real-time engine, `traced` its path tracer. WHY so few samples for a draft: the shadows are
 *  worked out again for each one, and they are most of a picture's time. A draft shows a little grain for it. */
const QUALITY = Object.freeze({draft: {engine: 'quick', samples: 12}, good: {engine: 'quick', samples: 64}, best: {engine: 'traced', samples: 96}});
const SAID = 12, LINE = 300, GRACE = 3000;
/** The longest Blender may take to say its version (ms). A first start is slow: macOS reads the whole program over. */
const ANSWER = 60_000;
/** What Blender prints last when a script of ours fails: that it did, not why. */
const LEAVING = /^Error: script failed\b/;

/** Kill a program, and stop listening to it. WHY both: a script round Blender that does not `exec` it leaves a Blender we cannot
 *  reach, holding what we listen to, and a run would wait until that had drawn everything. Unheard, it ends at its next frame. */
const cutOff = child => { stopProgram(child); child.stdout?.destroy(); child.stderr?.destroy(); };

/** What a program printed, as {text}, or {why} it did not: not there, failed, silent too long, or told to stop. */
export async function saidBy(command, args, {signal, most = ANSWER} = {}) {
  const {child, finished} = spawned(command, args, {stdio: ['ignore', 'pipe', 'ignore']}), stop = () => cutOff(child);
  let text = '', late = false;
  const timer = setTimeout(() => { late = true; stop(); }, most);
  if (signal?.aborted) stop(); else signal?.addEventListener('abort', stop, {once: true});
  child.stdout?.on('data', bytes => { if (text.length < 4000) text += bytes; });
  try { return (await finished) === 0 ? {text} : {why: `${path.basename(command)} ${args.join(' ')} ${late ? `gave no answer in ${most / 1000} seconds` : 'failed'}`}; } catch (e) { return {why: startError(command, e)}; } finally { clearTimeout(timer); signal?.removeEventListener('abort', stop); }
}

/** One Blender drawing one list of frames. Settles with null, or why it stopped before the end. Its own temp folder is made in
 *  `dir`, which goes when the drawing is over: one that is stopped has no time to remove it. */
async function drawWith(command, jobFile, {dir, signal, wanted, landed}) {
  const {child, finished} = spawned(command, ['-b', '--factory-startup', '-noaudio', '--python-exit-code', '1', '-P', fileURLToPath(SCENE), '--', jobFile], {stdio: ['ignore', 'pipe', 'pipe'], env: {...process.env, TMPDIR: dir, TMP: dir, TEMP: dir}});
  const last = [], keep = line => { if (line.trim()) { last.push(line.slice(0, LINE)); if (last.length > SAID) last.shift(); } };
  let killer = null;
  const stop = () => { stopProgram(child, 'SIGTERM'); killer = setTimeout(() => cutOff(child), GRACE); };
  if (signal?.aborted) stop(); else signal?.addEventListener('abort', stop, {once: true});
  const lines = child.stdout ? createInterface({input: child.stdout, crlfDelay: Infinity}) : null;
  child.stdout?.once('close', () => lines.close());   // it goes on waiting for a line when what it reads is cut off
  const reading = lines ? (async () => {
    for await (const line of lines) {
      const key = /^FRAME ([0-9a-f]{16}) /.exec(line)?.[1];
      if (key && wanted.has(key)) landed(key); else keep(line);
    }
  })() : null;
  reading?.catch(() => {});   // awaited below, once the program has ended
  if (child.stderr) createInterface({input: child.stderr, crlfDelay: Infinity}).on('line', keep);
  try {
    const code = await finished;
    await reading;
    if (code === 0) return null;
    // the reason a Python script gives is its last line that names an error; what follows it is Blender leaving
    const why = last.findLast(l => /^[\w.]*(Error|Exception)\b/.test(l) && !LEAVING.test(l)) ?? last.findLast(l => !LEAVING.test(l)) ?? last.at(-1);
    return `Blender ${code === null ? 'was stopped' : `ended with ${code}`}${why ? `: ${why}` : ''}`;
  } catch (e) { return startError(command, e); } finally { clearTimeout(killer); signal?.removeEventListener('abort', stop); }
}

/** `frames` as `n` runs of neighbours: a run moves only what changed since the frame before. */
const split = (frames, n) => Array.from({length: Math.min(n, frames.length)}, (_, k, of = Math.min(n, frames.length)) => frames.slice(Math.floor(k * frames.length / of), Math.floor((k + 1) * frames.length / of)));

export function blenderRenderer({blender, processes = 1, fonts = {}, bloom = 0.15} = {}) {
  if (blender !== undefined && (typeof blender !== 'string' || !blender)) throw new TypeError('blenderRenderer: blender must be the path of the program');
  if (!Number.isInteger(processes) || processes < 1 || processes > 16) throw new TypeError('blenderRenderer: processes must be a whole number from 1 to 16');
  if (typeof bloom !== 'number' || !(bloom >= 0 && bloom <= 1)) throw new TypeError('blenderRenderer: bloom must be a number from 0 to 1');
  if (!fonts || typeof fonts !== 'object' || Object.entries(fonts).some(([k, v]) => !['plain', 'mono'].includes(k) || typeof v !== 'string')) throw new TypeError('blenderRenderer: fonts must be {plain, mono}, each the path of a font file');
  const wants = blender ?? process.env.STORYREEL_BLENDER, places = wants ? [wants] : ['blender', ...(USUAL[process.platform] ?? [])], faces = Object.fromEntries(Object.entries(fonts).map(([k, v]) => [k, path.resolve(v)]));
  let command = null;
  return Object.freeze({
    name: 'blender',
    async find({signal} = {}) {
      let why = '';
      for (const place of places) {
        if (signal?.aborted) break;
        const said = await saidBy(place, ['--version'], {signal}), version = /^Blender (\d+)\.(\d+)[^\r\n]*/m.exec(said.text ?? '');
        if (!version) { why = said.why ?? `${place} does not say it is Blender`; continue; }
        const [name, major, minor] = [version[0].trim(), Number(version[1]), Number(version[2])];
        if (major < OLDEST[0] || (major === OLDEST[0] && minor < OLDEST[1])) { why = `${name} is older than ${OLDEST.join('.')}`; continue; }
        const letters = {};
        for (const [k, file] of Object.entries(faces)) try { letters[k] = hashBytes(readFileSync(file)); } catch (e) { return {found: false, why: `the font for ${k} letters cannot be read (${e.code ?? e.message}): ${file}`, fix: 'name a font file that is there, or leave it out'}; }
        command = place;
        return {found: true, version: name, fingerprint: hashOf({name, bloom, letters, quality: QUALITY, code: CODE.map(f => hashBytes(readFileSync(f)))})};
      }
      return {found: false, why: `Blender is not here: ${why}`, fix: `install Blender ${OLDEST.join('.')} or newer (blender.org), or say where it is: blenderRenderer({blender: '…'}) or STORYREEL_BLENDER`};
    },
    async draw({scene, frames, dir, size, quality, signal, landed}) {
      if (command === null) throw new Error('blenderRenderer: find() comes before draw(): it says which Blender this is');
      const same = {dir, size, scale: scene.metres, quality: {name: quality, ...QUALITY[quality]}, bright: scene.bright, sky: scene.sky, lights: scene.lights, bloom, fonts: faces, paints: scene.paints, objects: scene.objects};
      const shown = new Set(frames.flatMap(f => Object.values(f.pictured))), pictures = {};
      for (const key of shown) { pictures[key] = path.join(dir, `picture-${key}.png`); writeOutput(pictures[key], scene.pictures[key].bytes); }
      const stopped = await Promise.all(split(frames, processes).map((own, k) => {
        const jobFile = path.join(dir, `job-${k}.json`);
        writeOutput(jobFile, JSON.stringify({...same, pictures, frames: own}));
        return drawWith(command, jobFile, {dir, signal, wanted: new Set(own.map(f => f.key)), landed: key => landed(key, path.join(dir, `${key}.png`))});
      }));
      return {trouble: stopped.find(Boolean) ?? null};
    },
  });
}
