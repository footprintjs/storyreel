# Kits: the code that draws

The recipe is data and never runs; a **kit** is the code that draws what the recipe names. Keeping the two apart is
what lets the same recipe be checked, re-timed to a new voice, and reviewed as text: the kit only answers "what does
the world look like at second `t`".

## Three ways a kit draws

- **The story** (`recipe.story`, `{"kit": "<name>", …}`): one continuous world for the scenes before the first stage.
- **A world shot** (a stage `{"type": "world", "scene": "<id>", "enter": …, "world": {"kit": "<name>", …}}`): a kit
  drawn full screen for its scene, entering by a transition (`fade` when left out; `cut`, `wipe`, `iris`, `push`,
  `whip`, `zoom`, `page`, `through`, `match`, `torn`, `inkBleed` …: the README's Transitions table says what each
  means), or a move (`{"move": "soft-rise"}`). To let the person choose, open `npx storyreel studio`: its gallery
  plays every transition and tries it on a scene; the line they keep (`scene-05 enter torn`) is applied with
  `npx storyreel apply "scene-05 enter torn"` — cheaper than reading the recipe to edit it. What the shot is FOR,
  `"intent": "Show the gate left open."`, goes on the stage beside `world` (or on `story`), never inside `world` (the
  kit's own spec): ONE sentence of at most 140 characters, so a second sentence refuses (give it a shot of its own).
  `continuity` and `reads` sit there too (package README, "Planning the shots"). Every recipe has a `story`, the
  film's first shot: a recipe with none, `"story": null`, `"story": "whiteboard"` or a whiteboard with no `items` is
  refused, and the message names the fix, `"story": {"kit": "whiteboard", "items": []}` for an empty board (when the
  first scene is already a stage).
- **A stage kit** adds a stage type of its own (`{name, stages: {loop: {keys, compile, draw}}}`); see the package
  README, section "Kits".

Pass every kit the film uses: `compileFilm({…, kits: [myKit, cartoonKit]})` (and the same to `makeFilm`). The built-in
`whiteboard` kit needs no passing.

```js run
import assert from 'node:assert/strict';
import {compileFilm, evenTimings, cartoonKit} from 'footprint-storyreel';

// A story kit of your own: a sunrise. compile() runs once; draw(ctx, t) draws any moment.
const sunrise = {name: 'sunrise', story: {compile(spec, clock) {
  const up = clock.at(spec.rise);                                   // a phrase → its second
  return {hang: 1, draw(ctx, t) {
    const u = Math.min(1, Math.max(0, (t - up) / 3));
    ctx.fillStyle = '#ffd9a0'; ctx.fillRect(0, 0, 1600, 900);
    ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(800, 700 - 300 * u, 90, 0, 7); ctx.fill();
    ctx.fillStyle = '#6aa84f'; ctx.fillRect(0, 650, 1600, 250);
  }};
}}};

const storyboard = {title: 'Morning', scenes: [
  {id: 'dawn', silent: [['the sun comes up', 4], ['a new day', 2]]},
  {id: 'field', narration: 'A shepherd had sheep. Each morning a sheep went out through the gate.'}]};
const recipe = {
  story: {kit: 'sunrise', rise: ['dawn', 'the sun comes up']},
  stages: [{type: 'world', scene: 'field', enter: {type: 'iris', at: [800, 600]},
    world: {kit: 'cartoon', flock: {count: 3, out: {at: ['field', 'a sheep went out'], every: 1.2}, home: {at: ['field', 'through the gate'], every: 1.2}}}}]};
const film = await compileFilm({storyboard, recipe, kits: [sunrise, cartoonKit], timings: evenTimings(storyboard)});
assert.deepEqual(film.shots.map(s => `${s.where}: ${s.from}–${s.to} s`), ['the story: 0–6.8 s', 'stage field: 6.8–12.84 s']);
assert.deepEqual(film.regionsAt(9).map(r => r.name).filter(Boolean), ['sun', 'shepherd', 'sack', 'pen', 'gate']);   // what a camera can frame
// No story is refused, naming the empty board to give.
await assert.rejects(compileFilm({storyboard, recipe: {stages: recipe.stages}, kits: [cartoonKit], timings: evenTimings(storyboard)}),
  {message: /the recipe has no story.*"story": \{"kit": "whiteboard", "items": \[\]\} for an empty board/});
```

## What a story kit's compile returns

`compile(spec, clock, motion)` runs once per film: `spec` is the recipe entry (its keys besides `kit` are yours),
`clock.at([scene, phrase, seconds?])` turns a phrase into seconds, plus that many after it starts (an unknown phrase
refuses, naming it); a recipe names a moment the same way: `["field", "a sheep went out", 1.5]`. It returns:

| key | what it is for |
|---|---|
| `hang` | 1 fills the frame; 0.9 hangs it like a board on paper |
| `draw(ctx, t, spot)` | the world at second `t`, on a 1600×900 sheet. Required |
| `regionsAt(t)` | `[{box: [x0, y0, x1, y1], path, label, name?}]`: what is where, on the 1600×900 sheet. `path` says what drew it, relative to the kit's recipe entry (a click in the studio shows `story.<path>`); `label` is words for a person; a `name` is what a camera move, a push note, a focus or a `through`/`match` transition can frame |
| `parts(t)` | `{segments, regions?, apart?}`: the numbers the drawing is made from, so the review checks they hold together ([checks.md](checks.md#drawn-parts-hold-together)) |
| `texts()` | `[{text, from, to, gone?, path}]`: words it draws, for the reading-time check; its lines are claims too (a number in one needs a source), and `gone` (when a line's last ink goes, as an eraser ends) keeps an example scene's label up until then |
| `sounds` | `[{time, type, gain?}]`: `tap`, `slide`, `settle`, `question`, `chime`, `door`, `step`, `click`, `whoosh`, `crumble` |
| `layers`, `drawLayer(ctx, t, name, spot)` | depth, back to front, for orbit, dolly-zoom and rack-focus ([camera.md](camera.md#depth-layers)) |
| `cameraMoves` | `[{from, to}]`: seconds when the kit moves its own camera, so recipe camera moves take turns with it |
| `overlay(ctx, t)` | a **held layer** (a world shot's): drawn on the frame over the picture, outside its camera, so a transition or a push never moves it (a presenter in the corner, a title band); through a change of picture the same layer in both shots stays itself. In a kit that says `marks: true`, drawing on the frame outside `owned(…)` is not read by the choreography check (it says so): draw the overlay's pieces inside `owned` |
| `spotAt(t)` | a spotlight `{cx, cy, r, zoom, w}`, or null |
| `mouthsAt(t)` | `[{who, open}]`: mouths on screen, for the lip-sync check |
| `ready` | a Promise that settles once it can draw (images decoded) |

Declare `motion: ['cameraSpeed']` beside `compile` when the kit's own camera moves follow a director's speed note,
and `context: true` to be compiled as `compile(spec, {clock, motion, theme, root, readFile, insideRoot, …})`;
`readFile` loads files only from inside the film's root folder. An approval locks a kit's code through
`codeFingerprint`, which follows its imports and its `new URL('…', import.meta.url)` assets; a kit that loads files
another way (`readFile`, a path built at run time) should have that folder named in `codeFingerprint([…])` too, with
`extensions` for files that are not code, JSON, fonts or images (an audio sample, a `.txt`, a shader): a folder hashes
only those by default ([release.md](release.md#approve-the-film-that-was-watched)).

A kit says where its drawing code lives with `sources: {entry: spec => [files], shared?: [files]}` beside `story`
(files as paths or `new URL('./shots/x.mjs', import.meta.url)`; `spec` is what `compile` gets): every render keys each
cached piece by the files of the entries it draws, so editing one shot redraws only the pieces that show it (what they
import from StoryReel by its content, never its version: a release that changes none of it keeps the pieces). Without
it, a piece the kit draws is keyed by `makeFilm`'s `code`, or only spot-checked.

A world whose pictures take long to draw (another program draws them) says `pictures: true` beside `compile` and returns
`pictures: {from, make(job), key(spans, made)}`: a render makes the ones it shows before its first frame, and `draw` only shows
them, at once. The kit's `context.shown` is `{from, to}`, when its world is on screen. `scene3d` is such a kit
([scene3d.md](scene3d.md#in-a-film)); the package README, section A 3D scene in a film, says what each part is given.

Words a kit draws that claim nothing (line numbers, a step counter) go inside `footprint-storyreel/decorative` ·
`decorative`, and code inside `code`, so the numbers check reads them rightly ([checks.md](checks.md#every-number-has-a-source)).

## Pieces of your own that move by intent

A kit that draws its own pieces (a parcel on a cable, a card on a desk) moves them by intent with
`footprint-storyreel/kit-motion` · `planMoves` — the isometric kit's planner, not a second one. The recipe writes what
happens; footprint-story decides the model, duration and curve; the kit draws the piece where `poseAt` puts it. Never
hand-time a fall, a spring or a wind-up in a kit: write the move.

```json
{"story": {"kit": "cards", "pieces": {"card": {"at": [360, -120], "radius": 60}},
  "motion": [{"piece": "card", "do": "fall", "at": ["desk", "A card drops"], "model": {"name": "bounce", "squash": 0.2}},
             {"piece": "card", "do": "slide", "to": [900, 560], "wrap": [{"wrapper": "anticipate"}, {"wrapper": "follow-through"}]},
             {"piece": "card", "do": "slide", "speed": 700, "at": ["desk", "bumps into the wall", -0.4]}]}}
```

```js
import {planMoves, shadowOf, drawShadow} from 'footprint-storyreel/kit-motion';
export const cardsKit = {name: 'cards', story: {context: true, compile(spec, {clock, theme, where}) {
  const moves = planMoves(spec.motion, {pieces: spec.pieces, floor: 620, boxes: [{x: 1240, y: 420, w: 50, h: 200}], clock, where, kit: 'cards'});
  return {hang: 1, ...moves.world, summary: {motions: moves.summary}, draw(ctx, t) {
    const p = moves.poseAt('card', t);                 // {x, y, angle?, squash?: {sx, sy}, rope?} in the kit's px
    drawShadow(ctx, shadowOf(p, {floor: 620, radius: 60}), theme.palette.ink);   // optional: a ground shadow from the pose
    /* draw the card about (p.x, p.y), squashed about its foot, as wide as its radius */ }};
}}};
```

- `do`: `fall` (lands on `floor`), `throw`, `hang` (`from`: its pin), `settle`, `reach`, `roll` and `tumble` (need the
  piece's `radius`), `slide` (`to` or `speed`, + right); `wrap`, `model`, `accept` as an isometric world's. `at` is an
  anchor or seconds. A move starts where the piece's last ended; one move at a time a piece.
- The point moves as a body of the piece's radius: a fall rests `radius` above the floor, a slide stops with its edge on
  a box. `boxes` are read by footprint-story's `contact` critic (a throw through a wall is a finding).
- Spreading `moves.world` hands the film `motionRun`, `motionFindings`, `motionIntents`: findings reach `storyreel check`
  under the kit's scene (`story.motion[3]`), `accept` keeps one as meant, and `storyreel log --run 1 --why duration-0
  --motion story` answers. Refusals name the entry and the fix. Worked example: `examples/kit-moves/`.

## What your kit draws, seen by the checks

The review cannot see a kit's own drawing unless the kit names it. Wrap each piece in `owned` and say `marks: true`:
`storyreel check` then runs footprint-story's choreography critics over what was really drawn (each box, alpha, owner,
role and a digest of the drawing, recorded call by call) — one mover at a time, labels clear of devices and the hero, a
part fading with its owner, a resting piece beside its stop, routes, the home frame, the hero's size, key words held,
rests. Its findings are advice, never an error: a warning starts `warn` ("what the kit draws warns") and the
verdict line counts them (`clean — no errors · 2 warnings on what the kit draws`); what the record could not see (a plain
canvas, a filter, an overlay) is a note naming the pieces.

```js
import {owned, layer} from 'footprint-storyreel/drawn';
export const stopsKit = {name: 'stops', story: {context: true, marks: true, compile(spec, ctx0) {
  return {hang: 1,
    choreography: {plan: {routes: [{id: 'route', from: 'a.out', to: 'b.in', points: [[306, 470], [1204, 470]], width: 6}]}, framings: {home: {z: 1, tx: 0, ty: 0}}},
    draw(ctx, t) {
      owned(ctx, {id: 'ground', role: 'ground'}, () => { /* the background */ });
      owned(ctx, {id: 'route', role: 'route'}, () => { /* the line */ });
      owned(ctx, {id: 'plug-a', owner: 'route', role: 'part'}, () => { /* a plug: fade it with its route */ });
      owned(ctx, {id: 'hero', role: 'hero'}, () => { /* the hero */ });
    }};
}}};
```

- Roles: `hero`, `piece`, `stop`, `badge`, `device`, `route`, `part`, `label`, `keyword`, `legend`, `ground`
  (`DRAWN_ROLES`). A part names its `owner`, or is drawn inside its owner's `owned`. **Mark the background** (`ground`):
  drawing left outside any mark on the world's sheet is an unowned mark every check sees but none can name.
- `owned` is a scope: what `fn` sets (transform, alpha, clip, styles) ends with it, also when it throws. Apply the
  camera **before** `owned`: a zoom inside it is part of the piece's drawing, and every camera move reads as a change.
- An offscreen picture: make it with `layer(ctx, w, h)` and draw it within the frame; a plain canvas stamped is one
  opaque mark (its content unseen), as are `putImageData` and filters other than one blur.
- What the drawing cannot say goes in the world's `choreography`: `plan` (routes in world px with their ports and
  width, `reactions` `[{of, mark, because}]`, `plannedRests`, `keywords` `[{id, text, rides}]`, `moments`, `film`) and
  `framings` (`home`). `drawnAt(film, t)` shows one frame of the record. Worked example, one deliberate fault per critic:
  `examples/choreography/` (`node examples/choreography/make.mjs plugs-black`). The folder's README:
  `node_modules/footprint-storyreel/src/drawn/README.md`.

## The laws a kit keeps

- **A pure function of time.** `draw(ctx, t)` draws any moment in any order the same way: no state carried from
  the frame before, no `Date.now()`, no random numbers without a fixed seed. Work everything out in `compile`.
- **One context, every frame.** A review draws every moment on the same `ctx` object, reset to new before each
  frame (`ctx.reset()`): keep nothing on the context (a property of your own, a map keyed by it) and never compare
  contexts across frames — nothing carries over from the frame before.
- **Times from phrases.** A second written in the code drifts when the voice changes; `clock.at` does not.
- **Leave the canvas as you found it.** `ctx.save()` and `ctx.restore()` around any transform, alpha, shadow,
  filter or clip.
- **Motion that holds still reads as a slideshow.** Keep something alive in every shot (a cloud, a blink, an idle
  breath: `idleAt` in [motion.md](motion.md#acting-a-character-who-thinks)).

## The built-in cartoon world

`cartoonKit` draws a shepherd, his sheep, a stone pen and a gate, hills and a sky that turns to evening. Its spec
(every time a phrase): `flock: {count, missing?, out: {at, every}, home: {at, every}}` (required), `evening`,
`eureka: {at, text?}`, `spots: [{from, to, at: [x, y], r, zoom}]`, `captions: [{at, until, text}]`, and its own
camera keys `camera: [{at, to: [x, y], zoom}]` (inside `story`; the recipe's top-level `camera` list is the
camera moves of [camera.md](camera.md)). It names `sun`, `shepherd`, `sack`, `pen`, `gate` and, after the eureka,
`bulb`, and gives its parts (the shepherd's arms and staff, each sheep's legs). The complete example is
`node_modules/footprint-storyreel/examples/shepherd/` (`make.mjs`, `storyboard.json`, `recipe.json`).

## A figure: the pose and its points

`footprint-storyreel/kits/cartoon/figure` · `drawFigure(ctx, pose, {floor, size, colors?})` draws a round-headed figure
from a **pose**, standing on `floor` (its y, px), `size` px tall; `colors` overrides `FIGURE_COLORS` (`skin`, `shirt`,
`legs`, `shoes`, `ink`). A pose comes from a planned walk (`footprint-storyreel/pose` · `walkSource`), from a video
([mocap.md](mocap.md)), or from your own code; the main path's `farm.mjs` ([SKILL.md](SKILL.md)) is a whole kit.

- **The pose** (`footprint-storyreel/pose` · `POSE_KEYS`): `x` (the body's place on the floor, px), `lift` (px up from
  standing; − sinks), `lean` (radians, + toward the way it faces), `feet: [{x, lift, angle}, {x, lift, angle}]` (a foot
  with `lift` 0 is on the floor; `angle` is its roll, + toes up), `swing` (the arms' swing, −1…1), `turn` (0 facing
  us … 1 turned along the way), `facing` (1 walks toward +x, −1 toward −x), `walking`, `phase`. `checkPose(pose)`
  names every key a pose gets wrong.
- **`joints`** (optional): `{torso?, neck?, arms?: [{shoulder, elbow}, {shoulder, elbow}], legs?}`, in radians from
  hanging straight down, + forward (the way it faces); `arms[j]` is on `feet[j]`'s side. `drawFigure` bends the arms and
  the neck by them; the legs are always solved to reach the feet. Without `arms`, an arm swings with the walk: shoulder
  ±0.5 × `swing`, elbow 0.25 (its rest bend). Start a gesture from those values, or it pops. The bones, in torso
  lengths (`unit`): upper arm 0.55, forearm 0.5, thigh and shin 0.85 each, neck 0.2, head radius 0.32; so a hand is at
  most 1.05 units from the shoulder. There is no helper that puts a hand at a point: work out the two angles, or try
  values and read `figureAt(...).hands` back.
- **`turn` is not `facing`.** A walk turns to go (`turn` 1) and back to us once it settles (`turn` 0), but `facing`
  keeps its sign: the figure is still drawn side-on toward `facing`, and "forward" for every joint is that way. `turn`
  moves only the eye.
- **The points** (`figureAt(pose, {floor, size})`, px on the sheet): `hip`, `shoulder`, `head` (`{x, y, r}`), and per
  side `knees`, `feet`, `elbows`, `hands` (two each, `[j]` on `feet[j]`'s side); `near` is the side drawn in front,
  `unit` one torso length in px (0.3<!-- TORSO_SHARE --> of `size`). Use them for `regionsAt`, `parts`, and anything drawn on the figure
  (a hat at `head`, a bag at `hands[near]`), from the same pose `draw` uses.

```js run
import assert from 'node:assert/strict';
import {walk} from 'footprint-storyreel/walk';
import {walkSource, checkPose} from 'footprint-storyreel/pose';
import {figureAt, FIGURE_COLORS} from 'footprint-storyreel/kits/cartoon/figure';

const her = walkSource(walk({from: 150, to: 1100, start: 0, size: 300}));
const pose = her.poseAt(2), p = figureAt(pose, {floor: 760, size: 300});
checkPose(pose);                                       // a pose of your own: it throws, naming each key that is wrong
assert.equal(p.unit, 90);                                     // one torso length: 0.3 of size
assert.deepEqual(Object.keys(p), ['hip', 'shoulder', 'head', 'knees', 'feet', 'elbows', 'hands', 'near', 'unit']);
assert.equal(p.near, 1);                                      // walking toward +x, feet[1]'s side is drawn in front
assert.equal(p.feet[0].y, 760 - pose.feet[0].lift);           // a foot is where the pose puts it: a hat goes on p.head
assert.deepEqual(Object.keys(FIGURE_COLORS), ['skin', 'shirt', 'legs', 'shoes', 'ink']);
```

## The whiteboard

`{"story": {"kit": "whiteboard", "items": [{"at": ["story", "a shepherd"], "dur": 1.2, "draw": [["figure", 300, 620, 1.1]]}]}}`:
marker drawings drawn by hand (`figure`, `robot`, `rect`, `line`, `ellipse`, `bubble`, `tick`, `arrow`, `poly`),
handwriting (`write`), a eureka, erasers and spotlights. `node_modules/footprint-storyreel/examples/hello/` is the
smallest whole film with it.

Write what to draw, `at` and `dur`; footprint-story decides the stroke order (top left first, a shared corner once,
the fewest strokes the corners allow), the pen's pace and its lifts, and the drawing lands on its `dur`. The critics
(`pen-lifts`, `stroke-order`, `hatch-gaps`, `pace`) are wired into `storyreel check`'s `motion` check. The order ones
cannot fire on a board's drawings (footprint-story always draws a board's lines in the fewest strokes, outline first,
and a board sends no fills). `pace` warns of a `dur` too short for a hand (past 2× a hand's pace: a figure at 0.05 s
runs 34.3×), and its fix names the dur it needs (`give it "dur": 0.86 or more (1.72 draws it at a hand's own pace)`):
give the drawing that, or `accept: ["pace"]` when the speed is meant. Lines that meet should share the corner point, so the pen
runs on. Ask why with `storyreel log --run 1 --why duration-0 --motion story` (k counts the drawings: each draw
item and each eureka, in order; words have none). `size` is the marker's width, 0.25 to 20.
