/**
 * read — a drawing kit's `motion` entries and its pieces, checked: every refusal names the entry (`stage drop: parcels
 * motion[1] ("card")`) and the fix. Plain data in, plain data out; nothing is planned here (index.mjs plans).
 *
 *   {"piece": "card", "do": "fall", "at": ["drop", "drops in"]}
 *   {"piece": "card", "do": "slide", "to": [1000, 600], "wrap": [{"wrapper": "anticipate"}, {"wrapper": "follow-through"}]}
 *   {"piece": "card", "do": "slide", "speed": 900}
 *
 * The words are footprint-story's (`footprint-story/human`), as the isometric kit's are: `do` an intent's own word,
 * `wrap` its wrappers, `model` a model it knows, `accept` the critics a move keeps. What differs is only the places: a
 * drawing kit's places are its own pixels on its own frame (`to: [x, y]`, a hang's pin `from: [x, y]`, a fall's
 * `floor: y`), where the isometric kit's are blocks and tiles. WHY no tiles here: a kit that draws its own pieces knows
 * where they are in its own pixels, and a frame seen side on is exactly the plane footprint-story plans in.
 */
import {HUMAN_DOS} from 'footprint-story/human';
import {readIntentWords, INTENT_CRITICS} from './core.mjs';
import {anchorLike, keysOf, shown} from '../kits/isometric/words.mjs';

/** The keys a motion entry takes. */
export const MOVE_KEYS = Object.freeze(['piece', 'do', 'at', 'to', 'from', 'floor', 'speed', 'wrap', 'model', 'accept']);
/** The keys a piece takes: where it starts (its point, in the kit's px), and its radius and shape when it rolls, tumbles or touches things. */
export const PIECE_KEYS = Object.freeze(['at', 'radius', 'shape']);
/** The shapes footprint-story turns: a round thing rolls on after a tumble, a box slides on. */
export const PIECE_SHAPES = Object.freeze(['ball', 'disc', 'ring', 'box']);

/**
 * What a drawn piece can do, and the places each takes (the isometric kit's eight words, footprint-story's): `to` where
 * it ends, `from` a hang's pin, `floor` the line a fall lands on, `speed` a slide's or a roll's start speed (its sign the
 * way: + right) in place of `to`. `radius` says whether the move needs the piece's radius (a roll turns by distance /
 * radius; a tumble spins about it). WHY these eight: each moves a whole piece from one place to another, and its model
 * gives a place at every moment; `draw`, `write` and `sketch` move a pen, not a piece.
 */
export const MOVE_DOS = Object.freeze({
  fall: Object.freeze({to: false, from: false, floor: true, speed: false, radius: false}),
  throw: Object.freeze({to: true, from: false, floor: 'may', speed: false, radius: false}),
  hang: Object.freeze({to: false, from: true, floor: false, speed: false, radius: false}),
  settle: Object.freeze({to: true, from: false, floor: false, speed: false, radius: false}),
  reach: Object.freeze({to: true, from: false, floor: false, speed: false, radius: false}),
  roll: Object.freeze({to: 'or-speed', from: false, floor: false, speed: 'or-to', radius: true}),
  slide: Object.freeze({to: 'or-speed', from: false, floor: false, speed: 'or-to', radius: false}),
  tumble: Object.freeze({to: true, from: false, floor: false, speed: false, radius: true}),
});
const PEN_DOS = Object.freeze(['draw', 'write', 'sketch']);

/** footprint-story's largest number a place takes; past it a value is a typo, refused before it is planned. */
const MOST_PX = 1e6;
const own = (o, k) => Object.hasOwn(o, k) && o[k] !== undefined;
const either = (names) => names.map((n) => `"${n}"`).join(', ').replace(/, ([^,]*)$/, ' or $1');
const point = (v) => Array.isArray(v) && v.length === 2 && v.every((n) => Number.isFinite(n) && Math.abs(n) <= MOST_PX);
const number = (v) => Number.isFinite(v) && Math.abs(v) <= MOST_PX;

/**
 * The kit's pieces, checked: {name: {at: [x, y], radius?, shape?}} or {name: [x, y]} (its point only). `where` names the
 * kit's stage and `kit` the kit. Returns a Map of name → {name, at, radius, shape}.
 */
export function readPieces(pieces, {where, kit}) {
  const first = `${where}: ${kit} pieces`;
  if (pieces === null || typeof pieces !== 'object' || Array.isArray(pieces)) throw new Error(`${first} is an object of each piece that moves by its name and where its point starts, {"card": {"at": [300, 120]}} — not ${shown(pieces)}`);
  const out = new Map();
  for (const name of Object.keys(pieces)) {
    const who = `${first}.${name}`, p = Array.isArray(pieces[name]) ? {at: pieces[name]} : pieces[name];
    if (!name) throw new Error(`${first}: a piece has a name — not ""`);
    keysOf(p, PIECE_KEYS, who);
    if (!point(p.at)) throw new Error(`${who}: at is where the piece's point starts, [x, y] in the kit's px — not ${shown(p.at)}`);
    if (own(p, 'radius') && !(Number.isFinite(p.radius) && p.radius >= 1 && p.radius <= MOST_PX)) throw new Error(`${who}: radius is the piece's half height in px, 1 or more — not ${shown(p.radius)}`);
    if (own(p, 'shape') && !PIECE_SHAPES.includes(p.shape)) throw new Error(`${who}: shape is ${either(PIECE_SHAPES)} — not ${shown(p.shape)}`);
    out.set(name, Object.freeze({name, at: Object.freeze([...p.at]), radius: own(p, 'radius') ? p.radius : null, shape: own(p, 'shape') ? p.shape : null}));
  }
  return out;
}

