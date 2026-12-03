/**
 * The project's run log: one door to how every result was made. Each feature that runs on a footprintjs flowchart keeps
 * its record (every stage, what it wrote, every decide() with the rule that matched and the values it read), and saves
 * it in the project's out folder, beside the renders and their cache: `<out>/.storyreel/runs/<time>-<feature>.<6 hex>.json`
 * (its id: the name without .json — a run's number moves when another is saved, its id never).
 * `storyreel log` lists them newest first and prints one run, short by default, so a person or an agent walks a result
 * back through the record instead of re-running it or looking at pictures. The render's own making-of.json in that
 * folder is listed beside them. A run that failed leaves its record too, with what it failed on.
 *
 *   saveRun(out, {feature, summary, record, verdicts?, failure?, maps?, motions?, cameras?, choreographies?, worlds?})  → the file written (a feature keeps its newest RUNS_KEPT)
 *                                                         maps, motions, cameras: a check's map, motion and camera runs, each record moved beside the run (mapRecordBeside, motionRecordBeside, cameraRecordBeside)
 *   keepRun(out, run, {saved?})                           → null, or why it was not saved (saved(id): told the id once saved): what a feature calls, for its answer is the result and the run a record beside it
 *   keepFailedRun(out, feature, error, summary?)          → the same, for an error carrying its record (withRecord)
 *   withRecord(error, trace)                              → the error, carrying the record so far (error.record)
 *   logCall(folder)                                       → the call that reads a folder's runs, to print
 *   listRuns(out)                                         → [{n, id, feature, at, summary, entries, verdicts, file}] newest first
 *   logText(out, {run?, only?, check?, all?})             → the list (the newest RUNS_LISTED), or one run as text
 *
 * One run reads four ways (`only`):
 *   (default)   each stage once: what it wrote, what it decided and the values the decision read
 *   decisions   only the decisions (decide() and select()), each with what it read
 *   errors      only the errors
 *   steps       every entry as the record says it
 * and `check` prints one verdict's evidence in full: everything its check measured (each faint word, each broken part).
 *
 * A record keeps each entry's words (text), its kind and its stage; never a value it carried (rawValue: a live object,
 * possibly large), so a saved run holds what the record SAYS, as the narrative says it. Those words include short
 * summaries of the values read and written (footprintjs says a string of up to 80 characters as it is, an object by its
 * keys): a chart that handles a private value redacts it (footprintjs redaction) before its narrative says it. A
 * verdict's evidence is the check's own measured values, kept as data. What the log reads back it reads as a file someone else
 * may have put there: only a plain file, bounded, of the shape saveRun writes, its text shown as plain lines.
 */
import {readdirSync, existsSync, lstatSync, rmSync} from 'node:fs';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {outputFolder, writeOutput, readPlainFile} from './files.mjs';

/** Where the runs live, inside the out folder. */
export const RUNS = Object.freeze(['.storyreel', 'runs']);
/** How many runs a project keeps of each feature: saving one more drops that feature's oldest, so many of one never push out another's. */
export const RUNS_KEPT = 50;
/** How many runs the list shows by default (all: every one). */
export const RUNS_LISTED = 10;
/** How many lines one run prints by default (all: every one). */
export const LOG_LINES = 40;
/** How long one line printed runs before it is cut (… marks the cut; all: whole), and the most a saved run keeps of one entry's words, of its summary and of what it failed on. */
export const LINE_CHARS = 400, ENTRY_CHARS = 4000, SAID_CHARS = 2000;
/** The ways to read one run (`only`), the default first. */
export const VIEWS = Object.freeze(['stages', 'decisions', 'errors', 'steps']);
const RUN_FILE = /^\d{4}-\d\d-\d\dT[\d-]+Z-([a-z][a-z-]{0,30})\.[0-9a-f]{6}\.json$/;
/** The most bytes a saved run holds (its record is cut to fit, the cut counted), and the most read of a render's making-of.json: more is not ours, and not read. */
export const RUN_MOST = 1024 * 1024, MAKING_OF_MOST = 32 * 1024 * 1024;
const FEATURE = /^[a-z][a-z-]{0,30}$/;
/** Text read from a file, made one plain line: control, line-separator and bidi-override characters become spaces. */
const oneLine = x => String(x).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g, ' ');

/** A record's entries as words: {type, text, depth, stage, id} each (a line break in the text kept as ⏎), nothing it carried. */
export const plainEntries = record => (record ?? []).map(e => ({type: String(e.type), text: String(e.text ?? '').replace(/\r?\n/g, '⏎'), depth: e.depth ?? 0,
  stage: e.stageName ?? e.stageId ?? null, id: e.stageId ?? null}));

