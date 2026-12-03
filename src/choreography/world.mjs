/**
 * world — a planned world: the recipe's intent and the kit's side read, the texts measured, the plan made
 * (footprint-story/choreography · planChoreography), and the kit's compiled world given what the plan decides.
 *
 *   planFor({raw, story, spec, name, where, clock, ends, hand, theme}) → planned   before the kit's compile
 *   planned.handle      {plan, at(t)} — what the kit's compile gets as context.choreography
 *   planWorld(instance, planned) → the world the film draws: the kit's, its draw (and drawLayer) handed the plan at t
 *                                  as a last argument, its `choreography` the plan's checkInput, its cameraMoves the
 *                                  plan's pushes (unless they stand back for the author's camera)
 *   plannedOf(world) → planned | undefined
 *
 * WHY here and not in a kit: the plan needs the film's clock (anchors), the drawn record's measure (texts), the camera
 * (one per film) and the check (findings, the record); a helper every kit calls would put four of the film's jobs in
 * every kit. The kit keeps its one path: draw what it is handed.
 */
import {planChoreography, choreographyAt} from 'footprint-story/choreography';
import {readIntent} from './intent.mjs';
import {readKitSide} from './kit.mjs';
import {measureTexts} from './measure.mjs';
import {pushMoves, standsBackFinding, sheetEdges} from './camera.mjs';

const planned = new WeakMap();
/** The plan behind a world the film draws (planWorld's), or undefined for a world drawn without one. */
export const plannedOf = (world) => (world && typeof world === 'object' ? planned.get(world) : undefined);

const deepFreeze = (v) => { if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); for (const x of Object.values(v)) deepFreeze(x); } return v; };
/** footprint-story's refusal in the recipe's words: its intent's paths under `story.choreography`, its kit's under the kit's name. */
function refusalOf(e, {path, who}) {
  if (e?.name !== 'ChoreographyRefusal') throw e;
  const said = String(e.message).replace(/^choreography: /, '');
  if (said.startsWith('kit.')) return new Error(`${who}: ${said.slice(4)}`, {cause: e});
  const field = said.replace(/^intent\./, '');
  return new Error(/^(?:beats|pieces|routes|labels|reactions|groups|accept|film|ends|strategies)\b/.test(field) ? `${path}.${field}` : `${path}: ${field}`, {cause: e});
}

/** The texts a plan places, each with the font its role is drawn in: every label, every key word. */
function textsOf(intent, fonts, who, given = {}) {
  const out = [], own = (id) => Object.hasOwn(given, id);   // a text the kit hands the size of is its own to draw: not measured
  const font = (role, id) => { const f = fonts[role]; if (!f) throw new Error(`${who}.text.${role}: the intent places the ${role} "${id}", so the kit names the font it draws ${role}s in ("600 28px sans-serif")`); return f; };
  for (const l of Array.isArray(intent.labels) ? intent.labels : []) if (typeof l?.id === 'string' && typeof l?.text === 'string' && !own(l.id)) out.push({id: l.id, text: l.text, font: font('label', l.id)});
  for (const b of Array.isArray(intent.beats) ? intent.beats : []) if (typeof b?.keyword === 'string' && typeof b?.text === 'string' && !own(b.keyword)) out.push({id: b.keyword, text: b.text, font: font('keyword', b.keyword)});
  return out;
}

/**
 * The plan for one world, made before its kit is compiled (see the module's header). `raw` the recipe's intent as
 * written; `story` the kit's story definition; `hand` the author's own camera key in effect over this world
 * (camera.mjs · handCamera), or null.
 */