/**
 * One motion entry, checked: {index, path, who, piece, do, at, to, from, floor, speed, wrap, model, accept}. `pieces`
 * is readPieces' map; `path` the list's key in the recipe (`motion`); `floor` the kit's own floor line, when it has one.
 */
function readMove(m, i, {where, kit, path, pieces, floor, critics}) {
  const at = `${path}[${i}]`, first = `${where}: ${kit} ${at}`;
  keysOf(m, MOVE_KEYS, first);
  const names = [...pieces.keys()], name = m.piece;
  if (typeof name !== 'string' || !pieces.has(name)) throw new Error(`${first}: piece names the piece that moves — the pieces are ${names.join(', ') || 'none (give the kit\'s pieces: {"card": {"at": [x, y]}})'}; not ${shown(name)}`);
  const who = `${first} ("${name}")`, piece = pieces.get(name), dos = either(Object.keys(MOVE_DOS)), doWord = m.do, takes = MOVE_DOS[doWord];
  if (typeof doWord !== 'string' || !Object.hasOwn(MOVE_DOS, doWord)) {
    if (PEN_DOS.includes(doWord)) throw new Error(`${who}: do "${doWord}" moves a pen's point along a line, not a piece — a piece takes do ${dos}`);
    if (typeof doWord === 'string' && Object.hasOwn(HUMAN_DOS, doWord)) throw new Error(`${who}: do "${doWord}" is footprint-story's, and not yet a piece's in a film — a piece takes do ${dos}`);
    throw new Error(`${who}: do says what the piece does, ${dos} (footprint-story's words) — not ${shown(doWord)}`);
  }
  const when = own(m, 'at') ? m.at : null;
  if (when !== null && !anchorLike(when) && !(Number.isFinite(when) && when >= 0)) throw new Error(`${who}: at is when the move begins, an anchor ["scene", "phrase"] (or ["scene", "phrase", seconds after]) or seconds on the film's clock — not ${shown(when)}; leave it out to begin at the film's start`);
  // the places: each do takes its own, and refuses the rest naming why
  const to = own(m, 'to') ? m.to : null, speed = own(m, 'speed') ? m.speed : null;
  if (takes.to === 'or-speed') {
    if ((to === null) === (speed === null)) throw new Error(`${who}: a ${doWord} takes to, where it comes to rest ([x, y]), or speed, how fast it sets off (px a second, + right) — one of them${to !== null ? ', not both' : ''}`);
  } else {
    if (takes.to && to === null) throw new Error(`${who}: a ${doWord} needs to, where it ends: [x, y] in the kit's px`);
    if (!takes.to && to !== null) throw new Error(`${who}: a ${doWord} takes no to — ${doWord === 'fall' ? 'it falls straight down onto its floor' : 'it swings to rest below its pin (from)'}: take to out`);
    if (speed !== null) throw new Error(`${who}: a ${doWord} takes no speed — only a slide or a roll sets off at a speed: take speed out`);
  }
  if (to !== null && !point(to)) throw new Error(`${who}: to is where the piece's point ends, [x, y] in the kit's px — not ${shown(to)}`);
  if (speed !== null && !(number(speed) && speed !== 0)) throw new Error(`${who}: speed is how fast it sets off, px a second (its sign the way: + right) — not ${shown(speed)}`);
  if (takes.from && !own(m, 'from')) throw new Error(`${who}: a hang needs from, the pin it hangs from: [x, y] in the kit's px, above the piece`);
  if (!takes.from && own(m, 'from')) throw new Error(`${who}: a ${doWord} takes no from — it starts where the piece is (its last move's end, else its pieces at)${takes.to ? ', and to says where it ends' : ''}: take from out`);
  if (own(m, 'from') && !point(m.from)) throw new Error(`${who}: from is the pin it hangs from, [x, y] in the kit's px — not ${shown(m.from)}`);
  if (!takes.floor && own(m, 'floor')) throw new Error(`${who}: a ${doWord} takes no floor — only a fall lands on one (and a throw that bounces): take floor out`);
  if (own(m, 'floor') && !number(m.floor)) throw new Error(`${who}: floor is the line it lands on, a y in the kit's px — not ${shown(m.floor)}`);
  const ground = own(m, 'floor') ? m.floor : floor;
  if (takes.floor === true && ground === null) throw new Error(`${who}: a fall lands on a floor: give its floor (a y in the kit's px), or the kit's own (planMoves options: floor)`);
  if (takes.radius && piece.radius === null) throw new Error(`${who}: a ${doWord} turns the piece about its middle, so it needs the piece's radius — give it in the kit's pieces ({"${name}": {"at": [${piece.at.join(', ')}], "radius": 40}})`);
  const {wrap, model, accept} = readIntentWords(m, who, {shown, critics});
  return {index: i, path: at, who, piece: name, do: doWord, at: when, to, from: own(m, 'from') ? [...m.from] : null, floor: takes.floor ? ground : null, speed, wrap, model, accept};
}

/** Every critic a drawn move may accept: footprint-story's (a drawing kit has no critic of its own; its boxes are footprint-story's `contact`). */
export const MOVE_CRITICS = INTENT_CRITICS;

/** A kit's `motion` list, checked: [] when it has none. Its length is checked before an entry is read. */
export function readMoves(list, options) {
  const {where, kit, path, most} = options;
  if (list === undefined || list === null) return [];
  if (!Array.isArray(list)) throw new Error(`${where}: ${kit} ${path} is a list of moves, [{"piece": "card", "do": "fall"}] — not ${shown(list)}`);
  if (list.length > most) throw new Error(`${where}: ${kit} ${path} holds at most ${most} moves (footprint-story plans at most ${most} in one list), and this one has ${list.length} — split the moves across two stages`);
  return list.map((m, i) => readMove(m, i, {...options, critics: MOVE_CRITICS}));
}
