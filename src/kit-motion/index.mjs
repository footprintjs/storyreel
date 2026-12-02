/**
 * kit-motion — motion by intent for a kit that draws its own pieces (`footprint-storyreel/kit-motion` · planMoves).
 *
 *   const moves = planMoves(spec.motion, {pieces: {card: {at: [300, -80], radius: 40}}, floor: 600, clock, where, kit: 'cards'});
 *   moves.poseAt('card', t)   → {x, y, angle?, squash?, rope?}   in the kit's own px; the kit only draws there
 *   return {...moves.world, summary: {motions: moves.summary}, draw(ctx, t) { … }};
 *
 * WHY: the isometric kit's blocks fall, are thrown, hang, settle, reach, roll, slide and tumble by intent — the author
 * writes what happens, footprint-story's intent decider decides the model, the duration from a law and the curve, its
 * critics say what reads wrong, and `storyreel check` and `log --why --motion` answer for each move. A kit that draws
 * its own pieces (a parcel on a cable, a card on a desk) had none of it, and wrote the same principles again by hand: a
 * fall with a squash, a spring settle, a wind-up before a leg. This is the same path (kit-motion/core.mjs, the module the
 * isometric kit plans through) with the isometric parts — tiles, blocks, the kit's own contact and cover critics — left
 * out: the places are the kit's own pixels, on its own frame, seen side on, which is exactly the plane footprint-story
 * plans in. Nothing is decided here; every number is footprint-story's.
 *
 * What a drawing kit hands in place of tiles: each piece's starting point (`pieces`), its floor line (`floor`), and the
 * solid things in its picture (`boxes`, [{x, y, w, h}] in its px), which footprint-story's own `contact` critic reads —
 * so a throw through a wall is a finding, as a block through a block is the isometric kit's.
 *
 * The world fields (`moves.world`: `motionRun`, `motionFindings`, `motionIntents`) are what the film reads of any world
 * (film/result.mjs · motionRunsOf): spread into the kit's compiled world, its moves reach `storyreel check` under the
 * kit's scene, each finding naming its entry (`stages[1].world.motion[0]`) and the fix, and `storyreel log --why
 * duration-0 --motion stages[1]` answers from the run's record. A kit with no motion gets an empty `world` (nothing is
 * handed out, so the film is as it was).
 */
import {sampleMove, planIntents, MOST_INTENTS} from 'footprint-story/human';
import {checkMoments} from 'footprint-story/isometric';
import {frozen, refusal, planList, checkMoves, recordsOf, runOf} from './core.mjs';
import {readMoves, readPieces, MOVE_DOS, MOVE_KEYS, MOVE_CRITICS, PIECE_KEYS, PIECE_SHAPES} from './read.mjs';

/** The frame a drawing kit plans on unless it says otherwise: the film's 1600×900 sheet. */
export const KIT_FRAME = Object.freeze([1600, 900]);
/** The most moves one call plans: footprint-story's most intents a list. */
export const MOST_MOVES = MOST_INTENTS;
/** The moves that turn the body (a roll by distance / radius, a tumble's spin): only these hand the kit an angle. */
const TURNS = Object.freeze(['roll', 'tumble']);
/** The shapes footprint-story rolls (a box tumbles end over end and slides on; it does not roll). */
const ROUND = Object.freeze(['ball', 'disc', 'ring']);
const round3 = (v) => Math.round(v * 1000) / 1000;

/**
 * Each `do` as one of footprint-story's intents, from where the piece's point is now (`p`) and what it has turned by
 * (`angle`): footprint-story's own keys, its own pixels. The piece's radius rides with the moves that read one (a roll
 * turns by it, a tumble spins about it, a throw, a fall or a slide touches a box or the floor by it); the kit's boxes
 * ride with the moves footprint-story checks against them. WHY one row a word: each family is its row, nothing else.
 */
const INTENT_OF = Object.freeze({
  fall: (e, {p, radius, boxes}) => ({from: p, floor: e.floor, ...radius, ...boxes}),
  // a bouncing throw lands on a floor: the one written, else the line its point ends on (its radius under it)
  throw: (e, {p, radius, boxes, piece}) => ({from: p, to: e.to, ...(e.floor !== null ? {floor: e.floor} : bounces(e) ? {floor: e.to[1] + (piece.radius ?? 0)} : {}), ...radius, ...boxes}),
  hang: (e, {p, boxes}) => ({from: e.from, to: p, ...boxes}),
  settle: (e, {p}) => ({from: p, to: e.to}),
  reach: (e, {p}) => ({from: p, to: e.to}),
  roll: (e, {p, piece, angle, boxes}) => ({from: p, ...(e.to ? {to: e.to} : {speed: e.speed}), radius: piece.radius, ...(ROUND.includes(piece.shape) ? {shape: piece.shape} : {}), ...(angle ? {angle} : {}), ...boxes}),
  slide: (e, {p, radius, boxes}) => ({from: p, ...(e.to ? {to: e.to} : {speed: e.speed}), ...radius, ...boxes}),
  tumble: (e, {p, piece, angle, boxes}) => ({from: p, to: e.to, radius: piece.radius, ...(piece.shape ? {shape: piece.shape} : {}), ...(angle ? {angle} : {}), ...boxes}),
});
const bounces = (e) => e.model === 'bounce' || e.model?.name === 'bounce';

