/**
 * run — a planned world's plan made again as a footprintjs chart (footprint-story/choreographyflow · runChoreographyFlow),
 * from the very intent and kit the compile planned, so `storyreel check` keeps its record and `storyreel log --why
 * callouts --choreography story` answers why each thing is where and when it is.
 *
 * WHY a second run at all: the compile plans on its synchronous path (planChoreography), and a recorded run is
 * asynchronous; the film hands the run out (film.choreographyPlans[k].run) for the caller that can wait, as it hands out
 * a world's moves (kit-motion/core.mjs · runOf). Its plan must be the compile's: `differs` is null, or where they first
 * part (the check prints it as a drift). Loaded when first run: a film that never asks pays nothing.
 */
import {firstDifference} from '../kits/isometric/flow.mjs';

/** The planned world's run: ({sink, recorders}) → {snapshot, differs}. */
export function planRunOf(planned) {
  return async ({sink, recorders = []} = {}) => {
    const {runChoreographyFlow} = await import('footprint-story/choreographyflow');
    const {plan, snapshot} = await runChoreographyFlow(planned.intent, planned.kit, {...(sink ? {sink} : {}), recorders});
    return {snapshot, differs: firstDifference(plan, planned.plan, '')?.replace(/^the map: /, 'the plan: ') ?? null};
  };
}

/** Every key the plan's steps write (footprint-story's PLAN_STEPS, read → collect), for `log --why` to name. */
export const PLAN_KEYS = Object.freeze(['intent', 'kit', 'pass', 'fixes', 'schedule', 'stands', 'callouts', 'placeFindings', 'routes', 'ways', 'routeFindings',
  'framings', 'pushes', 'moments', 'frameFindings', 'plannedRests', 'stillFindings', 'activity', 'emphasis', 'checkFindings', 'decisions', 'decision', 'plan']);
