/**
 * findings — what the planner (and the plan's camera) could not do, worded as the review words every finding: at its
 * recipe entry and its moment, its fix apart. The review's `choreography-plan` check lists them; they are advice (a
 * plan's warning never fails a build, as a drawn check's never does).
 *
 *   planHits(entry, window) → [{kind, t, what, where, fix}]   entry: one of film.choreographyPlans
 *   planMeasure(film, window) → {measured, hits}              the check's measure, every planned world
 *
 * WHERE: a finding names who it is about (`who`): a label, a piece, a route or a key word is named by its entry in the
 * intent (`story.choreography.labels[1]`), the author's camera key by its own path (`focus.keys[0]`), anything else by
 * the intent itself. WHEN: the first moment the plan gives that thing — a label's entrance, a piece's first flight, a
 * route's first rider, a close's push — else the moment the finding carries, else the window's start.
 */

/** The kinds a plan's finding is given, by its level. */
export const PLAN_KINDS = Object.freeze({warn: 'choreography-plan', note: 'choreography-plan-note'});

/** The first moment the plan gives `who`, or null. */
function momentOf(plan, who) {
  const c = plan.callouts.find((x) => x.id === who);
  if (c) return c.enters;
  const m = plan.movers.find((x) => x.pieces.includes(who) || x.routes.includes(who));
  if (m) return m.leaves;
  const p = plan.pushes.find((x) => x.framing === who);
  if (p) return p.at;
  const piece = plan.pieces.find((x) => x.id === who);
  return piece?.shown[0]?.enters ?? null;
}

/**
 * The still stretch a planner's note is about, [from, to], or null: footprint-story names it in `who` — `opening` (a
 * stretch inside the first 6 s) or `still at 4.91 s` (one that starts there).
 */
function stretchOf(f, until) {
  if (f.level !== 'note' || f.planner !== 'schedule' || typeof f.who !== 'string') return null;
  if (f.who === 'opening') return [0, Math.min(6, until)];
  const m = /^still at (\d+(?:\.\d+)?) s$/.exec(f.who);
  return m ? [+m[1], +m[1]] : null;
}

/**
 * One planned world's findings as the review's hits (see the module's header). A note about a still stretch the drawn
 * check judges in this window (the kit marks its drawing: the rests critic reads what was really drawn there) is left
 * out — the plan only said the stretch would be judged if the kit moved something, and now it has been.
 */
export function planHits(entry, window) {
  const {plan, paths} = entry, until = entry.until ?? Infinity;
  const judged = (f) => { const st = entry.marks ? stretchOf(f, until) : null; return Boolean(st) && st[0] >= window.from - 1e-9 && st[1] <= window.to + 1e-9; };
  const findings = entry.findings.filter((f) => !judged(f));
  return findings.map((f) => {
    const t = momentOf(plan, f.who) ?? (Number.isFinite(f.at) ? f.at : window.from);
    const where = paths.ids.get(f.who) ?? (/^(focus\.keys|camera|notes)\[\d+\]$/.test(f.who ?? '') ? f.who : paths.root);
    return {kind: PLAN_KINDS[f.level] ?? PLAN_KINDS.warn, t, what: `${f.planner}${f.critic ? ` (${f.critic})` : ''}: ${f.message}`, where, fix: f.fix};
  }).filter((h) => h.t >= window.from - 1e-9 && h.t <= window.to + 1e-9).map((h) => ({...h, t: Math.min(window.to, Math.max(window.from, h.t))}));
}

/** The review's `choreography-plan` check: every planned world's findings in the window, and what was planned. */
export function planMeasure(film, window) {
  const plans = film.choreographyPlans ?? [];
  const hits = plans.flatMap((e) => planHits(e, window));
  const count = (kind) => hits.filter((h) => h.kind === kind).length;
  return {measured: {plans: plans.length, worlds: plans.map((e) => `${e.name} (${e.mode === 'kit' ? 'its kit\'s camera' : 'the sheet'}, ${e.plan.decisions.label})`),
    warnings: count(PLAN_KINDS.warn), notes: count(PLAN_KINDS.note)}, hits};
}

/** The check's line beside its verdict. */
export const planSummary = (m) => `planned: ${m.worlds.join('; ')}${m.warnings || m.notes ? `; ${m.warnings} warning${m.warnings === 1 ? '' : 's'}, ${m.notes} note${m.notes === 1 ? '' : 's'}` : ''}`;

/** The verdict: passed, never failed — what the plan could not do is advice (it was still planned and drawn). */
export const PLAN_VERDICT = Object.freeze({
  rules: Object.freeze([Object.freeze({when: {plans: {eq: 0}}, then: 'not run', label: 'nothing in the part is planned'})]),
  passed: 'the planner placed what was asked; what it could not do as asked is listed as advice (a plan\'s findings warn, never fail the build)',
});
