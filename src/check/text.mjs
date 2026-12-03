// text — a check's reply: the verdict first, then what to fix, worst first, then what changed since the run before.
import {oneLine} from '../oneline.mjs';
import {row, KEYS_MOST} from './problems.mjs';

/** How many problems a reply lists in full; the rest are counted, by their kind. */
export const CHECK_TOP = 8;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** The kind of finding that warns without failing (what a kit draws: the choreography design's decision 7): its own count and prefix. */
export const WARN_KIND = 'choreography';
/**
 * Every kind that warns without failing, in the order the verdict line counts them, with the words it counts them by:
 * what the plan could not do (choreography/: the planner's findings), then what the kit draws. One table, one rule.
 */
export const WARN_KINDS = Object.freeze({'choreography-plan': 'on the plan', [WARN_KIND]: 'on what the kit draws'});
/**
 * The first line: clean, fix <n>, or broken — and the counts behind it. `warnings`: findings that warn without failing,
 * by kind ({kind: count}, WARN_KINDS; a number is the drawn check's); when there are any, a clean film reads "clean — no
 * errors", never "nothing to fix", and each kind is counted on its own. With none, the line is as it always was.
 */
export function verdictLine({verdict, errors, advice, stopped, warnings = 0}) {
  if (verdict === 'broken') return row(`broken — the film does not compile: ${stopped}`);
  const counts = typeof warnings === 'number' ? {[WARN_KIND]: warnings} : warnings, total = Object.values(counts).reduce((a, n) => a + n, 0);
  const rest = advice - total, also = rest ? `${plural(rest, 'piece')} of advice` : '';
  const warned = Object.entries(WARN_KINDS).filter(([k]) => counts[k]).map(([k, words]) => `${plural(counts[k], 'warning')} ${words}`).join(' · ');
  if (verdict === 'clean') return total ? `clean — no errors · ${warned}${also ? ` · ${also}` : ''}` : `clean — nothing to fix${also ? ` · ${also}` : ''}`;
  return `fix ${errors} — ${plural(errors, 'error')}${warned ? `, ${warned.replaceAll(' · ', ', ')}` : ''}${also ? `, ${also}` : ''}`;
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
  const warnings = Object.fromEntries(Object.keys(WARN_KINDS).map(k => [k, problems.filter(p => p.kind === k).length]));
  return [verdictLine({...said, warnings}), ...(head ? [head] : []),
    ...shown.map(p => `${p.level === 'error' ? 'fix ' : Object.hasOwn(WARN_KINDS, p.kind) ? 'warn' : 'note'} ${p.line}`),
    ...(rest ? [`… ${rest} more (${kinds}): ${more}`] : []),
    ...notRun.map(line => row(`not run · ${line}`)),
    ...(changes ? [row(`changes: ${changes}`)] : []),
    sinceLine(since)].join('\n');
}
