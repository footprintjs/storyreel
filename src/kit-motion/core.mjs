/**
 * core — the one path every moving piece in StoryReel takes to footprint-story's intent decider, whoever draws it: the
 * isometric kit's blocks (kits/isometric/motion.mjs) and a kit that draws its own pieces (kit-motion/index.mjs ·
 * planMoves). What is shared is everything that is not a place: the words an entry writes beside its places (`wrap`,
 * `model`, `accept`), the list planned in one call (`planIntents`), the rules a piece's moves keep in time, the record
 * of what footprint-story decided, the findings in the entry's name, and the same intents run again as a chart for
 * `storyreel check` (its record answers `log --why --motion`).
 *
 * WHY one module: a second planner would drift — a refusal worded one way here and another there, a record key one kit
 * keeps and the other drops, a run the check compares against a plan made some other way. Places stay each caller's
 * own: the isometric kit works them out from tiles and blocks (and adds its own critics, `reel:contact` and
 * `reel:covers`); a drawing kit hands its own pixels. Every number is footprint-story's; nothing here decides a move.
 */
import {planIntents, HUMAN_CRITICS, MOST_WRAPPERS} from 'footprint-story/human';
import {firstDifference} from '../kits/isometric/flow.mjs';

const round3 = (v) => Math.round(v * 1000) / 1000;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const own = (o, k) => Object.hasOwn(o, k) && o[k] !== undefined;
/** A piece's name in words: a block's (`{name}`) or a drawing kit's (a string). */
const nameOf = (piece) => (typeof piece === 'string' ? piece : piece.name);

/** A plain value frozen at every level: the intents are handed out (motionIntents) and run again later (runOf), so nothing may change them in between. */
export const frozen = (v) => { if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); Object.values(v).forEach(frozen); } return v; };

/**
 * footprint-story's refusal in the caller's words: its "human: " off, the entry's name in front when it does not say it.
 * `entry.who` is the entry's full name (`stage drop: isometric motion[1] ("ball")`), `where` its stage's.
 */
export function refusal(e, where, entry) {
  const said = String(e?.message ?? e).replace(/^human: /, '');
  return new Error(`${where}: ${entry && !said.startsWith(entry.who.slice(where.length + 2)) ? `${entry.who.slice(where.length + 2)}: ` : ''}${said}`, {cause: e});
}

/**
 * The words an entry writes beside its places, checked (`wrap`, `model`, `accept`), as the isometric kit has always
 * checked them: `shown` quotes a value, `critics` are the names `accept` may give (footprint-story's and the caller's
 * own). Returns {wrap, model, accept}: a copy of each, `model` null when left out.
 */
export function readIntentWords(m, who, {shown, critics}) {
  let wrap = [];
  if (own(m, 'wrap')) {
    if (!Array.isArray(m.wrap) || m.wrap.length > MOST_WRAPPERS || !m.wrap.every(isObject)) throw new Error(`${who}: wrap is a list of at most ${MOST_WRAPPERS} wrappers, [{"wrapper": "anticipate"}] — footprint-story's: anticipate, follow-through, hold, overshoot; not ${shown(m.wrap)}`);
    wrap = structuredClone(m.wrap);
  }
  // a model is footprint-story's to check (its name, its options, the family it serves): its refusal comes back in this entry's name
  if (own(m, 'model') && !(typeof m.model === 'string' || isObject(m.model))) throw new Error(`${who}: model names one of footprint-story's models, "bounce" or {"name": "bounce", …its options} — or leave it out and the usual is chosen; not ${shown(m.model)}`);
  // a critic the author means to keep (a straight slide is wanted): its finding is shown as accepted, never as a fault;
  // checkMoves checks, once the move is planned, that its model is checked by it
  let accept = [];
  if (own(m, 'accept')) {
    if (!Array.isArray(m.accept) || m.accept.length > critics.length || !m.accept.every((c) => typeof c === 'string')) throw new Error(`${who}: accept is a list of the critics whose findings this move keeps, ["arc"] — not ${shown(m.accept)}`);
    for (const c of m.accept) if (!critics.includes(c)) throw new Error(`${who}: accept names ${shown(c)}, which is no critic — the critics are ${critics.join(', ')}`);
    if (new Set(m.accept).size !== m.accept.length) throw new Error(`${who}: accept names a critic twice — name each once`);
    accept = [...m.accept];
  }
  return {wrap, model: own(m, 'model') ? structuredClone(m.model) : null, accept};
}

/** Every critic footprint-story names, for a caller that adds none of its own. */
export const INTENT_CRITICS = HUMAN_CRITICS;

/**
 * The intents planned in one list on `frame` (footprint-story · planIntents). A refusal that names no entry (a model's
 * option out of range) is found by planning each intent alone, and comes back in that entry's name (`entries[i].who`).
 */
export function planList(intents, frame, where, entries) {
  try { return planIntents(intents, {frame: [...frame]}); } catch (e) {
    const culprit = entries.find((m, i) => { try { planIntents([intents[i]], {frame: [...frame]}); return false; } catch { return true; } });
    throw refusal(e, where, culprit);
  }
}