/** Verdicts as the run keeps them: {check, label, verdict, why, measured, summary?} each, the measured values as data. */
const plainVerdicts = verdicts => (verdicts ?? []).map(v => ({check: v.check, label: v.label, verdict: v.verdict, why: v.why ?? '', measured: v.measured ?? {}, ...(v.summary ? {summary: v.summary} : {})}));

const cut = (text, most = LINE_CHARS) => (text.length > most ? `${text.slice(0, most - 1)}…` : text);

/**
 * A run as the file holds it, one entry a line, at most RUN_MOST bytes: each entry's words cut to ENTRY_CHARS, its first
 * entries kept while they fit and the others counted (`omitted`), what it failed on always.
 */
function runText(run, entries, failure) {
  const line = e => JSON.stringify({...e, text: cut(e.text, ENTRY_CHARS)}), bytes = Buffer.byteLength;
  const last = failure ? [line({type: 'error', text: oneLine(failure), depth: 0, stage: null, id: null})] : [];
  const head = JSON.stringify(run).slice(0, -1), kept = [];
  let room = RUN_MOST - bytes(head) - last.reduce((n, l) => n + bytes(l) + 2, 0) - 64;   // 64: the brackets, the keys and the count around them
  for (const e of entries) {
    const text = line(e), size = bytes(text) + 2;
    if (size > room) break;
    kept.push(text); room -= size;
  }
  const omitted = entries.length - kept.length;
  return `${head},"entries":[\n${[...kept, ...last].join(',\n')}\n]${omitted ? `,"omitted":${omitted}` : ''}}`;
}

/** A run's verdicts as it keeps them: what they measured kept unless it would crowd out the record, then dropped and said (`dropped`). */
function keptVerdicts(verdicts) {
  const plain = plainVerdicts(verdicts).slice(0, 50).map(v => ({...v, why: cut(v.why, SAID_CHARS), ...(v.summary ? {summary: cut(v.summary, SAID_CHARS)} : {})}));
  return Buffer.byteLength(JSON.stringify(plain)) <= RUN_MOST / 2 ? plain : plain.map(v => ({...v, measured: {}, dropped: true}));
}

/** A run's record file, beside the run's own: the same name, ending .record.jsonl. */
export const recordBeside = runFile => runFile.replace(/\.json$/, '.record.jsonl');
/** Where a run writes its record while it runs: a name of its own in the runs folder, moved beside the run when it is saved (saveRun, `kept.file`). */
export function pendingRecord(out) {
  const dir = outputFolder(out, RUNS);
  // a check that was killed left its pending record: what is an hour old belongs to no check still running
  try { for (const stale of readdirSync(dir).filter(n => PENDING.test(n))) { const at = lstatSync(path.join(dir, stale), {throwIfNoEntry: false}); if (at?.isFile() && Date.now() - at.mtimeMs > PENDING_FOR) rmSync(path.join(dir, stale), {force: true}); } } catch { /* the next check clears it */ }
  return path.join(dir, `pending-${randomBytes(6).toString('hex')}.record.jsonl`);
}
const PENDING = /^pending-[0-9a-f]{12}\.record\.jsonl$/, PENDING_FOR = 60 * 60 * 1000;
/** A record that was written for a run never saved (the run threw, or could not be saved): removed, never throwing. */
export const dropPending = file => { try { rmSync(file, {force: true}); } catch { /* nothing reads a pending file */ } };

/** Which decision let which step run, as a run keeps it: {step: {deciderId, label?}}, plain and bounded. */
const CONTROL_MOST = 2000;
const keptControl = control => Object.fromEntries(Object.entries(control ?? {}).filter(([, edge]) => edge && typeof edge.deciderId === 'string').slice(0, CONTROL_MOST)
  .map(([step, edge]) => [cut(oneLine(step), 200), {deciderId: cut(oneLine(edge.deciderId), 200), ...(typeof edge.label === 'string' ? {label: cut(oneLine(edge.label), SAID_CHARS)} : {})}]));
/** The same, read back from a file: only what keptControl writes. */
const readControl = control => (control && typeof control === 'object' && !Array.isArray(control) ? keptControl(Object.fromEntries(Object.entries(control).slice(0, CONTROL_MOST))) : {});

/**
 * A map's record file, beside the run's own: `<run>.map-<k>.record.jsonl`, k its place in the run's list of maps. WHY a
 * file each: a record holds one run (footprint-story/record · WHY_LIMITS), and each map flow is a run of its own. WHY
 * by number: a world's name is the recipe's; a file's name is never made from it.
 */
