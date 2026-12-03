// What a recorded frame costs in memory, pinned: the check reads thousands of frames. Before this was pinned, the record
// made a new native Path2D for every region, copy, clip and stroke — native memory the canvas library never gave back,
// even after a collection — and asked the canvas for a transform and a colour reading at nearly every call: 9,000 frames
// took 400 MB more. Now a box that needs no native path takes none, the rest reuse a ring of paths (pool.mjs), the
// transform is read once until a call changes it, colours are read once a process, and readDrawnPart lets the event loop
// turn every YIELD_EVERY frames (the canvas library frees what it frees only then).
//
// WHAT IT GUARDS AGAINST, and the bounds set from it. Measured as a SLOPE: one readDrawnPart over 4,500 frames (5 minutes
// at 15 a second), exactly as the check reads a part, with a timer collecting garbage every 25 ms — a timer that fires
// only when the read lets the event loop turn — and memory read at the first turn after frame 1,500 and at the end
// (test/drawn-memory-run.mjs). Early, one-off allocations and an allocator's arenas growing are not counted.
// Both points are taken just after a collection; the end point with no turn of the loop after it, so native memory a
// read that never turned has piled up is still held there.
//   - the event loop must turn while a part is read (`turns` > 0): the fault that cost 78 KB a frame before — a read that
//     never turns holds 9.6 to 10.7 KB a frame beyond the heap here, and never lets the timer fire;
//   - resident memory beyond the heap at most 8 KB a frame (MOST_NATIVE_KB): a tenth of the 78 KB leak, well above the
//     allocators' noise (macOS reads −1.4 to −0.7, Linux CI read 1.0: glibc keeps freed pages in its arenas); a native
//     pixel buffer kept per draw call reads 47 KB a frame here;
//   - JS heap at most 6 KB a frame (MOST_HEAP_KB): what stays is the record itself, 3.4 KB a frame here (Linux CI 3.5);
//   - external memory at most 0.5 KB a frame: native buffers the canvas reports (the kept-buffer fault reads 57.6).
// Each fault was put in on purpose (uncommitted) to see this test fail: the numbers are in the pull request. One fault it
// cannot see: a small Path2D kept per draw call costs 0.3 KB a frame here, under the noise of either allocator.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

export const MOST_HEAP_KB = 6, MOST_NATIVE_KB = 8, MOST_EXTERNAL_KB = .5;

test(`a recorded frame keeps at most ${MOST_HEAP_KB} KB of heap and ${MOST_NATIVE_KB} KB beyond it, measured as a slope over frames 1,500 to 4,500`, t => {
  const run = spawnSync(process.execPath, ['--expose-gc', '--import', fileURLToPath(new URL('./fonts.mjs', import.meta.url)), fileURLToPath(new URL('./drawn-memory-run.mjs', import.meta.url)), '300', '1500'], {encoding: 'utf8', timeout: 240000});
  assert.equal(run.status, 0, run.stderr);
  const m = JSON.parse(run.stdout);
  t.diagnostic(`frames ${m.from} → ${m.to} of ${m.frames} (${m.turns} turns of the event loop): beyond the heap ${m.beyondKB[0]} → ${m.beyondKB[1]} KB (${m.native.toFixed(2)} KB a frame); JS heap ${m.heapKB[0]} → ${m.heapKB[1]} KB (${m.heap.toFixed(2)} KB a frame); resident ${m.rss.toFixed(2)} KB a frame; external ${m.external.toFixed(3)} KB a frame`);
  assert.ok(m.frames >= 4500);
  assert.ok(m.turns > 0, 'the event loop never turned while the part was read: the canvas library frees native memory only then');
  assert.ok(m.heap <= MOST_HEAP_KB, `the record keeps ${m.heap.toFixed(1)} KB of heap a frame, more than ${MOST_HEAP_KB}`);
  assert.ok(m.native <= MOST_NATIVE_KB, `${m.native.toFixed(1)} KB a frame of resident memory beyond the heap, more than ${MOST_NATIVE_KB}`);
  assert.ok(m.external <= MOST_EXTERNAL_KB, `native (external) memory grew ${m.external.toFixed(2)} KB a frame`);
});
