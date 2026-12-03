/**
 * planned — the checks the drawn check runs over a planned world (choreography/), on the samples it already read, while
 * that world is on screen (from the film's start to its `until`: a sample after it shows another picture):
 *
 *   presence  a planned piece or label the plan has on screen (alpha 0.5 or more) and the kit draws no mark of its id;
 *             a mark of a planned id drawn at 0.5 or more while the plan has it gone (alpha 0); a declared thing the
 *             kit does not draw. Once a name and a kind, at the first sample.
 *   view      each declared thing's recorded frame box beside its declared world box under the frame's view: every edge
 *             within VIEW_TOLERANCE frame px, else once a thing, where it is worst.
 *   drawn     each planned piece's and label's mark beside the plan at t: its box beside the plan's box under the
 *             frame's view (PLAN_TOLERANCE), its alpha beside the plan's (ALPHA_STEP); once a thing and a kind, where
 *             it is worst.
 *
 * WHY: footprint-story's critics judge what was drawn; they cannot know it was drawn from the plan. A label the kit
 * forgets, a hero drawn 200 px above its place, a name drawn at a third of its alpha are no critic's finding at all; and a
 * kit flying its own camera (camera: 'kit') tells the record the view it was handed — so the record checks the kit drew
 * under it, keeping "the record is what was drawn" true.
 *
 *   plannedHits(film, frames, {places}) → [{kind: 'choreography', t, what, where, fix}]
 */

/** How far a declared thing's drawn box may lie from where its view puts it, frame px: the drawn record's own 1 px proof, and half a pixel for a stamp's resampling. */
export const VIEW_TOLERANCE = 1.5;
/**
 * How far a planned piece's or label's drawn box may lie from the plan's box at t, frame px: PLAN_TOLERANCE (the record's
 * own 1 px and half a pixel), and in sheet mode SHEET_PIXELS × the zoom more. A label is measured by the drawn record
 * itself, so its ink is the planned box; a piece's box is the plan's own, its landing's run past included. What needs the
 * room: a sheet's marks are its whole pixels, carried out to them and spread half a pixel when the stamp resamples —
 * 1.5 sheet px, which a zoom of 1.35 makes 2 frame px (a kit camera's marks are kept as drawn: no such room). What does
 * not get it: anything a kit draws outside a piece's box inside its mark (a ground shadow, an outline, a label's strike) —
 * draw that as a part (`owner`: the piece), so the piece's own mark stays its box.
 */
export const PLAN_TOLERANCE = 1.5;
/** A sheet's own rounding, sheet px: out to its whole pixels (1), and half a pixel when the stamp resamples. */
export const SHEET_PIXELS = 1.5;
/** How far a planned piece's or label's drawn alpha may be from the plan's: one step of the record's 8-bit alpha, and the owner-alpha critic's own 0.02. */
export const ALPHA_STEP = .02;
/** The alpha at which a planned thing counts as on screen, and as gone (the plan's alpha 0). */
const SHOWN = .5;
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;
const box = (b) => `[${b.map((v) => Math.round(v)).join(', ')}]`;
const viewWords = (v) => `{z: ${Math.round(v.z * 1000) / 1000}, tx: ${Math.round(v.tx * 10) / 10}, ty: ${Math.round(v.ty * 10) / 10}}`;
const through = (b, v) => [b[0] * v.z + v.tx, b[1] * v.z + v.ty, b[2] * v.z + v.tx, b[3] * v.z + v.ty];
const apart = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));

/** What the plan has on screen at t: Map(id → {alpha, role, box}), its pieces and its labels and key words. */
function onScreen(now) {
  const out = new Map();
  for (const p of now.pieces) out.set(p.id, {alpha: p.alpha, role: p.role, box: p.box});
  for (const l of now.labels) out.set(l.id, {alpha: l.alpha, role: l.role, box: l.box});
  return out;
}