export const mapRecordBeside = (runFile, k) => runFile.replace(/\.json$/, `.map-${k}.record.jsonl`);
/** A world's moves' record file (check/motions.mjs), the same way: `<run>.motion-<k>.record.jsonl`, by place, never by name. */
export const motionRecordBeside = (runFile, k) => runFile.replace(/\.json$/, `.motion-${k}.record.jsonl`);
/** The focus's flights' record file (check/cameras.mjs), the same way: `<run>.camera-<k>.record.jsonl`. */
export const cameraRecordBeside = (runFile, k) => runFile.replace(/\.json$/, `.camera-${k}.record.jsonl`);
/** A planned world's plan record (check/choreographies.mjs), the same way: `<run>.choreography-<k>.record.jsonl`. */
export const choreographyRecordBeside = (runFile, k) => runFile.replace(/\.json$/, `.choreography-${k}.record.jsonl`);
const MAP_RECORD = /\.(?:map|motion|camera|choreography)-\d{1,3}\.record\.jsonl$/;
/** How many maps a run keeps (check/maps.mjs · MAPS_MOST runs no more), and the most worlds it names. */
export const MAPS_KEPT = 32, WORLDS_KEPT = 300;
/** A world's name as a run keeps it: its recipe path, made by the compile (`story`, `whiteboard`, `stages[3]`), never other text. */
export const WORLD_NAME = /^(?:story|whiteboard|stages\[\d{1,5}\])$/;
const kitName = kit => cut(oneLine(String(kit ?? '')), 60);
/** What flies a camera, as a run keeps its name: the film's focus (check/cameras.mjs), never other text. */
export const CAMERA_NAME = /^focus$/;
/** The maps a run keeps: {name, kit, control, differs?} each, bounded; `differs` where the map flow's map parted from the kit's (check/maps.mjs). A camera run is kept the same way, named as CAMERA_NAME allows. */
const keptMaps = (maps, named = WORLD_NAME) => (maps ?? []).filter(m => m && named.test(m.name)).slice(0, MAPS_KEPT)
  .map(m => ({name: m.name, kit: kitName(m.kit), control: keptControl(m.control), ...(typeof m.differs === 'string' ? {differs: cut(oneLine(m.differs), SAID_CHARS)} : {})}));
/** The worlds a run's film has, {name: kit} (film.drawnBy): what a question about a map it does not keep is answered with. */
const keptWorlds = worlds => Object.fromEntries(Object.entries(worlds ?? {}).filter(([name]) => WORLD_NAME.test(name)).slice(0, WORLDS_KEPT).map(([name, kit]) => [name, kitName(kit)]));
/**
 * The same, read back from a file: only what keptMaps writes, each with its record file when it is there (`beside`:
 * where the k-th one's record lies). A world's moves are kept in the same shape (check/motions.mjs), so read the same way.
 */
const readMaps = (maps, file, beside = mapRecordBeside, named = WORLD_NAME) => (Array.isArray(maps) && maps.length <= MAPS_KEPT ? keptMaps(maps.filter(m => m && typeof m === 'object' && typeof m.name === 'string'), named) : [])
  .map((m, k) => ({...m, ...(existsSync(beside(file, k)) ? {recordFile: beside(file, k)} : {})}));
const readWorlds = worlds => (worlds && typeof worlds === 'object' && !Array.isArray(worlds) ? keptWorlds(Object.fromEntries(Object.entries(worlds).slice(0, WORLDS_KEPT))) : {});

/** What a check keeps for the check after it (check/problems.mjs · sinceLast): its verdict, its round and its problems' keys, bounded. */
const CHECK_KEYS = 300, CHECK_KEY = 200;
const keptCheck = c => ({film: cut(String(c.film ?? ''), 40), verdict: String(c.verdict), round: Number.isInteger(c.round) && c.round > 0 ? c.round : 1, keys: (c.keys ?? []).slice(0, CHECK_KEYS).map(k => cut(String(k), CHECK_KEY))});
/** The same, read back from a file: null when it is not as keptCheck writes it. */
const readCheck = c => (c && typeof c === 'object' && typeof c.verdict === 'string' && Number.isInteger(c.round) && c.round > 0 && Array.isArray(c.keys) && c.keys.length <= CHECK_KEYS && c.keys.every(k => typeof k === 'string' && k.length <= CHECK_KEY)
  ? {film: typeof c.film === 'string' ? oneLine(c.film).slice(0, 40) : '', verdict: oneLine(c.verdict), round: c.round, keys: c.keys.map(oneLine)} : null);