export function planFor({raw, story, spec, name, where, clock, ends, hand = null, theme = null, path = 'story.choreography'}) {
  const {intent, paths} = readIntent(raw, {clock, ends, path});
  const side = readKitSide(story, spec, {name, where, theme});
  const {measured: drawnSizes, ink} = measureTexts(textsOf(intent, side.fonts, side.who, side.given));
  // the sizes the kit hands for texts it draws its own way, then each measured one (an id like __proto__ stays an own key)
  const measured = {};
  for (const [id, wh] of [...Object.entries(side.given), ...Object.entries(drawnSizes)]) Object.defineProperty(measured, id, {value: [...wh], enumerable: true, writable: true, configurable: true});
  const kit = {...side.kit, measured};
  let plan;
  try { plan = planChoreography(intent, kit); } catch (e) { throw refusalOf(e, {path, who: side.who}); }
  const standsBack = hand && plan.pushes.length ? hand : null;
  // a kit that does not mark its drawing: planned and drawn, but nothing compares the drawing with the plan — said, never passed in silence
  const unmarked = story.marks === true ? [] : [{planner: 'check', critic: null, who: null, level: 'note', at: 0,
    message: `the drawing is not checked against the plan: the kit "${name}" does not say marks: true, so the review cannot read what it draws`,
    fix: 'draw each piece inside owned(ctx, {id, role}, fn) with the plan\'s ids, and say marks: true beside compile'}];
  // what the film could not do as planned: the pushes standing back for the author's camera; in sheet mode a view past the sheet (once the hang is known)
  const findingsFor = (hang) => deepFreeze([...(standsBack ? [standsBackFinding(plan, standsBack)] : []), ...(side.mode === 'sheet' ? sheetEdges(plan, hang) : []), ...unmarked]);
  const home = plan.framings.home;
  const things = Object.freeze(Object.fromEntries(Object.entries(side.kit.things ?? {}).map(([id, t]) => [id, Object.freeze([...t.box])])));
  /** The plan at t as the kit draws it: footprint-story's sample, each label's ink origin, home's view while the pushes stand back. */
  let last = null;
  const at = (t) => {
    if (last && last.t === t) return last.now;
    const s = choreographyAt(plan, t);
    const labels = s.labels.map((l) => { const k = ink.get(l.id); return k ? {...l, ink: {font: k.font, origin: [l.box[0] - k.offset[0], l.box[1] - k.offset[1]]}} : l; });
    const now = deepFreeze({...s, ...(standsBack ? {view: {...home}, camera: 'home'} : {}), labels});
    last = {t, now};
    return now;
  };
  const viewAt = (t) => (standsBack ? home : at(t).view);
  return Object.freeze({mode: side.mode, room: side.room, until: Number.isFinite(ends) ? ends : Infinity, marks: story.marks === true, plan, intent, kit: deepFreeze(kit), paths, things, standsBack, findingsFor,
    at, viewAt, cameraMoves: standsBack ? [] : pushMoves(plan), handle: Object.freeze({plan, at}), name, path});
}

/**
 * The world the film draws for a planned kit (see the module's header). A kit that also returns a plan of its own
 * (`choreography`) or a camera of its own (`cameraMoves`) is refused: one plan a world, and the plan's camera is its own.
 */
export function planWorld(instance, p, {where}) {
  if (!instance || typeof instance !== 'object') return instance;
  if (instance.choreography !== undefined) throw new Error(`${where}: the kit "${p.name}" returns a choreography of its own, and the recipe plans this world (${p.path}) — one plan a world: leave the kit's out (the plan's checkInput is handed to the check)`);
  if (instance.cameraMoves !== undefined) throw new Error(`${where}: the kit "${p.name}" returns cameraMoves, and the recipe plans this world (${p.path}): the plan's pushes are its camera — leave cameraMoves out`);
  const world = {...instance,
    draw: (ctx, t, spot) => instance.draw(ctx, t, spot, p.at(t)),
    ...(typeof instance.drawLayer === 'function' ? {drawLayer: (ctx, t, layer, spot) => instance.drawLayer(ctx, t, layer, spot, p.at(t))} : {}),
    choreography: p.plan.checkInput,
    ...(p.cameraMoves.length ? {cameraMoves: p.cameraMoves} : {})};
  planned.set(world, p);
  return world;
}
