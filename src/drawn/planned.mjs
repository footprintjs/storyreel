/**
 * planned — two checks the drawn check runs over a planned world (choreography/), on the same samples it reads:
 *
 *   presence  a planned piece or label the plan has on screen (alpha 0.5 or more) and the kit draws no mark of its id;
 *             a mark of a planned id drawn at 0.5 or more while the plan has it gone (alpha 0); a declared thing the
 *             kit does not draw. Once a name and a kind, at the first sample.
 *   view      each declared thing's recorded frame box beside its declared world box under the frame's view: every edge
 *             within VIEW_TOLERANCE frame px, else once a thing, where it is worst.
 *
 * WHY: footprint-story's critics judge what was drawn; they cannot know it was drawn from the plan. A label the kit
 * forgets is not a critic's finding at all, and a kit flying its own camera (camera: 'kit') tells the record the view
 * it was handed — so the record checks the kit drew under it, keeping "the record is what was drawn" true.
 *
 *   plannedHits(film, frames, {places}) → [{kind: 'choreography', t, what, where, fix}]
 */

/** How far a declared thing's drawn box may lie from where its view puts it, frame px: the drawn record's own 1 px proof, and half a pixel for a stamp's resampling. */
export const VIEW_TOLERANCE = 1.5;
/** The alpha at which a planned thing counts as on screen, and as gone (the plan's alpha 0). */
const SHOWN = .5;
const r1 = (v) => Math.round(v * 10) / 10;
const box = (b) => `[${b.map((v) => Math.round(v)).join(', ')}]`;
const viewWords = (v) => `{z: ${Math.round(v.z * 1000) / 1000}, tx: ${Math.round(v.tx * 10) / 10}, ty: ${Math.round(v.ty * 10) / 10}}`;

/** What the plan has on screen at t: Map(id → {alpha, role}), its pieces and its labels and key words. */
function onScreen(now) {
  const out = new Map();
  for (const p of now.pieces) out.set(p.id, {alpha: p.alpha, role: p.role});
  for (const l of now.labels) out.set(l.id, {alpha: l.alpha, role: l.role});
  return out;
}

/** See the module's header. `frames` the drawn record read for the part; `places` the review's (fix/places.mjs). */
export function plannedHits(film, frames, {places}) {
  const out = [];
  for (const w of film.choreography ?? []) {
    const p = w.planned;
    if (!p || !frames.length) continue;
    const ids = new Set([...p.at(frames[0].t).pieces.map((x) => x.id), ...p.at(frames[0].t).labels.map((x) => x.id)]);
    for (const f of frames) for (const id of onScreen(p.at(f.t)).keys()) ids.add(id);
    const said = new Set(), worst = new Map();
    const say = (key, hit) => { if (!said.has(key)) { said.add(key); out.push({kind: 'choreography', where: places.sceneEntry(hit.t), ...hit}); } };
    for (const f of frames) {
      const plan = onScreen(p.at(f.t)), marks = new Map(f.marks.filter((m) => m.id !== null).map((m) => [m.id, m]));
      for (const [id, s] of plan) {
        if (s.alpha >= SHOWN && !marks.has(id)) say(`gone:${id}`, {t: f.t, what: `planned: "${id}" is on screen at ${r1(f.t)} s in the plan, and the kit draws no mark by that name`, fix: `draw it inside owned(ctx, {id: "${id}", role: "${s.role}"}, …), at the box the plan hands the draw`});
      }
      for (const id of ids) {
        const m = marks.get(id), s = plan.get(id);
        if (m && m.alpha >= SHOWN && !(s && s.alpha > 0)) say(`extra:${id}`, {t: f.t, what: `planned: "${id}" is drawn at ${r1(f.t)} s while the plan has it gone`, fix: `draw "${id}" only while the plan shows it (its alpha in the plan at t), and at that alpha`});
      }
      for (const [id, b] of Object.entries(p.things)) {
        const m = marks.get(id);
        if (!m) { say(`thing:${id}`, {t: f.t, what: `planned: the kit declares "${id}" and draws no mark by that name at ${r1(f.t)} s`, fix: `draw it inside owned(ctx, {id: "${id}", role}, …), or leave it out of the kit's choreography`}); continue; }
        const v = f.view, want = [b[0] * v.z + v.tx, b[1] * v.z + v.ty, b[2] * v.z + v.tx, b[3] * v.z + v.ty];
        const off = Math.max(...want.map((x, i) => Math.abs(x - m.box[i])));
        if (off > VIEW_TOLERANCE && !(worst.get(id)?.off >= off)) worst.set(id, {off, t: f.t, drawn: m.box, want, view: v});
      }
    }
    for (const [id, x] of worst) {
      out.push({kind: 'choreography', t: x.t, where: places.sceneEntry(x.t),
        what: `view: "${id}" is drawn at ${box(x.drawn)} at ${r1(x.t)} s, and its declared box under the frame's view ${viewWords(x.view)} is ${box(x.want)} (${Math.round(x.off * 10) / 10} px apart, at most ${VIEW_TOLERANCE}): the kit draws under another view than the plan's`,
        fix: p.mode === 'kit' ? 'apply now.view (the plan\'s view at t) before drawing, and draw each thing at its declared box' : 'draw each thing at the box the kit declares in its choreography, and leave the view to StoryReel (sheet mode)'});
    }
  }
  return out;
}
