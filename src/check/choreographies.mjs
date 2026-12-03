// choreographies — each planned world's plan made again as a chart, its run's record kept for `log --why`.
//
// WHY here, as the maps, the moves and the flights are (maps.mjs, motions.mjs, cameras.mjs): a world is planned on the
// compile's synchronous path (footprint-story/choreography · planChoreography) and a footprintjs run is asynchronous, so
// the compiled film hands each planned world's run out (film.choreographyPlans, film/result.mjs) and the check runs it,
// with its own record file. So "why does this label sit on the left" is answered from a real run of the same steps:
// `storyreel log --run 1 --why callouts --choreography story` (callouts: each plate, its side, the places tried and why).
//
// The same rules as a map's (flowrun.mjs): a record named by its place, a run that throws, returns nothing or never
// settles said aloud and never failing the check, each bounded. A run whose plan is not the compile's is a `drift`.
// What the planner found is not said here: it is the review's `choreography-plan` check, counted with the rest.
import {row} from './problems.mjs';
import {runAll} from './flowrun.mjs';

/** The most planned worlds a check runs (the story only, today); the rest are counted. */
export const CHOREOGRAPHIES_MOST = 4;
/** How long one plan may take to run (ms): an intent at its bounds plans in seconds; a run that never settles must not hang the check. */
export const CHOREOGRAPHY_RUN_MS = 60_000;

const WORDS = Object.freeze({run: 'the plan run', noun: 'plan', failed: 'the choreography flow failed where the film planned the world'});

/** Run every planned world's plan (film.choreographyPlans: [{name, kit, run}]). Returns {choreographies: [{name, kit, file, recorded, control, differs?}], skipped}. */
export async function runChoreographies(plans, {recordFor = () => null, ms = CHOREOGRAPHY_RUN_MS} = {}) {
  const {runs, skipped} = await runAll(plans, {recordFor, ms, most: CHOREOGRAPHIES_MOST, words: WORDS});
  return {choreographies: runs, skipped};
}

/** What the check's reply says of its plans, one line each at most: a drift aloud, a record not kept, then how to ask. Nothing when nothing is planned. */
export function choreographyLines({choreographies, skipped}, {run = null} = {}) {
  if (!choreographies.length) return [];
  const saved = run !== null, asked = choreographies.find(c => c.recorded);
  return [
    ...choreographies.filter(c => c.differs).map(c => row(`drift · choreography ${c.name}: the plan run did not plan the world the film draws — ${c.differs} (the film draws the compile's plan; report it to footprint-story)`)),
    ...(saved ? choreographies.filter(c => !c.recorded).map(c => `choreography ${c.name}: its record was not kept, so log --why cannot answer for it`) : []),
    ...(skipped ? [`choreographies: ${skipped} more not run (a check runs the first ${CHOREOGRAPHIES_MOST})`] : []),
    ...(saved && asked ? [`choreography: ${choreographies.map(c => c.name).join(', ')} — why each thing is where and when it is: storyreel log --run ${run} --why callouts --choreography ${asked.name} (movers, stands, routes, framings, pushes, decisions: the plan's other parts)`] : []),
  ];
}