/**
 * Save one run of a feature into the out folder's runs: {feature, summary, record, verdicts?, failure?} — `failure` what
 * it failed on, said in its summary and as its last entry. Returns the file written.
 */
export function saveRun(out, {feature, summary = '', record = [], verdicts = null, failure = null, check = null, kept = null, maps = null, motions = null, cameras = null, choreographies = null, worlds = null, at = new Date()}) {
  if (!FEATURE.test(feature)) throw new Error(`saveRun: feature is a short lowercase name (review, render, breakdown), not ${JSON.stringify(feature)}`);
  const dir = outputFolder(out, RUNS), stamp = at.toISOString().replace(/[:.]/g, '-');
  const file = path.join(dir, `${stamp}-${feature}.${randomBytes(3).toString('hex')}.json`);   // two saves in one millisecond: two runs
  const fail = failure === null ? null : cut(String(failure), SAID_CHARS), said = cut(String(summary), SAID_CHARS);
  writeOutput(file, runText({feature, at: at.toISOString(), summary: fail === null ? said : `${said ? `${said} — ` : ''}failed: ${fail}`, ...(verdicts ? {verdicts: keptVerdicts(verdicts)} : {}), ...(check ? {check: keptCheck(check)} : {}), ...(kept ? {control: keptControl(kept.control)} : {}),
    ...(worlds ? {worlds: keptWorlds(worlds)} : {}), ...(maps ? {maps: keptMaps(maps)} : {}), ...(motions ? {motions: keptMaps(motions)} : {}), ...(cameras ? {cameras: keptMaps(cameras, CAMERA_NAME)} : {}), ...(choreographies ? {choreographies: keptMaps(choreographies)} : {})}, plainEntries(record), fail));
  // the run's own record, written as it ran (a file beside the run's, under its name): what `log --why` walks back over
  if (kept?.file) try { writeOutput(recordBeside(file), {move: kept.file}); } catch { /* the run is saved; it says it kept no record */ }
  // each map's record (check/maps.mjs), by its place in the list keptMaps wrote: a map whose file is not there kept none
  keptMaps(maps).forEach((m, k) => { const from = maps.find(x => x?.name === m.name)?.file; if (from) try { writeOutput(mapRecordBeside(file, k), {move: from}); } catch { /* that map says it kept no record */ } });
  // each world's moves' record (check/motions.mjs), the same way
  keptMaps(motions).forEach((m, k) => { const from = motions.find(x => x?.name === m.name)?.file; if (from) try { writeOutput(motionRecordBeside(file, k), {move: from}); } catch { /* those moves say they kept no record */ } });
  // the focus's flights' record (check/cameras.mjs), the same way
  keptMaps(cameras, CAMERA_NAME).forEach((m, k) => { const from = cameras.find(x => x?.name === m.name)?.file; if (from) try { writeOutput(cameraRecordBeside(file, k), {move: from}); } catch { /* those flights say they kept no record */ } });
  // each planned world's plan record (check/choreographies.mjs), the same way
  keptMaps(choreographies).forEach((m, k) => { const from = choreographies.find(x => x?.name === m.name)?.file; if (from) try { writeOutput(choreographyRecordBeside(file, k), {move: from}); } catch { /* that plan says it kept no record */ } });
  dropOldRuns(dir, feature, path.basename(file));
  return file;
}

/** Keep a feature's newest RUNS_KEPT runs: its older ones (plain files named as its runs, nothing else in the folder) go — never `kept`, the one just written. */
function dropOldRuns(dir, feature, kept) {
  try {
    // two processes may drop at once: one file gone under the other is no failure, and the run itself is saved by now
    const runs = readdirSync(dir).filter(n => n !== kept && RUN_FILE.exec(n)?.[1] === feature && lstatSync(path.join(dir, n), {throwIfNoEntry: false})?.isFile()).sort();
    const maps = readdirSync(dir).filter(n => MAP_RECORD.test(n));
    for (const name of runs.slice(0, Math.max(0, runs.length - (RUNS_KEPT - 1)))) {
      rmSync(path.join(dir, name), {force: true}); rmSync(recordBeside(path.join(dir, name)), {force: true});
      for (const map of maps.filter(n => ['map', 'motion', 'camera'].some(kind => n.startsWith(`${name.slice(0, -'.json'.length)}.${kind}-`)))) rmSync(path.join(dir, map), {force: true});
    }
  } catch { /* the next run drops what this one could not */ }
}

/**
 * Save a run a feature has made, never throwing: the feature's answer is the result and its run a record beside it, so
 * a run that cannot be saved (an out folder others can change, a read-only disk) never costs the answer. Returns null,
 * or why it was not saved, for the feature to say. `saved(id)`: told the run's id once it is saved, for a feature
 * whose answer offers a call that names it (an offered call names a run by its id: its number moves).
 */