/** When each move begins on the film's clock: its anchor (`clock.at`), seconds as written, else the film's start. */
function startsOf(entries, clock) {
  return entries.map((m) => {
    if (m.at === null) return 0;
    if (typeof m.at === 'number') return m.at;
    if (!clock || typeof clock.at !== 'function') throw new Error(`${m.who}: at is an anchor, and planMoves was given no clock to read it — hand it the kit's clock (options: clock)`);
    try { return clock.at(m.at); } catch (e) { throw new Error(`${m.who}: at: ${e.message}`, {cause: e}); }
  });
}

/** One intent planned alone by footprint-story, and its last sample: where the move ends. Its refusal in the entry's name. */
function lastSample(intent, entry, where, frame) {
  let one;
  try { one = planIntents([intent], {frame: [...frame]}); } catch (e) { throw refusal(e, where, entry); }
  return sampleMove(one.moves[0], one.durations[0].seconds);
}

/**
 * The moves placed in the order they begin, each from where the piece's last move left it (footprint-story's own last
 * sample of that intent, planned alone; the list's plan must end it there too), and its turn carried on from the last
 * roll or tumble. Returns the intents, each move's end ({x, y}) and the angle it leaves the body at.
 */
function placeMoves(entries, starts, pieces, {where, frame, boxes}) {
  const now = new Map([...pieces.values()].map((p) => [p.name, {p: [...p.at], angle: 0}]));
  const intents = new Array(entries.length), ends = new Array(entries.length), last = new Map();
  const order = entries.map((_, i) => i).sort((a, b) => starts[a] - starts[b] || a - b);
  for (const i of order) {
    const e = entries[i], piece = pieces.get(e.piece), here = now.get(e.piece);
    if (last.has(e.piece) && starts[last.get(e.piece)] === starts[i]) throw new Error(`${e.who}: it begins at ${round3(starts[i])} s, as ${entries[last.get(e.piece)].path} does — a piece makes one move at a time: anchor one later`);
    const made = INTENT_OF[e.do](e, {p: here.p, angle: here.angle, piece, radius: piece.radius !== null ? {radius: piece.radius} : {}, boxes: boxes.length ? {boxes} : {}});
    intents[i] = {do: e.do, name: e.piece, who: e.who.slice(where.length + 2), ...made, ...(e.wrap.length ? {wrap: e.wrap} : {}), ...(e.model !== null ? {model: e.model} : {})};
    const end = lastSample(intents[i], e, where, frame);
    ends[i] = {x: end.x, y: end.y, angle: TURNS.includes(e.do) ? end.angle : here.angle};
    now.set(e.piece, {p: [end.x, end.y], angle: ends[i].angle});
    last.set(e.piece, i);
  }
  return {intents, ends};
}

/** A pose from a sample: the point, the body's turn (a roll's, a tumble's, or one an earlier one left), a squash, a hang's rope. */
function poseOf(s, {turns, angle}) {
  return Object.freeze({x: s.x, y: s.y, ...(turns ? {angle: s.angle} : angle ? {angle} : {}),
    ...(s.sx !== undefined && s.sy !== undefined ? {squash: Object.freeze({sx: s.sx, sy: s.sy})} : {}),
    ...(Array.isArray(s.points) ? {rope: Object.freeze(s.points.map((q) => Object.freeze([q[0], q[1]])))} : {})});
}

/**
 * The moves a kit's pieces make, planned by footprint-story. `list` is the recipe's motion entries as written (each
 * {piece, do, at?, to?, from?, floor?, speed?, wrap?, model?, accept?}); `options`:
 *   pieces  {name: {at: [x, y], radius?, shape?}} (or {name: [x, y]}): each piece's starting point in the kit's px
 *   frame   [w, h] the kit plans and draws on (1600×900)       clock   the kit's clock, to read anchors
 *   floor   the kit's floor line (a y), a fall's unless it writes its own     boxes   [{x, y, w, h}] solid things
 *   where   the kit's stage, for refusals (its context's `where`)   kit   its name   path   the recipe key ('motion')
 * Returns {plans, poseAt, findings, record, summary, intents, planned, run, world}. Throws naming the entry and the fix.
 */
