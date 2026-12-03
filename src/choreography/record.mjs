/**
 * record — what a render's making-of.json keeps of each planned world: every mover, stand, label, route and push with
 * the `why` footprint-story gave it, the views, the decisions taken and reported, and the findings. So "why does this
 * label sit on the left" is read in the build's own file (callouts[k].why), with no run needed; `storyreel check` keeps
 * the plan's run record as well, for `storyreel log --why … --choreography story` (check/choreographies.mjs).
 *
 *   planRecord(entry) → plain data, bounded by the plan's own bounds
 */
const r3 = (v) => (Number.isFinite(v) ? +v.toFixed(3) : v);
const box = (b) => (Array.isArray(b) ? b.map((v) => +v.toFixed(2)) : b);

/** One of film.choreographyPlans as the making-of keeps it. */
export function planRecord(entry) {
  const {plan} = entry;
  return {name: entry.name, kit: entry.kit, camera: entry.mode,
    movers: plan.movers.map((m) => ({pieces: m.pieces, from: m.from, to: m.to, routes: m.routes, leaves: r3(m.leaves), arrives: r3(m.arrives), settles: r3(m.settles), why: m.why})),
    stands: plan.stands.map((s) => ({piece: s.piece, stop: s.stop, side: s.side, box: box(s.box), from: r3(s.from), until: r3(s.until), why: s.why})),
    callouts: plan.callouts.map((c) => ({id: c.id, of: c.of, side: c.side, box: box(c.box), enters: r3(c.enters), leaves: r3(c.leaves), placed: c.placed, clear: c.clear, why: c.why})),
    routes: plan.routes.map((r) => ({id: r.id, from: r.from, to: r.to, bends: r.bends, detour: r3(r.detour), clear: r.clear, why: r.why})),
    framings: plan.framings, pushes: plan.pushes.map((p) => ({framing: p.framing, at: r3(p.at), until: r3(p.until), backEnd: r3(p.backEnd), why: p.why})),
    decisions: {passes: plan.decisions.passes, label: plan.decisions.label, taken: plan.decisions.taken.length, reported: plan.decisions.reported.length},
    findings: entry.findings.map((f) => ({planner: f.planner, ...(f.critic ? {critic: f.critic} : {}), who: f.who, level: f.level, message: f.message, fix: f.fix}))};
}
