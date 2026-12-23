/**
 * What a check says in words: one list, the worst first, numbered as the pictures beside it are. Two checks make it: where things
 * are (footprint-story · checkScene3d) and what the camera sees (the planner's own).
 */
const LEVELS = ['error', 'warn', 'note'];
const tenth = t => Math.round(t * 10) / 10, secs = t => `${tenth(t)} s`;
/** Several moments in words: 0, 1 and 2 s. */
const momentsIn = times => (times.length < 2 ? secs(times[0]) : `${times.slice(0, -1).map(tenth).join(', ')} and ${secs(times.at(-1))}`);

/** Both checks' findings as one list, frozen: {level, message, fix, at, view?, more}. Of two as bad, the one with a picture of its own first. */
export function findingsOf(plan, report) {
  const place = report.findings.map(f => ({...f, more: f.more ?? []})), camera = plan.findings.map(f => ({...f, more: []}));
  return Object.freeze([...place, ...camera].sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level)).map(Object.freeze));
}

const count = (n, one, many) => `${n === 0 ? 'no' : n} ${n === 1 ? one : many}`;
/** How it went, in a line. */
export function verdictOf(findings, {looked, every}) {
  const notes = findings.filter(f => f.level === 'note').length, wrong = findings.length - notes;
  const how = looked.length === 1 ? `looked at ${secs(looked[0])}` : `looked at ${looked.length} moments, at most ${secs(every)} apart`;
  return `${wrong ? count(wrong, 'thing looks', 'things look') : 'nothing looks'} wrong${notes ? `, ${count(notes, 'thing', 'things')} to know` : ''} — ${how}`;
}

/** The whole of it, for a terminal or an agent. */
export function textOf(findings, report) {
  const lines = findings.flatMap((f, i) => [`${String(i + 1).padStart(3)}. ${f.level === 'note' ? '(to know) ' : ''}${f.message}`, ...(f.fix ? [`     → ${f.fix}`] : []), ...f.more.map(m => `     · ${m}`)]);
  return [verdictOf(findings, report), ...lines].join('\n');
}
export {secs, momentsIn};
