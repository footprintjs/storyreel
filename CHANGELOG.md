# Changelog

## 0.61.1 — films record on FootPrintJS 17

- **Works with FootPrintJS 17.** FootPrintJS 14.11, 15 and 16 stay supported. A film's record is written and read back on
  14.11.0, 15.0.0, 16.0.0 and 17.0.0.
- Needs `footprint-story ^0.56.1`, the first that accepts FootPrintJS 17.

## 0.61.0 — a 3D film with many lamps and many models

Found while making a film of five 3D scenes.

- **A draft of a 3D scene is drawn sooner.** Blender takes half as many samples for `quality: 'draft'`, and the shadows of every lamp are
  worked out again for each. A draft shows a little more grain; `good` and `best` are drawn as before.
- **A lamp may throw no shadow**: `shadow: false` in a scene's `look.lights`. In a scene of many lamps each picture is then drawn sooner. It
  shines through walls, so it is for small lamps in a view from far away: `src/render3d/README.md` says when.
- **A film may give its 3D scenes as many models as it has.** Each scene counts the ones its things name, 32 at the most. A film with 33 was refused.
- **A model with a body may be a prop**: a statue, or a crowd beside the twelve of the cast, standing with its arms hanging and its eyes open.
- **Fixed: a prop with eyes had them shut.**
- **For a renderer of your own**: a light says `shadow`; one with `false` throws none.
- Frames of a 3D scene drawn by an older version are drawn once more: what they are drawn from has changed.
- Needs `footprint-story` 0.56.0.

## 0.60.0 — places in words, and someone who feels

- **A 3D scene takes places in words.** A prop stands `{on: 'table'}` or `{beside: 'book', side: 'right'}`, is let down until it touches, and goes along with what it stands on.
- **A person by name**: `person()` of `footprint-story/kits3d` is someone who walks, waves, talks and feels, the eyes first and the body after them.
- The cartoon skill has a section on each, with what makes a feeling read. `examples/person3d.mjs`: Ana waits for a message, hopes, and makes up her mind.
- **A 3D scene you have, with someone in it, may look a little different**: a shot of someone is sharp at the eyes now, and one that names no `from` may be taken from another side.
  Name a `from` to keep a view. What else changed is in the changelog of `footprint-story`, 0.53.0 to 0.55.0.
- **Fixed: a thin line down the middle of a glossy ball**, drawn by Blender: an eye with a wet shine showed it most.
- **Fixed: what is looked at from close by was not drawn when the scene has a very wide floor** (200 metres, say), by Blender: it was nearer than the
  nearest thing the camera could see.
- Frames drawn by Blender with an older version are drawn once more: what draws them has changed.
- Needs `footprint-story` 0.55.0.

## 0.59.0 — is everything where it should be, before it is drawn

- **A check sheet of a 3D scene**: `npx storyreel check3d scene.mjs`, or `checkSheet3d(scene, {out})` (`footprint-storyreel/render3d`), makes one picture
  of a scene from four sides, at eight moments through its own camera, and close to the first eight faults, with a numbered list of what is wrong and what to
  do: `"cup" floats 2 cm above "table"`, a hand that goes into a chest and from when to when, a shot that shows only a wall. What the camera sees was checked before; where
  things are was not. It is sketched in seconds with nothing to install, or drawn by Blender (`--blender`), and its run is kept for
  `storyreel log`. A sheet with nothing wrong on it says that nothing was found, not that nothing is wrong:
  `src/render3d/sheet/README.md` says what it cannot tell.
- **The sketch draws round things round.** A box with its edges rounded till it is nearly a ball, as an eye often is, was drawn as a plain box. One 16 pixels
  wide or more is drawn as it is.
- **For a renderer of your own**: a frame may have `near`, and is then cut open: nothing nearer to the eye than that is seen. Only a check sheet asks for it.
- Frames drawn by an older version are drawn once more: what draws them has changed.
- `examples/fox3d.mjs`: the fox's scene is a file of its own, `fox3d-scene.mjs`, that can be checked, and its waving paw no longer goes into its cheek, which
  the check found.
- Needs `footprint-story` 0.52.0.

## 0.58.0 — skin, fur and cloth in 3D

- **An animal is drawn as one.** What `footprint-story/model3d` 0.51.1 can say is drawn: a `skin` melted from balls and bars, which bends
  with the body, its paints running into one another; `fur` on a paint; `soft` and `fuzz`; a `cloth`; and what is `loose`.
  Blender draws all of it. The sketch draws skins and cloths, and no fur. A cloth is drawn round, through the very points it is given, so less of what
  it lies on comes out at its folds, but for a very thin and fine one, a `thick` of a few millimetres on a thing a metre big, where a little more may. Over a
  hard edge or a thin bar some still does: that library's `src/model3d/README.md` says what to write instead.
- **What it costs**: fur is most of a frame's time in Blender. `draft` draws under a third of the hairs and `good` two thirds, each wider to
  make up for it, and one skin has 500,000 at the most.
- **New**: `examples/fox3d.mjs`, a fox with a scarf that waves, walks and hops, with its model beside it to start from. The
  `storyreel-cartoon` skill's 3D page has an animal too.
- **For a renderer of your own**: a scene's objects may have the solid `skin` or `cloth`, each alone in its object, and `at` holds a skin's bones
  or a cloth's points (`src/render3d/port.mjs`). A scene with none of these is given to it as before, but
  that each paint also says `soft: 0`, `fuzz: 0` and `fur: null`.
- Frames drawn by an older version are drawn once more: what draws them has changed.
- Needs `footprint-story` 0.51.1.

## 0.57.2 — films record on FootPrintJS 16

- **Works with FootPrintJS 16 and Foottrace 4.** FootPrintJS 14.11 and 15, and Foottrace 3.3, stay supported, so an app
  keeps one copy of each beside StoryReel. A film's record is written and read back on 14.11.0, 15.0.0 and 16.0.0.
- Needs `footprint-story ^0.50.1`, the first that accepts FootPrintJS 16.

## 0.57.1 — small faults round a 3D scene

- **Fixed**, around a 3D scene:
  - With motion blur, a frame that reached over the end of a camera's freeze, or into a steps track's rewind, could be refused
    after the pictures were drawn. What it shows on both sides is made now.
  - Told to stop, a script round Blender that does not hand over to it (`exec`) kept the run waiting until Blender had drawn
    everything. The run stops within three seconds, and that Blender at its next frame.
  - A Blender that was stopped left an empty folder in the system's temp folder. It uses the run's own, which goes with it.
  - In a sketch, words behind a pane of glass that leans were drawn over it, or not at all. (Words that are themselves
    seen through still can be.) A sketched frame is drawn once more after this update.
- **Fixed**: with no FFmpeg installed, a film whose first frame could not be painted ended the whole terminal job, StoryReel and
  all that was started with it, with no word of why. So could a Blender that was not there and was told to stop at once.
- **Plainer refusals**: word timings that are not complete say what is wrong with them (no `alignment: {status: 'available'}`,
  no words, a word timed out of order, other words than the narration's), and `kits` that is not a list says so.

## 0.57.0 — pictures on a surface, and a hole that opens

- **`pictures`** on `renderScene3d` and `scene3dKit`: what a 3D scene's screens, posters and labels show, `{desktop: 'desktop.png'}`
  by the names its models call them (`footprint-story/model3d`'s `sheet` and `picture`). A frame is named by what its
  pictures hold, so one drawn anew draws again only the frames that show it. A name with no picture given is refused first,
  and so is a picture that is damaged or of another kind than 8-bit RGB or RGBA.
- **A hole that opens in a part**, with a glowing rim, and shows what is behind it: drawn by Blender and by the sketch.
- **The sketch shows the nearest face at every pixel.** It ordered whole faces before, so a long thing beside a small one
  could be drawn the wrong way round. Words are drawn in perspective, and one hidden behind something is no longer read by
  `storyreel check`. It costs more: about 20 to 40 ms of processor a frame at 1600 × 900 where it was under 10, about
  100 ms at 3840 × 2160, and more for each large sheet of glass.
- **A renderer of your own** is also given `scene.pictures`, and for each frame `pictured` and `holes`.
- Every 3D frame is drawn once more after this update: the renderers changed.
- Needs `footprint-story ^0.50.0`. With it a body walks on its own legs (`by: 'walk'`).
- **Fixed**: with motion blur, a part, an edit or a tall video that ended or began at a hard cut beside a world of pictures (a 3D
  scene) could be refused after its pictures were drawn: a blurred frame reaches a little over the cut, and no picture had been
  made for that. It is given the world's nearest one, and the pieces on both sides of the cut are drawn again when it changes.

## 0.56.0 — a 3D scene in a film

- **`footprint-storyreel/kits/scene3d`** (new door) · `scene3dKit({models, renderer?, quality?, width?, dir?, onProgress?})`
  makes a scene of `footprint-story/scene3d` a world of a film: with the voice, captions, music and any change of picture. Its
  times are phrases the voice says, or seconds after it starts. A render draws its pictures first, only those it shows and
  does not have yet, then the film. A scene before it that grows draws none of them again. With no renderer it is sketched.
- **Worlds that are pictures, for any kit.** A story kit that says `pictures: true` may return `pictures: {from, make, key}`
  from `compile`: a render makes them before its first frame, for itself alone (`make-pictures` in the record, `worldPictures` in the
  making-of), a kept piece of the film is keyed by what they show, `storyreel changes` counts the missing ones, and an
  approval locks what they are made from. `sharp: true` draws a world as fine as the frame. `makePictures(job)`
  (`footprint-storyreel/render`) is for a script that prepares its own job.
- **A kit's context says when its world is on screen**: `shown: {from, to}`.
- **`renderScene3d`** takes `times` (only those moments), `dryRun` (draw nothing, count what is `missing`) and `keep` (another
  drawing's frames, never dropped), and says which `renderer` and version drew. A renderer's picture a film cannot show (16 bits,
  grey, a palette) is refused as it lands, not when the film is drawn.
- **Fixed**: a frame that could not be painted stopped the render and left its FFmpeg waiting, which held the process open.
- New: `examples/room3d`. The robot of `examples/robot3d.mjs` is now `examples/robot3d-model.mjs`, shared by both.

## 0.55.0 — a 3D scene, drawn frame by frame

- **`footprint-storyreel/render3d`** (new door). `renderScene3d(scene, {out, renderer, width?, fps?, quality?, signal?, onProgress?})`
  draws a scene planned by `footprint-story/scene3d` as one PNG per frame, and gives `{frames, fps, size, drawn, kept, plan,
  findings, record, unsaved}`. A frame is kept under a name made from all it shows, so drawing again draws nothing and an edit
  draws only the frames it changed. A renderer that stops half way loses only what it had not finished.
- **`blenderRenderer()`** draws with Blender 4.2 or newer, which you install: soft light, shadow, glow, and a lens that blurs what is out
  of focus. **`sketchRenderer()`** draws flat faces in this process with nothing to install, for judging a scene first. A renderer
  of your own is `{name, find(), draw(job)}`.
- The drawing is a footprintjs chart with the planner's chart mounted in it, so `storyreel log` says why a shot cuts and why
  frames were drawn again in one record. New: `examples/robot3d.mjs`, and the `storyreel-cartoon` skill's 3D page.
- Needs `footprint-story ^0.48.0`.

## 0.54.0 — trace film recordings with FootPrintJS 15

### Migration: Foottrace 3

This release supports `footprintjs ^14.11.0 || ^15.0.0` with `foottrace ^3.3.1`.
Upgrade the packages sharing the film record together, including `footprint-story ^0.46.0`.
Install from the lockfile and check `npm ls footprint-story footprintjs foottrace --all` for a single
copy of each. Stay on a release compatible with Foottrace 2 while a required peer still needs it.

## 0.53.0 — the drawn record: checks can see what a kit draws

A kit names each piece it draws with one call, and `storyreel check` can then see what was really drawn — each piece's
box, alpha, owner, role and a digest of its drawing, recorded call by call — and run footprint-story's choreography
critics over it. Films whose kits do not ask for it check and draw exactly as before (their replies, records and golden
pins are unchanged).

- **`footprint-storyreel/drawn`** (new door): `owned(ctx, {id, owner?, role}, fn)` names everything `fn` draws on `ctx`
  — one mark in the drawn record, in one of footprint-story's `DRAWN_ROLES`; `layer(ctx, w, h)` is an offscreen canvas
  whose drawing keeps its names, real boxes and alpha when stamped (the stamp's alpha multiplied in); `drawnAt(film, t)`
  gives one frame in exactly the shape `footprint-story/choreography` · `readDrawn` reads: `{t, view: {z, tx, ty}, marks:
  [{id, owner, role, box, alpha, kind, sig, note?}]}`. A mark is refused before drawing when it cannot be read (a role off
  the list, an id that is no name, an unknown field, a getter), naming the fix; `owned` is a scope — the transform,
  alpha, clip and styles `fn` sets end with it, also when `fn` throws. Drawing left outside any mark on a world's sheet
  is an unowned mark (seen by every check, named by none); a plain canvas stamped, `putImageData` and filters other
  than one blur are `opaque` marks with a note. At most 4,096 marks a frame: past it `drawnAt` refuses, never cuts short.
- **Proven on pixels first** (`test/drawn-proof.test.mjs`): the recorded box equals the painted extent within 1 px
  (largest 0.91 px) for a path under scale, rotate and translate, a clipped path, stroked text (mitred, round,
  magnified, turned, two scripts, right to left at every alignment), a shape with a blurred shadow and a stamped recording layer (moved, scaled, cropped, nested, six
  zooms off the pixel grid); a pure move keeps `sig`, a change of colour, words or inner drawing changes it. The geometry
  is Skia's own (`Path2D.stroke`, `op`, `computeTightBounds`); only a line's ink and a blurred shadow are measured, by
  painting them alone on a scratch canvas — never the frame.
- **The review's `choreography` check** (in `storyreel check` and `review`), asked only by a film whose story kit says
  `marks: true`: it samples the part 15 times a second (the 0.15 s settle gap holds two samples), runs the ten critics
  (`quiet-stage`, `labels-clear`, `rest-beside`, `route-shape`, `owner-alpha`, `stray-after-hide`, `home-frame`,
  `hero-size`, `keyword-hold`, `rests`) and words each finding at the moment its own measure names, at its entry, with
  its fix: `warn 0:04.5–0:04.5 trip · what the kit draws warns: owner-alpha: part "plug-a" of "route" drawn at 0.80 while
  its owner is at 0.07 · at story · fix: draw the part inside its owner's mark so it fades as one group`. **Drawn checks
  warn** (the design's decision 7): its findings are advice (`choreography`, `choreography-note`), never an error; it is
  an advisory verdict that answers `passed` or `not run` — `not run` in words when the kit marks nothing or the record
  cannot be judged. A world's `choreography: {plan, framings}` hands the critics what the drawing cannot say (routes,
  reactions, planned rests, key words, the home view); the film carries it as `film.choreography`.
- **Worked example**: `examples/choreography` — a kit that marks a hero, two stops with badges, a route with plugs and
  names, clean, with one deliberate fault per critic (`node examples/choreography/make.mjs plugs-black`).
- **What a render pays without a record**: the canvas's prototype is wrapped only while a recorded frame paints (one
  watch, `src/drawn/watch.mjs`, which the review's word reader now uses too) and put back. Outside a record `owned`
  reads the mark (its fields checked), wraps `fn` in one save/restore, reads one empty slot, and on its first use on a
  context puts its own `save`/`restore` and a symbol on that context instance (the guard that closes saves `fn` leaves
  open): about 0.25 µs a call (100,000 calls: 81 ms, against 57 ms for a plain save/fillRect/restore). Pinned: the
  same paint recorded and unrecorded gives byte-identical pixels, and every context and Path2D prototype method is as
  shipped outside a record.
- **What a recorded frame costs**: no native memory grows with the frames read — a box that needs no native path
  (rectangles, quads, fills) takes none, the rest reuse a ring of paths, the transform and colours are read once, and
  the check lets the event loop turn every 10 frames (the canvas library frees native memory only then). Pinned in a
  process of its own: 4,500 frames keep 3.4 KB of heap a frame (the record itself) and nothing beyond the heap
  (`test/drawn-memory.test.mjs`; before, 78 KB a frame).
- **Never smaller than painted**: text drawn partly by a fallback font (a second script, a symbol, an emoji, a missing
  first font) and right-to-left text are measured from their advance, not the canvas's one-font ink box (which read
  114 px short on "Stop A — محطة" and 100,000 px wide under `rtl`); a stamp's own shadow, clip and filter reach the marks
  it carries; a `drop-shadow` or unreadable filter grows a box by a bound. A frame recorded from inside a draw, and a
  draw that answers with a promise during a record, are refused in words.
- **What the record cannot see is said**: every note a mark carries (a plain canvas stamped, a cached layer,
  `putImageData`, a filter, a composite mode) is one `choreography-note` naming the pieces judged by their box alone; a
  marking world that draws an `overlay` on the frame is named (drawing on the frame outside `owned` is not read); and a
  mark whose drawing changes at every sample its box scales is named (a zoom applied inside `owned`: apply the camera
  before it).
- **The verdict line counts drawn warnings**: when one is listed, a clean film reads `clean — no errors · 2 warnings on
  what the kit draws · 1 piece of advice`, never "nothing to fix", and each such line starts `warn`. Every other film's
  reply is as it was.
- **footprint-story `^0.42.0`** (was `^0.38.0`), for `footprint-story/choreography`. Two pins of footprint-story's own
  words follow it: the critic list a `motion` entry's `accept` names (0.39–0.42 added `reach-range`, `joint-limit`,
  `balance`, `foot-slide`, `cadence`) and the keys a move's run writes (`strategy-<i>`, `contacts-<i>`).

## 0.52.0 — motion by intent for any piece; one thing speaks

A kit that draws its own pieces now moves them with the same planner as the isometric kit's blocks, and a film can
make one thing speak at a time: the rest of the picture steps back to a stated share while a phrase is said, the thing
glows once as it is named, and a key word grows out of it. Films that use none of it draw exactly as before (their
golden pins are unchanged).

- **Motion by intent for a kit's own pieces** (`footprint-storyreel/kit-motion` · `planMoves`). Until now the motion
  intents (`fall`, `throw`, `hang`, `settle`, `reach`, `roll`, `slide`, `tumble`, with the wrappers `anticipate`,
  `follow-through`, `hold`, `overshoot`) reached only isometric blocks, so a kit that draws its own pieces wrote falls,
  springs and wind-ups by hand. Now the recipe writes what happens and the kit only draws:

  ```json
  {"story": {"kit": "cards", "pieces": {"card": {"at": [360, -120], "radius": 60}},
    "motion": [{"piece": "card", "do": "fall", "at": ["desk", "A card drops"], "model": {"name": "bounce", "squash": 0.2}},
               {"piece": "card", "do": "slide", "to": [900, 560], "at": ["desk", "then slides along"], "wrap": [{"wrapper": "anticipate"}, {"wrapper": "follow-through"}]},
               {"piece": "card", "do": "slide", "speed": 700, "at": ["desk", "bumps into the wall", -0.4]}]}}
  ```

  `planMoves(spec.motion, {pieces, floor, boxes, clock, where, kit})` returns `poseAt(piece, t)` → `{x, y, angle?,
  squash?, rope?}` in the kit's own pixels, one plan per entry (`at(t)`, its model and reason), the findings, the record
  and `world` (`motionRun`, `motionFindings`, `motionIntents`): spread into the kit's world, its findings reach `storyreel
  check` under the kit's scene naming the entry and the fix (`at story.motion[3] · fix: raise its path …`), `accept`
  keeps one as meant, the record keeps each move's keys, and `storyreel log --why duration-0 --motion story` answers.
  The kit's `boxes` are read by footprint-story's own `contact` critic, so a throw through a wall is a finding. **No
  second planner:** the isometric kit now plans through the same module (`src/kit-motion/core.mjs`: the `wrap` /
  `model` / `accept` reader, the list plan, the timing rules, the record, the run); its moves, records, refusals and
  frames are unchanged. Worked example: `examples/kit-moves` (a card dropped, slid with a wind-up and a
  follow-through, and bumped into a wall), pinned by golden frames.
- **A ground shadow** (`shadowOf(pose, {floor, radius})`, `drawShadow`, on `kit-motion`): drawing only, from the
  piece's motion pose — darkest and tightest on the floor (0.28 of the ink, 1.1 radii wide), lighter and narrower as it
  rises (half as near three radii up), widened by a squash.
- **A focus states its share** (`"focus": {"strategy": "dim", "share": 0.3, …}`): how much of its contrast the rest
  of the picture keeps under `dim` or `spotlight`, 0.15 to 0.85. Left out, each veil's strength since it was made
  (0.38, 0.42), so a film that writes none draws the same pixels (pinned).
- **A focus lets go on a phrase** (a key's `"until": [scene, phrase]`, a focus that moves no camera): it eases back to
  the whole picture there. A key still held when the next lands is two focuses at once: the review's new `emphasis`
  check says it (`one thing speaks: focus.keys[0] holds "card" in focus until 11.70 s, and focus.keys[1] puts "wall" + "sign"
  in focus at 10.18 s … · fix: let focus.keys[0] go by then …`). **Changed:** the veil now follows a named thing that
  moves (it spares the piece where it is drawn now); a thing that stands still is veiled exactly as before.
- **A pulse** (a key's `"pulse": true`): a short glow round the thing as its key lands (up in 0.08 s, gone within
  about 0.7 s), inside the margin a veil spares. A second pulse on a phrase another key already pulses on is a finding.
- **A keyword** (`"emphasis": {"strategy": "keyword", "words": [{"at": ["speaks", "and lands"], "text": "LANDS",
  "from": "card"}]}`): big type that grows out of its subject — 0.1 of the frame's height, 24 px off it and never more
  than 120 px, inside the frame's margins and above the caption band (y 700). Its place is worked out from its letters'
  count, never a host's font, so every host places it the same; it travels with its subject. No room on any side is a
  finding; text density, contrast and the caption band apply as to any word.
- **Dimmed words that must be read:** the contrast check already measures the veiled pixels, so a word read only while
  dimmed is said as too faint (pinned). `readableShare({ink, ground})` (`footprint-storyreel/attention`) gives the least
  share that keeps 4.5:1 (0.64 on the paper theme). Worked example of all of it: `examples/emphasis`, pinned.
- **The start-here skill names both** (`plugin/skills/storyreel/SKILL.md`: a row each for `planMoves` and one thing
  speaks, pointing at the kits and camera pages that teach them). It grows from 5434 to 5692 bytes, past the agent-cost
  check's 10 % over its baseline, so that one row of `test/agent-cost.baseline.json` is raised to 5692 B, deliberately;
  the other rows are left as they were.

## 0.51.0 — the check says what the film knows: the director's drops, a world's notes; a hang from a block

Four things StoryReel knew and `storyreel check` never said, or said wrong. Each finding names its recipe entry, its
reason and its fix, at its own level: a warn is a `fix` line, a note is advice.

```
fix  0:01.9–0:01.9 a · left out by the director: the question key on "sam.face" (close) at "Is it late?" in the focus: the picture changes at 4.20 s (b): … · at director · fix: give the line 4.32 s more before the change, or frame it in a scene of its own
fix  0:00.0–0:00.0 one · its world warns: the story: isometric wires[0] (app to db): passes behind logs: that stretch of it is hidden · at story.wires[0] · fix: move it or the two blocks (at) so there is floor to see between, or draw the wire straight ("arrow": "app to db 0")
```

- **What the director leaves out is a finding** (`src/fix/told.mjs`, the review's new `director` check). Each key in
  `film.director.dropped` now carries a `level` and a `fix`, and the check says it at the moment it would have landed,
  `at director`. The level keys on WHO asked for the key. **A warn (a fix):** a key the author asked for — a line's own
  close-up, a rule's key moment (`key: true`, never filed as a note) — lost to the voice's timing: too soon after the
  key before (`give "Yes!" 1.50 s more after "Go!" (a pause in the voice before it), …`), the camera still flying to it
  (the seconds until it arrives); any key with no time to fly in and back before a change of picture (0.47.0's words,
  its seconds); a line's mood changing too soon after the last. **A note (advice):** the director's own keys lost to
  the timing — a new scene's wide key, an insert, a person, back to medium (`give "They run." 1.00 s more after
  "Faster!" …, or let the camera's keys come closer ("director": {"gap": 1})`) — and what its grammar held back: the
  close-up budget (its fix the setting: `"director": {"closeUps": {"perTurn": 2}}`), a new picture's establishing shot,
  a better key taking its place (`to keep both, give … s more`), nothing there to frame or act. WHY: a warn is a shot
  the author asked for and does not get; a note is the director's own choice, so a director film with no rules of its
  own reads `clean` (pinned: a new scene opening on "The desk is bare." loses its insert to the scene's wide key however
  slow the voice, and reads clean). Each fix, followed, frames what it was about
  (pinned, `test/told.test.mjs`). **Changed words:** the fly-back drop's `why` no longer ends with its fix; the fix is
  its `fix` field (`test/director.test.mjs` pins the two apart, and the level).
- **A world's own notes reach the check** (the review's new `world` check). `film.kitNotes` — an isometric map's wire
  hidden behind a block, lying on another, doubling back or drawn straight for want of a way; a name that does not fit
  its top or its floor's edge; a whiteboard's strokes past its budget — is said at the first moment its world is on
  screen in the part, named by its entry (`at story.wires[0]`), its words naming the world (`the story: isometric
  wires[0] (app to db): …`) and the kit's fix said apart: a `warn` is a fix (`its world warns`), an `info` advice (`its
  world notes`). Each note now carries `fix` (the words after " — ", the message unchanged). **One new note:** a block
  whose paper grain footprint-story thinned on a face too big for its marks (its paint item's role `grain-thinned`, an
  `info`), its fix twice the spacing — written out as the style's own texture when the world names a look, which takes
  none beside it (`"style": {"texture": {"name": "human:grain", "spacing": 32}} in place of "look": "paper-grain"`;
  followed, the face is laid as the others: pinned).
- **A hang from a block hangs from it** (`kits/isometric/motion-hang.mjs`). `"from": "<block>"` was the middle of the
  block's top, as `to` takes a name, so a hanging piece always came to rest inside the block (`reel:contact`, every
  time) and a block was no use as a pin. The rope is now tied where a real one would be: **under** a block in the air
  above the piece, to the middle of its underside; else **beside** it, at the middle of the top edge facing the piece,
  on an arm held out by half the piece's depth (drawn from the edge to the pin in the rope's ink, framed with the rope),
  so the piece hangs flush against that side. The record names it (`map.motions[i].hung`: `{on, rule, pin}`). A swing
  that really goes into a block still warns — a piece hung from a tile away swings past its rest into the block's side,
  a crate in the way of the swing — and a block no higher than the piece is refused, naming a pin of tiles above it.
  **Changed behaviour:** a film that hung a piece from a block draws it hanging beside or under the block (no example
  did). Pinned in `test/iso-hang.test.mjs`, with 0.50.0's rule as tiles beside it for the warn it gave.
- **`reel:covers` reads the outline as drawn** (`motion-cover.mjs`). A resting block's cover was its outline as built,
  moved, even when its pose turns it; it is now `turn.mjs` · `drawnOutline`, the outline a camera frames and the frame
  check reads, handed to footprint-story's `hiddenNames`. Pinned both ways with a rest turned an eighth of a turn (it
  hides a name its built outline would not; and the other way), `test/iso-covers.test.mjs`. A tumble rests on a face,
  where the drawn block is the block built there, so no film's cover moved.
- **No pinned picture moved.** No example film has a director or a world note, so the golden frames, the behaviour pins
  and every example's check are as they were; the one moved test pin is the fly-back drop's words above.

## 0.50.0 — a ball in any look, the look sketchy, a name's ink from footprint-story

footprint-story is now `^0.38.0`. Three of StoryReel's own copies go to it: a block's name's ink, the ball's painter,
and the refusal of a ball in a styled world. And a world can be drawn by hand as one look.

```json
{"type": "world", "scene": "map", "world": {"kit": "isometric", "style": {"look": "sketchy"},
  "blocks": [{"name": "you", "label": "You"}, {"name": "ball", "kind": "ball", "label": "Ball"}, {"name": "db", "kind": "cylinder", "tone": "ok"}],
  "wires":  [{"arrow": "you to db"}]}}
```

- **The look `sketchy`** (footprint-story 0.37): `"style": {"look": "sketchy"}` draws the map by hand: white faces,
  every edge drawn as a pen goes, the left sides hatched and the right cross-hatched (the hatch 28 px apart). It needed
  no new code: the kit already hands in footprint-story's `HUMAN_STYLE_CHOICES`. On a dark ground its paper is the
  ground, as line-art's is. `examples/iso-looks` now shows five looks; the sketchy world draws its few hundred strokes
  with no stroke-budget note (pinned). **Changed words:** the refusals that list the looks now name `"sketchy"` too.
- **A ball in any style or look** (`kits/isometric/ball.mjs`, new): footprint-story 0.37 paints StoryReel's ball
  (`paintPiece` with `kind: "ball"`, the same outline, middle, box and seams as the kit's), so the kit draws it with
  that list in the world's style, and the refusal of a ball in a world with a style is gone. A turned ball (a roll, a
  tumble) takes the turned marks in place of its seams, the level seam first; a moved one has every point put where
  its pose says. A ball's name is written on its disc in the ink that reads on that face, as a block's is on its top.
  A ball in each look is pinned on a light ground and a dark one (`test/iso-ball.test.mjs`).
- **One new refusal:** a line that draws a ball's seams by hand (`human:sketchy`) plans them as the ball is built and
  leaves no seam to turn, so a roll or a tumble of that ball is refused, naming the fix: `stage map: isometric
  motion[0] ("ball"): a roll turns the ball, and this world's line "human:sketchy" draws a ball's seams by hand as it is
  built — they could not be drawn turning: throw it (do: "throw") or slide it (do: "slide"), or write another line
  beside the look ("line": "ink")`. A throw or a slide is drawn by hand as it goes. (A turned ball drawn by hand needs
  footprint-story to paint a ball's turn: a library requirement.)
- **A pinned picture moved, by at most 1/255 a channel:** footprint-story draws a ball's edge with its disc, before the
  seams; the kit drew it after them. A seam ends running along the edge, so there the two orders blend the half-ink
  seam and the edge's antialiased fringe a little differently. In `iso-roll` 23 of its 24 golden frames moved: about
  50 to 65 pixels a 1920 × 1080 frame, each by 1 (of 255) in a channel; on the 1600 × 900 sheet every changed pixel
  is within 3 px of a ball's rim (measured against 0.49.0's code over 38 moments). No other film moved but
  `iso-looks`, which gained its sketchy scene (its golden, behaviour and readings pins re-recorded for it).
- **A name's ink is footprint-story's `readableInk`** (0.38): the rule StoryReel 0.49.0 had as `looks.mjs` · `nameInk`
  (the theme's ink when it stands 4.5 : 1 on the face, else the ground when it reads better) moved there for StoryDeck
  too, its result pinned equal to StoryReel's. `nameInk` and `ratioOf` are gone from `looks.mjs`; `darkGround` reads
  footprint-story's `luminance`. No pinned picture moved for it (every film re-pinned with the old example: only
  `iso-roll`, above). `src/contrast.mjs` keeps its own `luminance(r, g, b)` and `contrastRatio` of two luminances:
  the review's contrast check reads pixel bytes, tens of thousands a word, and footprint-story's take colours written
  `#rrggbb` (the same WCAG formula).
- **Removed:** `ISO_LOOK.mark` and `ISO_LOOK.markLine` (the kit's own ball seams; footprint-story's `SEAM` is the same
  ink at half, 2 px under the usual 2.5 px line) and `turn.mjs` · `ballPaint`.

## 0.49.0 — a world names a look; a drawing too fast for a hand says so

A world names one of footprint-story's looks (now `^0.36.0`) as its style, and a whiteboard drawing given too short a
`dur` gets a finding whose fix names the seconds it needs.

```json
{"type": "world", "scene": "map", "world": {"kit": "isometric", "style": {"look": "duotone"},
  "blocks": [{"name": "you", "label": "You"}, {"name": "db", "kind": "cylinder", "label": "Database", "tone": "ok"}],
  "wires":  [{"arrow": "you to db"}]}}
```

- **Named looks** (`kits/isometric/read.mjs` · `readStyle`): `"style": {"look": …}` takes footprint-story's
  `outlined` and `line-art` (0.34) and `paper-grain` and `duotone` (0.35), each a style row under a name; a column
  written beside the look replaces its entry, whole. Refused in footprint-story's words, naming the entry and the fix:
  a look that is none (`stage map: isometric style: look is one of "outlined", "line-art", "paper-grain", "duotone" (a
  row of choices under a name), or none — not "glitter"`), a look the row overrides whole (`… look "duotone" sets
  palette, and the row writes it itself, so the look draws nothing — drop the look, or the palette written beside
  it`), the grain or hatch beside a duotone. The record keeps footprint-story's `style.look`, and the world's record
  and summary a `look: {name, ground}` (absent for a world that names none, so every other record is as it was).
- **The choices handed in are footprint-story's list** (`STYLE_CHOICES` is `HUMAN_STYLE_CHOICES`: `human:sketchy`,
  `human:hatch` and now `human:grain`), no list of StoryReel's, so its next choice is taken without a change.
  **Changed words:** a refusal listing a column's choices lists footprint-story's new ones (`the line choices are
  "ink", "none", "contour" or "human:sketchy"`; shading `"tones" or "paper"`), and the column refusal names the looks.