/**
 * The rules a piece's moves keep in time, once footprint-story has said how long each takes: one move at a time a piece
 * (each `moves[i]` is {path, piece, start, seconds, leans?}), the pieces a move relies on (`leans`: its target, what it
 * lands on) standing still meanwhile, and an accepted critic one the move is checked by (`planned.moves[i].checks` and
 * the caller's own `critics`). Each refusal names the entry (`entries[i].who`), both times and the fix.
 */
export function checkMoves(moves, entries, planned, critics = []) {
  const until = (m) => m.start + m.seconds;
  for (const [i, m] of moves.entries()) {
    // one move at a time a piece, and the pieces a move relies on stand still meanwhile: it was placed where they stand
    // once their earlier moves end
    for (const other of moves) {
      if (other === m || other.start > m.start || (other.start === m.start && moves.indexOf(other) > i)) continue;
      if (other.piece === m.piece && m.start < until(other) - 1e-9) throw new Error(`${entries[i].who}: it begins at ${round3(m.start)} s, while ${other.path} still moves "${nameOf(m.piece)}" until ${round3(until(other))} s (footprint-story planned it ${round3(other.seconds)} s) — anchor it at ${round3(until(other))} s or later: a later phrase, or ["scene", "phrase", ${round3(until(other) - m.start)}] after this one`);
    }
    for (const b of m.leans ?? []) for (const other of moves.filter((o) => o.piece === b)) {
      if (other.start < until(m) - 1e-9 && until(other) > m.start + 1e-9) throw new Error(`${entries[i].who}: it relies on "${nameOf(b)}" standing still from ${round3(m.start)} s to ${round3(until(m))} s, and ${other.path} moves it from ${round3(other.start)} s to ${round3(until(other))} s — anchor this one at ${round3(until(other))} s or later (["scene", "phrase", seconds after]), or that one after ${round3(until(m))} s`);
    }
    // an accepted critic is one this move is checked by: a name it is not would accept nothing, silently
    const checks = [...planned.moves[i].checks, ...critics];
    for (const name of entries[i].accept) if (!checks.includes(name)) throw new Error(`${entries[i].who}: accept names "${name}", which its move (${planned.choices[i].model}) is not checked by — its critics are ${checks.join(', ')}`);
  }
}

/**
 * What a world's record keeps of the moves (`record`: each move's model, how it was chosen, its reason, its seconds, its
 * start on the film's clock and the critics its entry accepts, all footprint-story's data but the last; `more(m)` adds
 * a caller's own keys), what its summary keeps (`summary`: the few words of each), and the findings — footprint-story's
 * critics' and the caller's own (`extra`, each {intent, critic, level, what, fix}) — each naming its entry's path, when
 * it is seen and the fix. A finding of a critic its entry accepts keeps its words and is marked `accepted`: the check
 * shows it as accepted, never as a fault.
 */
export function recordsOf(entries, moves, planned, extra = [], more = () => ({})) {
  const record = moves.map((m, i) => Object.freeze({path: m.path, piece: nameOf(m.piece), do: entries[i].do, at: round3(m.start), seconds: round3(m.seconds),
    model: planned.choices[i].model, by: planned.choices[i].by, reason: planned.moves[i].reason, wrappers: Object.freeze([...planned.durations[i].wrappers]),
    ...(entries[i].accept.length ? {accepted: Object.freeze([...entries[i].accept])} : {}), ...more(m, i)}));
  const summary = record.map((r) => Object.freeze({piece: r.piece, do: r.do, model: r.model, at: r.at, seconds: r.seconds}));
  const said = [...planned.findings.map((f) => {
    const who = planned.intents[f.intent].who;
    return {...f, what: f.message.startsWith(`${who}: `) ? f.message.slice(who.length + 2) : f.message};
  }), ...extra];
  const findings = said.sort((a, b) => a.intent - b.intent).map((f) => {
    const m = moves[f.intent];
    return Object.freeze({path: m.path, from: m.start, to: m.start + m.seconds, critic: f.critic, level: entries[f.intent].accept.includes(f.critic) ? 'accepted' : f.level, what: f.what, fix: f.fix});
  });
  return {record: Object.freeze(record), summary: Object.freeze(summary), findings: Object.freeze(findings)};
}

/**
 * The same intents run through footprint-story's intent decider as a footprintjs chart (runHumanFlow), so the run's
 * record answers why: `storyreel check` runs it (check/motions.mjs). Its result must equal the compile's: `differs` is
 * null, or where they first part (flow.mjs · firstDifference). Loaded when first run: a film that never asks pays nothing.
 */
export function runOf(intents, planned, frame) {
  return async ({sink, recorders = []} = {}) => {
    const {runHumanFlow} = await import('footprint-story/humanflow');
    const {result, snapshot} = await runHumanFlow(intents, {frame: [...frame], ...(sink ? {sink} : {}), recorders});
    return {snapshot, differs: firstDifference(result, planned)};
  };
}
