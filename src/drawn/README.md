# drawn — what a kit draws, as a record the checks can read

`footprint-storyreel/drawn`. Round 3 (first half) of footprint-story's `docs/design/2026-12-choreography.md`.

```js
import {owned, layer, drawnAt} from 'footprint-storyreel/drawn';

// in a kit's draw(ctx, t): each piece wrapped in one call that names it
owned(ctx, {id: 'hero', role: 'hero'}, () => drawHero(ctx, t));
owned(ctx, {id: 'plug-a', owner: 'route', role: 'part'}, () => drawPlug(ctx));

drawnAt(film, 12.4)
// → {t: 12.4, view: {z: 1, tx: 0, ty: 0}, marks: [
//     {id: 'hero', owner: null, role: 'hero', box: [652, 345, 803, 435], alpha: 1, kind: 'path', sig: '71bd54…'},
//     {id: 'plug-a', owner: 'route', role: 'part', box: [299, 463, 313, 477], alpha: 0.8, kind: 'path', sig: 'a2ef5b…'}, …]}
```

## Why

StoryReel's checks could not see what a project's own kit draws on the canvas: not what a drawing is, who owns it, how
opaque it is, or whether it changed. A film trial had to compare pixels to find a cable whose plugs stayed black while
the cable faded. A kit that *declares* what it draws would have declared "plug alpha = cable alpha" and passed; a pixel
witness sees the black plug but cannot say whose pixels they are. So StoryReel records every draw call as it is made —
its real extent through the transform, its real alpha, and the mark it was drawn under — and the kit names each piece
with one call. The record is what was really drawn, not what the kit says it drew.

## The proof (it came first)

Nothing reads the record before it is held to the pixels. `test/drawn-proof.test.mjs` paints each call the design names
on a canvas, reads that canvas's pixels (any alpha at all is painted) and compares, on the machine running the test (a
host with other fonts, or missing a script's glyphs, holds the same rule). **The rule: recorded is never smaller than
painted beyond 1 px, on every case**; a case measured exactly is also within 1 px the other way, and a case the record
can only bound (marked "a bound") may be larger. Largest differences on the author's machine:

| call | largest difference |
|---|---|
| a path under translate, rotate and a non-uniform scale — filled; stroked 9 px mitred; 14 px round; an ellipse and a rounded rectangle | 0.67, 0.91, 0.65, 0.83 px |
| a clipped path — a rotated rectangle kept to a circle; a stroke inside a rectangle and an even-odd ring | 0.76, 0.84 px |
| stroked text — 6 px mitred, 8 px round centred, magnified 2.3 ×, squeezed to a maxWidth, turned 0.3 rad | 0 px each |
| a shape with a blurred shadow — a rectangle; a circle under a scale; a stroke cut by a clip | 0 px each |
| text another font draws part of — "Stop A — محطة", "Price: 5 €", "Go 🚀 now", "東京 Station", a missing first font; stroked | 0 px each |
| right-to-left text, "مرحبا abc" and "abc", at each of start, end, left, right, center | 0 px each |
| drawImage of a recording layer — moved, scaled and at half alpha; through a source rectangle; nested; at six zooms off the pixel grid; through a clip | 0.35, 0.25, 0, 0–0.35, 0 px |
| a bound, never smaller — a layer stamped with a blurred shadow; a layer and a shape through a `drop-shadow` filter | 4, 3, 3 px larger |

The content digest is pinned there too: a pure move (by a translate, or by the coordinates themselves, or a layer
zoomed) keeps `sig`; another colour, other words or more drawing inside change it; a fade changes only `alpha`.

**What over-reports, never under:** a layer stamped turned keeps the bounds of its turned box (a circle on a layer
turned 0.5 rad: 24.7 px past its ink) — a carried mark is a box on its layer; a stamp's shadow is measured from each
carried mark's box, not its ink; a filter other than one blur is bounded (`drop-shadow` by its offset and blur, an
unreadable one by the whole canvas). Text is never turned-box: its ink is measured where it is drawn.

