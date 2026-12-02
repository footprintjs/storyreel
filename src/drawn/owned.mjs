/**
 * The two calls a kit makes so the checks can see its drawing: `owned` names a piece, `layer` makes an offscreen
 * canvas whose drawing keeps its names when it is stamped.
 *
 *   import {owned, layer} from 'footprint-storyreel/drawn';
 *   owned(ctx, {id: 'hero', role: 'hero'}, () => drawHero(ctx));
 *   owned(ctx, {id: 'plug-a', owner: 'route-2', role: 'part'}, () => drawPlug(ctx));
 *   const L = layer(ctx, 240, 120);   // draw on L.getContext('2d') within the frame, then ctx.drawImage(L, x, y)
 *
 * `owned(ctx, {id, owner?, role}, fn)` runs fn(ctx) and returns what it returns. Everything fn draws on ctx is the mark
 * `id`, in the role `role` — one of footprint-story/choreography's DRAWN_ROLES. A part names its owner (`owner`); a mark
 * opened inside another belongs to the outer one unless it names its owner itself, and what the inner one draws is the
 * inner mark's alone (the outer mark's box and digest do not take it). Anything drawn outside a mark on a canvas that
 * records is an unowned mark: seen by every check, named by none.
 *
 * fn draws inside one save()/restore(): the transform, alpha, clip and styles it sets end with it, a save it leaves open
 * is closed, a restore past its own saves is ignored, and all of that holds when fn throws (the error goes on, as
 * thrown). The mark is refused before anything is drawn when it is not readable: an id or owner that is no name, a
 * role off the list, a field it does not take, a getter (code, never run).
 *
 * WHY nothing more when no record is asked: a frame drawn for the film (the render) finds the record's slot empty
 * (tap.mjs) and owned is the save, fn and restore around it — no wrapping, no measuring (test/drawn-cost.test.mjs).
 */
import {createCanvas} from '@napi-rs/canvas';
import {DRAWN_ROLES} from 'footprint-story/choreography';
import {registry} from './tap.mjs';

const KEYS = Object.freeze(['id', 'owner', 'role']);
const HIDDEN = /[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Zl}\p{Zp}]/u;   // footprint-story/choreography · readName's rule
const GUARD = Symbol.for('footprint-storyreel.owned-guard');
/** The largest side a layer may have, and the most pixels it may hold (a layer is a native picture: 4 bytes a pixel, 64 MB at the area cap). */
export const LAYER_MOST = 8192, LAYER_MOST_AREA = 16_777_216;

const shown = v => (typeof v === 'string' ? JSON.stringify(v.length > 60 ? `${v.slice(0, 60)}…` : v) : v === null ? 'null' : Array.isArray(v) ? 'a list' : typeof v === 'object' ? 'an object' : typeof v === 'function' ? 'a function' : String(v));
const refuse = fix => { throw new Error(`owned(ctx, {id, owner?, role}, fn): ${fix}`); };
const isContext = c => c !== null && typeof c === 'object' && typeof c.save === 'function' && typeof c.restore === 'function' && typeof c.getTransform === 'function' && c.canvas !== null && typeof c.canvas === 'object';
const isName = v => typeof v === 'string' && v.length >= 1 && v.length <= 128 && !HIDDEN.test(v);

/** A mark's fields, read as stored values: {id, owner, role}, or a refusal naming the fix. */
export function readMark(spec) {
  if (spec === null || typeof spec !== 'object' || Array.isArray(spec)) refuse(`the mark is {id, owner?, role} — not ${shown(spec)}`);
  let fields;
  try {
    for (const k of Object.keys(spec)) if (!KEYS.includes(k)) refuse(`the mark takes id, owner and role — not ${shown(k)} (a name for a piece goes in id)`);
    fields = Object.fromEntries(KEYS.map(k => {
      const d = Object.getOwnPropertyDescriptor(spec, k);
      if (d && !('value' in d)) refuse(`${k} is read as a stored value, and this one is a getter (code, never run) — give the value itself`);
      return [k, d?.value];
    }));
  } catch (e) {
    if (String(e?.message).startsWith('owned(')) throw e;
    refuse(`the mark could not be read (${String(e?.message ?? e).slice(0, 120)}) — give a plain object {id, role}`);
  }
  const {id, owner, role} = fields;
  if (!isName(id)) refuse(`id is the piece's name, 1 to 128 letters with none hidden — not ${shown(id)}`);
  if (owner !== undefined && owner !== null && !isName(owner)) refuse(`owner is the name of the mark this one belongs to, 1 to 128 letters with none hidden — not ${shown(owner)} (leave it out for a piece of its own)`);
  if (owner === id) refuse(`"${id}" cannot be its own owner — name the mark it belongs to, or leave owner out`);
  if (!DRAWN_ROLES.includes(role)) refuse(`role is one of ${DRAWN_ROLES.join(', ')} — not ${shown(role)}${typeof role === 'string' && DRAWN_ROLES.includes(role.toLowerCase().trim()) ? ` (write "${role.toLowerCase().trim()}")` : ''}`);
  return Object.freeze({id, owner: owner ?? null, role});
}