export function keepRun(out, run, {saved = null} = {}) {
  let file;
  try { file = saveRun(out, run); } catch (e) { return `this ${run.feature}'s run was not saved for storyreel log: ${e?.message ?? e}`; }
  try { saved?.(path.basename(file, '.json')); } catch { /* the run is saved: what the feature does with its id is its own */ }
  return null;
}

/** Whatever was thrown, in words: never a throw itself. */
function thrownText(error) {
  try { return String(error?.message ?? error); } catch { return 'something that cannot be said in words was thrown'; }
}

/**
 * What a failed run leaves: the error's record (withRecord) and what it failed on. An error that carries no record ran
 * no chart: it is a refusal that says all there is. Called on an error's way out, so it never throws in its place.
 */
export function keepFailedRun(out, feature, error, summary = '') {
  try { return error?.record ? keepRun(out, {feature, summary, record: error.record, failure: thrownText(error)}) : null; } catch { return null; }
}

/**
 * The error on its way out of a run, carrying the record so far (error.record: its narrative, without live values, as
 * JSON holds it). Always the same error back, whatever was thrown (frozen, a Proxy, not an object): it never replaces it.
 */
export function withRecord(error, trace) {
  try {
    if (error && typeof error === 'object' && !('record' in error)) error.record = JSON.parse(JSON.stringify(trace.getEntries().map(({rawValue, ...entry}) => entry)));
  } catch { /* the error itself is what the caller must see */ }
  return error;
}

/** The call that reads the runs in a folder, as a person types it: what a feature with no project says when it is done. */
export const logCall = folder => `storyreel log --folder ${/^[\w./+:@-]+$/.test(folder) ? folder : `'${String(folder).replace(/'/g, "'\\''")}'`}`;

/** The last check kept in a project's runs for one film (`film`: what the check called it), as the next check compares with it: {film, verdict, round, keys}, or null. */
export const lastCheck = (out, film = '') => listRuns(out).find(run => run.feature === 'check' && run.check && run.check.film === film)?.check ?? null;

/**
 * A file of the runs folder read as a saved run, or null when it is not one. Read only as a plain file of at most
 * RUN_MOST bytes (files.mjs · readPlainFile: never through a link, never a FIFO), then checked for the shape saveRun
 * writes; every string it shows made one plain line, so a file cannot draw lines of its own in the log.
 */
function savedRun(file) {
  const r = JSON.parse(readPlainFile(file, {most: RUN_MOST, fix: 'a saved run is a file StoryReel wrote'}) ?? 'null');
  if (!r || typeof r !== 'object' || !FEATURE.test(r.feature) || typeof r.at !== 'string' || Number.isNaN(Date.parse(r.at)) || !Array.isArray(r.entries)) return null;
  if (!r.entries.every(e => e && typeof e.type === 'string' && typeof e.text === 'string')) return null;
  if (r.verdicts !== undefined && !(Array.isArray(r.verdicts) && r.verdicts.every(v => v && typeof v.check === 'string' && v.measured && typeof v.measured === 'object'))) return null;
  return {id: path.basename(file, '.json'), feature: r.feature, at: new Date(r.at).toISOString(), summary: oneLine(r.summary ?? ''), file, entries: readEntries(r.entries),
    ...(Number.isInteger(r.omitted) ? {omitted: r.omitted} : {}), ...(readCheck(r.check) ? {check: readCheck(r.check)} : {}),
    ...(existsSync(recordBeside(file)) ? {recordFile: recordBeside(file), control: readControl(r.control)} : {}),
    ...(r.maps !== undefined ? {maps: readMaps(r.maps, file)} : {}), ...(r.motions !== undefined ? {motions: readMaps(r.motions, file, motionRecordBeside)} : {}),
    ...(r.cameras !== undefined ? {cameras: readMaps(r.cameras, file, cameraRecordBeside, CAMERA_NAME)} : {}), ...(r.choreographies !== undefined ? {choreographies: readMaps(r.choreographies, file, choreographyRecordBeside)} : {}), ...(r.worlds !== undefined ? {worlds: readWorlds(r.worlds)} : {}),
    ...(r.verdicts ? {verdicts: r.verdicts.map(v => ({check: oneLine(v.check), label: oneLine(v.label ?? v.check), verdict: oneLine(v.verdict ?? ''), why: oneLine(v.why ?? ''), measured: v.measured, ...(v.dropped === true ? {dropped: true} : {}), ...(v.summary ? {summary: oneLine(v.summary)} : {})}))} : {})};
}