## How a box is found

- **Geometry is Skia's own.** The canvas paints with Skia, and `@napi-rs/canvas` hands out its path maths: a stroke's
  outline (`Path2D.stroke` with the context's width, join, cap, miter limit, a simple dash), a clip (`op`), a curve's true
  extremes (`computeTightBounds`). The path itself is kept as exact doubles (`pathlog.mjs`), each command taken through
  the transform in force when it was given, as the canvas does; arcs become Béziers of at most 45°.
- **Two things only the painter knows are measured by painting them alone** (`ink.mjs`), on a scratch canvas moved by
  whole pixels only, never the frame: a line of text's ink and a blurred shadow's reach (it fades below one alpha level
  at a distance set by the shape's mass: 37 px past a square, 29 px past a circle, for a 25 px blur). The scratch for a
  line is sized from its **advance**, never from measureText's ink box: this canvas measures the ink of the first font's
  run only (a line another font finishes — another script, a symbol, an emoji — read up to 152 px short) and under
  `direction: 'rtl'` its left and right are out of all proportion (99,998 px). Ink that reaches the scratch's edge is
  measured again on one twice as large; past the size cap the box is a bound, said in the mark's note.
- **Alpha** is the context's `globalAlpha` × the style's own (a colour painted once on a 1 × 1 canvas and read back; a
  gradient's most opaque stop) × every stamp it rides through. The canvas keeps alpha in 8 bits, so 0.5 is 0.498: the
  record says what the canvas paints with.
- **A stamp** (`drawImage`) of a canvas that holds a record carries its marks: each box out to the source pixels it
  touched, half a source pixel more when the stamp resamples (smoothing on, anything but a whole-pixel move at scale 1),
  through the stamp's mapping and the clip; alpha times the stamp's; a lone `blur(Npx)` filter grows them by its reach.

## Readings (where the design left a choice)

- **What is recorded.** On a canvas that records on its own — a `layer(…)`, or the sheet StoryReel hangs a kit's world
  on (`film/world-drawing.mjs`) — every drawing call; one drawn outside any mark is an **unowned** mark (id null), seen by
  every check. On any other canvas (the frame itself, a scratch picture) only what is drawn inside `owned(…)` and what is
  stamped from a canvas holding a record: StoryReel's own paper, cards and veils are the engine's, not a kit's, and an
  unowned full-frame page would lie under every piece (every hide would "leave it behind"). A kit's `overlay` drawn on
  the frame outside `owned` is therefore not seen — mark it.
- **Nested marks** (decided): a mark opened inside another belongs to the outer one unless it names its `owner`; what the
  inner one draws is its own (the outer's box and digest do not take it). A part names its owner (`owner`) or is drawn
  inside it — both read the same. This is footprint-story's reading too: owners are a chain that ends.
- **One name, one mark a frame.** A name drawn twice with the same owner and role is one mark (boxes and digests joined);
  with another owner or role it is refused, naming both.
- **A mark's kind**: `opaque` when any call under it is; one kind when all are one (`path`, `text`, `image`); else `path`.
  Its alpha is its most opaque visible call (a part drawn darker than its owner shows as darker). A call the clip leaves
  nothing of is in the digest, never in the box, alpha or kind.
- **Opaque, with a note**: a plain offscreen canvas stamped where a record is kept (`make it with layer(ctx, w, h)`); a
  layer stamped with no record from this frame (a cache drawn earlier: draw it within the frame); `putImageData` (at its
  extent; it ignores transform, clip and alpha); any filter but one blur.
- **A camera applied inside `owned`** is part of the piece's drawing: its digest takes the scale relative to the mark,
  so every zoom reads as a change (the check names a mark whose drawing changes at every sample its box scales). Apply
  the camera before `owned`.
- **The view** is the stamp of the kit's world sheet on the frame, frame = world × z + [tx, ty]: the most opaque one when
  two worlds cross; a turned camera is read as its zoom (√ of the area scale). No world on the frame: {z: 1, tx: 0, ty: 0}.
- **The digest** (`sig`): every call's kind, style words and points, the points taken into the mark's own coordinates
  (the transform at its `owned` undone, then measured from its first point) and rounded to 0.01 px. Its alpha is left
  out — the record compares alpha on its own. A Path2D built before the frame was recorded is read from Skia's copy.
- **The canvas's fillStyle and strokeStyle getters** answer the style set inside a `save()` even after its `restore()`
  (the painter uses the restored one): the record follows sets and restores itself. A context first met mid-frame starts
  from its getters.
- **`owned` is a scope**: one save/restore around `fn`; a save `fn` leaves open is closed, a restore past its own is
  ignored, and all of it holds when `fn` throws (the error goes on as thrown). A promise returned is refused: a frame is
  one synchronous paint.

## The check (`choreography`, in `storyreel check` and `review`)

`check.mjs`. Asked only by a film whose story kit says `marks: true`, so every other film's reply, record and golden pins
are as they were. It samples the part at **15 frames a second** (the critics' shortest span is the 0.15 s settle gap: at
least two samples in it; the trial's witness read 15; "px a frame" is a speed in footprint-story, so any rate reads
alike), runs footprint-story's critics (`checkChoreography`: ten over the drawing; its two script critics are reported not run, there being no script), and words each finding at the moment its own measure
names, at the entry drawing there: `warn 0:04.5–0:04.5 trip · what the kit draws warns: owner-alpha: part "plug-a" of
"route" drawn at 0.80 while its owner is at 0.07 · at story · fix: draw the part inside its owner's mark so it fades as
one group`. A world's `choreography: {plan, framings}` hands the critics what the drawing cannot say (routes, reactions,
planned rests, key words, the home view).

**What the record cannot see is said**, as `choreography-note` findings: each note its marks carry (a plain canvas, a
cached layer, `putImageData`, a filter, a composite mode, a line too large to measure), naming the pieces the critics
judged by their box alone; a marking world that draws an `overlay` on the frame (drawing on the frame outside `owned(…)`
is not read — also in the verdict's summary); a mark whose drawing changes at every sample its box scales (a zoom inside
`owned`).

**Over a planned world** (the recipe's `story.choreography`, `src/choreography/`), two checks of its own over the same
samples (`planned.mjs`), each a `choreography` warning: *planned* — a piece or label the plan has on screen (alpha 0.5 or
more) that the kit draws no mark of, a mark of a planned id drawn while the plan has it gone, a declared thing not drawn;
and *view* — each declared thing's drawn box beside its declared world box under the frame's view, every edge within
1.5 frame px (the record's own 1 px and half a pixel for a stamp's resampling), else once a thing, where it is worst:
`view: "a" is drawn at [81, 326, 169, 414] at 5.3 s, and its declared box under the frame's view {z: 0.55, tx: -80.1,
ty: 122.5} is [41, 326, 129, 414] (40 px apart, at most 1.5): the kit draws under another view than the plan's`. WHY: the
critics judge what was drawn and cannot know it was drawn from the plan; and a kit that flies its own camera (`camera:
'kit'`) tells the record the view it was handed (`tap.mjs` · `insideView`: the sheet's stamp then carries it), so the
record checks the kit drew under it — "the record is what was drawn" stays true. And *drawn*: each planned piece's and
label's box beside the plan's at t (1.5 frame px, plus the sheet's own 1.5 px × zoom in sheet mode: a sheet's marks are
its whole pixels) and its alpha (within 0.02). All of them judge a planned world only while it is on screen, and when
every marking world is planned the critics do too. Such a sheet's marks are kept as drawn,
not rounded out to its whole pixels nor cut at its edge (`record.mjs`): the sheet is the frame there, and under a moving
view those would move the world's boxes where nothing moved; every other sheet is recorded as before.

**Decision 7: drawn checks warn.** Its findings are advice (`choreography`, `choreography-note`), never an error; in the
check's reply a `choreography` warning starts `warn` and the verdict line counts them (`clean — no errors · 2 warnings on
what the kit draws`), never "nothing to fix". It is an
*advisory verdict* (`advice: true` in review.mjs): it lists its findings whatever it answers, and answers only `passed`
or `not run` — `not run` in words when the kit marks nothing, when the record cannot be judged (its refusal listed with
the fix), or when no critic had anything to judge.

## Cost

**A render without a record.** The context's prototype is wrapped only while a recorded frame paints (`watch.mjs`, the
one watch the review's word reader uses too) and put back after. Outside a record `owned` checks the mark's fields, wraps
`fn` in one save/restore, reads the record's slot and finds it empty (`tap.mjs`); on its first use on a context it also
puts its own `save`/`restore` and a symbol on that context instance — the guard that closes saves `fn` leaves open.
About 0.25 µs a call (100,000 calls: 81 ms, against 57 ms for a plain save/fillRect/restore). `test/drawn-owned.test.mjs`
pins it: every prototype method and Path2D method identical outside a record, the slot empty, and the same paint
recorded and unrecorded gives byte-identical pixels.

**A recorded frame.** About 0.6 ms on the example. @napi-rs/canvas frees native memory (paths, pixel reads, transforms)
only when the event loop turns, and never frees a Path2D it hands out again — so the record makes no native path for a
box it can work out exactly (rectangles, quads, fills: `pathlog.mjs · commandBounds`), reuses a ring of paths for
strokes, clips and shadows (`pool.mjs`), keeps a clip as data, reads the transform once until a call changes it and each
colour once a process; and the check reads the record asynchronously, letting the event loop turn every 10 frames
(`check.mjs · readDrawnPart`). `test/drawn-memory.test.mjs` pins it in a process of its own: 4,500 frames keep 3.4 KB of
JS heap a frame (the record itself) and nothing beyond the heap; it was 78 KB a frame. A caller recording frames in its
own synchronous loop should let the event loop turn between them, as the check does.

## Bounds

At most 4,096 marks a frame (footprint-story's `mostMarks`): past it `drawnAt` refuses, saying how many — never cut short.
The check reads at most `mostFrames` samples and `mostAllMarks` marks, else says so (review a shorter part). A layer is
at most 8,192 px a side and 16,777,216 px in all. The scratch canvas the ink is measured on is at most 4,096 px a side and
4,000,000 px in all — measured by the canvas that would actually be made (a wide request then a tall one never makes a
wide × tall canvas); past either cap the bound is given instead (larger than drawn, never smaller). At most 2,048 lines'
ink and 4,096 colours are kept read.

## Not here yet (the second half of round 3)

A marked piece as a name `regionsAt` gives (so the spotlight, pulse and key word reach a kit-drawn hero), and
`storyreel check --witness`, the sparse pixel cross-check. The pixel comparison exists only in the proof test.

## The files

| file | one job |
|---|---|
| `owned.mjs` | `owned`, `layer`, `readMark`: a kit's two calls, the mark read and refused in words, the save guard |
| `tap.mjs` | the shared slot the record listens from (Symbol.for), and the sheets that record |
| `watch.mjs` | watching a prototype's calls (and setters) for one paint, then putting them back |
| `record.mjs` | the recording canvas: every call noted on its canvas's tape, carried at drawImage |
| `tape.mjs` | one canvas's marks: boxes, alpha, kinds, notes, digests; carrying another's |
| `pathlog.mjs` | a path as exact commands through the transform |
| `extent.mjs` | a call's region from Skia's geometry: fill, stroke, quad, clip, filter |
| `ink.mjs` | text ink and blurred shadows, measured by painting them alone |
| `style.mjs` | a style's alpha and words, read from the painter |
| `frame.mjs` | `drawnAt`: one frame in readDrawn's shape, refused in words |
| `check.mjs` | the review's `choreography` check: reading the record (asynchronously), the plan, the critics, the words, what it could not see |
| `planned.mjs` | over a planned world on screen: what the plan shows that the kit does not draw, a thing drawn under another view, a piece or label drawn away from its plan |
| `pool.mjs` | the ring of native paths the recorder reuses |