export function planMoves(list, options = {}) {
  const {frame = KIT_FRAME, clock = null, floor = null, boxes = [], where = 'the story', kit = 'kit', path = 'motion'} = options;
  if (!(Array.isArray(frame) && frame.length === 2 && frame.every((n) => Number.isFinite(n) && n > 0))) throw new Error(`${where}: ${kit} planMoves' frame is [width, height] in px — not ${JSON.stringify(frame)}`);
  if (floor !== null && !Number.isFinite(floor)) throw new Error(`${where}: ${kit} planMoves' floor is a y in the kit's px — not ${JSON.stringify(floor)}`);
  if (!Array.isArray(boxes) || boxes.length > 256 || !boxes.every((b) => b && ['x', 'y', 'w', 'h'].every((k) => Number.isFinite(b[k])) && b.w > 0 && b.h > 0)) throw new Error(`${where}: ${kit} planMoves' boxes are the solid things in the picture, at most 256 [{x, y, w, h}] in the kit's px, each w and h above 0 — not ${JSON.stringify(boxes).slice(0, 60)}`);
  const pieces = readPieces(options.pieces ?? {}, {where, kit});
  const entries = readMoves(list, {where, kit, path, pieces, floor, most: MOST_MOVES});
  const rest = (name) => { const p = pieces.get(name); return p ? Object.freeze({x: p.at[0], y: p.at[1]}) : null; };
  if (!entries.length) return Object.freeze({plans: Object.freeze([]), poseAt: (name) => rest(name), findings: Object.freeze([]), record: Object.freeze([]), summary: Object.freeze([]), intents: Object.freeze([]), planned: null, run: null, world: Object.freeze({})});
  const starts = startsOf(entries, clock);
  const solid = boxes.map((b) => Object.freeze({x: b.x, y: b.y, w: b.w, h: b.h}));
  const {intents, ends} = placeMoves(entries, starts, pieces, {where, frame, boxes: solid});
  frozen(intents);
  // planned in one list, as every moving piece is (core.mjs: the path the isometric kit's blocks take too)
  const planned = planList(intents, frame, where, entries);
  const moves = entries.map((e, i) => ({path: e.path, piece: e.piece, do: e.do, start: starts[i], seconds: planned.durations[i].seconds, move: planned.moves[i]}));
  // a move's rest is known before the list is planned (its intent planned alone): the list's plan must end it there too,
  // within a millionth of a px, or the piece would jump at its end — said, never drawn
  for (const [i, m] of moves.entries()) {
    const s = sampleMove(m.move, m.seconds);
    if (Math.abs(s.x - ends[i].x) > 1e-6 || Math.abs(s.y - ends[i].y) > 1e-6) throw new Error(`${entries[i].who}: footprint-story planned this move to end at [${round3(s.x)}, ${round3(s.y)}] in its list and at [${round3(ends[i].x)}, ${round3(ends[i].y)}] alone — the kit cannot draw both: report it to footprint-story`);
  }
  checkMoves(moves, entries, planned, []);
  const {record, summary, findings} = recordsOf(entries, moves, planned);
  // each piece's moves in time order, and the turn its body has before each (a roll's or tumble's end carries on)
  const tracks = new Map();
  for (const [i, m] of moves.entries()) tracks.set(m.piece, [...(tracks.get(m.piece) ?? []), i].sort((a, b) => moves[a].start - moves[b].start || a - b));
  const angleBefore = (i) => { const list = tracks.get(moves[i].piece), k = list.indexOf(i); return k > 0 ? ends[list[k - 1]].angle : 0; };
  const sampleAt = (i, t) => {
    const m = moves[i], local = Math.max(0, Math.min(m.seconds, t - m.start));
    return poseOf(sampleMove(m.move, local), {turns: TURNS.includes(m.do), angle: angleBefore(i)});
  };
  const plans = moves.map((m, i) => Object.freeze({path: m.path, piece: m.piece, do: m.do, start: m.start, seconds: m.seconds, end: Object.freeze({x: ends[i].x, y: ends[i].y}),
    model: planned.choices[i].model, reason: planned.moves[i].reason, at: (t) => sampleAt(i, t)}));
  /** Where a piece is at film time t: its starting point until its first move, then its moves' samples, then where the last ended. */
  const poseAt = (name, t) => {
    const list = tracks.get(name);
    if (!list) return rest(name);
    if (t < moves[list[0]].start) return rest(name);
    return sampleAt(list.findLast((i) => moves[i].start <= t), t);
  };
  const run = runOf(intents, planned, frame);
  return Object.freeze({plans: Object.freeze(plans), poseAt, findings, record, summary, intents, planned, run,
    // what the film reads of a moving world (film/result.mjs · motionRunsOf), spread into the kit's compiled world
    world: Object.freeze({motionRun: run, motionFindings: findings, motionIntents: intents})});
}

/**
 * The moments a kit may check a move at: footprint-story's (its start, its end, and 30 a second between, at most 900),
 * the same the isometric kit checks its blocks at. For a kit's own check of its own picture (does the card cover a word).
 */
export const momentsOf = (plan) => checkMoments(plan.seconds, plan.start);

export {MOVE_DOS, MOVE_KEYS, MOVE_CRITICS, PIECE_KEYS, PIECE_SHAPES};
export {shadowOf, drawShadow, SHADOW} from './shadow.mjs';