- **On a dark ground** (`kits/isometric/looks.mjs`): a film's world is drawn on one ground, the theme's (`lookOf(theme)
  .bg`), dark when it is darker than the theme's ink. There line-art's paper is the ground (`shading: {name: 'paper',
  colour}`) and the duotone's paper and ink the ground and the theme's ink (`palette: {name: 'duotone', paper, ink,
  accent}`), as footprint-story's 0.35.0 notes ask; a column the recipe writes is left as written. The duotone's row
  is then written out without the look's name (footprint-story refuses a look that draws nothing; the `look` record
  above keeps it). A dark ground whose colours make no readable duotone is refused, naming the entry and the fix.
- **A duotone tints the untoned blocks** (`build.mjs` · `specOf`): the kit builds with no colours and the duotone
  leaves a page-coloured face as it is (where the ok / warn / bad tones live), so it printed only its lines. A world
  in the duotone now hands each block with no tone its colour (its own, else the kit's tone), and the duotone prints
  it as a tint of its accent; toned blocks and floors stay the page's. No other world hands a colour.
- **A block's name is written in the ink that reads on its face** (`looks.mjs` · `nameInk`): the theme's ink when it
  stands 4.5 : 1 on the block's top, else the ground when that reads better. On the paper and storybook themes that is
  the ink on every tone (no pinned picture moved); a block given a dark `color` of its own now has its name in the
  ground's colour, where it was ink on a dark face. **Fixed:** on a dark theme a name on a pale tone was drawn light on light,
  and the contrast check counted it unseen instead of failing it (4 of 7 words of a test world).
- **StoryReel's own contrast check reads each look clean on a light ground and a dark one**, each look's scene read
  alone (`test/iso-looks.test.mjs`, on the paper theme and a night one: ground `#161b22`, ink `#e8e4da`). The word
  read nearest its threshold, every one the small line "a browser" (needs 4.5 : 1): outlined 5.08 light / 5.43 dark,
  line-art 5.55 / 6.91, paper-grain 5.08 / 5.43, duotone 5.09 / 5.65; 7 words read, none unseen, in each.
- **The grain's marks count against the 0.46 stroke budget** (`notes.mjs` · `MARKS_PER_STROKE`: 32 marks a stroke). A
  grain mark is one segment of a path stroked once a face, a stroke a ring filled: `bench/strokes.mjs` (one machine,
  node 24) draws the 64-block world in each look at 0.5 to 2.0 ms a frame (plain 0.6, paper-grain 2.0 with 4,462
  marks), and fine grain over 256 big blocks (264,278 marks, spacing 4) at 68 ms, which now gets the budget's note.
  A world's summary keeps `marks` beside `strokes` (absent when none; the floors' tile lines are not marks).
- **The `pace` critic reaches `storyreel check`** (footprint-story 0.36.0, `hand-sketch`): a whiteboard drawing whose
  pen runs past 2× a hand's pace is a `motion` warning on its item, the fix in the recipe's words — the stick figure
  0.48.0 squeezed 34× with no finding now reads `its pen draws at 34.3× a hand's pace (13717 px a second along its
  lines, where a hand draws 400) …` with `give it "dur": 0.86 or more (1.72 draws it at a hand's own pace)`. For a
  drawing in parts the fix is the item's `dur` that gives that part its seconds. `accept: ["pace"]` keeps a fast
  drawing as written (advice, not a fault). The docs that said "squeezed with no finding yet" say this now.
- **The example films, given the seconds the fix named** (none accepted, the critic as footprint-story ships it):
  `hello`'s pebble bag (`items[5]`, 2.9×) `dur` 0.9 → 1.33; `recap`'s stall (`items[1]`, 4.9×) 1.0 → 2.44; and every
  eureka's bulb (2.1×, in hello, worlds and recap), which an author cannot time, 0.7 → 0.75 s, the kit's own number
  (`EUREKA.seconds`). **Golden pins moved:** `hello` 8.28 s (the bag drawn slower) and 15.18 s (the bulb); `worlds`
  33.82 s (stage `again`'s bulb); `recap` 2.37 s (the stall) and 35.53–52.12 s (the recap strip's recalled board
  frames and the teaser's rewind of the board, 7 pins). Every other pin, and every behaviour and unmarked pin, is
  unchanged. The slideshow check's still share moved for recap (0.590 → 0.567); no dead share and no verdict moved.
  hello's recipe hash (pinned in `test/music.test.mjs`) moved with its `dur`.
- **New example** `examples/iso-looks`: one map in each look, a stage each, pinned in `test/golden.json`,
  `test/behaviour.json` and the unmarked fixture.
- Types: `IsoStyleRow.look`, `IsoLookName`, `IsoLookRecord`, `IsoStyleRecord.look`, `IsoRecord.look`,
  `STROKE_BUDGET`, `MARKS_PER_STROKE`.

## 0.48.0 — the whiteboard draws with footprint-story's hand

A whiteboard drawing is now drawn as a hand draws it, by footprint-story's plan (`footprint-story/human`, the
`hand-sketch` model, `^0.33.1`): the order of its strokes, the pen's pace and width along each, and its lifts between
them. The author still writes what to draw, when and for how long; StoryReel draws the ink and the marker.

```json
{"story": {"kit": "whiteboard", "items": [
  {"at": ["story", "a shepherd"], "dur": 1.2, "draw": [["figure", 300, 620, 1.1]]},
  {"at": ["story", "his bag"], "dur": 0.9, "draw": [["rect", 1240, 430, 240, 280]]}]}}
```

- **Before:** each item's strokes were drawn in the order its shapes were written, one after another along their
  joined length, at one slow-fast-slow ease over the item's `dur`; the marker jumped from one stroke's end to the next
  one's start in no time (no pen lift), drawn at the tip of the line; the wobble was StoryReel's own (1.6 px of noise
  every 6 px), the width perfect-freehand's at one pressure. **Now** (`src/kits/whiteboard/sketch.mjs`): each `draw`
  item, and each eureka's bulb, is a `do: 'sketch'` intent planned by footprint-story's intent decider. Its strokes go
  from the top left, a line two shapes share once, in the fewest strokes the corners allow (Euler, Fleury: a stick
  figure is 3 strokes, was 4); the pen slows into bends, thins when fast, tapers its ends, runs a hook past a sharp
  corner, and lifts and reaches through the air between strokes. `dur` is the plan's `seconds`, lifts included, so
  every item ends when it ended and the film's clock does not move. The ink is footprint-story's ring of each stroke as
  far as the pen has come (`strokeOutline(strokeAt(points, now − start), {cap})`), filled by the isometric kit's one
  stroke painter (`kits/isometric/paint.mjs · paintItems`, non-zero, a finished ring built once); the marker sits at
  the plan's own sample — on the ink's end while drawing, in the air between strokes. A eureka's bulb is one drawing of
  0.7 s, its glass first, then its rays.
- **Shapes:** a shape that ends where it starts is closed (one stroke round). `rect` is square now, and `ellipse`, a
  figure's head and a robot's eyes are closed rings (`board.mjs · shapes.ring`): the rect was skewed by a pixel or three
  and the ellipse ran 4% past its start to look hand-drawn, and the hand's wobble and hooks are footprint-story's now.
- **New item key `accept`** (a drawing only): the critics whose findings it keeps as written, as for motion. A name its
  drawing is not checked by is refused, naming them (`pen-lifts, stroke-order, hatch-gaps`). Nothing needs it today
  (below).
- **What is checked:** footprint-story's `hand-sketch` critics `pen-lifts`, `stroke-order` and `hatch-gaps` are wired
  into the review's `motion` check (on the item, at their own level, the fix in the recipe's words), but they check order and lifts only, and today they cannot fire on a board's drawings: footprint-story always draws a board's lines in the fewest strokes, outline first, and a board sends no fills. A `dur` too short is squeezed with no finding yet (a figure at 0.05 s runs about 34× its natural pace of 1.71 s); a pace critic is to come from footprint-story; StoryReel adds no pace rule of its own.
- **`storyreel log --run 1 --why duration-0 --motion story`**: the check runs a board's drawings again through the intent
  decider as a chart and keeps its record, as for a world's moves; `duration-<k>` is the k-th drawing (each draw item
  and each eureka, in order): its strokes, lifts, the fewest its corners allow and its seconds; `model-<k>`,
  `findings-<k>` as for a move. The film's record keeps each drawing's few numbers (`world.story.summary.sketches`).
- **The stroke budget is 0.46's** (`STROKE_BUDGET`): a note from 2,000 strokes on a board, refused past 20,000
  (`strokeNotes` takes another kit's words now; the isometric world's are unchanged).
- **A drawing too big for one sketch** (past 1,024 shapes or 4,096 corners, or a line past 1,024 points) is drawn in
  parts one after another, each its length's share of `dur`, so an item of 4,000 ticks still draws.
- **Refused, new:** a drawing's `size` outside 0.25–20 px (the marker's width: footprint-story's range); a board of more
  than 64 drawings or parts (footprint-story plans 64 in one list — draw some on a world stage of their own); `accept`
  on words.
- **Breaking (the `kits/whiteboard/board` subpath):** `drawStrokes(ctx, strokes, opts)` draws whole and takes no share
  (was `drawStrokes(ctx, strokes, f, opts)`, returning the tip); `renderTimeline` items are `{at, draw(ctx, seconds), …}`
  (was `draw(ctx, share)` with `dur`); `shapes.rect` is square, `shapes.ring` is new, `stickFigure`'s head and
  `robotHead`'s eyes and antenna ball are rings. The paper kit's card frame and bulb are drawn exactly as before.
- **Words are written as before** (clipped left to right, the marker at the edge): footprint-story has no letterforms to
  plan a pen by — its `write` model takes a letter's pen points, and a font's outline would be traced as hollow letters.
- **Golden pins:** only whiteboard films move. `hello` 4.14–16.56 s (its board: every drawing's order, pace and lifts;
  0–2.76 s is before the first drawing and 17.9 s on is the push into the card and the code stage). `worlds` 3.07–6.15 s
  (the story's board) and 33.8, 35.4 s (stage `again`, a whiteboard world). `recap` 2.37–14.21 s (its board), 28.43 s
  (the summary card recalls a board frame), 30.8–52.1 s (the recap strip's recalled board frames and the teaser's rewind
  of the board). `shepherd`, `iso-world`, `iso-motion`, `iso-roll` and `iso-sketch` draw exactly what they drew. The
  slideshow check's still share moved (hello 0.631 → 0.622, recap 0.584 → 0.590); no dead share and no verdict moved.

## 0.47.0 — the camera flies between shots by footprint-story's plan

Each key of a `camera` focus is a shot, and the camera's flight from one shot to the next is footprint-story's now
(`footprint-story/shot` · `planCameraMove`, `^0.33.1`): its path, its seconds by minimum jerk under its limits, and its
critics. The author writes what a shot frames and, when it matters, how to get there; StoryReel frames each shot and
draws the flight.

```json
"focus": {"strategy": "camera", "keys": [
  {"at": ["map", "reads the database"], "on": ["api", "db"], "size": "medium"},
  {"at": ["map", "to the logs"], "on": "wide"},
  {"at": ["desk", "Under the desk"], "on": "switch", "size": "close", "seconds": 2.5, "accept": ["travel-speed"]},
  {"at": ["desk", "up to the router"], "on": "wide", "do": "cut"}]}
```

- **Before:** the focus eased its camera to each key on a spring (`feel`, `heavy` by default), every key arriving in
  about 0.78 s whatever the distance. **Now** (`src/flight/`): each flight is planned between the two framings, handed
  to footprint-story as cameras seen from the front (a point of the picture lands exactly where the framing puts it),
  so it never turns: a slerp of 0°, the target sliding in a line, the zoom growing by equal ratios, over the fewest
  seconds that keep the slide under 1 frame height a second and the growth under 2× a second. A framing ×3 takes
  3.31 s, a ×2 about 2.1 s, a two-shot ×1.3 under a second. The record keeps each flight with footprint-story's reason
  (`film.attention.focus.keys[k].flight`: `kind`, `rule`, `seconds`, `limitedBy`, `reason`).
- **A key's new words** (camera focus only): `do` — `"fly"` (the default) or `"cut"` (there at once; footprint-story
  has no asked-for cut, so it is the reel's); `seconds` (0.2–60) to fly over a length of its own; `accept`, the
  critics kept as written. `"do": "orbit"` is refused, naming why: it circles the subject in 3D and a StoryReel picture
  is drawn flat (a layered world's camera move `orbit` stays the way to slide layers).
- **Breaking:** a camera focus takes no `feel` (refused, with the fix: its pace is the planner's). `spotlight`, `dim`
  and `circle` keep their springs and their `feel`, unchanged.
- **The critics reach `storyreel check`** in the review's `motion` check, at their own level, naming the key and the
  fix in the recipe's words (`give focus.keys[1] "seconds": 2.3`, a wider size, or a cut — never a lift or a turn, which
  a flat picture cannot take): footprint-story's `in-sight`, `turn-speed`, `travel-speed`, `line-of-action`, `horizon`,
  and the reel's own `reel:cut-short` — a key that lands before the flight above it arrives, so the camera stops where
  it is and sets off again (a warn, with the seconds to move the key by). An accepted critic is advice.
- **`storyreel log --run 1 --why flight-0 --camera focus`**: a check runs the same steps as a footprintjs chart
  (read → plan → check) and keeps its record beside the run (`<run>.camera-<k>.record.jsonl`); `flight-<k>` says why
  `focus.keys[k]`'s flight takes its time, `findings-<k>` what its critics found. A run file always carries `cameras`
  from 0.47.0 (empty when the focus flies nothing).
- **The camera list's moves take turns** with a flight from its key until it arrives (was: until the spring settled).
- **The director spaces its focus keys by the flights:** no key before the flight to the one above it has arrived
  (left out, with why: `the camera is still flying to the insert key on "red" (it arrives at 3.61 s)`), and the wide
  key for a new picture lands the flight back's seconds before it (was 0.78 s), leaving out a key with no time to land
  and fly back, with the numbers and the fix in `film.director.dropped` (`… no time to arrive on "sam.face" and fly back
  to wide before it — the flights take 6.62 s and the voice leaves 1.40 s: give the line 5.22 s more before the change,
  or frame it in a scene of its own`). Director films keep fewer keys than before at a brisk voice: a close-up on the
  last line before a change is left out from 0.3 to 1.2 s a word in `test/director.test.mjs`.
- **Golden pins:** only the two examples whose focus flies move — `iso-world` from 6.76 s, where its first key lands,
  to 11.54 s, where the flight back ends (the flight in takes 2.12 s where the spring took 0.78 s, and the flight back
  sets off at "to the logs", 9.42 s, for 2.12 s), and `iso-motion` from 8.66 s to 13.33 s (in over 2.01 s, back from
  "was timed", 11.32 s, over 2.01 s). Every pin after those ends is unchanged. Their wide keys moved later in the
  recipes, because footprint-story's flights in took longer than the 1.52 s and 1.9 s between their keys (each would
  have been cut short). Every film without a camera focus draws exactly what it drew.

## 0.46.0 — maps drawn by hand, each line as its pen goes

An isometric world can be drawn by hand: footprint-story's `human:sketchy` line and `human:hatch` texture (now
`^0.33.1`, which lets a tool hand its own choices to the map build). Each piece is drawn as its pen goes, from the
moment it comes in.

```json
{"type": "world", "scene": "sketch", "world": {"kit": "isometric",
  "style": {"line": {"name": "human:sketchy", "speed": 900}, "texture": {"name": "human:hatch", "spacing": 16}},
  "blocks": [{"name": "you", "label": "You", "appear": ["sketch", "First the browser"]},
             {"name": "db", "kind": "cylinder", "label": "Database", "appear": ["sketch", "Then the database"]}],
  "wires":  [{"arrow": "you to db"}]}}
```

- **The painter draws footprint-story's `stroke` item** (a width and a time per point), which it refused before. A
  canvas line has one width, so it fills a ring, and every number of it is footprint-story's:
  `strokeOutline(strokeAt(points, now), {cap})` — the line as far as the pen has come (between two points too, so it
  grows smoothly), capped at both ends. One fill, by the non-zero rule (the ring can cross itself at a round cap).
  `now` is the frame's time less the piece's `appear` moment, else the film's start; a still draws the line whole.
- **The two hand-drawn choices are handed in** (`kits/isometric/read.mjs` · `STYLE_CHOICES`) to the style check, the
  map build and the map flow `storyreel check` runs, so the record names them (`style.row`) as it names the rest. Their
  options are footprint-story's, and refused in its words naming the entry. Changed words: a refusal listing a
  column's choices now lists these too (`the line choices are "ink", "none" or "human:sketchy"`).
- **A finished stroke's ring is built once** (kept by its paint item; only a stroke still being drawn has its ring
  built at its frame). A 64-block world drawn whole, `bench/strokes.mjs` on one machine (node 24): plain 0.6 ms a
  frame; `human:sketchy` + `human:hatch` (2,496 strokes) 22.7 ms; hatch spacing 4 (4,672 strokes) 40.1 ms.
- **A stroke budget (ours):** from 2,000 strokes the world's notes say so (`storyreel check` shows it), with the fix;
  past 20,000 the world is refused (`stage map: isometric style: the map's hand-drawn lines come to … strokes, and a
  world draws at most 20000 — give the hatch a wider spacing …`). A world's summary keeps its `strokes` count (none
  for a world with no strokes, so its record is as it was).
- **One colour mix:** the kit's own `mix` is footprint-story's `mixColour` (it reads `#rgb` since 0.32.4).
- **New example** `examples/iso-sketch`, pinned in `test/golden.json` (and the behaviour pins). Every existing pin is
  unchanged. `test/iso-strokes.test.mjs` checks the ring to 1e-6 at every cap and time, a faint line covered once
  over, the record of a hand-drawn world, and pins one hand-drawn block's pictures.
- **`storyreel check`'s map record stays small** (footprint-story 0.33.1): a hand-drawn world's paint is kept as counts and
  a digest, not every stroke point — a 64-block hatched world's record was 15 MB, and now is about 90 KB.

## 0.45.0 — one copy of the moving-piece rules, and a hidden name fixed

The rules a moving block is placed by now live once, in footprint-story (now `^0.32.0`, `footprint-story/isometric`),
and StoryDeck reads the same copy. StoryReel 0.44.0 and StoryDeck each wrote them. The kit keeps only what is its
own: the drawing, its `reel:` critic prefix and its words for each refusal and fix.

- **Moved to footprint-story** (`kits/isometric/motion-place.mjs` is deleted; parts of `motion.mjs`, `motion-side.mjs`
  and `motion-cover.mjs` too): a block's foot, top and corner (`footOf`, `topOf`, `cornerOf`), what a fall lands on
  (`landingUnder`, `overTop`), a block resting on one that moves (`ridesOn`), a moving foot's place in tiles
  (`footTiles`, `sideFoot`, `worldPx`), what a move passes through (`sweptThrough`, `checkMoments`, `deepestPass`,
  `passFinding` — `reel:contact`), what is off the frame (`offFrame`, `drawnOff`, `posed`; the film's 1600 × 900 frame
  is handed in), and which names a resting block covers (`nameBox`, `NAME_WIDTH`, `overlapsBox`, `orderAt`,
  `hiddenNames`, `coverFinding` — `reel:covers`). Tests that read those rules import them from footprint-story.
  `turn.mjs` · `reachOver` stays here: it is not shared yet.
