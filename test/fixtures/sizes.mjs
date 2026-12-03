/**
 * Text sizes fixed for a planned film's test, so a claim about the plan never depends on a machine's glyphs.
 *
 * The planner places each label by its measured size; measured on a machine, the size is that machine's font (Linux CI's
 * fonts measure wider than macOS's), so "plans clean" would be a fact about one machine. These tests hand the sizes
 * instead — the way footprint-story's own planner tests hand `measured` — through the kit's public `measured` (the size
 * of a text a kit draws its own way): a fixed table, × each of WIDTHS, the same on every machine. The kit then draws
 * each label as a sign that fills the plan's box (its mark is that box), so the drawn check reads no glyphs either.
 * One test a film still measures and draws with the machine's real font end to end (C15, and its "real font" test).
 */
import {owned} from 'footprint-storyreel/drawn';

/** The widths the plan is proven at: the table's sizes × each. */
export const WIDTHS = Object.freeze([1, 1.15, 1.3]);
/** The example film's names, world px: "Stop A" (79 × 25), "Stop B" (77 × 25) in 600 28px sans-serif as macOS measures them, rounded up. */
export const EXAMPLE_SIZES = Object.freeze({'name-a': [80, 26], 'name-b': [78, 26]});
/** The kit-camera fixture's names: "West" (101 × 35), "East" (82 × 35) in 600 48px sans-serif as macOS measures them, rounded up. */
export const MAP_SIZES = Object.freeze({'name-a': [102, 36], 'name-c': [83, 36]});

/**
 * `kit` handing `sizes` × `factor` as its `measured`, and drawing each label as a sign over the plan's box (a plain
 * filled box marked by the label's id and role, at its alpha), under the plan's view when the kit flies its own camera.
 */
export function sized(kit, sizes, factor = 1) {
  const {story} = kit;
  const declare = (spec, context) => (typeof story.choreography === 'function' ? story.choreography(spec, context) : story.choreography);
  return {...kit, story: {...story,
    choreography: (spec, context) => ({...declare(spec, context), measured: Object.fromEntries(Object.entries(sizes).map(([id, [w, h]]) => [id, [w * factor, h * factor]]))}),
    compile(spec, context) {
      const world = story.compile(spec, context), mode = declare(spec, {}).camera ?? 'sheet';
      return {...world, draw(ctx, t, spot, now) {
        world.draw(ctx, t, spot, {...now, labels: []});
        ctx.save();
        if (mode === 'kit') ctx.transform(now.view.z, 0, 0, now.view.z, now.view.tx, now.view.ty);
        for (const l of now.labels) if (l.alpha > 0) owned(ctx, {id: l.id, role: l.role, ...(l.owner ? {owner: l.owner} : {})}, () => { ctx.globalAlpha = l.alpha; ctx.fillStyle = '#1d2733'; ctx.fillRect(l.box[0], l.box[1], l.box[2] - l.box[0], l.box[3] - l.box[1]); });
        ctx.restore();
      }};
    }}};
}
