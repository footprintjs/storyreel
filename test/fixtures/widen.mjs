/**
 * Text measured wider: a kit whose declared fonts are `factor` times their size, so every label and key word the planner
 * places is measured that much wider (and taller) — the way another machine's fonts measure it. A planned film's test
 * that claims "no warning" runs at each of WIDTHS, so it holds for any plausible glyph width, not only this machine's
 * (Linux CI's fonts measure wider than macOS's).
 */
export const WIDTHS = Object.freeze([1, 1.15, 1.3]);

/** `kit` with each font in its choreography's `text` at `factor` × its px size (the kit draws in the font the plan hands it). */
export function widened(kit, factor) {
  if (factor === 1) return kit;
  const {story} = kit;
  const scale = font => font.replace(/(\d+(?:\.\d+)?)px/, (_, n) => `${+(Number(n) * factor).toFixed(2)}px`);
  return {...kit, story: {...story, choreography: (spec, context) => {
    const declared = typeof story.choreography === 'function' ? story.choreography(spec, context) : story.choreography;
    return {...declared, text: Object.fromEntries(Object.entries(declared.text ?? {}).map(([role, font]) => [role, scale(font)]))};
  }}};
}
