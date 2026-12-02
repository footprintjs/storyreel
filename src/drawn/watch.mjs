/**
 * Watching a canvas's calls for one synchronous paint, then putting them back — the one mechanism both readers of a
 * frame use: the review's words (review.mjs · wordsAt: fillText, strokeText, drawImage …) and the drawn record
 * (record.mjs: every drawing call, the path being built, the clip).
 *
 *   watching([[proto, {fillText(original, args) { note(this, args); return original.apply(this, args); }}]], paint)
 *
 * Each named method of each prototype is wrapped while `paint()` runs — `this` the context (or path) it is called on,
 * `original` the method as it was — and every one is put back when paint returns or throws. A paint is synchronous (a
 * frame is a pure function of time), so nothing else draws meanwhile; a watch inside a watch wraps the outer wrapper and
 * puts it back.
 *
 * WHY on the prototype and not a wrapped context object: a kit draws on canvases it makes itself (an offscreen layer)
 * and hands them to drawImage; a context object stood in for the real one would be refused by the native drawImage and
 * would miss every canvas the kit made. The prototype sees them all, and outside a watch it is exactly as shipped.
 */
export function watching(pairs, paint) {
  const saved = [];
  try {
    for (const [proto, wrappers] of pairs) {
      for (const [name, wrap] of Object.entries(wrappers)) {
        const original = proto[name];
        if (typeof original !== 'function') continue;
        saved.push([proto, name, original]);
        proto[name] = function (...args) { return wrap.call(this, original, args); };
      }
    }
    return paint();
  } finally {
    for (const [proto, name, original] of saved.reverse()) proto[name] = original;
  }
}
