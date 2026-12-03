// text — a check's reply: the verdict first, then what to fix, worst first, then what changed since the run before.
import {oneLine} from '../oneline.mjs';
import {row, KEYS_MOST} from './problems.mjs';

/** How many problems a reply lists in full; the rest are counted, by their kind. */
export const CHECK_TOP = 8;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** The kind of finding that warns without failing (what a kit draws: the choreography design's decision 7): its own count and prefix. */
export const WARN_KIND = 'choreography';
/**
 * The first line: clean, fix <n>, or broken — and the counts behind it. `warnings`: findings that warn without failing
 * (WARN_KIND); when there are any, a clean film reads "clean — no errors", never "nothing to fix", and they are counted on
 * their own. With none, the line is as it always was.
 */
export function verdictLine({verdict, errors, advice, stopped, warnings = 0}) {
  if (verdict === 'broken') return row(`broken — the film does not compile: ${stopped}`);
  const rest = advice - warnings, also = rest ? `${plural(rest, 'piece')} of advice` : '', warned = warnings ? `${plural(warnings, 'warning')} on what the kit draws` : '';
  if (verdict === 'clean') return warnings ? `clean — no errors · ${warned}${also ? ` · ${also}` : ''}` : `clean — nothing to fix${also ? ` · ${also}` : ''}`;
  return `fix ${errors} — ${plural(errors, 'error')}${warned ? `, ${warned}` : ''}${also ? `, ${also}` : ''}`;
}

/** What changed since the check before, as one line. */
export function sinceLine({fixed, added, round, first, capped = false}) {
  if (first) return 'since the run before: this is the first check kept for this film';
  if (capped) return `since the run before: not compared (over ${KEYS_MOST} problems) · round ${round}`;
  const moved = fixed || added ? `${fixed} fixed, ${added} new` : 'nothing changed';
  return `since the run before: ${moved} · round ${round}`;
}

/**
 * The whole reply. `all`: every problem (default: the first CHECK_TOP, the rest counted); `more`: how to ask for all.
 * said: {verdict, errors, advice, stopped, head, problems, notRun, changes, since}.
 */
export function checkText(said, {all = false, more = 'storyreel check --full'} = {}) {
  const {problems, notRun = [], changes = null, since, head = null} = said;
  const shown = all ? problems : problems.slice(0, CHECK_TOP), rest = problems.length - shown.length;
  const kinds = rest ? [...problems.slice(shown.length).reduce((m, p) => m.set(p.kind, (m.get(p.kind) ?? 0) + 1), new Map())].map(([kind, n]) => `${n} ${kind}`).join(', ') : '';
  const warnings = problems.filter(p => p.kind === WARN_KIND).length;
  return [verdictLine({...said, warnings}), ...(head ? [head] : []),
    ...shown.map(p => `${p.level === 'error' ? 'fix ' : p.kind === WARN_KIND ? 'warn' : 'note'} ${p.line}`),
    ...(rest ? [`… ${rest} more (${kinds}): ${more}`] : []),
    ...notRun.map(line => row(`not run · ${line}`)),
    ...(changes ? [row(`changes: ${changes}`)] : []),
    sinceLine(since)].join('\n');
}