- **Fixed: a name hidden that the picture draws.** To ask whether a resting block hides another block's name, 0.44.0
  ordered the two blocks alone. Two blocks that do not meet on the frame have no order between them, so a block wholly
  behind the named one — painted before it, through a third block — came out in front: its name was not drawn and
  `reel:covers` said it was hidden. The shared rule reads the order of every block, the order the film paints by, so
  that name is drawn now (`test/iso-motion.test.mjs` pins the three-block case; footprint-story's test pins it too).
- **No other frame changes**: every pin in `test/golden.json` is unchanged.

## 0.44.0 — pieces roll, slide and tumble

An isometric world's `motion` entry can now `roll`, `slide` and `tumble`, with footprint-story (now `^0.31.0`). As
before, the author writes intent only — a piece, what it does, where it ends — and footprint-story decides the model,
the duration and the curve: a roll without slipping that turns by distance / radius and comes to rest exactly on its
place, a slide slowed by friction, a spinning flight that lands and rolls or slides on. The kit draws each turn as the
grid sees it. A new block kind, `ball`, is the round thing that rolls. **No frame changes** for a film without these
moves: `test/golden.json` keeps every pin it had, and gains the new example's.

```json
"blocks": [{"name": "ball", "kind": "ball", "label": "Ball", "at": [1, 6]},
           {"name": "crate", "label": "Crate", "at": [1, 1], "size": [1.4, 1.4, 1]},
           {"name": "shelf", "at": [7, 1], "size": [2, 2, 1.5]}, {"name": "cube", "at": [7.5, 1.5, 1.5], "size": [1, 1, 1]}],
"motion": [{"piece": "ball", "do": "roll", "to": [6, 6.5]},
           {"piece": "crate", "do": "slide", "to": [4, 2.2], "at": ["roll", "A crate slides"]},
           {"piece": "cube", "do": "tumble", "to": [8, 4.5], "at": ["roll", "the cube tumbles"]}]
```

- **What an author can now write** (`kits/isometric/motion-read.mjs` · `MOTION_DOS`): `roll` — a ball along the level
  it rests on (the floor, or a block's top) to `to`; `slide` — any block along its level to `to`, never turning;
  `tumble` — a ball, or a block end over end, through the air onto `to` (a block's top or the floor), then rolling or
  sliding on to rest. `wrap`, `model` (`{"name": "no-slip", "resistance": 0.1}`, `{"name": "coulomb", "kinetic": 0.4}`,
  `{"name": "free-spin", …}`) and `accept` work as for every move.
- **A ball** (`kind: "ball"`): round every way (`size: [d, d, d]`, `[1, 1, 1]` when left out). The map is built with it
  as the cylinder round it; the kit draws the ball itself — its outline, two marks that show its turn, its name on its
  middle. StoryDeck has no ball yet. A ball has no ports, and a world with a `style` and a ball is refused (the styles
  paint blocks and cylinders).
- **Planned side on along the way** (`motion-side.mjs`): a floor seen from a corner is no level line on the frame, so
  each of these moves is footprint-story's intent in the upright plane through the body's way, in the world's own px (a
  tile's true length), and its samples are laid back on the floor. The radius, the shape and the floor come from the
  block. A tumble rests where its own plan's last sample says.
- **The turn is drawn as the grid sees it** (`turn.mjs`): a body turns about the level line across its way, by the
  sample's angle, never worked out again; a cube's faces turn and are toned by the way they face, a ball's marks turn
  forward, and a ball rolled twice turns on from where it stopped. While a body turns its name is hidden (not drawn, not
  listed to read), and it is drawn again at rest. Everything is a paint list, painted by the kit's one painter.
- **What cannot be drawn truly is refused**, naming the entry and the fix: a block or a cylinder asked to roll, a
  cylinder asked to tumble, a block tumbling across a row and a column, or longer along its way than it is high; a roll
  or a slide from the air, to another level or off the top it rests on; a tumble up, onto air, or rolling on off its top;
  `to` where it already stands.
- **Everything 0.43.0 holds, holds for these**: `reel:contact` sweeps every stretch (a turning block as the box its
  turned corners fill), no block moves from under a rider, the drawn outline stays on the frame (a tumble that rolls on
  off it says how to slow it), `reel:covers`, `accept`, the record (`map.motions`), `storyreel check`'s run and
  `storyreel log --why duration-<i> --motion <world>`. footprint-story's new critics, `roll-slip` and `spin`, reach the
  check's reply at their own level, naming the entry and the fix; a spin too fast to read is a note.
- A new example, `examples/iso-roll` (a ball rolls and rolls back, a crate slides, a cube tumbles off a shelf), pinned in
  `test/golden.json`; `test/iso-roll.test.mjs`. Types: `kind: 'ball'`, the three `do` words, `ISO_LIMITS.ballSize`,
  `ISO_LOOK.mark` / `markLine`.

## 0.43.0 — a world's pieces move by intent

An isometric world's recipe takes `motion`: a list of moves, each naming a block and what it does in
footprint-story's words. The author writes intent only; footprint-story (now `^0.30.0`) decides the model, the
duration from a law and the curve (`footprint-story/human` · `planIntents`). The kit says only where things are and
draws the block where the samples put it. **No frame changes** for a film with no `motion`: `test/golden.json` keeps
every pin it had, and gains the new example's.

```json
"motion": [{"piece": "box", "do": "fall", "at": ["drop", "It falls to the floor"]},
           {"piece": "ball", "do": "throw", "to": "server", "wrap": [{"wrapper": "anticipate"}]}]
```

- **What a block can do now** (`kits/isometric/motion-read.mjs` · `MOTION_DOS`): `fall` (straight down to the floor
  under its foot), `throw` (through the air onto `to`), `hang` (on a rope from the pin `from`, swinging to rest below
  it; the rope is drawn), `settle` and `reach` (to `to`). `to` and `from` are a block's name (the middle of its top) or
  tiles. `wrap` takes footprint-story's wrappers and `model` one of its models (`"bounce"`, its squash drawn). `draw`,
  `write` and `sketch` move a pen, not a block, and are refused saying so; roll, slide and tumble arrive with
  footprint-story 0.31 as one row in each of two tables.
- **Placed from the built map, timed on the film's clock** (`motion.mjs`, `motion-place.mjs`): a block moves by its
  foot; moves are placed in the order they begin, so a fall lands on the highest top under it (else the floor) and a
  target block is aimed at where it stands when the move begins; a move relying on a block that moves meanwhile, a hang
  pinned at or below its block's top and tiles off the frame are refused. A move begins at its anchor (else when the
  block appears). A piece's moves run one after another; two that overlap are refused, and a hang is a piece's last. No angle
  is drawn yet: none of these models gives a body's turn. A moving block takes its place in the back-to-front order at
  each frame from where it is now (footprint-story's `grid.backToFront`): landed behind a block, it is drawn behind it.
- **The record** names each move's model, how it was chosen, footprint-story's reason, its seconds and its start
  (`map.motions`; `summary.motions` beside the world's entry in the compile's record).
- **`storyreel check`** runs each moving world's intents through footprint-story's chart (`runHumanFlow`) and keeps its
  record (`<run>.motion-<k>.record.jsonl`), under the map runs' safety rules, now one module (`check/flowrun.mjs`):
  `storyreel log --run <id> --why duration-1 --motion story` says why `motion[1]` takes its time. What the critics find
  (`jerk`, `arc`, `spacing`, `contact`, …) is the review's new `motion` check, at the critic's own level: a `warn` (a
  body through the floor, a straight slide) is a fix, so a check never reads clean over it; a `note` is advice
  (`motion-note`). The kit's own critic `reel:contact` finds a move whose block passes through another block, in tiles,
  swept between samples so a thin block is never skipped. `reel:covers`: a moved block come to rest over another's name
  hides it — the name is not drawn or listed to read while covered (decided from the kit's numbers, never a font's
  width, so every host reads the same words) — and is said, naming the move and the fix. A block moved from under another resting on it, and a way
  drawn off the frame (a throw's top, a rope), are refused.
  An entry's `accept: ["arc"]` keeps a critic's finding it means: recorded, shown as accepted, the check can read clean.
  Each finding names the entry and the fix, and is keyed without its numbers.
- **Refusals name the entry and the fix**, footprint-story's own in the entry's name: a block a wire joins, one on the
  floor asked to fall, a missing `to`, a pen's word, overlapping moves, a model or wrapper footprint-story refuses.
- A new example, `examples/iso-motion` (a box falls, a ball is thrown onto the server, the box settles), pinned in
  `test/golden.json`; `test/iso-motion.test.mjs`. Types: `IsometricSpec.motion` (`IsoMotionSpec`), `IsoRecord.motions`,
  `film.motionRuns`, `StoryWorld.motionRun` / `motionFindings`. `ISO_LOOK.rope`. The isometric world's keys gain
  `motion`, so its refusal of an unknown key lists it.

## 0.42.0 — an isometric world takes a style

An isometric world's recipe takes `style`: a row of footprint-story's named style choices (`isoStyle`, 0.25.0), a
choice per column — `shape`, `shading`, `line`, `palette`, `texture`, `effects`. The kit hands it to the map build
(the spec's `style`), so the paint list the kit's painter draws follows it. **No frame changes** for a world with no
`style`: the spec then has no `style` key, and `test/golden.json` is the same.

```json
{"kit": "isometric", "style": {"line": {"name": "ink", "width": 5}}, "blocks": [{"name": "you"}, {"name": "db"}]}
```

- **The looks there are** are footprint-story's: `line: {"name": "ink", "width": 5}` for an outlined look (0.5 to
  20 px; 2.5 is today's), `line: "none"` for no outline on the faces (a floor keeps its tile lines). A column left out
  is today's look.
- **Drawn as it asks**: the painter strokes each face at the width its list gives and leaves a face with no stroke
  unoutlined. `test/iso-style.test.mjs` pins an outlined world's and a no-outline world's pictures (with today's):
  three different pictures, the ink on the frame least with no outline and most outlined. They are pinned in the
  test, not in `golden.json`, which pins the example films.
- **Refusals name the entry, in the kit's words** (`read.mjs` · `readStyle`): a column there is not (`stage map:
  isometric style takes the columns shape, shading, line, palette, texture, effects … — not "colour"`), a choice there
  is not, listing those there are (`… style: line has no choice "dashed" — the line choices are "ink" or "none"`), and
  an option the choice does not take or a value out of its range, in footprint-story's words (`… style: line "ink"
  takes a width from 0.5 to 20 px — not 50`).
- **The record says the style each world was built in**, footprint-story's `{row, options}` with every column filled
  in (the usual row for a world that wrote none): the world's `map.style` and `summary.style` (so the compile's record
  keeps it beside the world's entry), and the map flow's record, whose `read` step writes `style`. A recorded film's
  `world.<path>` summary gains the `style` key.
- Types: `IsometricSpec.style` (`IsoStyleRow`), `IsoRecord.style` (`IsoStyleRecord`).

## 0.41.0 — the isometric kit paints the map's paint list

The isometric kit no longer draws a block's faces, a cylinder's side and top, or a floor's ground and tile lines face by
face. It paints the built map's paint list — footprint-story 0.25.0's `style` step (`paints`, `floorPaints`), the
same list a deck will paint as SVG — through one small canvas painter, `kits/isometric/paint.mjs` · `paintItems`.
**No frame changes**: `test/golden.json` is the same, and every film draws as it did.

- **The painter** traces each item of a list in order (a `polygon`, an `ellipse`, a `path` of moves, lines, arcs and
  a close, or loose `lines`), fills it when its fill comes to a colour, and strokes it with the list's colour, alpha,
  width, join and cap. It decides no shape and no colour; an item or a path step it does not know is refused.
- **The colours stay the kit's.** The map is built with no colours, so the built map is the deck's, colour for colour:
  a fill carries its recipe (`{mix: [toward, share], colour: null}`) and a stroke `colour: null`. At draw time the kit
  picks a block's base (its `color`, its `tone`'s pale tint, or StoryDeck's tone), a floor's (its `color`, or none) and
  the theme's ink, and the painter applies the recipe to them. A colour the list does give is drawn as given.
- Each block and floor holds its list as `paint` (the built map's own entry, never a copy; `build.mjs` · `buildMap`).
  `draw.mjs` keeps drawing names, labels, cables, packets and heads by hand.
- `ISO_LOOK.line` and `ISO_LOOK.grid` now describe the usual style's edge width and tile-line alpha; the paint list
  carries them, and `test/iso-paint.test.mjs` pins that the two agree.
- Needs `footprint-story ^0.25.0`. A world's recipe does not take a `style` yet.

## 0.40.0 — ask why a map is so, from its own record

A film with isometric worlds now keeps, for each world, a record of how its map was built, and `storyreel log` answers
from it: why a block stands where it does, why the grid is fitted, why a name is that size.

```
$ storyreel check
…
maps: story, stages[0] — why a block stands where it does: storyreel log --run <id> --why at --map story
$ storyreel log --run <id> --why at --map story
at = [[1.5,16,0],[4.5,13,0],[10.5,6.5,0],[11.5,1.5,0],[16,6,0]]
place: build (build#2) [wrote: at]
  read (read#0) ← via who [wrote: who, blocks, floors, wires, written, area, style, policy]
    ⚠ also consumed args — slice may be incomplete here
  place (place#1) ← [control: no block has an at: the build places them from their wires, group by group (1 group)] [wrote: placed, placedWhy]
```

- **Where it runs: `storyreel check`.** The compile still draws with `buildIsoMap` (0.39.0). The check also runs each
  world's map through footprint-story 0.24.0's map flow (`runMapFlow`, a footprintjs chart of the same steps), handed
  the very spec and policy the kit handed `buildIsoMap` (`build.mjs` keeps it as `spec`; `flow.mjs` · `mapRun`). Each
  map's run keeps its own record, beside the check's: `.storyreel/runs/<run>.map-<k>.record.jsonl` (a record holds one
  run; a file is named by the map's place in the list, never by the recipe's words). WHY the check: it is the agent's
  loop after an edit and already keeps a record that `log --why` reads.
- **`log --why <key> --map <world>`**: the world by its place in the recipe (`story`, `'stages[1]'`), as the check's
  findings name entries. A flag of its own, because `--why` still names a value by its own name. `--why view` answers
  through the grid's decision, `--why names` through the names step, and a map placed by hand says so. An unknown map
  names the run's maps; a run with none names its film's worlds and their kits.
- **The two maps must be equal.** The check compares the map flow's map with the kit's; a difference is a `drift`
  line in the reply (where they first part, both values) and heads every answer for that map. It counts in no verdict
  (the film draws the kit's map), but it is never silent.
- **Nothing new for a film with no isometric world**: no map is run and the check's reply is as it was. The film
  carries `mapRuns` (`[{name, kit, run}]`) only when a world can run its map; a kit's world may expose `mapRun`.
- A record that cannot be written never costs the check: the reply says `map story: its record was not kept`. At most
  32 maps a check; a feature's old runs take their map records with them. A kit's `mapRun` that throws, returns no
  map or does not finish within 30 s is a `drift` line, never a failed check.
- The reply's call names the check's run by its id (`--run <id>`), as the log's own calls do; `keepRun` takes
  `{saved(id)}` to tell a feature the id. The spec handed to `buildIsoMap` and the map flow is frozen at every level.
- **A check's run file now carries `maps` and `worlds`** (the film's worlds and their kits, `film.drawnBy`), empty when
  there are none: the reply for a film without an isometric world is unchanged, its run file is not. A check kept
  before 0.40.0 has neither, and `--map` says it was kept before map records were.
- The `log` tool's MCP schema grew by the `map` argument's description (not measured by the agent-cost baseline).
- Frames unchanged (`test/golden.json` is the same). What an agent reads on the main path is unchanged (the farm film
  has no isometric world), so the agent-cost baseline is not touched.

## 0.39.0 — the isometric kit builds its maps with footprint-story's steps

The isometric kit no longer carries its own copy of the map's steps. `kits/isometric/build.mjs` hands the read map to
footprint-story 0.24.0's `buildIsoMap(spec, ISO_MAP_POLICIES.film)` — the one copy of place, route, fitFloors, grid,
shape, names, order and floorLabels, which a deck will build its maps with too — and joins what it built onto the
kit's pieces. footprint-story took the kit's 0.38.0 steps over and pinned them, so **no frame changes**:
`test/golden.json` is the same, and every film draws as it did.

- `build.mjs` is the adapter now (`specOf`, `buildMap`); its steps are gone. Each piece reads the built map's own
  frozen entries (a block's faces are the style's shape items, which `draw.mjs` traces); the grid is made again from
  the built map's numbers. `test/iso-map-steps.test.mjs` checks, for the example's worlds and a map of every
  difference, that the kit's built map equals `buildIsoMap`'s from a hand-written spec, and that no kit file runs a
  step itself.
- **`ISO_FIT` is footprint-story's film policy** (`ISO_MAP_POLICIES.film`): the fitting numbers are under `fit`
  (`ISO_FIT.fit.most`, … `margin`), beside `name`, `small`, `clear` and `hold`. Before, they stood at its top
  (`ISO_FIT.most`). `name`, `small` and `clear` are where they were; `hold` is new. The type says so.
- Needs `footprint-story ^0.24.0`.

**Refusal words** that changed, each still naming the recipe entry and the fix:

- A map whose blocks cannot be placed from their wires: `stage map: the isometric map: the blocks cannot be placed
  from their wires: …` (was `stage map: the isometric blocks cannot be placed from their wires: …`).
- Wires that cannot be laid: `stage map: the isometric map: the wires cannot be laid: … — check each wire's ends and
  the blocks' ports` (was `stage map: the isometric wires cannot be laid: … — check each wire's arrow and …`).
- A picture that cannot be fitted into the area: `stage map: the isometric map: its picture (fitted into the area): …`
  (was `stage map: isometric picture (fitted into the area): …`). A written grid the grid refuses: `stage map: the
  isometric map's grid: …` (was `stage map: isometric grid: …`; the kit's own checks of a grid, which come first, are
  unchanged).
- A cylinder whose width and depth differ by less than a billionth: refused as any other cylinder that is not round,
  `stage map: isometric blocks[2] ("db"): a cylinder is round — …` (before, the kit let it through and the grid then
  refused it in its own words, `isometric: a cylinder is round: …`, with no entry named). Width and depth are now equal
  exactly, as footprint-story's spec reads a cylinder.

Every other refusal reads as before, a floor's included. A floor with a size and no `at` still stands at `[0, 0]`.

## 0.38.0 — a writer picks how a title and a block's name break

- **`layout.header.break`**: `"even"` (the usual, what every film had: as many lines as filling them takes, as alike
  as that many lines allow) or `"fill"` (each line as full as it goes, as the end card breaks). The title band now asks
  footprint-story 0.22.0's `wrapWords` with that rule in one call; `"even"` gives the lines the two calls gave
  (footprint-story's property test against this film's 0.33.0 title code).
- **An isometric block's `break`** (a deck's `data-break`): `"fill"` sets its label's first line as full as it goes,
  `"even"` is the usual. The world's record (`map.blocks[i].break`) names the rule a block picked; a block that picks
  none records as before.
- A value that is not `"even"` or `"fill"`, or a block's `break` with no label, is refused, naming the entry and the fix.
  Films that write neither key are unchanged.

## 0.37.0 — a lead into a port is the deck's lead

A lead into a port on a seen side — the stretch of a cable drawn again over its block, where a packet passes onto it —
now holds the share of the line footprint-story 0.21.0's `cableLead` gives, as StoryDeck 0.31.0's does: out of the
port, down its riser and through its floor corner, on the line as drawn (at a headed end, from where the head begins).
0.36.0 took the straight run of the lead's points to the floor point, before the line was stopped for its head — short
of the floor corner, whose upper part a block's face can cover too.

**Pictures change** on cables into ports on a seen side. Over 1,399 generated worlds with ports (a before/after run,
not checked in), 3,633 of 3,666 leads changed length: 5.1 px at the median, 21.3 px at most; no label moved. In
`examples/iso-world` its cables into ports change from 11.7 s on (the frames before show no lead), and
`test/golden.json` is re-recorded for those 11 frames (no other example frame changed).

- `kits/isometric/cables.mjs` · `cableOf` takes each lead's share from `footprint-story/isometric` · `cableLead`.
- Needs `footprint-story ^0.21.0`.

## 0.36.0 — a cable's line stops for its head as a deck's does

A laid cable's line now stops where its arrow's head begins by StoryDeck's rule, from footprint-story 0.20.0
(`cableWay`): the head's 14.4 px short of the tip, never past 1 px short of the last run's start. 0.35.0 pulled the
line back at most half its last run, so where that run was shorter than 28.8 px — a cable's short run into its foot,
common once a world is spread wide and its tiles are small — the film's line ran on nearer the tip than the deck's.

**Pictures change** where that happens. Over 1,500 generated worlds (7,165 wires, 5,708 with a head; a before/after
run, not checked in), 1,502 line ends moved under the head, by up to 3.98 px (most by that much, where the tiles are
smallest), and the corner before such a run is rounded a little tighter. Because a label's place is asked along its
cable and clear of the others, 860 of 3,634 labels moved: half by under 2 px, 134 by more than 5 px (a different place
on the cable won). 734 of the 1,500 worlds had a change. In `examples/iso-world` one cable (`c2`, labelled uplink)
ends in a short run: from 11.7 s on its line stops sooner under its head and its last corner is a little tighter, so
`test/golden.json` is re-recorded for those 11 frames (no other example frame changed).

- `kits/isometric/cables.mjs` · `cableOf` calls `footprint-story/isometric` · `cableWay` for its line.
- Needs `footprint-story ^0.20.0`.

## 0.35.0 — the isometric kit's cable pieces come from the story library

What `kits/isometric` carried from StoryDeck now lives once in footprint-story 0.19.0, and StoryDeck imports the same
copy, so a deck and a film place a cable's label, draw a straight wire and ride a packet with one set of rules.
Frames and records are as on 0.34.0: `examples/iso-world` (60 frames, its kit notes and its compile record), 1,500
generated isometric worlds (each world's map record, notes, summary, regions, texts, packet parts and four frames)
and 24 generated films (16 frames each) were made before and after and compared byte for byte; and each piece is
held to 0.34.0's copy by footprint-story's property tests.

- `cables.mjs` · `labelAt`, `labelHalf`, `walk`, `inside`, `LABEL_PLACES`, `ISO_CABLE` → `footprint-story/isometric`
  (`labelPlace`, `labelHalf`, `walkWay`, `held`, `LABEL_PLACES`, `CABLE`); `exitOutline`, `curveWay` and
  `layStraight`'s rule → `exitOutline`, `curveWay`, `lanesOf`, `straightRun`, `bentWire`. Every refusal stays here,
  word for word.
- `build.mjs` · `roundOutline` → `footprint-story/isometric · roundOutline`.
- `ride.mjs` · `onStops`, `seenAt` → `footprint-story/motion · onStops`, `seenAt`.
- `draw.mjs` · `drawHead`'s corners → `footprint-story/isometric · arrowHead`, `headingOf` (the painting stays here).
- **Gone from `footprint-storyreel/kits/isometric`:** `ISO_CABLE`, `LABEL_PLACES` and `onStops` — import `CABLE` and
  `LABEL_PLACES` from `footprint-story/isometric`, `onStops` from `footprint-story/motion` (the same numbers; `CABLE`
  also names `gap`, `lane`, `laneInset`, `least` and `headShort`).
- **Two differences, StoryDeck's rule taken** (frames of the example and of the generated worlds and films above are
  unchanged):
  1. A cable's label is asked against every block whose outline's box reaches its plate. 0.34.0's copy asked only a
     block with a corner within 200 px of the label, so a large block covering the label with all its corners further
     off was passed over and the label stood under it. In a probe of 1,500 worlds with blocks up to 7 tiles a side, one
     label moved in 3 of them, from under a block to StoryDeck's place.
  2. The label search spends its looks as StoryDeck's does (the blocks and cables near a place, and a look an entry).
     0.34.0's charged every point of every other cable at every place tried, so a busy world — over about a hundred
     labelled cables — ran out of looks, and every later label fell to its cable's middle whatever stood there. They are
     now placed by the rule: on a lattice of 48 blocks with 160 labelled wires, 52 labels (wires 105 to 159) move; the
     case is pinned in `test/iso-world.test.mjs`.
- `footprint-story` 0.19.0 or later. `package-lock.json` still resolves 0.18.0: resolve it once 0.19.0 is published.

## 0.34.0 — a film draws a deck's map, every finding names its fix, and the shared rules come from the story library

- **`footprint-storyreel/kits/isometric`: StoryDeck's isometric maps in a film** (`isometricKit`, pass it in `kits`).
  Blocks and cylinders on a floor, floors with their names, groups, cables between blocks and ports, and packets riding
  the cables, written with StoryDeck's words as recipe keys (`blocks`, `floors`, `wires`: `name`, `kind`, `at`, `size`,
  `label`, `small`, `group`, `ports`, `arrow`, `packets`, `speed`, `ride`, `rest`, `trail`, `behind`). Every number is
  footprint-story's — `arrange` / `arrangeByGroup` when no block has an `at`, `routes` with ports, `gridFor`,
  `rounded`, `wordsToFit`, `floorLabelPlace`, `backToFront`, and `rideProfile` / `rideSeconds` / `withHold` /
  `showStops` / `hiddenRamps` on the film's clock — so a deck and a film draw one map the same way. A film adds
  `appear` (a piece comes in on a phrase) and a wire's `start`. Every block, floor and wire is a named region, so a
  focus or a camera move frames it by name; its labels reach the reading check; each packet is mounted on its cable
  for the geometry audit. A map that cannot be drawn as written is refused, naming the entry and the fix; what does
  not lie well (a wire behind a block, a hairpin at a port, a name too long for its top, a floor's name covered) is
  said in the world's `notes`, and `strict: true` refuses it. Straight wires follow StoryDeck's rule (6 px off each
  outline, lanes for two on one pair, a bend that curves, too close refused). A worked example, `examples/iso-world`, is
  pinned in `test/golden.json`, `test/behaviour.json` and `test/fixtures/unmarked.json` (the other films' pins are
  unchanged), and passes the film's verdicts, contrast among them.
- **A world may say what it found: `notes` and `summary`** (optional kit fields). The film carries every world's notes
  as `film.kitNotes` (`{level, path, message, kit}`, each path from the recipe's top), present only when some world
  keeps a notes list; the compile's record keeps a world's `summary` counts and its notes beside its entry
  (`world.story`, `stage.stages[i]`). A film whose kits offer neither is as it was.
- **StoryReel now needs footprint-story `^0.17.1`** (it was `^0.14.2`): the version with the ride numbers, hairpins,
  floor labels and groups the kit uses.
- **Every finding says where and what to change.** A review finding (and so every `check` line) now carries `where`, the
  recipe entry it is about as the author wrote it (`story.items[1]`, `stages[2].world.items[0]`, `pacing.holds`,
  `storyboard.scenes[1]`), and `fix`, one concrete change in that entry's own units: `move it 138 up, clear of "figure"
  (story.items[0]): set x, y to (300, 422)`, `key a beat on ["farm", "she stops by"]`, `add {"scene": …, "after": …,
  "seconds": 0.8} to pacing.holds`. The line says both: `… · at story.items[1] · fix: …`, still one line whatever the
  film's words. Read from the film's own regions and `pointAt` (`src/fix/`). The check's record keeps them as data:
  `storyreel log --run N --why fixes`. A check of your own may give `where` and `fix` too (words; anything else refuses).
- **Two new checks: words over a drawing, and a drawing off the frame** (`words-over-drawing`, `drawing-off-frame`).
  The whiteboard's regions and the paper's (its marks, its card) now say which boxes are drawings (`drawing: true`, and
  `holds: true` for one that frames words), and a world's own region is its `sheet`, so words laid on a drawing and a
  drawing a quarter or more off its sheet are found, named by their item, with the move (or the size) that fixes them.
  They run only on a film whose kit marks drawings; a film's other checks are unchanged.
- **Changed words.** The fix moved out of `what` for `text-density`, `silences`, `pure`, `contrast`, `claims`,
  `differs` and `example-lingers` (into `fix`); a `claims` finding says "shown in" / "said in" its scene. So the first
  `check` after upgrading counts those findings once as fixed and new. The same once-only change comes to a
  `words-overlap`, `under-captions` or `cut-off` finding whose quoted word is over 40 characters or holds `"`, `\` or
  `·` (a quoted word is now cut and escaped); two long words sharing their first 40 characters now share a key.
  `PURITY_FINDING` is the words alone
  (`PURITY_FIX` beside it); `contrastWhat` / `contrastFix`, `lingerWhat` / `lingerFix` are new beside the old texts. The
  layout gains `frameAt(t, [x, y])`. The whiteboard's code changed, so pieces a cache holds are drawn again once.
- **Bounded, and one line each.** `where` is cut to 80 characters, `fix` to 200, a film's word or label quoted in them
  to 40, and a finding's line to 300 with its `· at … · fix: …` kept (its words are cut first). A film's word is quoted
  with its quotes and the field mark escaped. A span is grouped by its kind and words, as before, and named by the entry
  most of its hits name. Region `holds` is a list of boxes (a drawing's rooms), not `true`. A review returns `notes`
  (the film's regions, when `regionsAt` throws), printed by `storyreel review` and `check`. The types say all of it
  (`Finding.where/fix`, `ReviewHit`, `Review.places`, `samples[].zoomed`, `Region.holds/sheet/drawing`).
- **StoryReel now needs footprint-story `^0.18.0`** (it was `^0.14.2`).
- **Breaking words across a width is footprint-story's** (`footprint-story/layout` · `wrapWords`, `narrowestWidth`).
  It was written separately in the title band's balanced lines (`layout.mjs`), the end card (`endcard.mjs`), the
  summary cards (`kits/paper/paper.mjs`), a caption's balancing (`captions.mjs`) and a storyboard film's whiteboard
  title (`storyboard/film.mjs` · `titleLines`, measured in characters). Each now calls the one rule, each line still
  measured whole as it is drawn. A whiteboard title would break differently only if it began with a space, and a
  storyboard's title is read trimmed, so none does. A caption's own breaking (each word's width summed, word indexes)
  and a chip's (a word too wide broken between graphemes) stay here: they are other rules.
- **Framing a named thing is footprint-story's** (`footprint-story/layout` · `frameZoom`), the rule StoryDeck's cameras
  frame by: the focus camera's keys (`attention.mjs`) and a push on a named thing (`notes.mjs`). The film computed
  the framing's share ÷ the larger of box ÷ frame; the kit computes the share × the smaller of frame ÷ box. That is
  the same rule with its operations in another order, so the answer can move in its last bit. What changes, on purpose
  and once:
  - a push's zoom, rounded to 3 places, is now the exact value rounded where the old order fell just under a tie.
    Among every whole-pixel box on the frame (1,808,768 pushes a film accepts) one size does this: a `close` push on
    a thing 384 px tall now zooms ×1.688 (the exact 1.6875) where it zoomed ×1.687. No push is newly refused or
    newly accepted.
  - the "needs ×N.N" figure in a push refusal can read one tenth higher at the same kind of tie (525 of 250,830
    refused whole-pixel boxes).
  - a focus key's zoom moves in its last bit, which showed in no drawn frame. A cached picture drawn with focus is
    drawn again once.
- **The rules a scene that differs is held to, and its default words, are footprint-story's** (`differsProblem`,
  `differsLines`, `timeProblem`, `differsEnglish`, `differsFactors`, `timeWords`, `analogyWords` and the bounds), the
  same ones StoryDeck uses. Reading a scene's `differs`, every sentence of a refusal, the labels as drawn and the
  verdict stay here, word for word; `review`'s exports are the same names.
- Apart from the push framing above, nothing a film draws, says, checks or records changes. Checked by building
  every example film and 204 outputs before and after: the four examples' frames (48 each, 800 px wide) and records;
  60 title bands with captions in every format, with and without a zone to keep clear; 40 storyboards whose scenes
  declare how they differ; 60 storyboard films from the conversation example, their titles rewritten (spaces before,
  after and doubled); 40 end cards. Every frame hash, record (its run ids and times aside) and refusal was compared.
  Then function by function against 0.33.0: `readDiffers`, `differsOf`, `saidPhrases`, `ownFigure` (40,000 generated
  inputs), `drawEndCard` and `captionFit` (10,000, every drawing call compared), and the focus camera (30,000
  generated films: every record the same, 2% of view values different in the last bit only).

## 0.33.0 — one reader of a run's record, with StoryDeck

- **`log --why` and the one-line rule are footprint-story's now** (`footprint-story/record` · `whyFromRecord`, and
  `oneLine` / `errorText` from its root door), the same code StoryDeck uses: it was moved there from here, so
  nothing a reply says changes. One more thing is said: a record holding a log under no step of its run says so first.
- **StoryReel now needs footprint-story `^0.14.2`** (it was `^0.13.0`), the range StoryDeck 0.21 asks for.
- The compile is split into stages (`src/film/`, one module each, listed in its README): each takes one state object
  and adds its own named results, and `src/film.mjs` runs them in order. The camera plan's stage functions moved to
  `src/camerawork/`, leaving its chart file as wiring. The sound stage is named among the modules that draw nothing
  (segments/drawing.mjs · NOT_DRAWING), as sound.mjs is. Nothing a film draws, says, checks or records changes;
  pieces cached by an earlier version are drawn again once, as after any change to the drawing code.

## 0.32.0 — a check can say why

- **`storyreel log --run <n> --why <value>`** (and the MCP tool `log` with `why`): where a value of a run came from,
  walked back from the run's own record — its value, the stage that wrote it, the decision that let that stage run and
  what each had read. `--why verdict` shows the rule that chose the verdict and the counts it read; `--why errors`
  the stages the count was added from. Nothing is run again, and a value no stage wrote is said so.
- **A check keeps its record.** Beside its run in the out folder (`.storyreel/runs/<run>.record.jsonl`): every commit
  as it was written, with the keys each stage had read (footprintjs's `fileSink` and `writeProvenance`), and which
  decision let each stage run. It is removed with its run. A run that kept none (a review, a render) says so.
- A check adds each count in a stage of its own (`count the errors`, `count the advice`) from what the stages before
  wrote, so a cause the answer shows is a read that happened. What a stage is given from outside the run's own state
  (the film, the check before) is in no record, and every answer ends by saying so.
- The record is read as a file anyone may have written: a plain file of at most 8 MB holding one run, its names made
  one line before the walk, a saved decision used only when it names an earlier step. A record that is not whole
  says so first. A pending record a killed check left is cleared by a later check, and a check closes its record's
  file when it ends.

## 0.31.0 — one call after an edit, and a reply's rows are the tool's own

- **`storyreel check` (and the MCP tool `check`): the one call after an edit.** It reads everything that can be read
  without rendering, once: every phrase the film is keyed to, the review's checks and verdicts, and what the edit
  redraws. One reply: the first line is the verdict (`clean`, `fix <n>`, or `broken`: the film does not compile, and
  why); then what to fix, worst first, each with where it is (the first 8, the rest counted by kind; `--full` for
  all); what was not run; and what changed since the check before (`2 fixed, 1 new · round 3`). An agent called
  `anchors`, `timeline`, `review` and `changes` in turn and compared the replies itself; those tools stay, for a
  closer look. A check is a footprintjs chart (`src/check/`), so `storyreel log` shows what it read and the rule its
  verdict matched. Its run keeps what the next check compares with (the verdict, the round, each problem's key).
  What an agent reads is measured (`test/agent-cost.baseline.json`): a check's reply for the farm film is 72 tokens,
  and the review skill's page grew by 103 tokens to say so (the baseline is updated for both, and for the main
  skill's page, which had grown by 53 tokens since the baseline was last written).
- **Words from a film's files can no longer start a line of a reply.** A scene's id, a phrase, drawn words, a file's
  name and a reason are written into replies a model reads as the tool's own words. A line break inside one started
  a line that read like the tool's ("verdicts: 5 passed"). Now every row those words are listed on is one line: the
  rows of `review`, `part`, `timeline`, `anchors`, `changes`, `narrate`, `still --beats`, `still --phone`, a rubric,
  `share`, a breakdown's and a remake's heading and hint, and what `studio` and `apply` say of a film that refuses. And every error a command ends with is one line, or the rows the tool wrote
  itself, whatever it quotes from the recipe. A line break, any other control character, a mark that turns the
  reading direction and a character that draws nothing (a tag character, a byte-order mark) are shown as their escape
  (`\n`, `\u{202e}`), never obeyed (`src/oneline.mjs`).
- **A scene id that is no name is refused** where the recipe is read, naming the fix: one with a line break or a
  control character in it, and one that is neither words nor a number.
- **StoryReel now needs footprint-story `^0.13.0`** (it was `^0.9.0`), the range StoryDeck 0.20 asks for, so an app
  that uses both installs one copy. Nothing StoryReel uses changes: every file outside the isometric door is byte for
  byte the same in 0.9.0 and 0.13.0. 0.10 to 0.13 add places worked out from links, routes along a floor and names
  fitted to a face; StoryReel does not use them yet.

## 0.30.0 — footprintjs 14, foottrace 2 and footprint-story 0.9

- **StoryReel now needs footprintjs 14 and foottrace 2.** The ranges are `"footprintjs": "^14.0.0"` and
  `"foottrace": "^2.1.0"`; footprintjs 14 asks for foottrace `^2.1.0` as a peer, so the two move together and an app keeps
  one copy of each. An app on footprintjs 11 or 12, or on foottrace 1, stays on StoryReel 0.29.1. StoryReel's own code
  needed no change: its tests pass on footprintjs 14.0.0 and foottrace 2.1.0.
- **StoryReel now needs footprint-story `^0.9.0`** (it was `^0.7.0`), the same range as StoryDeck 0.14. For a 0.x version
  two different ranges do not overlap, so an app that used both would install two copies of the package they share; it
  installs one. Nothing StoryReel uses changes: the voice, caption and move files it reads are byte for byte the same in
  0.7.0 and 0.9.0, and a voice you have already paid for is still found. 0.9.0 adds an order written once
  (`readTurns`), an isometric grid and a storyboard brief that says how many entries each list holds; StoryReel does not
  use the first two yet.

## 0.29.1 — one engine beside footprintjs 12

- **One engine in your app, on footprintjs 11.2 or 12.** StoryReel's `footprintjs` dependency is now `^11.2.0 || ^12.0.0`.
  With `^11.2.0` alone, an app on footprintjs 12 got a second, older engine installed under StoryReel. StoryReel's tests
  pass on footprintjs 12.0.0. Nothing else changes.

## 0.29.0 — a conversation to a checked storyboard, as a flowchart

- **A conversation to a checked storyboard, as a chart.** `storyFromConversation` from `footprint-storyreel/storyboard/story`
  reads a conversation (a file in the project, or messages), picks what matters window by window, chooses the shape in code,
  writes the board from the points and the messages they cite, checks it with the existing readers, and sends back one piece
  at a time, 3 rounds at the most. Each scene comes back `known`, `not-sure` or `ask`, and the asks are listed for you. The
  model is a port: `inProcess(fn)`, where `fn` answers a brief with JSON text. The run's record says why each choice was made,
  and holds no words of the conversation or of the model, and no message ids: counts, bytes, a hash, window offsets and
  message ordinals only. Refusals are fixed words, their own cause handed to you as `cause`. Not done yet: a disagreement
  between two windows is not found (the merge removes duplicates and marks disagreements within a window only), and a run
  picks from 200 windows at the most (a longer conversation is refused, naming the window that fits). No saving is
  claimed: no bench measures this yet.
- **footprintjs 11.2 and foottrace 1.14.** The range moves from `^9.27 || ^10` to `^11.2.0`, and foottrace to `^1.14.0`.

## 0.28.0 — create says what to fix, piece by piece

- **`storyreel create` says what to fix, piece by piece.** It still names every problem at once, now grouped by piece, each piece
  with what it says now and the messages it cites. With `--from`, change those pieces in the file and run `create` again, without
  rewriting the board. With `--story`, you still give the whole board again, because `create` takes no piece on its own. The
  refusal itself is longer than the old list, and stays short however big the board or the chat is. It needs `footprint-story`
  with `storyboardFixBriefs`. `node bench/storyboard-fix-bytes.mjs` measures what is said back, and says what it doesn't measure.
- **A problem a film finds names the place you wrote it.** `checked[0]`, not `checked-1`, and a brace names the field that holds
  it (`intro`, `closing`, `next[1]`), not the scene.

## 0.27.0 — narrate: one command for a film's voice

- **`storyreel narrate`: one command for a film's voice.** It says what each scene says and whether it is voiced, for nothing.
  With `--kit <folder>` it voices what is missing, and `--takes <folder>` uses your own recordings. `--only 1-2` picks a few
  scenes. Once every scene is voiced, it writes what a render reads, and the film is timed by the voice. A film stays silent
  until then. A folder holding a voice made another way is refused, so it is never overwritten.
- **`narrate` as an MCP tool.** It only reads, unless the server was started with a voice and the call says what to voice with
  `say`. A call can't name a kit, because a kit runs Python on your machine, and the voice reaches no other tool.
- **A film from a conversation says its numbers in words.** `create` writes them as number slots, so the captions keep "4355"
  and a voice says "four thousand three hundred fifty-five". Its silent timing follows the words said. `create` also writes
  `narrationDir` into a new config, and forgets the old timings when it runs again.

## 0.26.0 — a film from a conversation

- **A film from a conversation.** `storyreel shapes`, `storyreel brief` and `storyreel create` take a storyboard an agent wrote
  on a shape from `footprint-story/storyboard` and make a film's folder: every mistake named at once, numbers checked against
  the conversation, and the film's storyboard and recipe drawn as data. The review tools work from the new folder, and all
  three are MCP tools. A film draws `what-we-found` for now. See `examples/found`.
- **A summary with fewer than three cards stands in the middle**, and a card with no picture moves its words up. Films with
  three cards, or with pictures, draw as before. A card with no heading shows its number alone.
- **A scene told as an analogy says so.** `differs: {analogy: "people stand in for the services"}` shows "An analogy:
  people stand in for the services", or say it in the voice with `said`. It is a statement like `time` and `scale`: it
  needs a line or a phrase of its own, the verdict holds it to being read or heard, and a film in another language gives
  its own words. The same rule and words as StoryDeck's `data-differs-analogy`.

- **A review holds less memory.** It copied a whole frame of pixels for every moment it read, to measure each word's
  contrast. That memory sits outside what the garbage collector counts, so it piled up across reviews in one process, as in
  a studio session. It now reads only each word's own pixels (`wordArea`, `contrast.mjs`). The measurements are the same.
- **A scene that differs from the real thing says so.** A picture is believed, so a process run 30 times faster or a part
  drawn far larger than it is reads as how the thing is. A scene now declares it (`"differs": {"time": 30, "scale": "The
  dots are drawn far larger than real"}`), and the film says it: on screen by default, a label in the top right corner
  over that scene ("Time shown 30 times faster"; `shown` for the film's language, `false` for the voice alone), in the
  voice with `said`, the phrase of the narration that says it (a list gives one phrase per statement), or both. Each
  statement declared needs a line or a phrase of its own, a number in the time's line must be the one declared, a silent
  scene names no phrase, and a film in another language gives its own words. A time factor is 1.01 or more or 0.99 or
  less, up to a billion times either way. A new verdict reads the part it is given and fails where it does not reach the
  viewer: a label up too briefly to read, cut off, or under the title band or the app's UI, or a phrase the part does
  not hold whole. The verdict prints the words, so a reader can judge them. Only the time words, or a line whose only
  number is the declared time, need no source; any other number in a label is a claim. The verdict is asked only of a
  film that declares, and any other film's verdicts and frames stay as they were. Kept pieces redraw once, as after any
  change to the drawing code. It cannot see a speed-up nobody declared.
- **An example label stays in a crop through a teaser's rewind.** The rewind drew the frame it replays without the crop's
  window, so a label the frame sets against the window's corner landed off the picture.
- **Every feature now leaves its run for `storyreel log`, done or refused.** Until now only a review did. Now `apply`,
  `feedback`, a note and a Try in the studio save theirs in the project's out folder. A breakdown saves in its own
  folder, and its last line says how to read it (`storyreel log --folder <folder>`, no project needed). A remake saves
  beside the breakdown it read, or with `--starter` in the starter's out folder, where that film's own log finds it. A
  render's listing now reads the film's own stages and the song's records as well as the compile, and a failed render's
  `making-of.failed.json` says what it failed on. A run that failed keeps its record so far and says what it failed
  on, in the list and as its last entry; a refusal before anything ran leaves none. A feature whose run cannot be saved
  still gives its answer and says why beside it (`keepRun`, from `footprint-storyreel/tools`, never throws).
  **Changed:** a project keeps the newest 50 runs of each feature, not 100 in all, so many notes never push out a
  breakdown. A run holds at most 1 MB: a bigger record keeps its first entries and counts the others. `storyreel
  apply`'s refusal now ends "The recipe was not changed." instead of "Nothing was written.", because the run is written.
  A studio's `load()` may give `out`, where its runs are kept (none: not kept).
  A config whose `out` is not text is refused when it is read, naming the fix (it used to fail later, in whichever tool
  first read it).
- **`storyreel log`: one place to read how a result was made.** Records were kept in several places (a render's
  `making-of.json`, a review's record in memory, a breakdown's `record.json`), and nothing read them in one place. Now each
  `storyreel review` saves its run in the out folder (`out/.storyreel/runs/`), and `storyreel log` lists the runs newest
  first, the render's `making-of.json` among them. `--run 1` shows one run in at most 40 lines, each
  stage once with what it wrote and what it decided. Each decision shows the rule that matched and the values it read,
  so a pass that no rule chose still says what it stood on. `--only decisions | errors | steps` narrows the view, and
  `--check contrast` (or any verdict's name) prints everything that check measured, one item a line. The list shows the
  newest 10 (`--all` for every one). `--run` takes a run's number or its id, which never moves when another run is
  saved. The log needs only the out folder, so a config that no longer loads still leaves it readable. A review whose
  run cannot be saved still answers, and says why. Run files are read back only as plain files of their own, bounded,
  of the shape StoryReel writes. `log` is an MCP tool too. `saveRun`, `listRuns` and `logText` come from `footprint-storyreel/tools`, so your own features can save
  and read runs the same way. A saved run keeps the record's words and a verdict's measured values, never a value a
  stage carried.
- **The contrast verdict keeps its evidence word by word.** It keeps each faint word with its ratio and time (the
  first 50; `low` still counts them all, `faintNotListed` the rest), and the closest call: the word read nearest its own threshold, kept even when
  the verdict passes. `faintWords` returns that word as `closest`.
- **Notes on the film: leave one in the studio where it happens, an agent edits the line.** Saying what to change used to
  mean describing a moment in words, and an agent then looked at frames and read whole files to find it. Now, in
  `storyreel studio`, click a spot on the picture (or leave the playhead), type the note under it and press Enter: it
  lands as one line of `feedback.md` beside the recipe file, with its exact place read from the film itself — the film
  clock, the scene and the seconds into it, the recipe entry drawn at the spot and its line, the words said there — and
  your words. `storyreel feedback` (also an MCP tool) lists your open notes, short, each place's anchors quoted as JSON
  and your words on a line of their own, and says where an entry is now when the recipe moved it; `--done 1` ticks one
  (every other byte kept), `--all` and `--record` show more. Notes are yours by signature: the studio signs each with a
  key kept outside the project (`~/.storyreel/key`, or `STORYREEL_HOME`; `startStudio({home})`), so a `feedback.md`
  that came with someone's project never passes for your requests — its lines are counted, never listed. Writing and
  reading a note are footprintjs flowcharts with `decide()` rule tables (which entry, what is quoted, whose each line
  is, where each entry is now, which numbers to tick), so the record says why. The studio's first write, and the
  narrowest: `POST /api/note` only, from its own page only (`Sec-Fetch-Site: same-origin` — a request that does not say
  is refused here — and its own `Origin`), JSON of at most 16 KB holding only `{version, t, x?, y?, words}`, one at a
  time. The studio answers only at its own address, `http://127.0.0.1:<port>/<key>/` (a random key, printed when it
  starts): another user of a shared machine can reach the port but not read the film or post a note (403). A tick adds
  a signed done mark, trusted over the box for un-ticking only (a hand tick still counts as done, by design), and a
  repeated note id is one note; `--done` takes a note's
  id too (`--done note:1a2b3c4d`), and a note left on another recipe file in the folder says so. The studio and
  `storyreel feedback` change `feedback.md` only under its lock (a note is one appended write, a tick a rewrite with
  the file's mode kept), so neither loses the other's line. New in `files.mjs`: `readPlainFile` (never through a link
  or a junction, never from a FIFO, the descriptor checked against the name, a bounded read), `writeNewFile` (written
  whole, then linked into place: never over a file, never seen half-written), `appendToFile`, `rewriteFile` and
  `withFileLock`; `securePath` and `makeFolder` take the advice their refusals give (`fix`). The
  `storyreel-review` skill starts from the notes (three lines, +324 bytes), so the agent-cost baseline was updated
  deliberately (`node scripts/agent-cost.mjs --baseline`); its other numbers take up the growth main already had within
  the 10 % allowed.

- **A review verdict: words stand out.** Every word the review reads is measured on the frame's own pixels, as WCAG
  measures text: its ink against the ground just around it must stand at least 4.5:1 (3:1 for a large word, about
  18 pt). A word is judged by its best moment, so one written on or typed in is read once it is whole; a word fading in
  is not read yet, and one never seen (clipped away) is counted, not read. A faint word is a finding with its ratio and
  the fix. `contrast` in `REVIEW_CHECKS`; `wordContrast`, `luminance`, `contrastRatio`, `faintWords`, `CONTRAST` and
  `CONTRAST_VERDICT` on `footprint-storyreel/review`. A film with no words says so (`Words stand out · not run`), so the
  agent-cost baseline of `storyreel review` and `part` grows by that one line (76 B), deliberately. The other half of the accessibility check (no more than three
  flashes a second) stays in the backlog.

- **A review verdict: every moment draws the same.** Everything after the drawing (a piece re-rendered alone, a still, a
  part, the studio's frame) trusts that a frame is a pure function of time. StoryReel's own kits are tested for it; a
  film's own kits were not. `reviewPart` now draws eight of its samples again, last first, and fails when one gives
  another picture (a kit that keeps state between frames, or draws with `Math.random` or the clock); each such moment
  is a finding that names the fix. `purityOf` and `PURITY_VERDICT` are on `footprint-storyreel/review`; the check is
  `pure` in `REVIEW_CHECKS`.
- **The studio loads the project's own code again when it changes.** Editing a kit used to need a restart: Node keeps a
  module once it has loaded it, so a recipe that took a key a kit had just learnt was still refused ("unsupported key
  together") by the old code. `storyreel studio` now watches the config and every module and file it reaches inside its
  folder, and loads the code again when one changes (`studio/code.mjs`: the config imported under a version of its
  modules' bytes, handed on to each module it reaches by one resolve hook). StoryReel and the packages in `node_modules`
  stay the copy first loaded; an undone edit comes back to the modules loaded before; a file an import names before it
  is written is watched, and two changes at once load once more rather than racing. A module outside the folder, or one
  imported by a name chosen at run time, still needs a restart, and the studio names it when it starts; so does a
  CommonJS module. Needs Node 22.15 or later
  (`module.registerHooks`); on an older Node a code change is said, as before. `readInputs` and `loadInputs` take a
  second argument, `{url}`, the URL to import the config from.

- **Pick a move by eye: the studio's gallery, `storyreel studio` and `storyreel apply`.** Picking a transition or a word
  move no longer means reading names or editing JSON. The preview studio has a **gallery**: a card for every transition
  the film can enter with (the built-in ones and its kits') and every move a word of kinetic type can land with, each
  playing on a loop of frames drawn by the code that draws a film (a transition between the sample pictures, as the
  transitions sheet draws it; a move by the kinetic kit itself). A card says only what the data says of it: a
  transition's family and seconds, a move's feel and seconds. **Try** puts one on the scene at the playhead — the stage's
  `enter`, or the `move` of the kinetic world whose words the scene says (a world goes by its own `scene`, which need not
  be its stage's) — in a copy of the recipe compiled in memory, and plays the scene from a second before it (or from
  before its change, when that starts earlier); nothing is written, and a refusal shows its words. One Try compiles at a
  time (another meanwhile is told to wait), and the last few are kept, so a pick tried again plays at once. **Keep**
  copies the pick as one line (`scene-05 enter torn`, `scene-05 move pop`, with a box to copy from when the browser will
  not) and lists the lines kept. `storyreel apply "<line>" …` writes them into the project's recipe: every line checked
  first (its scene, the stage or kinetic world it sets, the name), then the recipe with them compiled once as the tools
  compile the film; any refusal, in its own words, and nothing is written. Only the values set change in the file: each
  replaced where it stands, a key not there put just after its entry's `scene` (or `kit`) in the layout around it — every
  other byte as written (short lists on one line, CRLF, tabs, one line, numbers as spelled). One line is printed per
  change; the checks run as a footprintjs flowchart, and `--record` prints its record (each line, the rule that took or
  refused it, and why) as JSON. `storyreel studio [--port n] [--recipe file]` opens the studio on the project here — the
  film its `storyreel.config.mjs` names, every other flag reaching its `film(flags)` as the review tools' do — compiling
  again when the recipe's file, the storyboard beside it or a file the config lists in `watch` changes. The studio still
  only reads: HEAD only for the page's own files and the voice (405 elsewhere), and what draws, checks or compiles on
  request (a frame, a card, a pick, a Try) answers its own page only — a request another site's page makes
  (`Sec-Fetch-Site`) is refused, as is a query with a parameter given twice or longer than 1024 characters.
  `startStudio`'s `load()` may return `compile(recipe)`, what Try plays, and the studio's `held()` says what it keeps in
  memory (cards drawn, picks tried), each bounded; new in `footprint-storyreel/tools`: `compileProject`,
  `projectRecipe`; in `footprint-storyreel/kits/kinetic`: `WORD_MOVES` and `readWordMove`, the one rule for the moves a
  whole word makes (its refusal named `drop-in` and `scale-in`, which it refuses; it now names the moves that are) — a
  line's word move is checked by it and refused in its words; in `footprint-storyreel/sheet`: `transitionSample`, the
  one draw of a sample transition at a moment that the sheet and the gallery share. The voice is not played by
  `storyreel studio` (its paced narration is a render's), but its words are the paced voice's, and Try compiles on the
  same timings.

## 0.25.0 — a film's pace, kinetic type, music first, and make one like it

- **A starter film from the plan: `remakeStarter` (`footprint-storyreel/breakdown`, `storyreel remake --starter`).** An
  approved remake plan made into a film that renders as it is — an animatic in the reference's own rhythm — for a
  person to fill in. Each scene is a silent scene as long as the reference's, with a kinetic world of cards on it: a
  card a shot for kinetic type (`WORD 1` …), each landing when the reference cuts to its shot; `TITLE` for a title; the
  ground alone for plain ground; grey cards naming the picture for a montage, a still, a camera move or a moving picture
  (a film here cannot show a picture file yet). Every cut shows (a scene's first ground is never the one before it); the
  stages come in as the plan says and the recipe keeps its pace; under music first the song times it (the plan's bars,
  the cards on the beats). `give` says what is still to give and where it goes; `notes` what the starter does not make.
  `--starter <folder>` writes the project — storyboard, recipe, plan, `storyreel.config.mjs` (every review tool reads
  it), `render.mjs`, a README with the plan — and never replaces a file already there. A run of more shots than a
  kinetic world takes (40) is scenes of their own, cut as the reference cuts. Checked end to end: a film made with
  FFmpeg, broken down, planned, made into a starter, rendered and broken down again — every cut of the reference is a
  cut of the starter, within 0.05 s.
  The plan's scenes now carry when each shot starts (`starts`), and a montage under music first gets a beat a picture,
  as a kinetic scene gets a beat a word. **A kinetic world may have no words** (`"words": []`): the ground alone, a beat
  of plain colour; it refused an empty list before.

- **Make one like it: `remakePlan` (`footprint-storyreel/breakdown`, `storyreel remake`).** A breakdown's spec read as a
  draft plan for a film made like the reference, for a person to approve before anything is made. Its shots are grouped
  into scenes (a run of quick shots joined by hard cuts is one: kinetic type when half or more are lettered, a word a
  shot, else a montage; any other shot plain ground, a title, a still, a camera move or a moving picture), and each
  choice says why from the breakdown's numbers: the pace (`promo` or `lesson`), each scene's entrance as a stage's
  `enter` names it (a dissolve quicker than any transition is a cut), and whether the song times the film (music first,
  with each scene's bars for `beatTimings` and a kinetic scene's beats between words; an unsure tempo is settled first,
  unread beats read first). What a breakdown cannot know — the words, the pictures, the song — is listed as still to
  give. `remakePlanText` says it in words; `storyreel remake <folder | breakdown.json> [--quick s] [--json]` prints it.
  Every choice is a `decide()` decision in the plan's record, and the thresholds are `REMAKE`. The breakdown's own
  decision helpers moved into one module (`decisions.mjs`) the plan shares; the breakdown is unchanged. `MUSIC` names
  music first's limits (`mostBars` 64, `mostEvery` 8), which `beatTimings` and the plan read.

- **Music first: `beatTimings` (`footprint-storyreel/music`).** A film the song carries — kinetic type, a montage,
  captions over a track — timed from the song's beat map: each scene whole bars from the first downbeat at or after
  `from`, its words one per beat (`every` beats apart), its beats carried on the clock (`clock.beats(scene)`, new), and
  `start` returned for renderFilm's music. A kinetic stage's `"on": "beats"` (with `every`) lands its words on its
  scene's beats. Measured end to end on a click track mapped by `beatMap`: every word within half a millisecond of a
  beat. Refusals name the fix: an unsure map, no bar after `from`, too few bars, more words than beats, a stage on
  beats in a scene with none. Only what is heard counts (`musicAt`, as `fitToMusic` reads it): the film starts on the
  first downbeat the song plays, no word lands in a silent intro or a quiet break. Pacing beat timings refuses (a tail
  would take the film off the beat); a silent scene's directions are never captioned; a mark is no word; boundaries are
  rounded from the song's own times, so a hundred scenes later a scene still starts on its bar. `fitToMusic` (a voiced
  film's cuts snapped to beats) is unchanged.

- **Kinetic type: `footprint-storyreel/kits/kinetic`.** A world kit (the story, or a world stage) for a launch film's
  grammar: words that slam in as the voice says them. Each listed word lands on the next matching said word of its
  scene (any case, punctuation aside, a vowel sign part of its word — Tamil, Telugu, Hindi), enters with an entrance a
  whole word makes from the shared move table (`slam` by default — the same moves StoryDeck plays; a wipe or iris acts
  on the word's own box), and holds until the next: one word at a time, as big as it fits (`slam`), or building up line
  under line (`stack`, sized from all its words so no line jumps). `flip` swaps ground and ink at every word, `colors`
  names them, `sound` plays one as each lands, `size` caps a word (480 px). Refused, each naming the fix: a word the
  voice does not say without `{text, at}`, a phrase in one entry, a mark with no letter, a silent scene, a malformed
  at, a word outside its scene, words out of order, two words at once in slam, a move that splits a word or counts.
  Its words reach the reading check from when they can be read (0.2 s after landing); `words` lists the landings.

- **A film's pace: `"pace": "promo"`.** The slideshow check held every film to a lesson's pace (a still stretch is dead
  past 3 s; a film fails when more than half its shots' time is dead, or 85 % is still). A recipe may now name its pace
  — `lesson` (the default), `promo` (footprint-story/motion's `PACES`: nothing still past 0.6 s, at most 40 % still, its
  last shot spare, Scenario's numbers for a fast launch film), or its own `{hold, most, still, spare}` — and the check,
  its findings and its verdict use it (`the shots hold still for more than 0.6 s at a time: too slow for its pace`). A
  film that names none is checked, worded and recorded exactly as before. `slideshowVerdict(pace)` and `pacedRule(film)`
  are exported from `footprint-storyreel/slideshow`; `shotMotion`/`slideshowOf` take `spare`. `REVIEW_CHECKS.slideshow.verdict`
  is now a function of the film (a check's verdict may be one: reviewPart reads it for the film), so code that read
  its `.rules` calls `slideshowVerdict()` instead. Naming a pace — even `"lesson"` — changes the recipe, so a film's
  segments are drawn again once, though the pace draws nothing.
- **A flash of a few frames is one flash.** `breakdown` called a moment a flash only when it was one frame unlike its
  neighbours; a flash of two to six frames (a white frame held, a glitch) read as two cuts with a sliver of a shot
  between. A flash is now any moment of at most `maxFlash` (0.1 s, a new threshold) after which the picture comes back
  as it was: decided from either side, listed once with its length in `frames`, splitting no shot. A longer insert is a
  shot of its own, as before, and a one-frame flash is read exactly as before. A flash longer than one frame must
  start and end with a jump (a picture that drifts away and is cut back from is a cut), its 0.1 s is time whatever
  the frame rate, and every frame of it breaks, so no gradual change is read inside one. The flash rule's words in a
  breakdown's record now say "a moment unlike the frames on both sides". On Scenario's launch film the cuts go
  from 98 to 88 and 10 flashes are named. The README now says what a cut counts: a **picture jump** — a kinetic-type
  film that slams a new word in every few frames jumps far more often than its editor counts shots (its makers count
  about 44), so `cutsPerMinute` is how often the picture jumps. (The earlier reading of that gap, as flashes taken for
  cuts, was wrong: measured, flashes explain 10 of the 54.)

## 0.24.0 — motion and narration come from footprint-story

- **footprint-narration is now footprint-story, and the motion words live there.** StoryReel's narration code comes
  from `footprint-story` 0.3.0, the same package under its new name — what StoryReel and StoryDeck share. Its new
  `/motion` door now holds the one copy of the ease table, the springs, the moves, the settings reader and the
  transitions as data (family, length, ease, sound, settings), so a deck can move the way a film does. StoryReel keeps
  what draws: every transition's painter, `applyMove`, the paper transitions, and the cartoon's habits (`heldTime`,
  `follow`, `turnaround`). `footprint-storyreel/ease`, `/moves` and `/motion` export what they did. The slideshow
  check's hold (3 s), dead share (a half) and still share (0.85) are now read from footprint-story's `lesson` pace — the
  same numbers. Two refusal texts gain words: a kit transition's setting of the wrong kind now also says a point's
  default may be `'centre'` (the frame's middle; `iris` and `zoom` use it — `TRANSITIONS.iris.params.at.default` is now
  `'centre'`, and the types say so). When a recipe's entrance or a kit transition has two faults or more, which one is
  named first may differ (a recipe entrance's settings are now checked before its sound); one fault is named as
  before. A one-off comparison of 40,000 generated entrances and 40,000 generated kit transitions against 0.23.0 found
  no other difference.
- **Cached segments redraw once.** The packages a segment's drawing depends on are part of its cache key, and that list
  now names `footprint-story`, so every cached segment is drawn again once after the upgrade, as after 0.11.

## 0.23.0 — the automatic director, the stage (places, props and actions as data), scene questions and claim evidence, platform safe zones and doctor

- **The five scene questions** (`footprint-storyreel/progression`). Besides `intent` and `continuity`, a shot (the
  story, or a stage) may answer `exists` (what exists now), `changed` (what changed), `why` (why it changed), `opens`
  (what became possible) and `remains` (what constraint remains), one short sentence each, checked like an intent
  (at most 140 characters, one sentence, refusals naming the fix). `film.shots` carries them, the compile record keeps
  them beside each shot, and the making-of record's `progression` lists every shot's answers. So the next reader (a
  person, or the next AI) reads the story as data instead of working it out again from the pictures. The film reads
  them in film order and lists what does not progress (`film.progression`): a scene after the first that changes
  nothing, a `changed` the next scene's `exists` does not carry, an `opens` no later `changed` picks up, a `remains` no
  later `changed` answers (the last scene's too). Each finding names its fix. It is reported by default;
  `"progression": "refuse"` refuses, and refuses a film whose shots answer nothing. The check compares words, never
  meaning: a word keeps its marks (Devanagari, Tamil, Telugu vowel signs) and is read in NFC, and the README says what
  it can and cannot tell. A film without answers is as it was: the same frames, keys and records.
- **Evidence classes for claims** (`footprint-storyreel/claims`). A fact may say how it is known: `evidence`
  `"verified"` (a source), `"reported"` (a named person said it: `by`), `"derived"` (grouped from verified facts:
  `from`, their ids), `"extrapolated"` (carried past what is known) or `"open"` (unresolved), with `checked` (how it was
  checked, or what is still unresolved) and an `id`. A claim in words with no number is a fact with `says`: found
  where the film says it (its captions, timed by the words) or shows it (`film.claims.statements`), matched whole
  words only (a vowel sign is part of its word) in NFC. Once one fact is classed, every fact is; each class asks for
  what it needs; a derived claim rests on verified facts, directly or through derived ones; no `from` chain, derived or
  extrapolated, leads back to itself. Each refusal names the fix. Claims carry their fact's class. A number made from
  facts counts as sourced only when its `from` leads back to sources, never through an open fact. The making-of's
  `claims.evidence` lists every claim the film says or shows, with its class, how it was checked and any open fact it
  rests on. **A release refuses an open claim** it says or shows (its fact open, or made from an open fact), unless
  the recipe allows that open fact by id with a reason (`"evidence": {"allowOpen": {"<id>": "why"}}`). It reads only
  what the render shows, its part or its edit's cuts, once the render is planned and before a frame is drawn.
  `makeRelease` is a release; `makeFilm` takes `release: true`. The record says `"release": true` only when the facts
  are classed (the check had something to read). Unclassed facts are read exactly as before.
- **A scored self-review: a rubric** (`footprint-storyreel/rubric`). A rubric is data: a name, a scale (`[1, 10]` by
  default), points (`{id, label, ask?, look?}`), and `least` (the least score every point, or some, needs before
  approval). No rubric is built in. `storyreel review --rubric` runs the review, then lays out each point in one
  stable layout: its stills (a picture each, `stills/rubric-<id>.png`) and its evidence, chosen by its `look`
  (`opening`, `words`, `faces`, `shots`, `sound`, `settled`) from what the film and the review already know. The
  library scores nothing and calls no model. `--scores id=8,… --by "<who>"` records the scores in the full render's
  `making-of.json`; a render writes its recipe's rubric there unscored. Scores are refused for a rubric that differs
  from the render's (its name, scale, points or least scores), a render of a part, or a record of another film than the
  one laid out (render again, then score). `approveFilm` refuses a record whose recipe asks for least scores while they
  are missing or one falls short, naming the point. `--rubric rubric.json` reads a rubric file in the project.
- Types for all three (`types/sub/progression.d.ts`, `types/sub/rubric.d.ts`, `types/sub/claims.d.ts`, the recipe,
  the film and `makeFilm`'s `release`); README sections with an example each.
- **The stage: places, props and actions as data** (`footprint-storyreel/stage`). A scene is a place, a cast, props
  and actions from a small fixed vocabulary: `walkTo`, `enter`/`exit`, `pickUp`, `give`, `putInto`, `takeOutOf`,
  `count`, `fade`, `point`, `open`/`close`, `lookAt` and `countOnFingers`. The library owns the timing and motion of
  every action as pure functions of time.
  - Things travel on arcs by a strategy (`TRAVELS`: `hop`, `toss`, `lift`, `drop`, `slide`), wind back before they go
    and squash as they land. Arms, hands and doors share one swing (`swing.mjs`, now also `fingersAt`'s): wind back,
    swing past the end, settle. An arm that starts while the last is still coming down carries on from where it is,
    and turns to its new target over the time a look takes, so nothing jumps between frames. Walks are `walk`'s,
    fingers are `fingersAt`'s, and props pop in and out with `moves`. A prop that goes may come back.
  - The actions run as events in time order: each action on its beat, each beat of a count or a count on fingers on
    its own. Each event is checked against the story as it stands at that moment, and impossible ones refuse when the
    film compiles, naming the action and the fix (a thing not held, an 11th thing into 10 slots, a shut lid, out of
    reach, off stage, busy). After every event a continuity ledger says who holds what and how many are where.
  - The stage names every person and prop for the camera.
  - The drawings come from three adapters (`stageDrawings({name, places, people, props, badge?})`, a kit a film
    takes). An unknown place, person or prop refuses, listing what the drawings have. An id named `__proto__`,
    `constructor` or `prototype` refuses, and every record keyed by a recipe's names is built from Maps, so no name
    reaches `Object.prototype`. `compileStage` plays a stage without a film; `demoDrawings` are tiny drawings of plain
    shapes.
  - Measured on a real series: a shop and a walk home are 28 lines of stage data (`test/stage-measure.test.mjs`). The
    same two places took 343 lines of world code in that series' own repository, counted by hand there and not checked
    here. Design: `docs/design/2026-10-stage.md`. Types in `types/sub/stage.d.ts`; the README has a section with a
    worked example.
- **The kit context names its world's recipe entry.** A story kit with `context: true` also gets `where` (`the story`,
  or `stage <scene>`), so its own refusals can say which world they are about.
- **A world can state its own continuity.** A story-kit world may return `continuity: {start, end}`, the facts it
  starts and ends with, and `ledger`, its record beat by beat. The film joins those facts with the shot's declared
  continuity, and a fact both state must agree, or the recipe refuses (`shots.mjs · joinContinuity`). It then carries
  them across shots like declared facts. The ledger is kept in `film.shots[i].ledger` and in the making-of record. A
  world that returns neither, which is every world before this one, leaves the film exactly as it was.
- **The automatic director: `"director": "on"`** (`footprint-storyreel/director`). Placing every close-up and every
  face by hand made recipes long. The director reads the script — the narration's sentences, who says each (the
  voice's word speakers, `{@who}` lines, a scene's `speaker`), how each ends, the moments written in it — the recipe's
  pauses and guesses, and what each picture names (`regionsAt`), and proposes direction as the keys a person would
  write: framing keys `{at, on, size?}` and mood keys `{who: [{at, mood}]}`. Listeners get no keys: `reactionAt`
  reacts for them.
- **Restrained by default.** A new picture keeps its establishing wide shot through its first sentence; a new scene in
  the same picture opens wide. A speaker's face is framed close (`<who>.face`) only for the first question or
  exclamation of a turn that follows someone else, at most one a turn and two a scene (`"closeUps": {"perScene": 2,
  "perTurn": 1}`, `null` for no limit); a run of exclamations keeps the shot that is up; a rule's key moment
  (`"key": true`) is framed whatever the budget says. When the other speaker answers within `exchange` seconds (4),
  the two are framed together (`on: [a, b]`, medium) and held while they go back and forth. A narrated sentence that
  names a thing frames it (again once the camera has looked elsewhere); one that names a person frames them medium
  (not when a thing is named too, nor on an attribution). Back to medium after a close-up, wide after a thing; one move
  at a time (`gap` 2 s). Everything held back is recorded with why.
- **Aliases, as the film's data.** A rule table's `aliases` map a word the narration says to the region name the
  picture gives it, or `{on, size}` (`{"sacks": "row", "clay": {"on": "tablet", "size": "close"}}`); the recipe's win
  over the application's. None are built in.
- **The film's focus frames several names**: a focus key's `on` may be a list (`["mia", "sam"]`), the box round all
  of them (a list of one is its name; `"wide"` in a list refuses), and a Short's `follow: "focus"` crop follows the box
  round them all. A kit says its own camera does with `direction.groups: true`.
- **Its rules are data, and the library's are neutral.** The built-in table reads only end marks, so it works in any
  language: a question or an exclamation frames the speaker close, a pause and guess is `thinking`. Rules with words
  are the film's own: the recipe's `director.rules`, then the application's tables by language
  (`compileFilm({…, strategies: {director: {en: table}}})`), read before the neutral ones; the first match wins, and a
  rule with `shot`/`mood` null takes its lines out. A pattern is the line as said with `…` for any words (`"Oh…!"`,
  `"Why…?"`, `"Yes!"`). `readRules`, `matchLine`, `NEUTRAL_RULES`.
- **Where the keys land, picture by picture, one camera.** A story kit says what it takes: `story.direction` —
  `{camera, acting, moods, rest, groups}`, or a function of the world's spec — and each of its worlds gets the
  director's keys in those spec keys (each directed world is built once first to read what it names; its beats are not
  logged twice). Every other picture is framed by the film's `focus` (`"strategy": "camera"`), which goes back to wide
  for each new picture, arriving as it comes (a key no gap leaves out). `"camera": "auto"` (that), `"worlds"` (only the
  worlds; the rest recorded as not framed, with why), `"focus"`, `"off"`. One check for both (`cameraTaken`): a world
  spec with its own camera key keeps it (`[]` keeps it still); push notes and the recipe's camera moves take the camera
  from the director; the recipe's focus takes it from the focus (and from the worlds when it moves the camera); a world
  whose own camera moves takes nothing from the focus; acting is kept person by person. A key lands only where the
  picture names what it frames at that moment (a thing first drawn on its own sentence is framed on its words, no lead).
- **Recorded.** `film.director` and the making-of record's `director`: the rules read, each picture and how it was
  framed (`pictures`), what landed where (in recipe shape), every proposal with its rule, sentence and time, and why
  one did not land or was left out. A directed key's beat names its own entry (`story.camera[1].at`); `film.recipe`
  (what the segment cache keys on) holds the keys where they landed, and an explicit `segmentedVideo({recipe})` is keyed
  with them placed too; `film.inputs.director` hashes what was placed, so an approval covers it.
- **Off is the film as before.** `"director": "off"`, or no director, reads nothing and changes nothing: the same
  frames, beats, regions and inputs (only the recipe's own hash, since its text says "off").
- `direct({storyboard, timings?, guesses?, names?, …})`: the same proposals outside a film, nothing compiled. Types in
  `types/sub/director.d.ts`; `Recipe.director`, `Kit.story.direction`, `Film.director`, `FilmInputs.director` and
  `strategies.director` in the main types.

- **Where each app draws over the video, as data.** A release target's adapter may say where its platform's app draws
  its own UI over the video — `ui: {zones: [{name, box: [x, y, width, height], basis}], ads?, covered?}`, in fractions of
  the frame — and YouTube Shorts, TikTok and Instagram Reels now do: the top bar, the edges, the column of buttons on
  the right and the strip of name and caption at the foot. Each zone says where its numbers come from: **measured** (read
  off the platform's own published figure — Google's vertical-ads safe zone, TikTok's In-Feed template, Meta's Reels ads
  guide — where an organic post has the same UI: the top bars, TikTok's column) or **estimated** (the organic foot strip,
  the side edges — margins or unlabelled bands in those figures, not UI they say is drawn — and YouTube's and
  Instagram's button columns).
  `facts.ui` cites the sources, checked 2026-10-27. Each adapter's `ui.ads` is the platform's published ad safe zone.
- **The title band and the captions are laid out clear of it** (`layout.ui`, `footprint-storyreel/zones`): a block under
  a bar or strip (a zone across its whole width) moves out of it; a caption under a column is narrowed about its centre,
  wrapped balanced, only while it keeps to two lines (or the lines it had) inside its band — a column never moves it up or
  down, and one it cannot narrow so (a word wider than the clear stretch) is drawn as it was and reported. A line already
  clear is drawn exactly as before, byte for byte (pinned against 0.22.0's drawing code).
- **A check reports what is still under the UI** — each caption chunk, the title band, each named face (`ui.faces`: regions
  the kits name) — with when, where and the fix: renderFilm's `ui`, the release's `covered`, `making-of.json`'s `ui`.
  `covered: 'refuse'` refuses before a frame is drawn — in a release, before any target renders or any folder is made
  (the film compiled once to ask), except for a voiced film or one with a song, which cannot be timed before its render:
  there it refuses before that target's own frames. A target may give its own zones, `ui: {zones: 'ads'}` (the
  published ad safe zone), `faces`, `covered`, or `ui: false` (none).
- **`storyreel still --phone <target>`**: each moment at phone size (390 px across) as that platform shows it, the app's
  UI as grey shapes on top, anything still under it outlined in red and listed (`--title`, `--width`; `src/phone.mjs`).
- **Loudness per platform.** An adapter may name its loudness goal (`loudness: {I, TP}`); Shorts, TikTok and Reels name
  −14 LUFS integrated, −1 dBTP true peak, and a release normalises each of them to it (`targetLoudness`: a target's own
  `render.loudness` first, then the film's `render.loudness`, then the platform's goal). No platform publishes its target:
  −14 LUFS is the level they are widely measured to turn louder videos down to (an estimate), −1 dBTP the AES TD1008
  ceiling for lossy streams (`facts.loudness`). A release's result says what each target was set to (`loudness`).
- **`storyreel doctor`** (`footprint-storyreel/doctor`): asks the local FFmpeg's own lists (encoders, filters, muxers,
  demuxers) and ffprobe for every piece a film needs, and looks up the themes' fonts where pictures are drawn; each is
  available, missing or unknown — a list that cannot be read is never taken as available; FFmpeg 4.4 to 9 read alike
  (before 8.1 `-filters` prints no dashed line under its legend). `--json` for agents; exit 1
  when something a render needs is missing. **A release runs it first**, asking only for what its renders need, so a
  missing piece (or no FFmpeg at all) refuses in seconds, naming the fix.
- **What changes in the outputs.** Without the new keys every output is as it was: YouTube, X and LinkedIn releases and
  a layout with no `ui` render the same bytes (the same loudness, bands and post.json). For the three vertical targets:
  - **YouTube Shorts, TikTok and Instagram Reels are normalised to −14 LUFS / −1 dBTP instead of −16 LUFS / −1.5 dBTP**
    (louder by about 2 LU; set `render: {loudness: {I: -16, TP: -1.5}}` on the target, or on the film, to keep the old level).
  - **Captions under a column:** on **TikTok** (its measured button column, x 780 on, from y 840 down) a caption whose line
    would pass x 780 is narrowed to x 300–780 (often two lines); on **YouTube Shorts** one passing x 888 is narrowed to
    x 192–888. Reels' estimated column (x 960 on) never reaches the default captions. A long title may narrow off
    TikTok's edges (x 120 and 960).
  - Their post.json's `facts` gain `ui` and `loudness`, and the making-of record gains `ui`.
  - The drawing fingerprint changes once (layout.mjs and captions.mjs changed, and zones.mjs joins the painter's code),
    and a target's layout now carries its zones, so each cached segment is drawn once more after the upgrade.
- Types: `types/sub/zones.d.ts`, `types/sub/doctor.d.ts`; `Layout.ui`, `ReleaseAdapter.ui`/`loudness`, `TargetRender.loudness`,
  `ReleaseTarget.ui`, `Released.loudness`/`covered`/`doctor`; renderFilm's result `ui`.

## 0.22.0 — counting on fingers, listeners who react, and Shorts cut from the film

- **Counting on fingers: `fingersAt(keys, t, options?)`** (`footprint-storyreel/acting`). A child taking away holds
  up ten fingers and folds one a word; a child counting back raises one a step. Keys are data —
  `[{at, up: 10}, {at, fold: 1}, {at, raise: 1}, …]` — and the answer is numbers a kit draws: `up` (how many are up
  now, to draw as a number), `from`, and each finger's extension on both hands (`FINGER_NAMES` order). Each finger
  winds back a little before its word, moves quickly, overshoots and settles (`FINGERS`); a key that moves several
  staggers them. The fingers up are always the first in the counting order, so a fold takes down the finger raised
  last; the order is data (`COUNTING_ORDERS`: `thumb-first`, the default with the left hand first, as most Western
  adults report in the published finger-counting surveys; `index-first`; `little-first`; or the five fingers listed, the second hand counting in the same order;
  `first: 'left' | 'right'`). One change at a time, like `moodAt`. Refuses folding more than are up, raising past
  ten, counts outside 0..10, a key with no verb or two, keys out of order, keys closer than a finger takes to move,
  and a finger moved again before it settles — each naming the key and the fix.
- **Listener reactions: `reactionAt(clock, t, who, options?)`** (`footprint-storyreel/acting`). While another
  character speaks, a listener nods softly a moment after each sentence ends (never during its words, never over
  another nod, not at every sentence), leans in on a question and holds it for the answer, and brightens on an
  exclamation — all read from the clock's turns and its words' own punctuation, never placed by hand. Returns
  `{nod, lean, brighten, look, cause}`: `look` is `clock.gaze(t, who)`, and `cause` names the sentence behind each
  reaction. A seed (by default from the listener's name) and each sentence's own words set its delay and size, so
  two listeners rarely react in step and an edit elsewhere in the film leaves every other sentence's reaction as it
  was (the segment cache stays local). Nothing reacts while the listener speaks: a reaction under way lets go over
  the 0.15 s before their turn. Nobody reacts to the narrator. The timing is `REACTING`; numbers given as text or
  null refuse.
- Types for both (`types/sub/acting.d.ts`); the README's Acting section gains a worked example of each.
- **A Short cut from the film, as data: cuts, joins, an end card.** A release target takes `cuts: [{from, to,
  follow?, join?}]` — stretches of the film joined in order into ONE render (one picture, one sound mixed and measured
  once, caption files and chapters on the Short's clock) — and `end: {lines, seconds}`, a card after them drawn in the
  film's theme. `from`/`to` are a beat or `{scene}` (seconds the fallback). A cut keeps to its cut points on the frame
  grid: where rounding would take in the next word (or the one before), it ends (or starts) a frame short, and a cut
  point where the words touch (no silence) is reported (`snapped.noSilence`). Each join has an editor's three settings (`join: {cut,
  overlap, pop}`): the cut point (`'silence'`, the default, moves one inside a spoken word to the silence beside it;
  `'exact'`), a cross-fade of picture and sound in frames (0), and 1–3 frames of the theme's paper over a hard cut (0).
  A caption never outlives its cut: a frame shows only words said inside its own cut, reset on the join's first frame
  (pinned frame by frame, and on the decoded video). `renderFilm({…, edit})` and the new `footprint-storyreel/edit`
  (`placeEdit`, `editFrame`, `snapToSilence`, `captionInCut`, `drawEndCard`) are the same without a release.
- **A tall picture that fills and follows.** `layout.fill: true` (vertical; a target's `fill`) makes the film 1080×1165,
  from under the title band to below the captions (they sit over its foot), instead of a fixed 1080×810. Crop keys gain
  `y`, `cut: true` (a jump) and seconds for `at` (the fallback: a beat or a scene first, Law 2); in a filled picture,
  and wherever the crop follows, a move never runs across a scene cut (one a cut would fall inside jumps there at the
  cut). `crop:
  'focus'` (or a cut's `follow: 'focus'`, or a key `{at, follow: 'focus'}`) follows the film: the speaker's region
  while someone speaks, else what the focus names (follow.mjs · FOLLOW, a strategy by name). When a crop follows or
  fills, a key is moved the least it must so its edge never cuts a kept thing (every speaker, or `keep: [names]`) — a
  key someone wrote at most 15% of the window (`follow.mjs · NUDGE`); one it cannot help is reported (`clipped` on the release's result; `framing` in the making-of record).
- **An edit's poster** is framed at its own moment (cut 0's follow mode, or its keys read there), kept off every
  speaker's edge, and reported with the cuts' framing. **A caption file's cue** ends where the next join lands, as the
  burned captions do in an overlap. **Refused before anything renders:** a release's `check` beside an edit, `keep` on a
  format with no crop; `segmentedVideo` refuses an edit (its pieces are keyed on the film clock: `wholeVideo()`). A
  cut's follow that a layout refuses is named as `cuts[i].follow`. An edit's painters are made as each cut is first
  drawn and share one canvas for the motion blur.
- **A target's own render settings.** `render: {posterFrame, quality}` on a target goes over the film's: `posterFrame:
  false` starts that target on the film's own frame. An edit's joins never show the poster (it replaces frame 0 only).
- Without the new keys every output is as it was: the same frames and crop keys, and the same material in every
  segment's key (pinned by the golden frames and by a test that compares the crop window with 0.21.0's at every tenth
  of a second). The drawing fingerprint every key holds changes once — the painter's own code changed (a caption
  given to the bands, a painter that leaves them off, the filled box) — so each cached segment is drawn once more after
  the upgrade, to the same pixels. An edit's drawing (its joins, the end card) is kept out of that fingerprint
  (editpaint.mjs, handed to the frame loop), so changing it later redraws no piece.
- A refusal changed its words: a crop key's unknown key now lists the new ones (`{at, x, y?, width?, cut?}, or {at,
  follow, width?}`).

## 0.21.0 — one script (moments and speakers in the narration), and stills at the beats

- **One script: moments and speakers written in the narration.** A beat keyed to a phrase breaks when its line is
  reworded (the phrase is no longer said, or is said twice), and a line changed meant editing it twice: in the
  storyboard, and in the voice step's own list of who says what. Now the narration carries marks that are never spoken
  and never shown: `{name}` is a MOMENT — when the scene's next spoken word starts (with none after it, when its last
  word ends) — and `{@who}` is the SPEAKER of the quoted line right after it (`{@mom}"What are you two up to?"`).
  `"Ten ones {dots} make a ten {hop}."` is said, voiced and captioned as "Ten ones make a ten."; a beat names a moment
  as it names a phrase (`["today", "{dots}"]`, `["today", "{hop}", 0.2]`, `{scene, phrase: "{dots}", plus}`), a pacing
  hold puts its silence in the pause at the mark (`{scene, after: "{dots}"}`), and a guess after one waits there — and
  a rewording keeps each on its word. A moment is one time, so `nth` and `edge` on one refuse, naming the fix. A
  speaker tag moves no mouth by itself: the voice step writes each word's `speaker` from the lines, and the clock's
  `speaking`, `turns` and `gaze` (and so the mouths) read those.
- **`script.mjs`, the one owner of the grammar** (`footprint-storyreel/script`, and the main entry): `said(narration)`
  (the marks out, the white space they leave tidied — between marks and around quotes too — so no two words are ever
  glued), `momentsOf` (`[{name, offset}]`: `offset` where in `said` the next word starts; `at` stays seconds, as on the
  clock), `linesOf` (`[{by, say, offset}]`), `sceneScript(scene)` and `momentOf(phrase)`. Reading is linear in the
  narration's length. Every reader of a scene's words reads what is said — `spokenText`, `sceneText`, `evenTimings`,
  the number slots, the captions, the studio — so no voice, caption or clock sees a mark. The clock finds a moment by
  the letters said before it (a number slot counted as the voice says it), and gains `moments(scene)`: `[{name, t}]`.
  Refusals name the scene, the mark and the fix, quoting the narration as JSON (no control character or line break
  reaches the terminal as it is, and a long mark or name is cut): braces holding anything else, a brace that opens or
  closes no mark, a name written twice in a scene (both places named), a mark inside a word, a speaker tag with no
  quoted line after it (or one that never closes, or another speaker inside it), a line in `'…'` or `‘…’` that an
  apostrophe could end at two places (write it in `"…"`), a phrase that is a mark with other words (`"a {ten}"`), a
  mark in a silent scene's directions, a moment inside a number slot (one before a slot's symbol, `{x} $5`, is before
  its first word: it is fine), and one the timings put inside a word.
- **`speechIndex(scene, timing)` gains `moments`** (each moment's time and the pause at it, on the scene's clock) **and
  can now refuse**: a moment the timings put inside one word.
- **`storyreel anchors` knows moments:** one its scene does not have is "not said", with the scene's moments listed; a
  speaker tag or a malformed mark named as an anchor says the clock's own reason; a moment is never said more than
  once; one named with `nth` or `edge` is noted (`problem: 'moment'`) and stands at the moment. `phrasesIn` reads
  moments from a recipe as it reads phrases.
- **`storyreel script`: the film's script as JSON, for a voice step in any language** — each spoken scene, one a line:
  `{id, speaker?, said, spoken?, lines, moments}`; a line carries `spoken` too where it holds a number slot (what the
  voice says), and U+2028, U+2029 and U+0085 are written as escapes, so a reader that splits lines at them (Python's
  `splitlines()`) still reads one scene a line. A silent scene is left out. Over MCP too (nine tools).
  `footprint-storyreel/tools` · `script`.
- **The timeline speaks the still tool's language.** `storyreel timeline --scene X` counted its times from the start
  of its window, which opens `handles` seconds (1.5) before the scene, while `still --at X+seconds` counts from the
  scene's own start: every time copied from the timeline landed 1.5 s late, and an agent did the subtraction by hand.
  Now a scene's timeline prints each time as `scene+seconds` from the start of the scene it falls in, the film clock
  beside it (`two+2.02 (0:07.3)  "{turn}" → story.beats[2]`); a line in the handles counts from its own scene, the
  one before or after, so no time is negative and none needs a new form (a time in an earlier scene of an id the
  storyboard gives twice is said in seconds: that id names its last scene, as everywhere). A window's (`--from`,
  `--to`) and the whole film's are seconds on the film clock (a window's counted from its own start before). The
  header says what the times count from. Whatever the timeline prints goes to `still --at` and `strip --at` as
  written, and `--at` takes m:ss too (`0:07.3`, as the review prints its times). The timeline's help lists `--from`
  and `--to` (MCP takes them too). In code: `filmTimeline(film, {from, to})` (`footprint-storyreel/render`) gives the
  rows on the film clock, exactly (`partTimeline` keeps the stretch's own clock), and `timelineText(rows, {time})`
  says each time your own way.
- **A moment by what is said.** `still --at` and `strip --at` take `scene:phrase` (`two:a second scene`) and
  `scene:{moment}` (`today:{hop}`, a moment written in the narration), with `+seconds` after either
  (`today:{hop}+0.5`): found on the film's clock as a recipe's beat is, with no time to work out first, and labelled
  on the picture as written. What names no one place refuses, saying why and each place as `scene+seconds`: a phrase
  not said (with the nearest words said), one said more than once (each place, and words said only there, as
  `storyreel anchors` suggests them), a moment the scene does not have (with the ones it has), braces that name no
  moment (the clock's own reason). `--at` is comma-separated, so a phrase's own commas are left out (words match
  whatever the punctuation). The lookup reads the clock's places, so a still adds nothing to the film's beats.
  `scene+seconds` and plain seconds read exactly as before.
- **`storyreel still --beats <scene>`: every beat of a scene in one picture,** instead of reading the timeline and
  working out a time for each: a frame at each beat the timeline lists for the scene, labelled with its
  `scene+seconds` and what is said there (`0:07.3  two+2.02 "{turn}"`); beats that land together are one frame. A still
  holds 30 frames: with more, the text says so (`30 frames of 35`) and how to see the rest (`the same call with --from
  one+3.31`); `--from` and `--to` (moments, as `--at` takes them) keep the beats between, each to half a hundredth, so
  a time the timeline printed keeps its own beat. A beat the millisecond rounding put a hair before its scene's start
  (a voice paces scenes between milliseconds) is that scene's, in the timeline too. `--beats` with `--at` refuses,
  naming each. Over MCP too: `still` no longer requires `at` (it takes `at` or `beats`, and says which it lacks).
- **Fix: a hold not said, with no nearest words, stands in after its scene's last word** (`storyreel anchors`): it
  stood in by the last word's text, which names the first place that word is said — so the report's other times moved
  by the hold. Now it is named by words said only there (`exactPhrases`), or left out when none are.
- **Fix: a still of many moments is written.** A still's file is named after its moments, and 30 short ones
  (`one+1.10,…`) made a name longer than the 255 bytes a file name holds, so the still failed (`ENAMETOOLONG`). A name
  past 100 characters is now cut and ends in a hash of the whole (a strip's and a sheet's too), and so does one that
  lost a letter of another script (`пример` and `привет` named one file); any other name is as it was.
- **Fix: a still at the start of a scene a voice paced shows that scene.** A still's moment was rounded to the
  millisecond, and a voice paces scenes between milliseconds: `still --at two+0` could land a hair before `two`, on the
  last picture of the scene before. The moment is now held to the film, never rounded.
- **Films without marks do not change:** every reader of their words gives what 0.20.1 gave — the voiced cut's holds
  (`planHolds`) too — pinned by hash from 0.20.1 itself (`test/unmarked.mjs`), beside the pixel pins. Phrases work
  exactly as before.
- **Breaking:** braces in a narration are marks now. A narration with anything else in braces (`"we write {a: 1}"`), or
  a lone `{` or `}`, refuses, naming the scene and the fix: write the words a voice says. So does a mark-shaped `{…}` in
  a silent scene's direction, and a beat's phrase with a brace that is not one moment alone. A beat whose phrase is
  exactly a mark (`"{dots}"`) names a moment, no longer the word in it.
- **Breaking:** `storyreel timeline`'s times (above): a scene's are `scene+seconds (m:ss.t)`, a window's are on the film
  clock, and the header says so (`(times: scene+seconds from that scene's start, then the film clock)`, `(times:
  seconds from the film's start)`). A script that read the times as counted from the window's start reads them anew.

## 0.20.1 — anchors reads the holds on the film's clock

- **`storyreel anchors` reads the pacing's holds on the film's clock too:** a hold said more than once now gets its
  fixes (words added before it, so its pause stays where it is) and its time is the paced film's; in 0.20.0 a hold's
  lines showed the time before pacing and no fixes.

## 0.20.0 — anchors: every phrase checked at once; sheets and a copy to share

- **`storyreel anchors`: every phrase the film is keyed to, checked in one pass.** An edit to the narration leaves
  beats on words no longer said — the compile stops at the first, so they were found one render at a time — and on
  words now said twice, where the drawing quietly lands at the first place. The tool checks the recipe's beats and the
  pacing's holds at once and says, for each, where it is named and what to write instead: not said (the nearest words
  that are), said more than once (words said only at each place, keeping the beat's time: added after a beat's phrase,
  before a pause's), an nth past the last place, an unknown scene. Over MCP too. In code, `compileFilm({anchors:
  'note'})` notes each in `film.anchors` instead of stopping (a missing phrase stands at the nearest words said), and
  the clock gains `places(scene, phrase)`: every place a phrase is said. Only the recipe's own phrases are noted (one a
  kit builds for itself is read as ever, so a kit probing `nth` until the clock refuses still stops); a compile that
  stops anyway carries what it noted on `error.anchors`, and the tool then reads the rest from the recipe itself
  (`phrasesIn`, now the one reader of a recipe's phrases by their shape: the music's floors use it too). A pause (a
  hold, a guess) is timed by its end, and its fixes keep the end. A voiced film with a silent scene is checked as it is
  paced. `readInputs` (`footprint-storyreel/tools`) reads a config without timing it; a tool says how it loads with
  `load: 'inputs' | 'config'` (was `compile: false`). The anchors decide no pixel (`NOT_DRAWING`).
- **`storyreel sheet`: the film at a glance, for a reviewer.** A frame every 4 s (`--every`), 20 to a sheet (`--per`),
  each labelled with its time and scene, as PNGs — the whole film, its scenes, or a window. Over MCP every sheet comes
  back as a picture (up to `MAX_PICTURES`, 6), and the server's instructions name `anchors` and `sheet`.
- **`storyreel share <video>`: a copy to send to a person.** No project needed: `<name>.share.mp4` (854 wide, H.264 and
  AAC, its index first) and `<name>.poster.jpg` beside the film or in `--out`; `shareCopy` in
  `footprint-storyreel/tools`. FFmpeg writes them in a scratch folder of their own and each is moved onto its place
  whole; a run FFmpeg did not finish (a status, a signal) is never moved; a folder at either name refuses before
  anything is made; the film is read with the finished-file probe (`ffmpegProbe`); a flag given no value refuses.
- **The focus strategy `circle`:** a teacher's marker loop round the named thing as the voice names it, drawn in
  0.45 s at each key and gone at `"wide"`; `["camera", "circle"]` frames and circles. A focus strategy's view gains
  `on`, `thing` (the key's box, not eased) and `since` (seconds since the key).
- **The review skill** checks the phrases after an edit to the words, and links `showing.md`: pictures before videos,
  one page a person opens on a phone, and a review by several viewers (a child, a parent, a teacher, an animator, a
  historian) merged into one list. It stays inside the agent-cost baseline (6 566 bytes of 6 046 + 10 %).
- **Breaking:** a review tool says how it loads with `load: 'inputs' | 'config'`; the `compile: false` it had is gone
  (`TOOLS.changes.load` is `'inputs'`). A focus strategy of your own is shown a view with three more fields (`on`,
  `thing`, `since`); nothing it read before changed.

## 0.19.0 — the chat edit loop: see only what changed

- **The chat edit loop: see an edit before the full render.** `storyreel changes` plans the full render's pieces and
  compares each key with the cache that render keeps, drawing nothing: one line per changed stretch with the reason a
  render's report gives, then the count —
  `2:37–3:08 left + right · its recipe entries changed, beats moved` / `7 of 41 pieces changed (0:30 of 3:08)` (0.5 s
  in the bench: a silent three-minute film after a recipe edit; a voiced film paces a copy of its voice first). A piece
  kept where an earlier scene's growth moved it is spot-checked now, as the render checks it, so a kit that animates on
  the film's clock is listed ("it moved, and its frames moved with the film's clock"); so is a kept piece checked by
  fewer frames than asked. What the keys cannot see (a kit with no `sources`) closes the count after `note:`, as a
  render's line ends — only the full render's spot check catches it. `storyreel changes --render` draws only those
  pieces, into the cache (the 0.18 store and spot-check laws unchanged), and writes `<out>/changes/review.mp4`: the
  changed stretches back to back, each with 1 s of the film either side (`--handles`, from the cache), labelled with its
  time, the film's voice under it (no clip when every piece changed: it would be the film). The full render that follows
  draws nothing they drew. The MCP server serves `changes` too.
- **`previewChanges(film, {render, handles, clip})`** is the same in code, on makeFilm's own options. A film is made
  ready for it as makeFilm makes it — the cast, the inputs' checks, the out folder, the voice paced in a copy of its own,
  the compile, the plan — one way for both (the internal `prepare.mjs`), so its keys are the full render's. A film
  fitted to a song (`music`) is refused: the fit moves its scenes, and a preview does not run it.
- **A project's config names its full render:** `render` and `code`, its video in `out` (`film.mp4`), and the rest of
  makeFilm's own options it gives (`music`, `check`, `claims`, …). `fullRender(project)` (`footprint-storyreel/tools`)
  is that render's makeFilm options, so a project's render script is `makeFilm(fullRender(await loadInputs(flags)))`;
  `loadInputs` reads the config without compiling the film. The tools now read a config's `strategies` and
  `reducedMotion` too, and time a film with no voice by what is said — the cast's names in it (a `{{role}}` in the
  narration refused the tools before).
- **`storyreel part --from 0:12 --to 0:18`**: a window of the film clock (seconds or m:ss) instead of scenes, with the
  same handles — "frames N–M".
- The segment cache: `folderStore` gains `kept(key)` (a kept piece's manifest from its shape and size, its video unread),
  and `segmentedVideo` gains `why(job, piece)` (why `one` would draw it, read before anything is drawn), `notes(job)`
  and `cache`; `one` and `why` share one spot check.
- `bench/changes.mjs` measures the loop on a three-minute film; the benches' film moved to `bench/counting-film.mjs`.
  The agent-cost baseline grows by the review skill's chat edit loop (5123 → 6046 bytes) and takes the cartoon skill's
  current size (9869 bytes).
- **A release that changes no code a kit uses keeps that kit's pieces.** A kit file that imports `footprint-storyreel` or
  a subpath is keyed by the StoryReel modules it reaches, read by content through StoryReel's exports (and the packages
  they import that draw, by version), no longer by StoryReel's version; another package is still keyed by its version.
  The first render after upgrading to this release redraws once, because the key changes from version to content.
- **Breaking:** an MCP tool call can no longer pass `config` or `cwd` (they are fixed when the server starts, by
  `storyreel mcp --config … --cwd …`); `storyreel changes` compares with the full render the project's config names,
  so a project's render script should be `makeFilm(fullRender(await loadInputs(flags)))`; and the first render after
  upgrading redraws once, because a kit that imports StoryReel is now keyed by the content of the code it reaches, not
  by StoryReel's version.

### Security

- **The MCP server's project is fixed when it starts.** A tool call could name a config (a module the server imports
  and runs) or a folder to work in. Now `config`, `cwd` (the folder each call runs in) and the film's own flags are set
  only by `storyreel mcp --config … --cwd …`; a call that passes one, an argument its tool does not take, or a value
  starting with `--` is refused before anything runs. A still's or a strip's picture comes back on a channel of its
  own, never read out of the text: a moment `one+2+<a line naming another .png>` was taken as `one+2`, and that other
  file came back as the picture. A moment is now exactly `scene+seconds`, and a still or a strip is 100–4000 px wide (a
  still holds at most 30 moments). A malformed message, an id that is not a string or a number, or a value the command
  line cannot take (a NUL byte) is answered as an error and no longer stops the server.

## 0.18.0 — quick edits by default, a thought cloud

- **A thought cloud: a world shown as a memory or a daydream.** `"frame": "thought"` on the story or on a world stage
  draws the world inside a cartoon thought cloud: scalloped, inked in the theme's ink on its card, with a soft shadow,
  and a trail of three little circles toward a corner (no thinker: remembering is the cloud). The world is drawn at the
  cloud's scale (`size`, 0.5–0.9, 0.8 by default), so the cloud is a window onto all of it but its corners. As the shot
  starts, the trail pops up from the corner, one circle after another with a small overshoot, and the cloud puffs open
  out of it. `corner`, `size`, `seed` (the scallops), `color` and `ink` set it, and a bad one refuses, naming the fix.
  `backdrop` darkens the ground round the cloud so the thought stands out: a hex colour (flat), or `{color, vignette}`
  (lighter near the cloud, darker at the edges). It darkens in as the trail rises, and `cloudBurst` clears it on its
  pop (0.3 s, eased out), so nothing dark lingers on the next shot.
  A paper stage, and the story of a film with a `pushIn`, refuse a frame; so does `frame` written inside a stage's
  `world`. The world's regions follow it into the cloud. The opening is a change of picture: pushes and camera moves take
  turns with it, the world is not on screen until the cloud starts to open, and a `match`, `through` or `morph` cannot go
  to a named thing in a world in a cloud.
- **`cloudBurst`: back to now.** A new transition in the dissolve family: the cloud swells a little and the memory pales
  into the cloud's paper, then it pops into puffs that drift out and shrink away. Nothing of the next shot shows before
  the pop: the old shot stays whole round the cloud. After it, the next shot is uncovered where the puffs part and fades
  up round the cloud. Out of a thought it pops that very cloud: the settings the recipe leaves out are the frame's, and
  one it gives must agree; over a plain shot it cuts the same cloud from the picture. The pop keeps `principles.mjs`'s
  `BURSTS.pop` timing at its default 1 s (a longer change stretches it), and the cloud and its puffs are seeded. 1 s,
  sound `whoosh`.
- **`envelopeShare(age, shape)`** (`footprint-storyreel/principles`): how much of a one-shot event has come by `age`, its
  envelope added up as a share of all of it: how far a thing the event pushed has gone (cloudBurst's puffs).
- **A transition's sound can hit on its moment.** `hitAt` (0 to below 1) moves a transition's sound from the change's
  first moment to its moment: the e its draw reaches it at (`cloudBurst`'s pop, 0.3). The entrance places it in time
  through its ease, so an eased change still sounds on its moment. A kit's transition may say it too; it is 0 by
  default, so every other transition sounds where it did.

- **Every render is drawn in pieces kept beside the video, by default.** `renderFilm` and `makeFilm` without `video`
  keep the picture in `<out folder>/.storyreel/segments/<format>-<W>x<H>-<quality>` and redraw only the pieces an edit
  reached. `whole: true` draws every frame in one pass (to debug the cache); a part or an intro is drawn whole.
  `segments: {dir, cap, chunkSeconds, minSeconds, margin, parallel, samples, force, code, kitsCode}` sets the cache.
  - The cache is held to 4 GB (`cap`): after each render the pieces used longest ago go first, never one that render
    used or one used in the last ten minutes.
  - `result.video.line` (and `making-of.json` → `picture.line`) says it in one line: `picture: 3 of 41 pieces drawn
    (title: shot code changed; forward 12–18 s: words changed), 38 reused`. Every piece's reason is in
    `picture.segments[i].why`.
- **Pieces, not shots.** A row of pictures is cut where a scene or a sentence starts and every 6 s from there
  (`chunkSeconds`), so a re-voiced word redraws its sentence from there on; the sentences and scenes after it move
  whole and are reused. A key is on the piece's own clock: a beat, a word, a caption, a note or a camera move near it
  (3 s, `margin`) counts exactly; one farther off counts only by the side it is on. A piece inside a camera freeze or
  speed ramp is keyed by the moments it shows.
- **Only the code that paints is in a key.** A key holds StoryReel's drawing fingerprint (the painter, the film, the
  layout and what they import; `footprint-storyreel/segments` · `drawingCode`) instead of every StoryReel file, and a
  transition (`cloudBurst` too), the steps track or a thought cloud only in the pieces that draw it. A release that changes sounds, reviews, the command
  line or a transition the film never plays keeps the cache. An approval still locks all of StoryReel.
- **The stamp is burned at the join**, from a picture the painter drew (FFmpeg's `overlay`, not `drawtext`): a new
  label costs one re-encode, never a redraw. A render with no stamp joins its pieces by copying, as before.
- **A kit says where its code lives:** `sources: {entry: spec => [files], shared?, transition?}`. A piece is then keyed
  by the code of the entries it draws, so editing one shot redraws only the pieces that show it. The cartoon and
  whiteboard kits declare theirs. A kit without `sources` is keyed by `makeFilm`'s `code` where it draws.
- **Focus, emphasis and an example scene's label are in the keys** of the pieces they reach. Before, a change to
  `recipe.focus` or `recipe.emphasis` was caught only by the spot check. So is the arriving row a blurred frame just
  before an entrance draws.
- **No two pieces share a file, and the join uses what was checked.** Two pieces of one film whose keys would match
  (two quiet stretches of a long scene) are told apart by their place. Each piece is held in the render's own working
  folder (a hard link, or a copy) when it is checked or drawn, so nothing put later changes what is joined.
- **Code changed after a render started is never kept:** when a file a key reads changed on disk after the process
  started (the code it draws with is older than its key), the pieces are drawn and not kept, and the line says so.
- **Keys also hold:** a focus or emphasis strategy of your own (its function's text); a crop's keys (portrait and
  vertical); a director's push through its ease-out; both rows of an entrance a replayed moment draws; the recalls at
  full size. With `posterFrame: false` the spot check paints frame 0 as the video shows it. A piece file that cannot be
  read is drawn again rather than failing the render. What weakens a render's keys is said in the line, not only in
  `note`: a kit with no `sources`, code it loads at run time, code changed after the start.
- **The cache trusts nothing it reads back:** hex keys name the files, a link is never read, a manifest must have a
  piece's shape for its key, and the video must be the bytes it recorded (size and SHA-256). A key also holds the
  FFmpeg build that encodes it: pieces are joined by copying, and an MP4 keeps one set of H.264 parameters, so a piece
  another build encoded is drawn again rather than joined.
- **A code fingerprint follows an installed package's own imports** when it reads a file inside that package (StoryReel's
  own modules, as npm installs them, and a kit's `sources` that name one). An import from your code into
  `node_modules` is still that package's version, never followed.
- **Pieces are drawn a fair share of the cores at a time** (`parallel`: the cores less one, at most 6; it was 2). The
  drawing is one thread, so this overlaps encoding with drawing.
- The StoryReel skill gains a four-line edit loop (part first, a full render redraws only what changed, keep the
  stamp's label steady, `whole: true` only to debug): its agent-cost baseline is re-recorded for that page alone
  (3821 → 4483 B, about 165 tokens more); every other row keeps its baseline.
- **Breaking:** `renderFilm` and `makeFilm` without `video` now draw in pieces kept beside the video (`whole: true`
  draws every frame in one pass); `segmentedVideo`'s `samples` is 1–60 (0, no spot check, is refused); its `recipe` is
  optional (the film's own, `film.recipe`); `code` left out now means each kit's `sources` (`code: null` is still no
  code). `ffmpegJoin().join` takes `{stamp}` and the strategy's `join` is async. A segment key from 0.17 never matches
  (a first render draws everything once).

## 0.17.0 — a convincing tear, trimmed sounds, a steps track

- **`torn` is a slow peel, rebuilt** (it was a quick tear, then a drag). A rip runs across the old picture at a seeded,
  uneven pace: slow to start, catching in small stutters. Behind it the torn flap peels up, still showing the old
  picture as it lifts, then curls over to show the paper's back, and casts a soft shadow. The new picture is uncovered
  right behind the curl; the old one is gone there, never left visible beside a line. The torn edge is two-tone paper:
  the surface, then a white fibrous core with stray fibres. At the end the curl is carried off and the new picture
  settles. 3.2 s by default.
  - **Breaking:** `direction` is now the way the rip travels (`right`, from the left edge, is the default), no longer
    the edge a sheet is dragged toward. `tear` is gone: there is no separate drag phase. `drift` (px, default 0) brings
    the new picture in with the tear. The default sound is `crumble`; the default ease is `linear` (the pace is the
    rip's own). At 3.2 s it starts 2.4 s before its shot's first word (three quarters of its length, like every
    entrance), so a push, camera move or guess close to that cut may need room.
- **A change of picture may take up to 4 s** (was 3): one range for an entrance, a move entrance and a kit's transition.
- **Found sounds can be trimmed:** `from` / `to`, seconds into the recording, on a found sound event or an entrance's
  sound. A span outside the recording refuses when the film is built, naming its length. The mix cuts the span (with
  10 ms fades) and turns it down by its own peak, and the listening check measures what plays.
- **A steps track: a process walked backward, then played forward.** `recipe.stepsTrack` puts a slim band over every
  shot: labelled stations, a playhead that hops to each as the voice names it (⏪ walking back, ▶ forward), the current
  station lit, the ones behind ticked, the next a "?" until reached. A `flip` turns the finished rewind into play
  through its own forward station list; `rewind` replays the shot's picture under the teaser's rewind look as the
  track enters. Labels are the film's own words (1–18 characters; empty or longer refuses, naming the fix). Drawn
  outside a film through `footprint-storyreel/kits/paper/steps-track` (typed).
- The teaser's rewind look is one piece now, `footprint-storyreel/kits/paper` · `drawRewind` and `rewindAt`: the teaser
  and the steps track draw the same rewind (the teaser's pixels are unchanged).

## 0.16.0 — 2026-10-20

- **Found sounds: recorded effects, fetched once.** `npx storyreel sounds search "page turn"` lists Openverse's
  openly licensed sounds, one line each (id · title · licence · seconds · source). `npx storyreel sounds add <id> --as
  page-turn` fetches one once into the film's `sounds/` folder and records it in `sounds/sounds.json`: source, id,
  creator, licence, attribution, sha256, size. `sounds list` says what is there and what to fix.
  - A sound event names one as `{time, type: 'found', name, gain?}`, and so can an entrance's `sound`. The render
    mixes it from its file, offline, the way it mixes the music, and the effects-vs-voice check covers it.
  - The licence gate is one table (`footprint-storyreel/sounds` · `LICENCES`). CC0 and CC BY are used. CC BY-SA needs
    `"foundSounds": {"allowShareAlike": true}`, since it puts the whole film under CC BY-SA. NC, ND and unknown
    licences are refused, saying why. The gate reads each sound's own record at every use.
  - A missing or changed file refuses, naming the `sounds add` command that fixes it. The found sounds' hashes are
    part of the film's inputs, so an approval locks them.
  - Each sound's attribution goes into CREDITS.txt by itself, with its licence's deed and, for CC BY and CC BY-SA,
    "adapted: mixed into this film" plus a link to the work.
  - Hardening against what Openverse sends:
    - every text is made plain and capped;
    - https only, with redirects re-checked;
    - no local or private addresses;
    - a 20 MB cap and a 30 s timeout;
    - the stored file is always `<name>.<ext>`;
    - ffprobe must find audio, and FFmpeg and ffprobe read a found sound only as a local audio file;
    - a 429 stops, saying when to retry.
  - The Openverse adapter sits behind its own subpath (`footprint-storyreel/sounds/openverse`), so nothing that draws
    or renders a film imports network code. `OPENVERSE_TOKEN`, when set, goes to Openverse only.
- **The suite's text checks hold on any Linux runner.** Where a theme's named fonts are missing, the canvas falls back
  to a default face it picks by scanning the system's fonts, and that pick changed between two GitHub ubuntu-24.04
  images, moving the word gaps four reading and claims tests measure. `test/fonts.mjs`, loaded before every test
  file, registers DejaVu Sans (regular, bold) at Debian/Ubuntu's path under the generic families, the face those
  tests were calibrated on there. Nothing changes where that path is absent (macOS, Windows), nor in the package.

- **Eight paper transitions, built in.** `torn`, `eraser`, `inkBleed`, `ringIris`, `glassSheet`, `curl`, `fold` and
  `morph` join the collection (`footprint-storyreel/transitions` · `TRANSITIONS`), each in its family, named in a
  recipe like any other: `"enter": "torn"` leaves the old page behind (a recap torn away to reveal the new episode's
  title): a ragged tear runs across the old picture with the new one showing along it, then the torn sheet is dragged
  off toward `direction`, tilted and lifted, carrying the old picture whole (`tear` sets the share of the change the
  tear takes). They draw paper and ink in the film's theme's colours; a colour they add (the ring, the outline, the ink) defaults to the
  theme's and a recipe may name another. A torn edge or an ink blot is a seeded shape (`seed`), never chance, so the
  same frame is the same pixels; each starts on the old picture and ends on the new one exactly. The README's table
  gains a "use it for" column: what each transition means, for every transition, held to the catalog by a test.
  Settings gain two kinds, for a kit's transitions too: `{box: true, default: [x0, y0, x1, y1]}` and a colour whose
  default is `null` (the draw picks it). `node examples/transitions.mjs --names torn,inkBleed` draws a sheet of just
  the ones named. A kit that brought its own transition under one of these names must drop it (a kit may not reuse a
  built-in name).
- **One hex parser** (`src/colour.mjs`): `pen.mjs · rgba` and `mixColor` read `#rgb` too, and the `dim` focus veils in a
  theme's 8-digit `bg` (it fell back to the paper theme's).

- **A failed render keeps its making-of record.** `makeFilm` used to write `making-of.json` only after a run
  finished, so the run most worth reading left nothing behind. A run that fails now writes the record it got to as
  `making-of.failed.json` — marked `failed: {error}` with the error's text, beside what was known (the inputs once
  compiled, the voice check, the pacing, the footprintjs narrative of the stages that ran, the compile record) — and
  then throws the original error unchanged. A finished render's `making-of.json` in that folder is never replaced. A
  refusal inside the run (`claims: 'refuse'`, a voice refused) is a failed run too, so its out folder now holds
  `making-of.failed.json` where it used to be empty; nothing is drawn. `approveFilm` refuses a failed record. A
  finished run writes exactly the bytes it wrote before.

## 0.15.0 — perspective: a room with depth

- **`footprint-storyreel/perspective`: the layout artist's grid.** One horizon and one vanishing point for a scene;
  `at(x, depth, height)` places a thing by where it stands on the floor and returns where it lands on the frame and
  how small it looks; `along` spaces things on a line running into the room (a rail of dresses seen at
  three-quarters); `backToFront` gives the painter's order; `toward` gives a floor line to the vanishing point;
  `parallax` moves far things less when the camera pans. Bad input refuses, saying what it takes. A new
  `storyreel-cartoon` skill page, `perspective.md`, teaches agents the rules with a worked example.

## 0.14.0 — the tools cost an agent fewer tokens; every refusal names its fix

- **Token cost is a measured number, guarded in CI.** `node scripts/agent-cost.mjs` prints what an agent reads and
  writes to make the main path's farm film: the skills' descriptions (in every session), the three main-path skill
  pages, the default output of `timeline`, `review`, `part --scene farm` and `still --at farm+12`, and the storyboard
  and recipe it writes — bytes, and tokens as characters / 4. `test/agent-cost.test.mjs` fails when a number grows
  more than 10 % over `test/agent-cost.baseline.json`. **Baseline set in this release** (a deliberate act: say so here
  each time it moves): 288 tokens in every session, 4862 read, 147 written — from 324, 5811 and 147 on 0.13.1:

  | what | 0.13.1 | now |
  |---|---|---|
  | the skills' descriptions | 1299 B | 1156 B |
  | `storyreel/SKILL.md` | 5414 B | 3821 B |
  | `storyreel-cartoon/SKILL.md` | 10027 B | 9833 B (and four gaps documented) |
  | `storyreel-review/SKILL.md` | 6436 B | 5123 B |
  | `storyreel review` | 491 B | 140 B |
  | `storyreel part --scene farm` | 561 B | 210 B |
- **Short by default, `--full` for everything.** `review` and `part` print the counts, the verdicts that did not pass
  with why, and the first 5 findings (errors before advice), the rest counted (`footprint-storyreel/review` ·
  `reviewSummary`); `--full` (MCP: `full: "true"`) prints every finding and every verdict's why, as before.
- **Every command has `--help`** (`still`, `part`, `review`, `timeline`, `strip`, `beats`, `mcp`; `breakdown` had it),
  and `storyreel help <command>` too.
- **Every refusal names its fix.** A scan of the 697 throws in `src/` (`test/refusals.mjs`) fails on a message that says
  only what is wrong; 52 were rewritten — an unknown scene, shape, ink, eraser or icon now lists the ones there are, an
  unsupported key lists the keys taken, a missing file says what to give — and 11 lines are exempt, each saying why on
  the line (`// refusal: …`: 5 internal invariants, 6 whose fix another message gives, such as FFmpeg's own error). `pacing` without `sceneTail` said "sceneTail must be between 0.3 and 3": it now says the key
  is missing and gives an example (likewise `holds`). A render with a `layout` and `width`/`height` names
  `layout.scale` (`2/3` makes 1280×720, a draft).
- **A film with no voice is paced from its config.** The CLI (and MCP) tools ignored `pacing` unless a voice folder
  was named; they now pace the even timings with it, as `makeFilm` paces the timings it is given.
- **"Too much to read" counts as a reader does.** It counted every separate text draw as a word, so code coloured
  token by token, "=" and "(" included, counted several times over. It now joins the draws into lines as the claims
  check does (`drawnLines`), counts only runs with a letter or a digit, leaves out code drawn in `code()` (studied, not
  read at once — the reading-time check leaves it out too), counts the captions, says so, and quotes the words it
  counted (truncated).
- **A fact's source may be a URL followed by notes** (`"https://x.org/t table 2"`): the leading URL is the source. It
  was read as unverified.
- **The skills document** where a shot's `intent` goes (on the stage beside `world`, one sentence of at most 140
  characters), the offset form `[scene, phrase, seconds]`, a world's `overlay` held layer (kits.md), the draft size
  of a captioned render (`layout.scale: 2/3`), `--full` and `--help`.

## 0.13.1 — a review no longer holds every frame it reads

- **A review no longer holds every frame it reads.** `review` read each moment on a new canvas: a native picture
  (5.8 MB at 1600×900, 8.3 MB at 1080p, and a blurred transition's scratch beside it) that only a garbage collection
  and a turn of the event loop give back — and a review reads hundreds of moments in one go, so every one was held
  until it ended. It now reads every moment on one canvas per size, reset to new before each frame (`ctx.reset()`), so a
  frame is read exactly as before (a test pins `reset()` against a new canvas: every setting, no clip, path or saved
  state, the same bytes for the same scene). A test film's review held 6–7 GB; it now takes 1–2 GB, and a long film's
  review no longer grows with its length. The same pattern in the moves tests (a canvas and a ghost painter per step)
  is gone. A kit draws on one context every frame of a review: it keeps nothing on the context and never compares
  contexts across frames (README · Kits, the skills' kits.md).
- **The suite says its memory.** `npm run test:temp` ends with the suite's peak (its whole process tree, FFmpeg
  included, read from `ps`) and its heaviest test files, on the run's page in GitHub Actions too. With no test file
  over 2 GB, the heavy files no longer run in a pass of their own.

## 0.13.0 — camera moves by name, motion from a video, music on the beat, reference breakdowns, three review verdicts, skills that build a film, and outputs that stay where you put them

- **The suite fits a CI runner.** `npm run test:temp` runs the three heaviest test files (claims, review, slideshow)
  one at a time, after the rest, and the rest as many at once as the machine has cores less one and 4 GB each
  (`STORYREEL_TEST_CONCURRENCY` sets it): side by side they could need about 20 GB, and a 16 GB runner was shut down
  mid-suite. The publish workflow now runs the same gates as CI — `test:temp` (it ran `npm test`), publint, attw and
  the skills' renders — so a release cannot publish what CI would refuse.
- **One list of typed entry points.** `scripts/typed-entrypoints.mjs` prints every export of `package.json` that has
  `types`, and both workflows hand it to attw; a test fails if the two disagree. The lists had drifted: the publish
  missed `camera`, `moves`, `principles` and `breakdown`, and both missed `walk`, `pose`, `mocap` and
  `kits/cartoon/figure`.
- **The skills say where StoryReel may write** (release.md · "Where StoryReel may write", and one line in the main
  path where `out` is chosen): every folder from the out's real path up to `/` yours or root's and writable by no one
  else unless sticky; group-write only for a provably private group on Linux, never on macOS; `noowners` drives, an
  unreadable mount table under `/Volumes/`, exFAT and FAT refused; ACLs and network owners not read. Results report real
  paths (`/var/…` is `/private/var/…` on macOS); each output is written under a temporary name and renamed into place,
  never through a planted link; a `work` folder you name keeps fixed working-file names. `npm run test:skills:render`
  checks the draft's real path and that a team folder anyone can write to is refused.

- **Skills that build a film, not only review one.** The plugin ships three skills: `storyreel` (start here: the path
  from storyboard to a released film, and which skill or page to read for each job), `storyreel-cartoon` (the main
  path as one working film: a kit, a figure that walks, a camera dolly, the review as a gate, a small draft, approval,
  release; with reference pages for kits, motion, camera, music, motion from a video, checks, breakdown, voice, release
  and the records) and `storyreel-review` (now covering the slideshow, drawn-parts and numbers verdicts, the
  example-lingers and frozen-voice findings, and the review's `every`). They teach the house method: read the record
  before guessing, look at a picture last.
- **The skills are held to the code** (`test/skills.test.mjs`): every `npx storyreel` command and flag they name is one
  the CLI's `--help` lists, every `footprint-storyreel/<subpath>` is in the exports, every imported name is a real
  export, every link between pages resolves inside the plugin, every path into the installed package ships in it, and
  every code block marked `run` runs (in a temp folder, with the package installed there; compile, review or compute
  only, never a render) and asserts what it claims. Every js block parses, and every option it hands a typed function
  is one the function's type takes (`test/skills-options.mjs`: TypeScript's excess-key check, one literal at a time;
  `render` held to renderFilm's options). The catalog tables are compared with the code: the camera moves' families,
  defaults and lengths, the review's check ids and labels, the slideshow's thresholds, the formats' sizes, the release
  targets, the feels, the moves by kind, the eases, the walk styles and evenTimings' defaults. About 3 s.
- **The numbers the skills quote are the code's.** The review's defaults and two of its thresholds are data:
  `footprint-storyreel/review` · `REVIEW_DEFAULTS` (`every` 0.25 s, `stillFor` 5 s, `maxWords` 35, `minSilence` 0.8 s,
  `newEvery` 5 s, … and `hook` 3 s, `breath` 30 s), `footprint-storyreel/render` · `RENDER_DEFAULTS` (1280×720 at 30
  fps without a layout, a part's 1.5 s handles) and `footprint-storyreel/tools` · `TOOL_DEFAULTS` (a strip's 12 frames,
  a still's 1200 px); the code and the command line's help read them, so nothing changes. A number a page quotes is
  marked with its constant (`35 words<!-- REVIEW_DEFAULTS.maxWords -->`, invisible where the page is shown), and the
  truth test fails when the code or the page changes it. The `part` tool's help no longer says "half size" (it is
  half size only when the project names a layout).
- **`npm run test:skills:render`** (its own CI job, kept out of `npm test`) renders the main path's farm film as the
  skills write it: the small draft, the approval, the final, and the approval refusing a changed kit.

- **Breaking: `footprint-storyreel/regions` · `then` is now `compose`.** An export named `then` made the module's
  namespace a thenable, so `await import('footprint-storyreel/regions')` never settled. Use `compose(outer, inner)`;
  there is no alias. A test now imports every published entry point and fails if one does not settle or exports `then`.
- **An approval locks what draws the film.** makeFilm's inputs (and so `making-of.json` and an approval) hold
  StoryReel's version, its code (`inputs.engine`: the engine's fingerprint every segment key holds — every file of its
  code and the versions of `@napi-rs/canvas`, `roughjs`, `perfect-freehand`, `shiki` and `footprint-narration`) and
  footprintjs's version (the record's verdicts run on it). An `npm update` between the draft and the final render is
  named — "storyreel version (0.12.0 approved, 0.13.0 now)" — and so is a change under the same version, as a `file:`
  dependency's is: "StoryReel's code (same version 0.12.0)". **An approval made before this release names the
  versions and the code as new, once: approve the film again.** The segment keys do not hold the version: they hold the
  engine's fingerprint already — StoryReel's own files and the versions of what draws a frame, nothing else
  (`engineFingerprint`) — so a release that changes no drawing code, or a footprintjs patch, keeps its segments.
- **A recipe with no story refuses, naming what to give**: the film's first shot is its story world, so
  `"story": {"kit": "whiteboard", "items": []}` is an empty board, said — never a TypeError, never a blank board
  assumed. A whiteboard with no `items` refuses the same way.
- **`codeFingerprint` follows what the kits read**: their imports, transitively — JavaScript and TypeScript (`./x.js`
  finds `x.ts`), a linked or workspace package's code, each `node_modules` package by its version — and the assets a
  module loads by `new URL('…', import.meta.url)`, so an approval no longer misses a change in a helper a kit imports.
  Imports are read by a small tokenizer: one in a comment or a string is none. An import that leads nowhere is listed
  (`missing`), never thrown on, and one chosen at run time is listed (`unfollowed`: `import(expression)`, `new
  URL(expression, import.meta.url)`); a module the reader cannot finish (it ends inside a string or a template) is listed
  with its line (`unparsed`), never silent. A linked package's `exports` are read as Node reads them: conditions in
  order (`node`, `import`, `default`), `"./*"` patterns filled in. `sourceCode` reads the same way.
  The making-of record lists it all (`code: {fingerprint, files, packages, missing?, unfollowed?, unparsed?}`; `codeCover(fingerprint)`). A fingerprint made with this release differs from one made before, once:
  **an approval that locks the kits' code reports "code differs" — approve the film again.**

### Outputs in a shared folder

- **Outputs replace a link at their name, never write through it.** In a shared folder (macOS's `/private/tmp` has no
  `protected_symlinks`), another user could plant a link at `chapters.txt` (or `poster.jpg`, the captions,
  `making-of.json`, the video FFmpeg wrote with `-y`, …) and have a render overwrite any file of yours it pointed at.
  Every output is now written by `files.mjs` · `writeOutput`: made under a new name — FFmpeg's video in the work
  folder, anything else beside the output under a random name created exclusively — then renamed onto its name; a
  rename replaces a link and never follows one. A video whose work folder is on another disk is copied beside the
  output the same way first. A folder at an output's name is refused, never removed. That covers the render's video,
  poster, chapters and captions, `makeFilm`'s making-of, a release's video, captions, thumbnail, `post.json`,
  `post.txt` and `CREDITS.txt`, a breakdown's `breakdown.json`, `breakdown.md`, `record.json`, `overview.png` and
  shot sheets, the tools' stills and strips, pacing's paced audio, its `.unpaced.wav` and generated silence,
  `fitVoice`'s fitted audio, and the segment store's files. Every output's name is checked before anything is drawn
  (a render, a film, a release, a breakdown), so a folder at one refuses up front. The folders StoryReel names inside
  yours (a release's targets, a breakdown's `shots/`, the tools' `stills/`) are made 0755 and refuse a link, another
  user's folder, or one others can change without a sticky bit (`files.mjs` · `outputFolder`, through `scratch.mjs` ·
  `ownedFolder`, the sweep's one check of "ours"). Every folder StoryReel makes asks for 0755 — never wider under any
  umask (000 included), narrower under a stricter one (077: 0700) — and nothing is chmod-ed after; `narration/` is
  0755 at most.
- **One rule for where StoryReel writes** (`files.mjs` · `securePath`, as sshd's StrictModes and sudo's secure_path):
  first, at every entry that writes into a folder you name — `renderFilm` (and its `work`), `makeFilm`, `makeRelease`,
  `breakdown`, the tools' stills, `folderStore`, `applyPacing`, `fitVoice` — the out is resolved to its real path and
  every folder on it, up to the root, must be a real folder owned by you or root and writable by no one else unless
  sticky. The first that fails refuses, named. Everything is written through the real path only, and the paths the
  results report are real paths. Node has no `openat`, so no check of a path keeps a folder another user can
  rearrange safe. Group-write passes on Linux when the group is provably yours alone (a user private group, umask
  002): `/etc/nsswitch.conf` names exactly `files` (or `compat` with no `+` line) for `passwd` and `group`, and
  `/etc/group` and `/etc/passwd` show no one else in it — read once; with a directory, unreadable files, or on macOS
  (Directory Services; `staff` is everyone's), it refuses and names `chmod g-w`. The path is judged as the disk spells
  it (`realpathSync.native`), and so are the paths results report. `makeFolder` checks the path again once the folders
  are made, so one another user slipped in on the way (a link `mkdir -p` followed) refuses before anything is
  written. On macOS a drive mounted with "Ignore ownership" (`noowners`, read once from `/sbin/mount`) is refused, and
  an unreadable mount table refuses a path under `/Volumes/` (never the internal disk); exFAT and FAT show 0777 and are
  refused by the walk. Not read: an ACL granting others
  write, and a network folder's owners (what the server says): keep out in a folder of your own, on a local disk.
  **Breaking** for anyone rendering below a group-writable team folder, a 0777 folder, a sticky folder another user
  owns, or a drive that ignores ownership: render into a folder of your own and copy the film out.
- **The guard** (`test/outputs.test.mjs`) refuses any writing fs import outside `files.mjs` and the listed own-folder
  writers, by the local name it is given; fs or child_process taken whole or loaded late (a default or namespace
  import, `{default as fs}`, a re-export, `import()`, `require`, `createRequire()(…)`, `process.getBuiltinModule`);
  any program run that is not listed with where its output goes; and any FFmpeg or ffprobe flag that writes a file
  (`-y`, `-report`, `-progress`, `-vstats_file`, `-o`, `FFREPORT`, …) on a line not listed.

### Beats in the breakdown

- **`storyreel breakdown <video> --beats`** reads the video's sound with the beat map (`beats.mjs · beatMap`) and says
  which cuts land on the beat; `--bpm n` hands it the tempo you hear, `--ffmpeg path` names the FFmpeg both run.
  Without `--beats` nothing about the beats is read. A tempo the map refuses (`--bpm 5`, code `BEAT_OPTIONS`) refuses
  the breakdown (exit 2); a sound it cannot read is recorded as not run.
- **The breakdown judges cuts with `safeBeats`**, the one owner of which beats count: every beat of a sure map, only
  the beats every candidate shares and the song hits of an unsure one. A cut near none of those is off the beat for a
  sure map and not judged (`onBeat: null`, `unjudged`) for an unsure one; the spec gains `verdict`, `sure`, `judged`,
  `likely` and `phase`, and an unsure map's drop is a maybe. A close call is named only at 0.9 of the best or more, and
  never the winning tempo again.
- **"No music here."** A beat counts only where music is playing (`beats.mjs · musicAt`: a heard hit within one beat
  period): no beat in a silent gap, before the music starts or after it stops is one a film may cut on, so
  `fitToMusic` never snaps onto one, and the breakdown says "no music here" (`music: false`, `noMusic`) instead of
  "off the beat by 4.00 s". A reader that gives no `hits` gets no such check.
- **No steady beat, no map.** `beatMap` refuses (no code) a sound whose onsets keep no steady period — speech, noise,
  or music with a free tempo — or are faint (a held tone or pad), unless a tempo is given; the breakdown records it as
  not run, "the sound has no steady beat (…)", told apart from "the beat map could not read the sound (…)", the fix
  worded for the API or the command line (`hints`).
- **A given tempo sets the tempo, not the phase.** When the half-beats sound as strongly as the beats the map is not
  sure of its phase (`phase: 'unsure'`), keeps no beat to cut on, and says to try twice the tempo given.
- **Breaking: a breakdown's beat reader is handed the video itself**, not a WAV of its sound. A reader that expected a
  WAV must read the sound through FFmpeg (as `beatMap` does: 22050 Hz mono, streamed into one array; on a synthetic
  hour, `breakdown --beats` peaked at 1.1 GB where it took 2.8 GB). No compatibility shim.
- **A missing FFmpeg is a refusal, never a crash**: every streamed FFmpeg (the breakdown's frames and stills, the beat
  map's sound) catches the start error (`spawned.mjs`) and rejects naming it.

- **Full-width separators are read.** Chinese and Japanese text's full-width comma and point (，．) are a "," and a
  "." as the Arabic ٬ ٫ are, and the full-width minus (－) is a sign: `ja` "１，０００円" is 1000, "３．５kg" 3.5, "－５℃" −5,
  typed or drawn. The ideographic comma 、 stays a list separator, never a group mark.
- **Code joins digits by "_"**: under `code()`, `1_000_000` (JavaScript, Python) is 1000000; outside code "_" joins nothing.

- **Numbers are read in the language the film is shown in.** `compileFilm` takes `lang` (a BCP 47 tag) and keeps it as
  `film.lang` (and `film.inputs.lang`, for an approval to lock); `makeFilm`'s `lang`, which named the string table only,
  is now passed through: one value. Both claims checks read numbers by it, with the language's own group and decimal
  symbols and grouping (`Intl.NumberFormat`, `numberLocale`): `de` "2,5 kg" is 2.5 and "1.299,99" 1299.99, `fr`
  "1 299,99" (narrow no-break space) 1299.99, `en-IN`/`ta`/`te` "1,00,000" 100000. A tag that is not BCP 47 refuses.
- **Without a language, "2,5" is ambiguous**: kept as written, like "1,000" — only a fact written the same way sources
  it — and so are "1,00,000" and "1,2". An unsourced
  ambiguous number's fix says how to give the film its language. A fact `"2,5"` is accepted as written; a fact value
  with words or several numbers is refused with what to do (never "put the words around it" for a number).
  `numbersIn(text, {lang})` and `numberValue(run, {lang})` take the language as an option.
- **A language's own digits are numbers.** Arabic-Indic, Persian, Devanagari, Bengali, Telugu, Tamil, Thai — every
  script's digits (Unicode Nd) are read, with or without a language, and the Arabic separators ٬ and ٫ as a group and a
  decimal mark (`ar-EG` "1٬234٫5" is 1234.5). A film in its own digits used to pass as "shows no number". A number that
  mixes scripts is ambiguous; a fact in native digits ("١٢٣٤") sources the same number.
- **Code is read as code** (`footprint-storyreel/decorative` · `code`): words drawn inside it read "." as the decimal
  mark and "," as a separator, never grouping, whatever the film's language; the built-in code stage marks its code.
  The words carry `code: true`.
- **An as-written number is sourced only by a fact written the same way**: "16.67" in a `de` film (no German number)
  is no longer sourced by the number 16.67 because it prints alike.
- **Approvals made with a `lang` before this release** report their inputs changed (`film.inputs.lang` is new): approve
  the film again.
- **A line typed again is typed on again.** A typewriter line typed twice is one claim, its fullest line, each time:
  the typed-on merge now joins run to run before the runs of one number are pooled.
- **The review reads nothing after the film's end** when it times a number's hold: a typewriter caught mid-number by
  the film's last frame is no claim.

- **The example label stays until the example line's last ink.** An eraser wipes a line over its own time: the label
  now holds until the wipe ends (a kit's `texts()` may say when a line's last ink goes, `gone`; the whiteboard does),
  not only until it starts — an example number is never on screen unlabelled.
- **A decimal drawn as code tokens is one number.** A lone "." or "," between digits joins them when it stands within
  half their height of each (`DRAWN.point`): a code panel's "16" "." "67" is 16.67 and "$1" "," "299" "." "99" is
  1,299.99; `f(4,5)` is read as typed (by the film's language), and "12 30" and "x - 5" stay as they were.
- **Digit groups of different sizes never join.** "$1,299" with a raised "99" reads as 1,299 and 99 — not 129999 —
  since the picture does not say whether a raised group is cents, a power or a note (`DRAWN.size`, `DRAWN.baseline`).
- **`footprint-storyreel/decorative`: text the film does not say.** `decorative(ctx, draw)` marks the words drawn
  inside it (a code panel's line numbers, a strip's badges): the review reads them for every check, and the claims
  check leaves them out. Read words carry `decorative: true`.
- **A drawn number counts once it holds**: the same number, in the same place of the same line (every number masked:
  "Sold 40 cups" and "Sold 40 kg" are two claims, each checked against its own facts), up for 0.5 s (`HOLD`). A
  typewriter's partials and a counter's passing values are no claims, and a line typed on past its number is one claim.
  The hold is timed whatever the review's step: the claims check reads every 0.25 s or finer, and a number's edges
  again every 0.05 s where it must — a number up 0.5 s or more always counts, one up under 0.4 s never does. At the
  default step nothing more is read; at `every: 1` the claims check reads every 0.25 s (and finds numbers the coarse
  reads missed). The four example films read the same numbers as before.
- **Typed and drawn numbers are read by one rule** (numberValue, by the film's language): a fact of 1.2 never sources
  "steps 1,2 and 3" in a film without one; without one, "1.299,99" and "1,299.99" are both 1299.99 (the one reading in
  which each is a number).
- **A render cleans up after itself.** Its working files (the picture without its sound, the voice and the effects as
  WAVs, FFmpeg's lists, segment files on their way to the cache) go in a hidden `.storyreel-work-…` folder beside the
  video, removed when the render ends, finished or failed (`render.mjs` · `closeRender`; `renderFilm` and `makeFilm` call
  it in a `finally`). Only the outputs stay beside the video. To keep the working files, name a folder for them:
  `renderFilm({…, work})` (or `makeFilm({…, render: {work}})`). The system's temp folder holds only one pass's scratch
  while it runs (the stills' FFmpeg filter), removed in a `finally`; a breakdown's beat map reads the video's sound
  itself, so no copy of it is written.
- **A stopped render's folders are swept by the next one.** Scratch folders are named `<prefix>-<host>-<pid>-<XXXXXX>`
  (`scratch.mjs`): a render sweeps the `.storyreel-work-…` folders beside it whose process on this host is gone (Ctrl-C,
  a killed process: the library installs no signal handler), and `makeFilm` the `.narration-…` copies too; the
  making-of lists what was swept (`swept: {count, names}`). This host's folders are judged by whether their process
  runs, never by age: a live run's is never swept, however quiet. Any other folder untouched for more than a day (by the
  newest write inside it) is swept: 0.12's `.narration-<pid>`, another host's, this host under an earlier name. A fresh
  folder from another host (left for that host's own next run) and a `work` folder you named are never swept. The two
  pass that uses the system's temp folder (the stills) names its `storyreel-scratch-…` and sweeps it
  the same way. Cleaning up never fails a run: a folder that cannot be removed is skipped and listed in
  `swept.failed: [{name, why}]`.
- **Scratch folders are safe in a shared temp folder** (CWE-377). Every one — a render's working folder, `makeFilm`'s
  voice copy, the stills' scratch in the system's temp folder — is made by `scratch.mjs` ·
  `makeScratch`: `mkdtemp`, a new folder with a random suffix, created at once, that only you can open (mode 0700). A
  folder or a link another user planted at a name StoryReel might pick is never written into, and the voice is copied
  as new files only (`files.mjs` · `copyVoice` creates each exclusively). The copy gets a plain folder's mode (0777
  less the umask) before it becomes `narration/` (`files.mjs` · `placeVoice`), never the out folder's mode. A sweep touches only real folders you own: a link with a scratch name, or another user's
  folder, is ignored — not removed, not followed, not listed.
- **`makeFilm` renders from its own copy of the voice** and makes it `<out dir>/narration` only once the film is made:
  two films made at once into one folder no longer take each other's voice, and a refused or failed film leaves the
  folder's narration as it was. If the other film's folder slips in between the two steps of putting it in place
  (ENOTEMPTY, EEXIST), it is tried once more and the record says so (`narration: {placedAgain}`).
- **The tests clean up after themselves.** Every test folder comes from one helper (`test/tmp.mjs` · `tempDir`), named
  `storyreel-…` and removed when its test or its file ends. `npm run test:temp` runs the suite with a temp folder of its
  own and fails if anything is left; CI runs it. Stopped (Ctrl-C, SIGTERM), it stops the suite, removes its own folder
  and exits with the signal's code. A full run used to leave 87 folders behind; it now leaves none.
- **An example line beside real numbers is a finding.** An example scene's line that stays up into a real scene keeps
  its "Example data" label, which then seems to cover the real numbers beside it: the review's new
  `example-lingers` check says so while both are on screen (`an example line lingers into scene real beside real
  numbers (60): erase it before the scene`). `claims.mjs · lingeringExamples` finds the stretches.
- **"ISO-8601" and "A-1000" are names, not numbers.** A number after a hyphen after a word is a number only when it is a
  plausible year (1000–2199) after a lower-case word or a time prefix (mid-, pre-, post-, early-, late-, in any case):
  "mid-2024", "pre-2020" and "post-1990" still need a source; an upper-case code (COVID-19, B-52, UTF-8) does not.
- **Two numbers drawn close stay two.** The review joins drawn words without a space only where their ink touches (a
  gap under 8 % of their height, `DRAWN.touch`) or a sign or a decimal point stands at its digits (within 20 %,
  `DRAWN.mark`): "12" and "30" drawn 4 px apart are 12 and 30, never 1230; "16" then ".67 ms" is still 16.67, and "-"
  then "5" still −5. A number drawn a digit at a time now reads as its digits: draw it as one string.
- **A prose source is unverified, not refused.** A fact's source that leads to no file ("/r/science thread") is kept as
  unverified; only a path that is there, outside the film's root, refuses.
- **The slideshow's still cap is measured on real code films**, and stays: they are still 18–54 % of the time (the
  cap is 85 %), their stillest shot 80 %.

- **The review's `frozen-voice` names only what a freeze holds.** An emphasis word, a focus key or a guess card is drawn
  on the voice's clock, so its beat under a freeze is no longer reported as "appears when the freeze ends".
- **A camera move that starts while another runs aims from where that one is going.** A dolly beside a pan takes the
  zoom the pan ends on, not its middle, and still starts from what is on screen. Under reduced motion, a move during a
  follow aims from where the follow cuts to, so both versions end on the same framing.
- **A dolly on a thing never passes ×4 after it ends.** As it re-aims (a push or the focus moving the picture under
  it), it keeps the thing on its framing with its own roll, and a later dutch scales up to cover as anywhere. Its hold
  is checked for ×4 until moves have taken over both where it looks across and up and down (a pan on one leaves the
  other re-aiming), or its picture changes; a dutch that would take a held dolly past ×4 refuses, naming the dutch and
  the most the hold would need.
- **A refusal names the move that moves.** Each move is checked over its own span before any dolly's hold, so a pan
  that cannot be covered after a held dolly names the pan, not the dolly.
- **A dolly-out that cannot widen refuses.** When a dutch's cover need holds the zoom up, or the camera is already at
  the whole frame, a dolly-out would play as nothing or as a zoom in: it refuses instead, naming what holds the zoom
  (level the dutch first, or leave the dolly-out out). It is judged from where the camera is headed, so both versions
  of a film decide alike.
- **The moving film and the reduced-motion film accept and refuse the same recipes, with the same words.** A recipe's
  camera is checked as written and as cut, whichever version is made, each version with its own moves and its own
  picture clock (the cut film turns a speed ramp off, so its follows read their things on the voice's clock). A follow
  both versions read on the same clock is sampled once.
- **A move is not blamed for where a hold left the camera.** A move that starts with the picture already past ×4 defers
  to the hold that took it there, which refuses naming the dutch that rolled it.

### Motion from a video
- **`footprint-storyreel/pose`**: the motion-source port, `{name, poseAt(t)}`: one pose shape for everything that moves
  a figure, every foot with its roll (`angle`), plus optional joint angles (torso, neck, shoulders, elbows, hips,
  knees). `walkSource` is the planned walk as one adapter; `motionSource` and `checkPose` check a source and a pose,
  naming every wrong key.
- **`footprint-storyreel/mocap`**: `fromPose(keypoints, {x, size})` turns COCO-17 or MediaPipe-33 keypoints into a
  motion source, as a footprintjs flowchart with a record. Gaps are bridged, held or refused with their frames, and a refusal says whether the points were never found or
  reported under `minConfidence`. Smoothing is One Euro, forward and back. Feet are planted and locked so they never
  slide, and the legs are re-solved with the knees bent forward. A loop joins only where the feet meet, and otherwise
  refuses with the cut that does.
- **`footprint-storyreel/kits/cartoon/figure`**: `drawFigure`, a cartoon figure any motion source moves.
- **`tools/pose-from-video.py`** (optional; MediaPipe Pose, heavy by default): downloads a pinned model on first use and
  checks it by SHA-256, resamples a phone's variable rate to a steady fps, tells a damaged file by time against its
  real duration (a trimmed file is whole; one spanning under half its duration is refused), and filters MediaPipe's
  INFO and WARNING log lines while passing errors on at once.

### Three review verdicts: no slideshow, parts that hold, numbers with a source
- **Verdicts** (`src/verdict.mjs`): a check may answer `passed`, `failed` or `not run`, decided with footprintjs's
  `decide()` over what it measured, so the review's record keeps the rule, the values and the thresholds. A check that
  cannot run says `not run` and why, never passed. `reviewPart` returns `verdicts` and `verdictText`; `npx storyreel
  review` prints them under the findings. A verdict check of your own: `{label, when, measure, verdict, notRun?,
  summary?}` in `checks`.
- **No slideshow** (`footprint-storyreel/slideshow`): each shot is measured in its middle (`film.changes`, every change
  of picture, cut out) as grey frames 160 px wide — the review's own frames, drawn once (`frameHashes`'s new `each`).
  A still stretch held more than 3 s, or all of a shot that never moves (or whose changes, together, touch under
  0.25 % of the frame: a blinking caret), is dead; the film fails when more than half of its shots' running time is
  dead, or more than 85 % is still at all (a deck swapped every 3 s: 93 %). Thresholds are data (`SLIDESHOW`). The
  example films all pass (hello 32 % dead and 63 % still, recap 15 % and 58 %, shepherd and worlds 0 % dead); still
  cards and crossfaded 2.5 s slides are 100 % dead, a page every 5 s 63 %.
  Not the stale check: stale asks whether anything new comes, this whether the picture moves between the new things.
- **Drawn parts hold together** (`footprint-storyreel/geometry`): a kit may give `parts(t)` — segments `{a, b, width?,
  mount?, ends?, contact?}`, regions, pairs kept `apart` — and the audit checks that a mounted end stays on its mount,
  a pair never crosses, and a planted end (`contact: 'a' | 'b' | true`, the end a rolling foot rests on) never leaves
  where it was first planted — starting again across a gap or a jump of the picture's clock (a camera freeze letting
  go; a speed ramp is not a jump). The cartoon kit gives its parts from the shape it draws from (`shepherdShape`,
  `sheepShape`; pixels unchanged). `film.partsAt(t)` lists them, on the picture's clock (`film.pictureAt(t)`).
- **Every number has a source** (`footprint-storyreel/claims`): every number on screen — `film.lines`, the emphasis
  words, the captions as shown, and in the review every word the picture draws — matches a fact the storyboard names
  (`"facts": "facts.json"`, `[{value, text?, source}]`) or sits in a scene marked `"example": true`, which draws an
  "Example data" label — inside a crop's window in portrait and vertical, and on while any line the scene shows is
  still up (`film.claims.labels`). Numbers keep their sign (a minus, the minus sign, an en dash), a digit after a cased
  letter is part of a name (H2O, COVID-19, B-52; four digits after a hyphen are a year), CJK numbers are seen, and
  "1,000" / "1.000" are ambiguous (only a fact written the same way sources them); the review joins words drawn in
  pieces ("16" + ".67 ms"). A source is an http(s) URL, a file inside the root, or anything else kept as unverified and
  counted. `film.claims` lists them. A stage of `makeFilm`'s pipeline too, `check-claims` (it sees declared lines only,
  and says so), with `claims: 'report' | 'refuse'` (default report); the making-of record keeps the verdict, and a
  refusal leaves the voice and the last render's narration as they were (the paced voice now moves into place in
  `place-narration`). The facts are hashed on their own (`film.inputs.facts`, for an approval) and are in no
  segment's key.
- `film.lines` (every line meant to be read), `film.changes` (every change of picture), and `frame(ctx, t, {window})`
  (a layout's crop window, so a label the viewer must see stays inside it).
- The walk README now says to turn a shoe about the end on the floor (its heel while the toes are up, its toe while
  the heel is up), not about its heel all the way.

## 0.12.0 — walks with feet that roll heel to toe; a turn that reads as a turn

- **The feet roll heel to toe** (`walk(…).at(t).feet[j].angle`, radians, + toes up): a heel strike as a foot lands,
  flat while the body passes over it, the heel rising before the toe pushes off. A new style key, `roll` (stroll .32,
  brisk .38, bouncy .26, tiptoe 0); a style of your own without it rolls like a stroll (the one key that may be left
  out), and one above 1 radian is refused. The first step starts flat and the last lands flat: a foot's roll changes
  by less than 0.06 rad in any 1/240 s, in every style (tested). A standing foot's angle is 0.
- **`turnaround(turn, {views, depth, window})`** (`footprint-storyreel/motion`): which drawing of a cartoon turnaround
  to show for a walk's `turn` (front … side) and a squash across each swap (1 − depth at the swap, 1 away from it,
  never jumping), so a swap of drawings reads as the body turning.
- The refusal of an unknown walk names `roll` among the keys of a style of your own.

## 0.11.1 — Read compile records with Foottrace; accept footprintjs 10

- Record readers now come from `foottrace` (`^1.0.0`), which ships as a dependency. The README's slice
  example and the compile-record tests use its public reader door.
- The engine dependency accepts `footprintjs ^9.27.0 || ^10.0.0`; the lockfile uses the fixed 9.48.3
  release. The pipeline, narrative and snapshot types still come from footprintjs.
- No public export, film, pixel pin or behaviour fixture changes. The TypeScript check proves that
  Foottrace can read StoryReel's compile record without a cast or a second record representation.

## 0.11.0 — X as a release target; the review asks for something new and a loop that comes round; a voice never paced in place; cartoon motion (twos, follow-through, walks); the narration code in footprint-narration

### X: a release target
- **`x`**: a square 1080×1080 video with the title band and burned-in captions, up to 140 s, a post of at most 280
  characters as X counts them, the film's chapters in the post when there are at most 50 and the post has room (in a
  post with one video, X makes a time a link to that moment — on iOS for now, X says), audience 13 and over. Facts
  checked 2026-10-08 against X's help pages, its counting rules and its terms.
- **`xLength` is twitter-text 3.1.0's count** (`parseTweet(text).weightedLength`, config v3), the library X publishes
  for counting a post, ported into `src/targets/x-count/` (Apache-2.0, its licence beside it; the emoji list is
  twemoji-parser 11.0.2's, MIT) and pinned to it: `test/fixtures/x-counts.json` holds over 300 texts with
  twitter-text's count, and `xLength` must give every one. `scripts/x-counts.mjs` remakes the table from a scratch
  install of twitter-text@3.1.0, never a dependency. Links as twitter-text finds them (a known top-level domain;
  punctuation after a link is text; no link in an address, after `#`, `$` or `-`, or for localhost and IP
  addresses), emoji as twemoji-parser finds them, code points weighed by X's ranges (1 up to U+10FF and in the
  general punctuation's spaces, dashes, quotes and primes, else 2). An emoji newer than that library counts here as
  its parts, never less than the 2 X counts.
- **The package now includes Apache-2.0 code**: the X counter, ported from twitter-text, with its licence file
  (`src/targets/x-count/LICENSE-twitter-text`). Its licence is `MIT AND Apache-2.0` in package.json and in a
  release's CREDITS.txt; StoryReel's own code stays MIT.
- An adapter may say how a text field is counted (`limits.text.<field>.count`); raising a limit keeps the count.
  `post()` also gets the target's `limits` (overrides included), and X's post decides with that count.
- **Limits overridden are checked** as an adapter's are, so a count that is not a function or a `max` that is not a
  whole number is refused when the target loads, naming the field; a key given as `undefined` is not given (the
  platform's value stays: `{count: undefined}` keeps how X counts).
- **The largest frame**: an adapter may say the largest frames its platform takes (`limits.frame`, one per
  orientation), and a render larger than that is refused before it starts, naming the scale that fits. X takes at
  most 1920×1200 (1200×1900 tall), so `{target: 'x', scale: 2}` (2160×2160) is refused: release it at scale 1. The
  other adapters declare none and are unchanged. `planProblems` takes the target's `scale`.

### Review: nothing new, a loop that comes round; strip
- **Nothing new** (`stale`, on by default past `newEvery` seconds, 5): something new — a scene, a beat, a word that was
  not on screen a moment before — should come at least every few seconds. A gap is reported once, "nothing new for
  7.1 s since 0:07.1"; a frozen picture is left to `still` (the picture does not change) when that check runs too.
- **A loop that comes round** (`loop: true`, opt-in, `--loop true`): the picture at the part's end must be its start.
  The part is its own scenes (no handles), exactly where they lie (`partScenes`, unrounded: a scene a voice paced to
  10 µs is never read into its neighbour); its end is read at its last moment, never after the cut; the two
  pictures are compared at the film's size the way the eye takes them in (4×4-pixel cells: none more than 32
  levels apart, the mean under 0.02), and the words drawn at both ends must be the same. Measured: 0 of 1,800
  seamless loops read as a jump, 1,800 of 1,800 loops 0.2% of a turn short caught. Motion that steps rather than
  runs (a flipbook, a blink, a part drawn on twos) is read one drawing short of coming round, so such a loop reads
  as a jump even when it loops cleanly: look at a strip of the seam.
- **A check that fails fails the review**, naming it: one whose `find` or `when` throws or gives a promise, whose
  `find` gives something that is not a list of hits (or a list with a hole, or a hit without its name, time or
  words), or whose result could not be kept. A check's hits are copied as plain `{kind, t, what}`. The engine's own
  log lines are kept for that message, never printed.
- **`strip`** (tool and MCP): 12 consecutive frames around a moment, as one picture, for a fast move; MCP returns
  the picture itself for `still` and `strip` (the last line of the output that names a picture).
- `still`'s finding reads "the picture does not change for 7.0 s from 0:07.5" (one per stretch); a part's window
  is held to the film's length (a float total no longer reads past the end); times print as 1:00.0, never 0:60.0 —
  in the review, on contact sheets and strips, and in the studio (one `clockTenths`, `footprint-storyreel/clock` — a film time to the tenth, `1:21.5`, beside footprint-narration's `clockText`, a chapter time, `1:21`; the
  studio page keeps a copy, as it runs in the browser on its own).

### A voice is paced in a copy, never in place
- **`makeFilm` paces a copy of exactly what the render reads**, the voice's `timings.json` and each scene's audio (and
  a `.unpaced.wav` beside one, so a voice paced before is still refused), each a new, writable file read through
  any link. Before, the voice folder was copied with `cpSync`, which copies a symbolic link as a link: a voice
  folder given as a link, or holding links, was paced in place through them, its audio rewritten and its
  `timings.json` replaced. Nothing else in the voice folder is copied or even listed.
- **A scene's audio is a relative name inside the voice folder**: one that leads out of it (`../takes/a.wav`), an
  absolute one, or one with a control character is refused before anything is written.
- **A render whose out folder overlaps the voice folder is refused** before anything is written: an out folder inside
  the voice, or a voice that is, holds or lies inside `<out dir>/narration` (which the render replaces), compared
  by real path as the disk spells it.
- **Every path in ffmpeg's lists is quoted**: an audio name or an out folder with an apostrophe ("Sanjay's films")
  renders; a path with a line break is refused.

### Cartoon motion: drawn on twos, follow-through, and a walk whose feet never slide
- **Drawn on twos** (`footprint-storyreel/motion · heldTime(t, 'twos')`): the moment the drawing shown at `t` was made;
  each drawing holds for two frames while the camera moves on every frame. Timings `ones`, `twos`, `threes` or a
  number of frames, counted at 30 a second (`{fps}`).
- **Follow-through** (`follow(body, t, {from, feel, drag})`, `lag`): a part that hangs off a moving body hangs on a
  springy joint — it swings back as the body sets off, on past as it stops, and settles, and hangs as at rest at a
  steady pace; `drag` adds the air (a hem trails). Each 1/240 s step is solved exactly, so any feel is steady; a pure
  function of time.
- **A walk, the whole flow of it** (`footprint-storyreel/walk`): `walk({from, to, start, size, style}).at(t)` gives
  the body's place, rise and lean, each foot's place and lift, the arm swing and the turn: it sets off (a dip, a
  lean back, a turn), steps with each foot planted where the body passes over it (the feet never slide), and
  settles (it rocks on past its feet and turns back). Styles: `stroll`, `brisk`, `bouncy`, `tiptoe`, or your own.
  The walk never draws: a kit draws the legs to the feet it is given.
- **Motion blur stays inside its frame** (`render.mjs · blurMoments`): at a shutter of 1 the outermost moments were
  the half-way point the next frame shares, so drawings held on twos mixed; byte-identical below a shutter of 1.
- **A render starts on the film's frame grid**: a part preview starts at most a frame earlier than its window, so
  drawings held on twos pair the same frames as in the whole film. Whole films start at 0, unchanged.

### The narration code moves into footprint-narration (breaking: imports move)
StoryReel and StoryDeck each kept the same narration code — what a voice says for a number, the captions, YouTube's
chapter rule — and the copies had started to disagree. It now lives in one package both use,
[footprint-narration](https://github.com/footprintjs/footprint-narration). **What a film says, its captions and its
chapters are unchanged** for a whole film (moved code, pinned there by differential tests against 0.9.0's, and by
every test here); a part's chapters change as named below.
- **Moved out, imported from `footprint-narration` now**: `normSpeech`, `shownWords` (it takes a spoken map:
  `film.clock.shownWords(i)` is unchanged), `captionChunks` (it takes tracks — `captionChunks(spokenTracks(film))`),
  `captionAt`, `captionFile`, `FILE_CHUNKS`, `readCaptions`, and `youtubeChapters` (`youtubeChapters(marks,
  { length }).lines`, marks as `{ at, title }`; `chapterLine` → `clockText`). No forwarders are left behind.
- **New: `spokenTracks(film)`** — the film's speech as tracks (each spoken scene at its offset, its words as shown).
- `checkScene` refuses a scene's `say` with the same messages, through footprint-narration's `checkSlots`;
  `spokenText` and `unsaidNumbers` now refuse a `say` list `checkScene` would refuse, with its messages
  (`storyboard scene <id>: say[k] …`; an empty list too) — 0.9.0 used the slots up to the first one it could not find.
- `speechIndex(scene, timing).slots` is footprint-narration's spoken map (`phraseMatches` reads `slots.norm`); the
  `CaptionChunk` type is gone (footprint-narration's `WordCue`).
- **A part's chapters are the ones it shows.** A render of a part (`from`, `to`) lists in `chapters.txt` and in
  its result only the chapters that start inside it (0.9.0 listed every scene after its end too, and YouTube's
  rule then dropped one of them), so a release of a part posts only those. A blank intro title names its chapter
  `Title` (0.9.0 wrote a chapter with no name); a chapter title is one line (white space tidied).
- A chapter line of a film an hour long or more reads `1:02:05` (it read `62:05`); `chapters.txt` and the release
  read both.
- WebVTT caption files escape `& < >` in a word (they were written raw), and `readCaptions` reads them back.
- Segment caches draw once more after this upgrade: footprint-narration is part of every segment's key
  (`versions.mjs · DRAWING`), since the burned-in captions' words come from it. Its version is named in the
  making-of record and the release's CREDITS.txt.

## 0.10.0 — one word changed redraws only where it shows; one clock for the review and the render; emphasis on the thing

### One word changed redraws only where it shows
- **A segment's key holds only the strings its own entries name** (`{"$string": key}` in its recipe entries, the
  guess cards over it and what its entrance also draws), not the whole string table: changing one word — a guess
  card's answer — redraws the segments that show it instead of every segment of the film. `film.stringHashes`
  (each string's own hash) carries it; `film.inputs.strings` (the table's hash, what an approval locks) is
  unchanged. Measured on a 1:22 episode: before, changing one answer redrew 3 of 3 segments.
- **The cast is in every segment's key** (a kit draws its people from `context.cast`): a changed look or name used
  to leave every kept segment in place, so a re-render could reuse pictures of the old cast.

### One clock for the review and the render
- **`paceTimings` keeps a voice's audio**: when a scene's timing names its audio (a voice's timings.json), the
  scene ends where the voiced cut ends it — the later of the audio's end and the last word plus the tail — not at
  the last word plus the tail. The review tools (`storyreel timeline | review | still`) read a voice folder without
  touching its audio, so their film ran short of the rendered one (a voiced opener: 3.1 s short by the end, every
  beat after the first scene early). They now see the rendered film's clock.

### Emphasis on the thing
- **`emphasis` strategy `label`**: the words sit on the thing in focus — just above its top-left corner, travelling
  with the camera — or at the top middle when nothing is in focus. Emphasis strategies get the focus view
  (`draw(ctx, t, word, theme, view)`). The words glide between the two as the focus comes and goes — never a jump.

## 0.9.0 — where the viewer looks: focus and emphasis as strategies, motion with a feel, a director's checks

### Text too small to read is texture
- The review does not count text smaller than `minHeight` of the frame (0.011: 12 px at 1080) — a photo of a
  page on screen is a picture, not reading.

### A soft edge on the veil
- The `dim` and `spotlight` veils fade to nothing over a soft edge around the named thing (thin rings, still plain
  rectangles the review can read), instead of a hard-edged hole that showed as a pale box on empty paper.

### Focus strategies compose; the review sees a veil
- **`focus.strategy` may be a list**, applied in order: `["camera", "dim"]` moves the camera and veils the rest of
  its view (at most one of them may move the camera). The record names it `camera+dim`.
- **The veils are four rectangles** around the named thing, and **the review counts a word under a filled rectangle as
  veiled**, as much as the fill is opaque — a card over a label, a veil over the page. On a real 1:23 film the
  camera alone left 20 findings (frames full of words, words cut at the edge); camera and dim, none.

### The camera frames above the captions; the review sees what is veiled and what is framed out
- **`focus.safe`** ([x0, y0, x1, y1]): where a framed thing may sit — a film with burned-in captions keeps it above
  them ([0, 0, 1600, 700]); the thing is sized to and centred in it, and the picture still covers the frame.
- **`pop` lands on a veil of the paper**: while the words are big, the picture steps back under them, then returns.
- **The review**: a fill over the whole frame veils the words under it (as much as it is opaque), so words under a
  title card or a veil are not counted as on screen; while the film's camera is pushed in, a word less than half in
  the frame is framed out, not cut off.

### Where the viewer looks: focus and emphasis, as strategies; motion with a feel
- **`focus`** in the recipe: keys name a thing in the picture (or `"wide"`) on a beat; a strategy shows it —
  `camera` (eases to frame it: medium, close, insert), `spotlight`, `dim`, `none` — or one of your own
  (`compileFilm`/`makeFilm`'s `strategies.focus`). `film.attention` records it; `film.focusAt(t)` says where it is.
- **`emphasis`** in the recipe: words that land on their beat — `pop` (big, then a label in the corner until the
  next), `corner`, `none` — or your own (`strategies.emphasis`).
- **`footprint-storyreel/motion`**: closed-form springs with named feels (`snappy`, `default`, `heavy`, `playful`, or
  `{k, d}`): `spring`, `pop`, and `track` for a value with many targets.

### A director's checks, credits with every release, the skill as a plugin
- **A director's checks in the review** (each a strategy, picked when it fits): `hook` — nothing moves in the first
  3 s of the film; `text-density` — more than `maxWords` (35) words on screen at once; `silences` — fewer than two
  real silences (a pause of `minSilence`, 0.8 s, with no effect playing) in a spoken part of 30 s or more. On a
  real 2:26 episode: no hook or silence finding, and one honest "too much to read" (40 words for 2 s at the end).
- **CREDITS.txt with every release:** StoryReel and every tool the film's record lists (version, licence, what
  for), what the maker brought (`post.credits`, one line each) and the synthetic voice when declared.
- **The skill as a Claude Code plugin:** `claude plugin marketplace add footprintjs/storyreel`, then
  `claude plugin install storyreel@storyreel`. The skill moved to `plugin/skills/storyreel-review/SKILL.md`.

## 0.8.0 — read first: edit one part, review it as text, the tools for people and agents

### Speech in scripts with vowel signs
- **A phrase is found by its letters and its vowel signs** (`clock.mjs · normSpeech` keeps combining marks): in
  Tamil, Telugu, Hindi and other scripts whose vowel signs are combining marks, two words that differ only in a vowel
  sign (கடை "shop", கட) were the same to the matcher, so a phrase could be found at the wrong word. English is
  unchanged (NFKC leaves it no combining marks). A release folder named from a title keeps the vowel signs too.

### The review tools: a command line, a skill, one core
- **`storyreel <tool>`** (the package's bin): `timeline`, `review`, `part` and `still`, for people and for agents.
  The project names its film once, in `storyreel.config.mjs` (`export default {film: flags => ({storyboard,
  recipe, kits, root, narrationDir?, pacing?, layout?, out?})}`); every flag also reaches `film()`. Text first
  (when each beat lands; what is wrong, with times), a quick part render (handles, half size, draft encode,
  reviewed first), and one still last.
- **`skills/storyreel-review/SKILL.md`** ships with the package: read first, look last — the loop and its rules,
  for an agent to follow.
- **`footprint-storyreel/tools`**: the one core (`loadProject`, `timeline`, `review`, `part`, `still`, `TOOLS`
  with what each does and takes) the command line and the MCP server use.
- **`storyreel mcp`**: the same four tools over MCP (stdio) for Claude Code, Claude Desktop, VS Code's Copilot or
  Cursor — each call in a fresh process (an edit between calls is always seen), a still returned as the picture,
  the start flags as every call's defaults.

### Review a part by reading it
- **`reviewPart(film, {part, layout})`** (`footprint-storyreel/review`) reads the picture as text and names what is
  wrong, with times: words under the captions while a caption shows, words over other words, words cut off at the
  frame's edge, and a picture that does not change for 5 s or more. `wordsAt(film, t)` is every line a frame draws
  — followed from each world's sheet onto the frame, its quad kept through rotations — with its alpha. Words
  fainter than 0.5 or there for less than 1 s (a fade, a page turning) do not count. On a 2:26 film the whole
  review takes about 2 s.
- **The review is a footprintjs flowchart** with its own record: `read-part` reads the part once for every check,
  `pick-checks` is a selector that picks each check by what the part has (a caption band, words, length), each
  check runs as its own subflow, and `report` merges the findings into spans. A check is a strategy:
  `{label, why, when, find}`, and one of your own goes in `checks`. `findingsText` gives the lines; the compiled
  layout gains `captionAt(t)`.

### Edit one part, look at one part
- **Code per segment:** `segmentedVideo({code: sourceCode(sources, {shared})})` keys each segment by the code of its
  own shots — the files `sources(entry)` names for its recipe entries, everything they import (relative imports
  followed, a package by its installed version) and `shared` files (hashed as they are). An edit to one shot's
  module draws only the segments that show it again; one fingerprint for every kit (`codeFingerprint`) still works
  and draws them all.
- **A part with its handles:** `part: {scenes, handles}` on a render (and `makeFilm`'s `render`) renders those
  scenes and `handles` seconds (1.5) of the film either side, so both of the part's cuts are seen
  (`partWindow`). A part is checked as a part and is never approvable.
- **A quick look:** `quality: 'draft'` (x264 ultrafast) and a layout `scale` down to 0.5 (half size).
- **The part as text:** `partTimeline(film, {from, to})` / `timelineText(rows)` — each scene that starts and each
  beat that lands, with its time, phrase and recipe entry: what a reviewer (or a model) reads before looking at
  frames.

## 0.7.0 — the cast: one film, another language and place

### A release folder holds only what is posted
- Each target's folder (`<out>/<target>/`) now holds the video, its caption files, the thumbnail and post.json +
  post.txt — nothing else, so it is the folder you upload from. The render's working files and its record
  (making-of.json) go to `<out>/work/<target>/`; the posted files are linked from there (one copy on disk; copied
  where a link cannot be made). `Released.work` names that folder; a target called `work` is refused.

### The cast: one film, another language and place
- **`cast`** on `compileFilm` and `makeFilm`: `{role: {name, …}}`, who is in the film as configuration. `{{role}}`
  in the storyboard, the recipe and the string table becomes the role's name before anything reads it (the voice,
  the beats, the cards); kits get the cast frozen as `context.cast` (a context story kit) and in a stage kit's
  compile options, and read the rest of a role (a look, an outfit) as they choose. It is hashed into
  `film.inputs.cast`, so an approval locks it. `readCast`, `castText`, `withCast`. A `{{role}}` the cast lacks or a
  role without a name refuses with the fix. Without a cast and without `{{…}}`, nothing changes.

## 0.6.0 — a release for a big screen: 4K, a finer encode, the poster as thumbnail, AI said so, chapters from titles

- **A larger picture, redrawn sharp:** a layout takes `scale` (1–2; `layout.mjs · formatScale` checks it keeps the
  size whole and even), and a release target too: `{target: 'youtube', scale: 2}` is 3840×2160 (4K). Every line
  and word is drawn at that size; the boxes a layout reports are in output pixels.
- **A finer encode for posting:** `render: {quality: 'high'}` encodes slower and finer (x264 slow, CRF 16) and
  converts the colours with HD video's matrix, tagged so (BT.709). The default encode converted with FFmpeg's SD
  matrix and left the colours untagged, which players read as HD's — reds and greens a little off; it is unchanged
  ('standard'), and its segments keep their keys.
- **The thumbnail from the film:** `post.thumbnail: 'poster'` draws the recipe's poster at the platform's thumbnail
  size (filling it, centred, under its byte limit); a film without a poster is refused before anything renders.
  A platform that takes an uploaded thumbnail (YouTube) no longer gets the poster baked into the video's first
  frame (a one-frame flash of the title before the film): the render's new `posterFrame: false`, which a release
  sets for it; the default (true) and its segment keys are unchanged.
- **Made with AI, said so:** `post.synthetic` lists what in the film is realistic and made with AI (`['voice']`).
  YouTube and YouTube Shorts set `alteredOrSynthetic` from it — YouTube asks creators to disclose a synthetic voice
  narrating — and post.json keeps the list. post.txt says yes / no for a yes-or-no field.
- **Chapters come from titled scenes:** a titled scene starts a chapter and an untitled one goes on with the one
  before it (`render.mjs · sceneChapters`), so a film with a few titled parts no longer lists every scene by its id
  — which YouTube's chapter rules then thinned, keeping an id and dropping a title. A storyboard with no titles at
  all still makes every scene a chapter, by its id.

## 0.5.0 — release: one call, every platform

### Release: one call, every platform
- **`makeRelease({targets, post, out, …makeFilm options})`** (`footprint-storyreel/release`): one interface, one
  adapter per platform — `youtube`, `youtube-shorts`, `linkedin`, `tiktok`, `instagram-reels` — each imported only
  when a release names it. An adapter holds its platform's strategies as data: the video's shape (a layout), its
  length, the text fields and their limits, the thumbnail, who the platform is for (`audience: {minAge, kids}`)
  and how the text is composed (YouTube's description gets the chapters by YouTube's rules: the first at 0:00, at
  least three, each at least 10 s). Each target gets a folder: the video, caption files, thumbnail, `post.json`
  and `post.txt`. A post says who the film is for (`audience: 'kids' | 'general'`): YouTube marks a kids' film
  made for kids, the 13-and-over and 16-and-over platforms refuse it with the fix (a teaser for parents). What can
  be known before rendering refuses before a frame is drawn. Every adapter says when its facts were checked
  (`facts`), and a target may override a limit. Your own adapter: an object of the same shape (`checkAdapter`).

## 0.4.0 — re-render only what changed; approve a film; acting, match cuts and held layers; checks on the finished file

### Who says each word
- **A word's own `speaker`** in the timings (written by a voice step that knows who said what) wins over the scene's:
  `clock.speaking(t)`, `clock.turns()` (now one turn per run of words by one speaker), `gaze` and `mouthAt` follow
  it, so the narrator and the characters can take turns inside one scene. A word with no speaker is the scene's
  speaker, or the narrator; without word speakers nothing changes (`clock.words` keeps a speaker only on a word that
  carried one). A word speaker that is not a word refuses, naming the word. A segment's key holds the word speakers.
- **Captions end a sentence that ends inside a quote or a bracket** (`tomorrow!"`, `me?'`, `done.”`), so a caption no
  longer runs on into the next sentence.

### Listening
- **`film.listening`** (`footprint-storyreel/listening`): what the sounds of the changes of picture ask of the
  ear — more than 60% of four or more changes making a sound (about half should be silent), or the same cue
  twice running; `"listening": "refuse"` refuses them. The worlds example now lists its wipe and iris both
  sliding.
- **The same sound twice** means two neighbouring changes of picture: a sound, a silent change, then the same sound
  again is the rhythm the rule asks for, not a finding.
- **Each role measured apart** (FFmpeg's ebur128 meter: under a second for a 10-minute film): a render measures the voice and the effects before it mixes them
  (`result.loudness.roles`, LUFS) and lists the effects in `result.listening` when they are less than 10 LU
  under the voice; `makeFilm` writes both lists into `making-of.json`'s `listening`.

### Check the finished file
- **`checkVideo({file, film?, captions?, voiced?, joins?, intro?, expect?, checks?, probe?})`** reads the finished
  file itself and reports what a person would catch watching it: picture and sound of different lengths, or a
  length outside the brief (`duration`); a blank run the film does not mean (`blank`); a frame unlike both its
  neighbours, which are alike (`flash`); a cut a frame early or late, a frame repeated where segments join
  (`handovers`); words not heard in a voiced render (`voice`); captions out of order, past the end, or away
  from their first word (`captions`). With the film, what it meant is never reported; a check that needs what
  was not given is skipped, saying why. The probe is an adapter (`ffmpegProbe()`), each check a strategy
  (`footprint-storyreel/finished`). **`makeFilm({check: 'report' | 'refuse', expect})`** runs them as a stage of
  its own (`check-finished`) and writes `finished` into `making-of.json`.
- **Lips in sync** (`lipsync`): every mouth a kit draws (a world's `mouthsAt(t) → [{who, open}]`, collected by
  `film.mouthsAt(t)`) against the finished file's voice, every 10 ms: how far the mouths lead or trail it (sound
  more than 45 ms ahead or 125 ms behind is seen: ITU-R BT.1359), a mouth moving while nothing is heard, a
  speaker heard with the mouth shut (a mouth that moves in silence for under 0.15 s — usually a word's end timed into
  the silence after it — is worth a look, not a problem). **`mouthAt(clock, t, who)`** (`footprint-storyreel/acting`): the mouth the
  kits had each written for themselves — open only while its owner says a word, about once a syllable.
- The checks were reviewed against real renders (36 renders, every example, 10/24/30 fps, motion blur, a vertical
  layout, intros, parts, segments) and planted faults; what that found is fixed: the sound is read at 16 kHz (at 8 kHz
  an /s/ read as silence and a correct film was refused); each mouth is lined up around its own speaker's words (with
  two speakers the lag was never reported); a part (`from`, `to`) is checked as the part; a cut is expected on the
  very frame the encoder shows it (a rounding at the last bit of the clock reported "a frame late"); an intro is never
  taken for a blank film; a silent scene's directions are never counted as captioned words; lips are skipped, saying
  why, when no kit draws a mouth; ffprobe is found on the PATH when it is not beside the FFmpeg given, and a check that
  cannot run is recorded (`finished.error`) unless the render must refuse. `film.rows[i].stage` names the entry a row
  begins with.
- **Fixed: the last frames of every film were lost** (also in 0.3.0). FFmpeg's `-shortest` stopped a copied
  picture a few frames early when it was muxed with the sound (4 frames of a 35 s film at 30 fps); the sound is
  now padded to the picture's exact length (frames / fps) and both end there. Found by the first run of the
  checks above.

### Through a thing: match cuts
- **`through`** (family `match`): the camera goes through a thing in the old picture — a window, a screen,
  a ring (`shape: "round"`) — and the new picture is what was inside it: fitted in the opening, zoomed about
  the one point that zoom leaves still until it fills the frame, the opening widening to the frame's edges at
  the end. `"enter": {"type": "through", "region": "window"}`.
- **`match`**: a thing in the old picture becomes the same thing in the new one (`region`, and `into` when the
  new picture names it differently). The old picture pushes in on its thing, the new one pulls back from its
  own, and they meet half way — same place, same size — at a quick dissolve. Both cameras only zoom in, so the
  frame is always covered: things far apart meet larger.
- **Held layers**: a world's `overlay(ctx, t)` is drawn on the frame, over the picture and outside its camera, so a
  transition or a director's push never moves it (a presenter in the corner); through a change of picture the leaving
  shot's layer crosses into the arriving one's, mixed as light is (`layerCrossfader` in
  `footprint-storyreel/transitions`), so the same layer in both shots stays exactly itself.
- **The built-in kits name what they draw**: a whiteboard item takes a `name` (one word), and the cartoon kit
  names its scenery as its camera shows it — `sun` (it sets with the evening), `shepherd`, `sack`, `pen`,
  `gate`, and `bulb` once the eureka shows. `examples/match` turns a whiteboard circle into the cartoon's sun
  and goes back through the shepherd's idea (the bulb) to the board, then checks the finished file.
- A `through` opening widens to the new picture's own edges (a round one squaring its corners as it goes), so
  nothing of the old picture shows through a gap before the last frame.
- **The contract**: a transition may say which things it looks for, `regions: p => ({from?, to?})`, and
  reads them in `draw(ctx, {…, boxes})`. The film finds each one once, when it is built (the leaving
  picture's at the change's first moment, the arriving one's at its last), so a frame stays a pure function of
  time; a name the picture does not have, or a thing off the frame, refuses, naming the names there are. A
  setting may be `{name: true}` (required) or `{name: true, default: null}`.
- `docs/transitions.png` redrawn with the two new rows.

### Acting: changes, not swaps
- **`footprint-storyreel/acting`**: `moodAt(keys, t)` acts a mood change the way an animator times a
  reaction — `anticipation` (the eyes close over the 0.1 s before the change and open over the 0.08 s after,
  so the face swaps while they are shut), a `take` (a damped swing up to the key's `take`, back past rest by
  12% of it, still at 0.4 s), a colour cross-fade `u` and a spring `settle`. `idleAt(t, {seed})`: breath,
  blink on an uneven rhythm, sway and a glance now and then, different for every seed so two characters never
  move in step. `follows(f, delay)`: the head follows where the eyes went. Keys out of order refuse.
- **One change at a time**: changes closer than one change takes to settle (max(fade, settle)) refuse, and so
  do two moods at one moment and timings that are not seconds above 0; a key that repeats the mood is no
  change. Every number a kit reads moves smoothly from frame to frame. `idleAt` refuses periods that are not
  seconds above 0 (`blinkEvery: Infinity` or `blinkFor: 0` never blinks) and finds the blink at any moment in
  the same time.
- **The cartoon kit acts**: the shepherd squints into his eureka, the face swaps under the squint and the head
  jumps and settles (it used to swap in one frame); each sheep blinks on its own rhythm. The pixel pins were
  re-recorded for this: 5 of the shepherd example's 24 pinned frames and 2 of the worlds example's changed.

### Reads, and a fairer reading pace
- **`reads`** on the story and on every stage (beside `intent` and `continuity`): what the viewer must take in,
  each `{what, at, min?, region?}`. `film.reads` lists them timed, with a `problem` when two overlap, when the
  shot ends before one lands, or when its `region` is not drawn then; `"reading": "refuse"` refuses them. A read's
  phrase is logged with its recipe path like every other line.
- **`"reading": {"rule", "pace": "letters"}`**: 1.5 s + a fifteenth of a second a letter (`LETTERS` in
  `footprint-storyreel/reading`), fairer to short labels than the words pace (still the default).

### Numbers shown in digits, said in words; listening back
- **Number slots**: a scene's `say: [[shown, spoken], …]` — the captions show `shown` ("16.67 ms"), the voice
  says `spoken` ("sixteen point six seven milliseconds"). The scene's text is what is spoken (`spokenText`,
  `sceneText`), a beat may name a phrase as shown or as spoken, and captions and caption files collapse the
  spoken run back into what is shown (`clock.shownWords(i)`). A slot not in the narration, out of order or
  spoken in digits refuses. `unsaidNumbers(storyboard)` lists digits without a slot.
- **The voice check in the record**: `makeFilm` reads the voice folder's `word-check.json` into
  `making-of.json` (`voice`: words scored low, words the listen-back did not hear, stale when older than
  the timings); `voiceCheck: 'refuse'` refuses a film with a word not heard (`readVoiceCheck` on
  `footprint-storyreel/pipeline`). The voice tools' check transcribes the audio freely and lines it up with
  the script, because forced alignment cannot see a dropped word.

### What a film is made from, and approving it
- **`film.inputs`**: what the film was made from, hashed (keys sorted first, so reformatting changes nothing):
  the storyboard, the timings, the recipe, the strings, the data, the theme, and every file it read through
  its root (code excerpts, a kit's `readFile`/`insideRoot`), by path. `making-of.json` lists them as `inputs`,
  with the pacing, the voice's audio (each file by name, length and bytes) and, with `makeFilm({code})`, a
  fingerprint of the kits' code.
- **`approveFilm({record, by, note?})`** approves a render as it was watched: from its making-of.json (the path
  or the object). **`makeFilm({…, approval})`** refuses to render anything else — once the film is compiled,
  before a frame is drawn — naming what changed (a file by its path) and the approver's own date;
  `making-of.json` keeps the approval and says what it does not lock (the render settings; the kits' code
  without a fingerprint). `checkApproval` is exported (`footprint-storyreel/approval` adds `stableJson`,
  `requireApproval`, `voiceHash`, `readApproval`, `unlocked`). Anything that is not an approval refuses as one.
- **`voiceCheck: 'refuse'`** also refuses a voice with no word check, one older than the voice's timings, or one
  that only aligned the words and never listened back.
- An approval is of the whole film: `making-of.json` says what part a render shows (`span`), and a render of a
  part refuses to be approved. A render the approval refuses leaves the approved render's narration folder as it
  was (the new one is paced aside and moved into place only once the film is allowed).

### Re-render only what changed
- **`segmentedVideo({store, recipe, code?, force?, samples?, parallel?})`** — a picture strategy for
  `renderFilm({…, video})` and `makeFilm({render: {video}})`: the film in segments (one per row of pictures,
  `film.rows`, from when each shot's entrance starts; rows under `minSeconds` join the one before), each kept
  in a store under a key built from what draws it on its own clock (its entries, the guess cards over it, its
  lines, words and notes, `film.inputs`, the frame settings, the code), reused when the key and a spot check
  of `samples` frames — painted as the video shows them, at the same places in the segment — match, drawn
  again otherwise or when `force` names it, then joined without re-encoding. A segment that moved is reused
  only when its frames did not move with the film's clock. The sound is mixed for the whole film every time.
  `result.video` (and `making-of.json`'s `picture`) says which segments were drawn, which reused, and why.
- **Every frame once**: a row whose entrance starts before the row ahead of it takes over from it (that row's
  entries join it), so the segments never overlap; with motion blur a segment that starts at a cut draws the
  row before it too. A segment lands in the store whole or not at all; a file cut short is never reused; when
  one segment fails the others stop; the default joiner runs the render's own FFmpeg.
- **Three seams**: the strategy (`wholeVideo()` — the default, one pass — or `segmentedVideo()`), the store
  (`folderStore(dir)`) and the joiner (`ffmpegJoin()`), each replaceable. `planSegments`, `segmentKey` and
  `codeFingerprint` (code, data, images and fonts, TypeScript too) are exported for tools that want the plan
  or the keys.
- **`makeFilm` draws the picture as a fan-out**: a `plan-picture` stage, then one footprintjs subflow per part
  (`render-picture`), then `render-film` joins and finishes; a whole-film render is one part.
- **`film.rows`**: the film as rows of pictures — when each starts to arrive, the recipe entries that draw it,
  and how it arrives (a pushIn film is one row).
- `renderFilm` is now `prepareRender` (the checked job and its one way to encode frames) → a strategy →
  `finishRender` (sound, mux, chapters, captions); the output is unchanged, and an FFmpeg that fails while
  encoding frames — or cannot start — now refuses instead of passing silently or crashing the process.

## 0.3.0 — shots planned like a film crew plans them; transitions as a collection; one film in every platform's shape

### Planning the shots (borrowed from how a film crew plans a shot)
- **`intent`** on the story and on every stage: what the shot is for, in one sentence (at most 140 characters;
  a second sentence refuses — one shot, one beat; abbreviations and initials are not sentence ends).
- **`continuity: {start, end}`**: the facts true when a shot starts and ends. The compile carries them forward
  in film order and refuses a shot whose start contradicts the story so far, naming the shot that last
  stated the fact and a fix that works (end the shot before it with the new fact).
- **Too much, too fast** (`film.watching`, the studio's list, `"watching": "refuse"`): more than 4 moments in
  2 s is a burst. Each shot's moment count is information (`film.shots[i].moments`), never a verdict.
- **Framing by name**: a director's push may aim `on` a thing the kit names (`regionsAt → {name}`), with
  `size` medium, close or insert; the zoom follows from the thing's size, and a framing that cannot be honoured
  (already too big, or too small for ×3) refuses, naming the framings that would work. Every world is ready
  before a push reads its regions. `Region.name` is new.
- **Listeners look at the speaker**: `clock.gaze(t, who)` (with `also` at a hand-over) and `clock.turns()`.
- `film` gains `shots` (in film order) and `watching`; the recipe gains `watching` (so `watching` can no longer
  be a host key); the new entry point is `footprint-storyreel/shots`. The engine now reads `intent` and
  `continuity` on the story spec and leaves them out of what the story kit gets; inside a world stage's
  `world` they refuse (they belong on the stage).

### Earlier, unreleased
- **The loudness flag says what to ask for** (`pipeline.mjs · loudnessRecord`): when one fixed gain was
  blocked by the true-peak limit, the making-of record's flag names the loudest target one gain can reach
  here (`I + (TP limit − measured peak)`, rounded down): "ask for loudness I -18.6 or lower to keep one fixed
  gain". No advice when the peak was not the cause.
- **Characters that talk** (`clock.mjs · makeClock`): a storyboard scene may name its `speaker` (`"speaker":
  "robot"`: a word; anything else refuses). The clock — the one a story kit is compiled with — answers
  `clock.speaking(t)`: `{scene, speaker, word, start, end}` while a word is being said, `null` between words
  and in a silent scene, so a kit moves the right character's mouth with the voice; `clock.words(scene)` lists a
  scene's said words on the film's clock. The voice step decides what `speaker` sounds like (the starter maps it
  to a voice profile); the engine reads it only here. Types: `StoryboardScene.speaker`, `Clock.words`,
  `Clock.speaking`.
- **Transitions: a collection, like a video editor's** (`src/transitions.mjs`, `footprint-storyreel/transitions`):
  a shot's `enter` names one of twelve — `cut`; dissolve `fade` · `dip` (`color`); wipe `wipe` (`from`) · `split`
  (`line`) · `clock`; `iris` (`at`); motion `push` · `slide` · `whip` (`from`); `zoom` (`at`); `page` — each with
  a family, a default length, ease and sound, and checked settings. Every entrance also takes `seconds`, `ease`
  (any name in the ease table; `back` and `spring` only where the frame's edge would not show: `slide`) and
  `sound` (a sound's name or `false`). A kit adds its own (`kit.transitions`), named in a recipe like a built-in
  one; a kit may not take a built-in name or another kit's. One drawing contract for all:
  `draw(ctx, {e, from, to, p, ghost, theme})` (`ghostPainter` is the see-through scratch picture the fade always
  used, now shared). `transitionSheet({catalog})` puts any collection on one PNG (the README's picture,
  `examples/transitions.mjs`); the studio shows it under **Transitions** (`load()` may return `kits`). `TRANSITIONS`,
  `TRANSITION_NAMES`, `transitionCatalog`, `readEntrance`, `CUT`. The five that shipped before draw the same
  pixels and make the same sounds (the pixel pins are unchanged). **Changed:** the refusal for an unknown
  entrance lists the collection (`enter must be a transition: cut, fade, …`), and `at` is now a setting of
  `iris` and `zoom` only — `{"type": "fade", "at": […]}`, accepted and ignored before, refuses.
- **One film, every platform** (`src/layout.mjs`, `footprint-storyreel/layout`): `renderFilm({…, layout})`
  renders the film as `landscape` 1920×1080 (YouTube, X, LinkedIn), `square` 1080×1080 (feeds), `portrait`
  1080×1350 (Instagram and Facebook feeds) or `vertical` 1080×1920 (Shorts, Reels, TikTok): a title band
  (`header: {title, sub?}`), captions burned in (`captions: true | {maxWords, size, box}`), and in portrait and
  vertical a 4:3 crop that follows the action (`crop: [{at: beat, x, width?}]`, eased; `width` up to 1600 shows
  the whole frame with paper above and below). The bands sit where the phone players leave room (in
  vertical, title, film and captions all between y 285 and 1460: under the app's top bar, above its text,
  the captions under the film so they never cover the picture), take the film's paper, ink and sans type
  (`film.theme`, new) unless the layout names `background`/`ink`, and move with `box`. A layout is data:
  unknown keys and misplaced bands refuse. Only landscape takes an `intro`. `compileLayout`, `FORMAT_NAMES`,
  `formatOf`, `cropWindow`. The result carries `format`.
- **Captions** (`src/captions.mjs`, `footprint-storyreel/captions`): built from the word times the film already
  has — never a silent scene's directions. `captionChunks(film, {maxWords, maxChars, breaks})` (a chunk takes
  one word more rather than leave a clause's last word alone); the word being said is highlighted
  (`captionAt`, `drawCaption`); the poster shows the title band without a caption. **Caption files**: `renderFilm({…, captionFiles: true | ['vtt'|'srt']})` writes
  `captions.vtt` / `captions.srt` beside the video on its clock (whole sentences, at most two lines of 42),
  for players that show their own captions; `captionFile(chunks, kind, {offset, from, to})`.
- **Motion blur** (`renderFilm({…, motionBlur: 4 | {subframes, shutter}})`): each frame the average of 2–16
  moments over `shutter` (default half) of its time; the bands and the poster are never blurred. Without a
  layout or motion blur a render is the same as before.
- **`spring`** joins the ease table: a closed-form damped spring (damping 0.7), overshooting about 4% and
  settling, exact at both ends.
- `makeFilm` writes the version it made into `making-of.json`: `version: {format, motionBlur?, captionFiles?}`.
  Examples: `examples/formats.mjs` (the hello film in all four formats), `examples/transitions.mjs`.

- **The compile record** (`record.mjs · recordSteps`, `film.mjs · compileSteps`): `compileFilm({…, record:
  true})` runs the compile as a footprintjs flowchart of five stages — read inputs, build worlds and stages,
  guesses and notes, checks, resolve lines — each running its own segment of the existing compile (the
  segments are one generator; with the record off they are simply drained, in the same order). Stages write
  small values only: `recipe`, `lines`, `world.<path>`, `stage.stages[i]`, `guess.guesses[n]`,
  `note.notes[i]`, `checks.*`, and `when.<recipe path>` = seconds for every line resolved. The run uses
  `writeProvenance: 'reads-prefix'`, so `sliceForKey` (footprintjs/trace) walks back from a line to the stage
  that read the scenes' seconds. The film carries `record: {narrative, snapshot}` (detached; survives
  structuredClone); a refused build's error carries `record` too. `record` other than true/false refuses.
  Off (the default) the return keys and the pixels are unchanged (the pixel pins are unchanged). The
  director's notes as applied are now computed just after the push notes are placed (before the reading
  check); nothing they read changed. `makeFilm` records the compile and writes its narrative to
  `making-of.json` under `compile`. Types: `CompileRecord`, `Film.record`, `CompileFilmOptions.record`. A
  benchmark: `node bench/compile.mjs [runs]` (median milliseconds per example, record off and on).

- **The kit context** (`film.mjs · kitContext`): a story kit that declares `context: true` is compiled as
  `compile(spec, context)`, one frozen object `{clock, motion, theme, root, library, labels, insideRoot,
  readFile}` (`library` and `labels` are empty until a recipe carries them). `readFile(path)` loads only from
  inside the root folder (`files.mjs · insideRoot`: a sibling folder or a link out refuses). The context has
  no way to draw the film. Older kits keep `compile(spec, clock, motion)`; the speed-note rule is the same for
  both; `context` other than true/false refuses. Types: `KitContext`, `ContextKit`, `StoryWorld`;
  `compileFilm` and `makeFilm` take both kinds of kit (two signatures, so an inline kit on today's contract
  keeps its contextual types).
- **Ready** (`film.mjs · readyOf`, `readyWorlds`): a world may return `ready`, a Promise (e.g. its images
  decoding); `compileFilm` waits for every one before drawing the recipe's `recalls` and before returning. A
  `ready` that rejects refuses the film, naming the world; one that is not a Promise refuses.
- **One ease table** (`src/ease.mjs`, `footprint-storyreel/ease`): `EASES` = `linear in out inOut back walk
  jump`, `easeNamed(name, where)` (an unknown name refuses, naming the eases). `inOut` is exactly the
  whiteboard's `ease`; `kits/whiteboard/board.mjs · ease` is now that curve under its old name, and
  `film.mjs` and `notes.mjs` read it from the table. No easing changed: the pixel pins are unchanged.

- **Silent scenes with directions** (`clock.mjs · directionTimings`): a storyboard scene may carry
  `"silent": [["the door opens", 1.0], ["Mia walks to the stall", 3.0]]` in place of `narration`. The clock
  treats a direction like a spoken phrase (`["open", "the door opens"]`, with `plus`, `edge`, `nth`);
  directions are never spoken. `directionTimings(scene, {tail?})` spreads each direction's words evenly
  over its seconds (alignment method `directions`); `evenTimings` uses it for silent scenes;
  `withDirections(storyboard, timings)` fills in the silent scenes a voice left out (used by `makeFilm`,
  `paceTimings` and `applyPacing`); `speechIndex` and `makeClock` read a silent scene's directions as its
  text (`sceneText`). A scene with both `narration` and `silent`, or neither, or a direction that is not
  `[words, 0.2..20 seconds]`, refuses with the fix (`clock.mjs · checkScene`). Pacing refuses a hold in a
  silent scene, naming it; the scene's tail still applies. `applyPacing` writes a generated silence
  (`silent-<scene>.wav`, at the voice's rate) when the voice folder has no audio for a silent scene, and
  `renderFilm` generates it when there is no pacing (`render.mjs · joinVoice`; a spoken scene with no
  audio refuses). The studio's transcript marks direction words `spoken: false` and shows them dim and
  slanted. `types/index.d.ts · Storyboard` allows `silent` (`Direction`, `StoryboardScene`). Existing
  films are untouched: the pixel pins are unchanged.

- **Loudness in two passes** (`render.mjs · muxWithLoudness`): `renderFilm` measures the whole mixed film
  (`loudnorm` with `print_format=json`), then sets it with one fixed gain from what was measured
  (`measured_I/TP/LRA/thresh`, `offset`, `linear=true`), so a quiet opening is no longer raised to the
  voice's level. `renderFilm`'s result carries `loudness: {type, target, measured, reason?}` — `type` is the
  normalization type FFmpeg reports for the second pass (`linear` or `dynamic`), or `skipped` — and
  `makeFilm` writes it into `making-of.json`, with a `flag` whenever the type is not `linear`. The target
  takes an optional `LRA`.
- **A render of only a silent opening works** (the BACKLOG bug): when the measurement finds no loudness
  (pure silence, `-inf`), normalisation is skipped instead of handing the AAC encoder NaN.
- **One fixed gain is kept for a wide range** (review round): with no `LRA` set, the second pass asks for
  the measured loudness range (rounded up, 7..50; `render.mjs · effectiveTarget`) — in linear mode
  `loudnorm` reads it only as a gate, so the hello film now comes back `linear` instead of `dynamic`. A
  perfectly steady sound (range 0, FFmpeg's "not measured") is sent as 0.1 and stays linear. A skipped
  pass names its real reason (silence, or `could not read: <fields>`); a missing or killed FFmpeg fails
  with its own error instead of "is this FFmpeg built with loudnorm?". The `loudness` option is checked
  (`render.mjs · checkLoudnessTarget`): I and TP required, LRA optional, each finite and in FFmpeg's
  range; any other key refuses with the fix (`loudness.lra is not a key: use LRA …`).
- **The recipe's top level is checked** (`film.mjs · checkRecipeKeys`): `story`, `whiteboard`, `pushIn`,
  `card`, `stages`, `guesses`, `notes`, `recalls`, `poster`, `reading`, `paperStyle`; any other key
  refuses with the list and the fix. A host application names the keys it reads itself in the new
  `hostKeys` option of `compileFilm` and `makeFilm` (e.g. `hostKeys: ['terms']`); the engine ignores them.
  Every known recipe was swept first: only a glossary under `terms` needs a `hostKeys` entry.
- **Sounds are checked when the film is built**, not only after rendering: a kit sound with an unknown
  name or a gain outside 0..1 refuses, naming the kit and the sounds there are (`sound.mjs · checkSound`),
  and a scene with more than 64 sounds refuses, naming the scene. One rule says which scene a sound falls
  in (`sound.mjs · soundsByScene`), used by both `compileFilm` and `renderFilm`.
- **Five new sounds**: `door`, `step`, `click`, `whoosh`, `crumble` (original procedural synthesis, short
  and quiet). Every sound has a default gain, and a sound event may carry `gain` (0..1) that overrides it;
  `compileFilm` keeps the gain of story-kit and stage-kit sounds in `film.sounds`. A gain is relative to
  its scene (a scene is scaled by one factor set by its loudest moment). The first five sounds produce
  the same samples as before (pinned in `test/sound.test.mjs`).
- **Files stay inside `root`, for real.** The root-folder check (`files.mjs · insideRoot`) compares real
  paths with `path.relative`: a sibling folder whose name begins like the root (`../film-private/x.ts`
  with root `/x/film`, which the old prefix check let through) and a symbolic link that leads out of the
  folder are refused, with a message that names the fix.
- **`frameHashes(film, {times})`** hashes the moments you name (seconds inside the film) instead of 24
  evenly spaced ones; anything else refuses.
- **Safety pins for the motion grammar's refactors** (no film draws a different pixel):
  - a new example, `examples/recap` (a recap strip of the film's own frames and a teaser), pinned in
    `test/golden.json` — nothing pinned the teaser before;
  - behaviour pins (`test/behaviour.json`): for every example film, `film.reading`, `film.moments()` and
    the refusal a push note gets across each change of picture;
  - the restore test runs on every example film and also checks compositing, shadow, filter and a
    leaked clip (a full-frame fill must reach the corners).
  - `examples/recap` also takes a director's cut into its code stage and a `summary` stage handed over to
    on the page, whose closing line is too short to read, so the behaviour pins reach the hand-over's
    settle (`film.mjs · arrivalOf`), a zero-length change and `film.reading`; a test fails if no pinned
    film carries them.
- `frameHashes` refuses two moments that round to the same millisecond (one would be lost), and `count`
  together with `times`; a bad moment that is not a number is quoted. `insideRoot` refuses a `root` that
  does not exist with a message naming the fix.
- README: screenshots shown as evidence are in scope; marketing polish is not.
- Code is tokenized with no time limit (`kits/paper/code.mjs · tokenize`): Shiki's 500 ms per-line
  limit made a busy machine tokenize the same code differently, or throw (`startIndex` of undefined).

## 0.2.0 — first release for other projects

- **Director notes** (`recipe.notes`): `speed` (every camera move), `cut` (a scene starts on a hard cut;
  also `enter: "cut"`), `push` (the camera pushes in on a point from one phrase to another). A note the
  film cannot honour refuses; `film.notes` and the making-of record list each as applied.
- **Preview studio** (`footprint-storyreel/studio`): a local, read-only page — scrub, play with the voice,
  click a drawing to see the recipe entry (and its line) that drew it; compiles again on save.
- **What drew this spot:** `film.regionsAt(t)`, `film.pointAt(t, x, y)`, and the recipe path on every beat.
- **Reading time:** `film.reading` lists lines shown for less than about 0.3 s a word; `"reading": "refuse"`.
- **Stills:** `film.moments()` (settled pictures and changes half way) and `contactSheet(film)`.
- **A poster:** `recipe.poster` names a frame; the renderer writes `poster.jpg` and makes it the video's first frame.
- Story kits receive `motion` (`{cameraSpeed}`) and may declare `motion: ['cameraSpeed']`, `regionsAt(t)`, `texts()`.
- A push-in that would still be running when the card moves aside now refuses the recipe.
- TypeScript types. The `hello` example's push-in is quicker (0.3 s rest, 1.8 s turn) so its caption can be read.

## 0.1.0

The engine as used by the AgentFootprint video course: storyboard + recipe → one seekable film,
whiteboard / paper / cartoon kits, worlds as shots with fades, wipes, irises and page turns,
pause-and-guess, a string table, pacing for voiced and silent cuts, pixel pins, a footprintjs making-of record.