/** Entries read back from a file: each string shown made one plain line. */
const readEntries = entries => entries.map(e => ({type: e.type, text: oneLine(e.text), depth: Number.isInteger(e.depth) ? Math.max(0, Math.min(e.depth, 4)) : 0,
  stage: typeof e.stage === 'string' ? oneLine(e.stage) : null, id: typeof e.id === 'string' ? oneLine(e.id) : null}));

/**
 * A render's making-of.json, as a run (read as savedRun reads, at most MAKING_OF_MOST bytes): the records it holds, each
 * the entries a record of a run holds, taken as words — the film's own run (`pipeline`), the compile (`compile`), the
 * song's beat map and fit (`music`, pipeline.mjs) — and, when it failed (making-of.failed.json), what it failed on.
 */
function renderRun(file) {
  const made = JSON.parse(readPlainFile(file, {most: MAKING_OF_MOST, fix: 'a making-of.json is a file the render wrote'}) ?? 'null');
  if (!made || typeof made !== 'object') return null;
  const records = [made.pipeline, made.compile, made.music?.beats?.record, made.music?.fit?.record].filter(Array.isArray).flat().filter(e => e && typeof e.type === 'string' && typeof e.text === 'string');
  const failure = typeof made.failed?.error === 'string' ? oneLine(made.failed.error) : null;
  const at = typeof made.made === 'string' && !Number.isNaN(Date.parse(made.made)) ? new Date(made.made) : lstatSync(file).mtime;
  return {id: path.basename(file, '.json'), feature: 'render', at: at.toISOString(), summary: failure ? `failed: ${failure}` : oneLine(made.out ?? 'a render'), file,
    entries: [...readEntries(plainEntries(records)), ...(failure ? [{type: 'error', text: failure, depth: 0, stage: null, id: null}] : [])]};
}

/** The runs in the out folder, newest first, numbered from 1: the saved ones and the render's making-of.json. */
export function listRuns(out) {
  const dir = path.join(out, ...RUNS), runs = [];
  const take = (read, file) => { let r = null; try { r = read(file); } catch { /* a link, a FIFO, too big, not JSON: counted below */ } if (r) runs.push(r); else runs.unread = (runs.unread ?? 0) + 1; };
  if (existsSync(dir)) for (const name of readdirSync(dir).filter(n => RUN_FILE.test(n))) take(savedRun, path.join(dir, name));
  for (const made of [path.join(out, 'making-of.json'), path.join(out, 'making-of.failed.json')].filter(f => existsSync(f))) take(renderRun, made);
  const listed = runs.sort((a, b) => b.at.localeCompare(a.at)).map((r, i) => ({n: i + 1, ...r}));
  listed.unread = runs.unread ?? 0;
  return listed;
}

const when = iso => iso.replace('T', ' ').slice(0, 19);
const said = r => (r.summary ? ` · ${cut(r.summary)}` : '');
/** A step entry read: "Step 4: Write stillShare = 0.096" → {verb: 'Write', key: 'stillShare', value: '0.096'} (a key may hold spaces). */
const STEP = /^Step \d+: (Read|Write|Update|Delete) (.+?)(?: = (.*))?$/s;
/** What a subflow was handed: "Input: item = {at, n}" → {verb: 'Input', key: 'item', value: '{at, n}'}. */
const INPUT = /^(Input): (.+?)(?: = (.*))?$/s;
const stepOf = text => { const m = STEP.exec(text) ?? INPUT.exec(text); return m ? {verb: m[1], key: m[2], value: m[3] ?? ''} : null; };
const pairs = steps => [...new Set(steps.map(s => (s.value === '' ? s.key : `${s.key} ${s.value}`)))].join(', ');
const decisionText = text => text.replace(/^\[(Condition|Selected)\]:\s*/, '');

/**
 * Where the bracket opened at `from` closes in `text`, a quoted span ("…") skipped whole — footprintjs quotes a string
 * value as it is, so a bracket inside one is the value's — or -1 when it never does (the sentence cannot be read).
 */
function closeOf(text, from) {
  let depth = 0;
  for (let k = from; k < text.length; k++) {
    const c = text[k];
    if (c === '"') { const end = text.indexOf('"', k + 1); if (end < 0) return -1; k = end; } else if ('({['.includes(c)) depth++;
    else if (')}]'.includes(c) && --depth === 0) return k;
  }
  return -1;
}