/** See the module's header. `frames` the drawn record read for the part; `places` the review's (fix/places.mjs). */
export function plannedHits(film, frames, {places}) {
  const out = [];
  for (const w of film.choreography ?? []) {
    const p = w.planned, mine = p ? frames.filter((f) => f.t <= (p.until ?? Infinity) + 1e-9) : [];
    if (!mine.length) continue;
    const ids = new Set();
    for (const f of mine) for (const id of onScreen(p.at(f.t)).keys()) ids.add(id);
    const said = new Set(), worst = new Map();
    const say = (key, hit) => { if (!said.has(key)) { said.add(key); out.push({kind: 'choreography', where: places.sceneEntry(hit.t), ...hit}); } };
    const keep = (key, off, x) => { if (!(worst.get(key)?.off >= off)) worst.set(key, {off, ...x}); };
    for (const f of mine) {
      const plan = onScreen(p.at(f.t)), marks = new Map(f.marks.filter((m) => m.id !== null).map((m) => [m.id, m])), v = f.view;
      for (const [id, s] of plan) {
        const m = marks.get(id);
        if (s.alpha >= SHOWN && !m) say(`gone:${id}`, {t: f.t, what: `planned: "${id}" is on screen at ${r1(f.t)} s in the plan, and the kit draws no mark by that name`, fix: `draw it inside owned(ctx, {id: "${id}", role: "${s.role}"}, …), at the box the plan hands the draw`});
        if (!m || !(s.alpha > 0)) continue;
        const want = through(s.box, v), off = apart(want, m.box), most = PLAN_TOLERANCE + (p.mode === 'sheet' ? SHEET_PIXELS * v.z : 0);
        if (off > most) keep(`box:${id}`, off, {id, t: f.t, drawn: m.box, want, view: v, most});
        const da = Math.abs(m.alpha - s.alpha);
        if (da > ALPHA_STEP) keep(`alpha:${id}`, da, {id, t: f.t, drawnAlpha: m.alpha, planAlpha: s.alpha});
      }
      for (const id of ids) {
        const m = marks.get(id), s = plan.get(id);
        if (m && m.alpha >= SHOWN && !(s && s.alpha > 0)) say(`extra:${id}`, {t: f.t, what: `planned: "${id}" is drawn at ${r1(f.t)} s while the plan has it gone`, fix: `draw "${id}" only while the plan shows it (its alpha in the plan at t), and at that alpha`});
      }
      for (const [id, b] of Object.entries(p.things)) {
        const m = marks.get(id);
        if (!m) { say(`thing:${id}`, {t: f.t, what: `planned: the kit declares "${id}" and draws no mark by that name at ${r1(f.t)} s`, fix: `draw it inside owned(ctx, {id: "${id}", role}, …), or leave it out of the kit's choreography`}); continue; }
        const want = through(b, v), off = apart(want, m.box);
        if (off > VIEW_TOLERANCE) keep(`view:${id}`, off, {id, t: f.t, drawn: m.box, want, view: v});
      }
    }
    for (const [key, x] of worst) {
      const kind = key.slice(0, key.indexOf(':')), hit = {kind: 'choreography', t: x.t, where: places.sceneEntry(x.t)};
      if (kind === 'view') out.push({...hit, what: `view: "${x.id}" is drawn at ${box(x.drawn)} at ${r1(x.t)} s, and its declared box under the frame's view ${viewWords(x.view)} is ${box(x.want)} (${r1(x.off)} px apart, at most ${VIEW_TOLERANCE}): the kit draws under another view than the plan's`,
        fix: p.mode === 'kit' ? 'apply now.view (the plan\'s view at t) before drawing, and draw each thing at its declared box' : 'draw each thing at the box the kit declares in its choreography, and leave the view to StoryReel (sheet mode)'});
      if (kind === 'box') out.push({...hit, what: `drawn: "${x.id}" is drawn at ${box(x.drawn)} at ${r1(x.t)} s, and the plan puts it at ${box(x.want)} under the frame's view ${viewWords(x.view)} (${r1(x.off)} px apart, at most ${r1(x.most)}): the kit draws it away from its plan`,
        fix: `draw "${x.id}" at the box the plan hands the draw (now.pieces, now.labels${p.mode === 'kit' ? ', under now.view' : ''}); draw a shadow or an outline outside it as a part of it`});
      if (kind === 'alpha') out.push({...hit, what: `drawn: "${x.id}" is drawn at alpha ${r2(x.drawnAlpha)} at ${r1(x.t)} s, and the plan has it at ${r2(x.planAlpha)} (${r2(x.off)} apart, at most ${ALPHA_STEP}): the kit draws it at an alpha of its own`,
        fix: `draw "${x.id}" at the alpha the plan hands the draw (now's alpha), with an opaque colour`});
    }
  }
  return out;
}
