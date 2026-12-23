/**
 * One run of a drawing's chart, and its record: what each stage did is kept for `storyreel log`, a failed run too, and a log
 * that cannot be written never costs the drawing.
 */
import {FlowChartExecutor, narrative} from 'footprintjs';
import {explain} from 'footprintjs/explain';
import {fileSink} from 'footprintjs/sinks';
import {controlDepRecorder} from 'footprintjs/trace';
import {dropPending, keepFailedRun, keepRun, pendingRecord, withRecord} from '../runlog.mjs';

/** Runs `chart` and keeps the run in `out` as `feature`, `said()` its line in the log: {record, unsaved}, `unsaved` why it is not in the log, or null. With `kept: false` nothing is written. */
export async function runKept(chart, {out, feature, said, kept = true}) {
  const trace = narrative(), control = controlDepRecorder();
  let pending = null, sink = null;
  if (kept) try { pending = pendingRecord(out); sink = fileSink(pending); } catch { /* a record that cannot be kept never costs the drawing */ }
  const executor = new FlowChartExecutor(chart, explain(true, sink ? {sink} : {}));
  executor.attachCombinedRecorder(trace); executor.attachCombinedRecorder(control);
  let failed = null;
  try { await executor.run(); } catch (e) { failed = {error: withRecord(e, trace)}; }
  try { await sink?.close(); } catch { sink = null; }
  if (failed) { if (pending) dropPending(pending); if (kept) keepFailedRun(out, feature, failed.error); throw failed.error; }
  const record = trace.getEntries().map(({rawValue, ...entry}) => entry);
  if (!kept) return {record, unsaved: null};
  const edges = Object.fromEntries(executor.getSnapshot().commitLog.map(b => [b.runtimeStageId, control.lookup(b.runtimeStageId)]).filter(([, edge]) => edge));
  const unsaved = keepRun(out, {feature, summary: said(), record, ...(sink ? {kept: {file: pending, control: edges}} : {})});
  if (pending && (unsaved || !sink)) dropPending(pending);
  return {record, unsaved};
}