/**
 * A selector's sentence, said once: footprintjs names each picked path with the values its when() read, and a selector
 * whose rules all read the same thing says it once per path. Kept: each path and its label; the values read, once.
 * A sentence it cannot read for sure (a quote or bracket never closed) is kept as it is: never a shortened misreading.
 */
export function compactSelected(text) {
  const said = decisionText(text), read = new Set();
  let kept = '', k = 0;
  while (k < said.length) {
    if (said[k] === '"') { const end = said.indexOf('"', k + 1); if (end < 0) return said; kept += said.slice(k, end + 1); k = end + 1; continue; }
    if (said.startsWith(' (', k) && /^\w+=/.test(said.slice(k + 2))) {
      const close = closeOf(said, k + 1);
      if (close < 0) return said;
      for (const one of splitTop(said.slice(k + 2, close))) read.add(one);
      k = close + 1; continue;
    }
    kept += said[k++];
  }
  return `${kept}${read.size ? ` · read ${[...read].join(', ')}` : ''}`;
}

/** Split "a=1, b={x, y}" at its top-level commas only, a quoted span skipped whole. */
function splitTop(text) {
  const parts = [];
  let depth = 0, from = 0;
  for (let k = 0; k < text.length; k++) {
    const c = text[k];
    if (c === '"') { const end = text.indexOf('"', k + 1); k = end < 0 ? text.length : end; } else if ('({['.includes(c)) depth++; else if (')}]'.includes(c)) depth--;
    else if (c === ',' && depth === 0) { parts.push(text.slice(from, k).trim()); from = k + 1; }
  }
  parts.push(text.slice(from).trim());
  return parts.filter(Boolean);
}

/**
 * The record cut into stages: consecutive entries of one stage, in order (a subflow's enter and exit lines dropped),
 * one stage by its id (a selector's line carries only the id; its stage line the name too), shown by its name.
 */
function stagesOf(entries) {
  const stages = [];
  for (const e of entries) {
    if (e.type === 'subflow') continue;
    const last = stages.at(-1), key = e.id ?? e.stage, named = e.stage !== null && e.stage !== e.id;
    if (last && last.key === key && e.type !== 'stage') { last.entries.push(e); if (named && !last.named) Object.assign(last, {stage: e.stage, named}); }
    else stages.push({key, stage: e.stage ?? e.id ?? '(run)', named, entries: [e]});
  }
  return stages;
}

/** One stage as lines: its name, what it was handed, what it wrote, each decision with what it read; an error as said. */
function stageLines({stage, entries}, {decisionsOnly = false} = {}) {
  const steps = entries.filter(e => e.type === 'step').map(e => stepOf(e.text) ?? {verb: null, text: e.text});
  const reads = steps.filter(s => s.verb === 'Read'), writes = steps.filter(s => s.verb === 'Write' || s.verb === 'Update');
  const deletes = steps.filter(s => s.verb === 'Delete'), inputs = steps.filter(s => s.verb === 'Input'), unread = steps.filter(s => s.verb === null);
  const lines = [];
  for (const e of entries) {
    if (e.type === 'condition') lines.push(`  decided: ${decisionText(e.text)}${reads.length ? ` · read ${pairs(reads)}` : ''}`);
    else if (e.type === 'selector') lines.push(`  picked: ${compactSelected(e.text)}`);
    else if (e.type === 'fork' && !decisionsOnly) lines.push(`  ${decisionText(e.text).replace(/^\[Parallel\]:\s*/, '')}`);
    else if (e.type === 'error' && !decisionsOnly) lines.push(`  error: ${e.text}`);
  }
  if (decisionsOnly) return lines.length ? [stage, ...lines] : [];
  // a step the reader cannot take apart is shown as the record says it, never dropped
  lines.unshift(...[inputs.length && `  took ${pairs(inputs)}`, writes.length && `  wrote ${pairs(writes)}`, deletes.length && `  deleted ${deletes.map(d => d.key).join(', ')}`, ...unread.map(u => `  ${u.text}`)].filter(Boolean));
  return lines.length === 1 ? [`${stage} · ${lines[0].trim()}`] : [stage, ...lines];
}

/** One run's lines for a view (VIEWS). */
function runLines(r, only) {
  if (only === 'steps') return r.entries.map(e => `${'  '.repeat(e.depth)}${e.text}`);
  if (only === 'errors') return r.entries.filter(e => e.type === 'error').map(e => `${e.stage ? `${e.stage}: ` : ''}${e.text}`);
  return stagesOf(r.entries).flatMap(s => stageLines(s, {decisionsOnly: only === 'decisions'}));
}

