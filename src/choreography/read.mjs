/**
 * read — a caller's value copied as plain data before anything reads it: arrays and plain objects of strings, numbers,
 * booleans and null, each own property read by its stored value. Refused, naming the path: a getter (never run), a
 * value that is not plain data (a function, a Date, a Map, a class instance), a list longer than its bound, a value
 * nested deeper than DEPTH_MOST, more than NODES_MOST values in all. A key like `__proto__` or `constructor` is copied
 * as the own key it is (defineProperty), so no prototype is touched.
 *
 * WHY its own copy: footprint-story reads the intent and the kit by their stored fields too, but StoryReel reads the
 * time fields first (to turn anchors into seconds) and builds the kit's side out of a kit's answer; a getter or a Proxy
 * met there would run StoryReel's reads, not footprint-story's. So the value is made plain once, here, and everything
 * after reads the copy.
 */

/** The deepest a value nests (an intent's beat's change step is five deep): past it, refused. */
export const DEPTH_MOST = 12;
/** The most values one copy holds (an intent at its bounds: 4,096 beats, 1,024 labels and routes, their fields). */
export const NODES_MOST = 200_000;

/** A value shown in a refusal: short, one line, never by running it. */
export function shown(v) {
  if (typeof v === 'string') return JSON.stringify(v.length > 40 ? `${v.slice(0, 40)}…` : v);
  if (typeof v === 'number' || typeof v === 'boolean' || v === null || v === undefined) return String(v);
  if (typeof v === 'function') return 'a function';
  if (Array.isArray(v)) return `a list of ${v.length}`;
  return 'an object';
}

const plainProto = (v) => { const p = Object.getPrototypeOf(v); return p === Object.prototype || p === null; };

/**
 * `value` copied as plain data (see the header). `path` names it in refusals (`story.choreography`); `lists` bounds a
 * list by its path's last key ({beats: 4096}): a longer one is refused before any of it is read.
 */
export function plainCopy(value, path, {lists = {}} = {}) {
  let nodes = 0;
  const copy = (v, at, depth, key) => {
    if (++nodes > NODES_MOST) throw new Error(`${path}: more than ${NODES_MOST} values — too large to read; write less`);
    if (v === null || typeof v === 'string' || typeof v === 'boolean') return v;
    if (typeof v === 'number') return v;
    if (typeof v !== 'object') throw new Error(`${at} is ${shown(v)} — plain data only (text, numbers, true or false, lists and objects)`);
    if (depth > DEPTH_MOST) throw new Error(`${at} nests deeper than ${DEPTH_MOST} — plain data only, as a recipe writes it`);
    let isList;
    try { isList = Array.isArray(v); } catch { throw new Error(`${at} could not be read — give plain data`); }
    if (isList) {
      const most = lists[key];
      const length = Object.getOwnPropertyDescriptor(v, 'length')?.value;
      if (most !== undefined && length > most) throw new Error(`${at} is a list of at most ${most} — not ${length}`);
      const out = [];
      for (let i = 0; i < length; i++) out.push(copy(stored(v, String(i), `${at}[${i}]`), `${at}[${i}]`, depth + 1, key));
      return out;
    }
    if (!plainProto(v)) throw new Error(`${at} is not plain data (a ${v.constructor?.name ?? 'special'} object) — write it as a recipe writes it`);
    const out = {};
    for (const k of Reflect.ownKeys(v)) {
      if (typeof k !== 'string') continue;
      const d = Object.getOwnPropertyDescriptor(v, k);
      if (!d || !d.enumerable) continue;
      if (!('value' in d)) throw new Error(`${at}.${k} is a getter — write the value itself (a getter is never run)`);
      if (d.value === undefined) continue;
      Object.defineProperty(out, k, {value: copy(d.value, `${at}.${k}`, depth + 1, k), enumerable: true, writable: true, configurable: true});
    }
    return out;
  };
  try { return copy(value, path, 0, null); } catch (e) {
    if (e instanceof Error && e.message.startsWith(path)) throw e;
    throw new Error(`${path} could not be read (${String(e?.message ?? e).slice(0, 80)}) — give plain data`, {cause: e});
  }
}

/** An own property's stored value (undefined when absent), a getter refused naming the path. */
export function stored(o, k, at) {
  const d = Object.getOwnPropertyDescriptor(o, k);
  if (!d) return undefined;
  if (!('value' in d)) throw new Error(`${at} is a getter — write the value itself (a getter is never run)`);
  return d.value;
}
