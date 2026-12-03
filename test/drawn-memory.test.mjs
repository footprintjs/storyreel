// What a recorded frame costs in memory, pinned: the check reads thousands of frames. Before this was pinned, the record
// made a new native Path2D for every region, copy, clip and stroke — native memory the canvas library never gave back,
// even after a collection — and asked the canvas for a transform and a colour reading at nearly every call: 9,000 frames
// took 400 MB more. Now a box that needs no native path takes none, the rest reuse a ring of paths (pool.mjs), the
// transform is read once until a call changes it, colours are read once a process, and readDrawnPart lets the event loop
// turn every YIELD_EVERY frames (the canvas library frees what it frees only then).
//
// THE BOUND, measured after 4,500 recorded frames (5 minutes at 15 a second) read in 10 s stretches with a collection
// between, every frame kept as the check keeps the record it judges: at most 6 KB of JS heap a frame (what stays is the
// record itself: 11 marks a frame here, about 3.5 KB of plain objects), and at most 1 KB a frame of resident memory beyond
// the heap V8 commits for it (the native side: paths, pixel reads, transforms) — which was 78 KB a frame before. Resident
// memory as a whole follows the heap V8 commits (about 18 KB a frame here, its own choice of pages). Measured in a process
// of its own with --expose-gc (test/drawn-memory-run.mjs), after a warm-up, so caches filled once (fonts, colours, ink)
// are not counted.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

export const MOST_HEAP_KB = 6, MOST_NATIVE_KB = 1;

test(`a recorded frame keeps at most ${MOST_HEAP_KB} KB of heap and ${MOST_NATIVE_KB} KB of native memory: 4,500 frames read as the check reads them`, t => {
  const run = spawnSync(process.execPath, ['--expose-gc', '--import', fileURLToPath(new URL('./fonts.mjs', import.meta.url)), fileURLToPath(new URL('./drawn-memory-run.mjs', import.meta.url)), '300'], {encoding: 'utf8', timeout: 240000});
  assert.equal(run.status, 0, run.stderr);
  const m = JSON.parse(run.stdout), native = m.rss - m.committed;
  t.diagnostic(`${m.frames} frames: ${m.rss.toFixed(1)} KB resident a frame; JS heap ${m.heap.toFixed(1)} KB used, ${m.committed.toFixed(1)} KB committed; beyond the heap ${native.toFixed(1)} KB; external ${m.external.toFixed(2)} KB`);
  assert.ok(m.frames >= 4500);
  assert.ok(m.heap <= MOST_HEAP_KB, `the record keeps ${m.heap.toFixed(1)} KB of heap a frame, more than ${MOST_HEAP_KB}`);
  assert.ok(native <= MOST_NATIVE_KB, `${native.toFixed(1)} KB a frame of resident memory beyond the heap, more than ${MOST_NATIVE_KB}`);
  assert.ok(m.external <= 0.5, `native (external) memory grew ${m.external.toFixed(2)} KB a frame`);
});