/** One verdict's evidence in full: its answer and why, then each measured value (a list one item a line), as a file someone else may have put there is shown: plain lines. */
function checkLines(r, check) {
  const v = (r.verdicts ?? []).find(x => x.check === check);
  if (!v) throw new Error(`run ${r.id} has no verdict "${check}"${r.verdicts?.length ? `: its verdicts are ${r.verdicts.map(x => x.check).join(', ')}` : ' (only a review keeps verdicts)'}`);
  const value = x => oneLine(JSON.stringify(x));
  const lines = Object.entries(v.measured).flatMap(([k, x]) => (Array.isArray(x) && x.length && typeof x[0] === 'object'
    ? [`${oneLine(k)}: ${x.length}`, ...x.map(item => `  ${value(item)}`)]
    : [`${oneLine(k)}: ${value(x)}`]));
  return [`${v.label} · ${v.verdict}: ${v.why}${v.summary ? ` (${v.summary})` : ''}`, ...(v.dropped ? ['(what it measured was too big to keep with its record)'] : lines.length ? lines : ['nothing measured'])];
}

/** Lines as the log prints them: all of each with `all`, else at most LOG_LINES of at most LINE_CHARS, what was left out said with the call that shows it. */
function printed(shown, all, call) {
  const lines = all ? shown : shown.slice(0, LOG_LINES).map(l => cut(l)), left = shown.length - lines.length;
  const shortened = !all && shown.slice(0, LOG_LINES).some(l => l.length > LINE_CHARS);
  return {lines, more: left ? `\n… ${left} more: ${call} --all` : shortened ? `\n… lines cut short: ${call} --all` : ''};
}

/**
 * The log as text: without `run`, the list (newest first, one line each: number, time, feature, summary, how many
 * decisions; the newest RUNS_LISTED unless `all`); with `run` (its number or its id), that run in one of VIEWS (`only`, the stages by default), at most LOG_LINES lines
 * unless `all`, the rest counted with the call that shows them; with `check` too, that verdict's evidence in full.
 */
export function logText(out, {run = null, only = null, check = null, all = false} = {}) {
  const runs = listRuns(out), unread = runs.unread ? `\n(${runs.unread} run file${runs.unread === 1 ? '' : 's'} could not be read and ${runs.unread === 1 ? 'is' : 'are'} not listed)` : '';
  if (!runs.length) return `no runs yet in ${path.join(out, ...RUNS)}: a review, an apply, a breakdown and a render each leave one${unread}`;
  const decisions = r => r.entries.filter(e => e.type === 'condition' || e.type === 'selector').length;
  if (run === null) {
    if (check !== null || only !== null) throw new Error(`--${check !== null ? 'check' : 'only'} reads one run: give its number (--run 1)`);
    const listed = all ? runs : runs.slice(0, RUNS_LISTED);
    return listed.map(r => `${r.n}. ${when(r.at)} ${r.feature}${said(r)}${decisions(r) ? ` · ${decisions(r)} decisions` : ''}`).join('\n')
      + (runs.length > listed.length ? `\n… ${runs.length - listed.length} older: storyreel log --all` : '')
      + `\nstoryreel log --run <n> shows one (--only ${VIEWS.slice(1).join(' | ')}, --check <verdict>, --all)${unread}`;
  }
  const r = runs.find(x => x.id === String(run)) ?? (/^\d+$/.test(String(run)) ? runs.find(x => x.n === Number(run)) : undefined);
  if (!r) throw new Error(`there is no run ${run}: the runs are 1–${runs.length}, or a run's id (storyreel log lists them)`);
  if (check !== null) { const {lines, more} = printed(checkLines(r, String(check)), all, `storyreel log --run ${r.id} --check ${check}`); return `${lines.join('\n')}${more}`; }
  const view = only ?? VIEWS[0];
  if (!VIEWS.includes(view)) throw new Error(`--only is ${VIEWS.slice(1).join(', ')} (or nothing, for the stages), not ${JSON.stringify(only)}`);
  const {lines, more} = printed(runLines(r, view), all, `storyreel log --run ${r.id}${only ? ` --only ${only}` : ''}`);
  // the head names the run by its id, and so do the calls it offers: a number moves when another run is saved
  const head = `${r.n}. ${when(r.at)} ${r.feature}${said(r)}\nrun ${r.id}${r.omitted ? `\n(${r.omitted} of its entries were not kept: its record was over ${RUN_MOST} bytes)` : ''}`;
  const evidence = r.verdicts?.length ? `\nevidence: storyreel log --run ${r.id} --check ${r.verdicts.map(v => v.check).join('|')}` : '';
  return `${head}\n${lines.join('\n') || `(no ${view} in this run)`}${more}${evidence}`;
}