/**
 * The saves fn makes, counted per owned(…) level on this context, so its own restore never pops ours and the saves it
 * leaves open are closed. Installed once per context (a shared symbol, so two copies of the library share it).
 */
function guard(ctx) {
  let g = ctx[GUARD];
  if (!g) {
    const levels = [];
    g = {levels};
    Object.defineProperty(ctx, GUARD, {value: g});
    Object.defineProperty(ctx, 'save', {configurable: true, writable: true, value: function save() { if (levels.length) levels[levels.length - 1] += 1; return Object.getPrototypeOf(this).save.call(this); }});
    Object.defineProperty(ctx, 'restore', {configurable: true, writable: true, value: function restore() {
      if (levels.length) { if (levels[levels.length - 1] <= 0) return undefined; levels[levels.length - 1] -= 1; }
      return Object.getPrototypeOf(this).restore.call(this);
    }});
  }
  g.levels.push(0);
  return () => { const open = g.levels.pop() ?? 0, proto = Object.getPrototypeOf(ctx); for (let i = 0; i < open; i++) proto.restore.call(ctx); };
}

/** Draw a named piece: see the module's header. */
export function owned(ctx, spec, fn) {
  if (!isContext(ctx)) refuse(`ctx is the canvas context the piece is drawn on — not ${shown(ctx)}`);
  const mark = readMark(spec);
  if (typeof fn !== 'function') refuse(`fn is a function that draws "${mark.id}" on ctx — not ${shown(fn)}`);
  const tap = registry().tap, proto = Object.getPrototypeOf(ctx);
  proto.save.call(ctx);
  const leave = guard(ctx);
  let token = null, out;
  try {
    if (tap) token = tap.open(ctx, mark);
    out = fn(ctx);
  } finally {
    if (tap && token !== null) tap.close(ctx, token);
    leave();
    proto.restore.call(ctx);
  }
  if (out !== null && typeof out === 'object' && typeof out.then === 'function') {
    Promise.resolve(out).catch(() => {});
    refuse(`fn drew "${mark.id}" and returned a promise: a frame is painted in one call — draw at once, then return`);
  }
  return out;
}

/**
 * An offscreen canvas that records: what is drawn on it within the frame — named inside owned(…) on its own context, or
 * unowned — is carried, with its real boxes and alpha, wherever it is stamped (ctx.drawImage), the stamp's alpha
 * multiplied in. `w` and `h` whole pixels, 1 to LAYER_MOST, at most LAYER_MOST_AREA pixels in all. A plain canvas stamped on a recording one is one opaque mark.
 */
export function layer(ctx, w, h) {
  if (!isContext(ctx)) throw new Error(`layer(ctx, w, h): ctx is the canvas context the layer will be stamped on — not ${shown(ctx)}`);
  for (const [name, v] of [['w', w], ['h', h]]) if (!Number.isInteger(v) || v < 1 || v > LAYER_MOST) throw new Error(`layer(ctx, w, h): ${name} is the layer's ${name === 'w' ? 'width' : 'height'} in whole pixels, 1 to ${LAYER_MOST} — not ${shown(v)}`);
  if (w * h > LAYER_MOST_AREA) throw new Error(`layer(ctx, w, h): a layer holds at most ${LAYER_MOST_AREA} pixels — not ${w} × ${h} (${w * h}); draw the piece smaller, or in two layers`);
  const canvas = createCanvas(w, h);
  registry().layers.add(canvas);
  return canvas;
}

/** A canvas StoryReel hangs a kit's world on (its sheet): it records like a layer, and its stamp on the frame is the view. */
export function worldSheet(canvas) {
  const r = registry();
  r.layers.add(canvas); r.worlds.add(canvas);
  return canvas;
}
/** A canvas StoryReel draws a kit's world into piece by piece (a depth move's layers): it records like a layer. */
export function kitSheet(canvas) { registry().layers.add(canvas); return canvas; }
