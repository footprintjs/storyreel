# Choreography in the recipe: the author writes intent, the kit draws

Status: design, 2026-12-02; reviewed, its decisions folded in before the build (two camera modes, section 4). Round
4's second half of footprint-story's `docs/design/2026-12-choreography.md` (section 9): StoryReel becomes the adapter between a recipe and
`planChoreography(intent, kit)` / `choreographyAt(plan, t)` (footprint-story 0.44.0). Target: StoryReel 0.54.0.

**Why.** A kit film is hand-directed today: the example's kit writes when a name enters (`ARRIVE + .15`), where it sits,
where the hero stops, how it travels and the route's points. footprint-story now decides all of that from intent and
judges it. StoryReel reads the intent in its recipe voice, turns anchors into seconds, measures the texts, plans, hands
the kit the plan at t, flies the camera from the plan's views, and words what was found. It decides no place or time.

## 1. The author's side: `choreography` on the story

A film-owned key on the story entry, `story.choreography`, read and stripped before the kit's compile as `intent`,
`continuity` and `reads` are (`film/keys.mjs` · `PLAN_KEYS`). Its keys are footprint-story's intent **as written**
(`pieces`, `routes`, `labels`, `reactions`, `groups`, `accept`, `film`, `ends`, `strategies`, `beats` with the verbs
`go`, `show`, `hide`, `keyword`, `change`, `spot`, `close`), the precedent `kit-motion` set ("its intents are
footprint-story's own keys"). StoryReel's one translation is time. Every time field (`at`, `until`, the three
`change.beats`, `ends`) is an anchor, read as every StoryReel entry reads one:

| written | handed to the planner |
|---|---|
| `["scene", "phrase"]`, `{scene, phrase, nth}` | the phrase `[start, end]` as said (`clock.places`, the same match `clock.at` takes) |
| `["scene", "phrase", 1.5]`, `["scene", "{moment}"]` | a moment: `clock.at`'s one number |
| a number | a moment, seconds on the film clock (as camera moves and `kit-motion` take) |

`ends` left out is the story's last moment on screen (a phrase: its end). Refusals keep footprint-story's words, the
recipe path in front: `story.choreography.beats[3].to names "z": no stop is called that (stops: a, b)`.

Before (recipe and the kit's hand-timed lines) and after (recipe; the kit keeps only its still layout):

```js
// BEFORE  recipe.json: {"story": {"kit": "stops", "leaves": ["trip", "The hero travels"], "arrives": ["trip", "and then"]}}; kit.mjs:
//   const NAME = ARRIVE + .15, LIGHT = NAME + .6;  endX = B.x - R - W / 2 - 20;  heroX = t => startX + (endX - startX) * u;
//   names: [{id: 'name-a', at: [A.x - 70, Y + 120], from: 0, fade: .2}, {id: 'name-b', at: [B.x - 70, Y + 120], from: NAME, fade: .6}]
//   choreography: {plan: {routes: [{id: 'route', from: 'a.out', to: 'b.in', points: [out, into], width: 6}]}, framings: {home: {z: 1, tx: 0, ty: 0}}}
```
```json
{"story": {"kit": "stops", "choreography": {
  "pieces": [{"id": "hero", "starts": "a"}],
  "routes": [{"from": "a", "to": "b"}],
  "labels": [{"id": "name-a", "of": "a", "text": "Stop A"}, {"id": "name-b", "of": "b", "text": "Stop B"}],
  "beats": [
    {"show": "name-a", "at": ["trip", "The hero"]},
    {"go": "hero", "to": "b", "at": ["trip", "travels the route to the next stop"]},
    {"show": "name-b", "at": ["trip", "it answers"]}]}}}
```
## 2. The kit's side: `choreography` beside `compile`

A kit that takes a plan says what it draws still, as `direction` is declared: a function of the spec (or an object)
beside `compile`, `choreography(spec, {where, theme}) → {things, pieces, text, camera?, room?, safe?, routeWidth?}`:
`things: {id: {role: 'stop' | 'device' | 'badge' | 'legend', box, owner?, ports?: {name: [x, y]}}}`, `pieces: {id:
{role: 'hero' | 'piece', size}}`, `text: {label: font, keyword: font}` (canvas font strings), in world px. Two camera
modes, both first-class, chosen here:
- **`camera: 'sheet'`** (left out): the world is the kit's 1600 × 900 sheet (a box off it is refused: nothing past it is
  drawn), and StoryReel lays the sheet on the frame under the plan's view; the kit never applies it.
- **`camera: 'kit'`** with `room: [x0, y0, x1, y1]` (the world's bounds, within footprint-story's `worldMost`): a world
  larger than the sheet (a map several frames wide). Things may lie anywhere in the room (outside it: refused); home
  may zoom under 1 and a close in as far as the planner goes, with no warning for that alone; the kit applies `now.view`
  in its draw (frame = world × z + [tx, ty]), as a kit flying its own camera does today.

`safe` is StoryReel's (`KEYWORD.safe`) unless the kit narrows it. StoryReel adds `measured`: each label's and key word's
text is drawn once, in its role's font, inside `owned(…)` on a recording `layer`, and the recorded mark's box is taken —
the very measure (`drawn/ink.mjs`) the drawn check applies to the kit's drawing. A test proves it on the machine it runs
on: each of the example's texts, measured, equals the ink the kit then draws within 1 px.

## 3. What the kit's draw receives

The plan is made after `choreography(spec)` and before `compile`. `compile(spec, {clock, …, choreography})` (context
form only) gets `{plan, at(t)}`: the frozen plan (routes' points, movers' times for a sound or a badge's cue) and the
sampler. Each frame StoryReel calls `draw(ctx, t, spot, now)` — and `drawLayer(ctx, t, name, spot, now)` — with `now =
choreographyAt(plan, shown)` as footprint-story gives it (`{t, view, camera, pieces, labels, spots, change}`), each label
given one StoryReel field, `ink: {font, origin}`: `fillText(text, ...origin)` in that font lays the ink on `box`. When
the plan's pushes stand back (section 4), `now.view` and `now.camera` are home's. Coordinates are world px. The kit draws
each piece at its box and alpha, each plate, pointer, struck label and spot, and works out no motion. A world without a
plan gets no extra argument (byte-identical). **Ids are the plan's ids**: `owned(ctx, {id: 'hero', role:
'hero'})`, `{id: 'a', role: 'stop'}`, `{id: 'a→b', role: 'route'}`, `{id: 'name-b', role: 'label'}`, a plate as `{id:
'name-b.plate', owner: 'name-b', role: 'part'}`, so the critics read the plan's routes, key words and reactions against
the marks of those names with no mapping. StoryReel draws nothing for the kit this round.

## 4. The camera: the plan's view is the planned world's own camera

*Changed from the reviewed draft.* The draft landed the views in the film's `focus`. A film has one `focus`, one
strategy, its keys shared, so an attention-only focus (a spotlight, a dim, a pulse) would have taken the focus and
cancelled the plan's camera. The plan's view is instead the world's **own** camera, through the path a kit's
`cameraMoves` takes today, in both modes: sheet mode, StoryReel lays the sheet under `now.view` (inside the hang, as the
push-in's camera is laid, `film/world-drawing.mjs`); kit mode, the kit applies it and StoryReel tells the drawn record
(the sheet's stamp carries it), so the record's `view` is `now.view` in both. The regions a kit names are seen through
it too. The plan's pushes (in, hold, back) are the world's `cameraMoves`; a planned world owns its camera for the
director (its framing proposals do not land on it, `film/camera.mjs` · `ownCamera`), push notes take turns with it, a
camera move by name over a push is refused in today's words.
**When the author moves the camera too**: only a key that **moves** the camera competes — a `camera` focus key, a
camera move by name, a push note — and only while the planned world is on screen. Then the hand-written camera wins
(StoryReel's law: an author is never blocked from a move of their own): the plan's pushes stand back (not played, not
registered), home stays the world's framing, the author's camera plays over it, and the plan check warns: `the plan's
closes do not play: focus.keys[1] moves the camera while the story is on screen (a film has one camera) · fix: leave the
camera keys out, or the close beats`. An attention-only focus or emphasis competes with nothing.
**Sheet mode only**: a framing that shows the frame past the sheet's edge (home under 1, a close near an edge) is a
warning naming it and the fix `camera: 'kit' with a room larger than the sheet`.

## 5. The check

- **The planner's findings**: a new advisory review check, `choreography-plan` ("The plan keeps what was asked"),
  asked only by a film whose recipe plans a world. Kinds `choreography-plan` (warn) and `choreography-plan-note`;
  each worded at its entry and moment (a label, piece, route or beat named by `who` → its recipe path and its first
  planned moment; else the story's opening): `warn 0:01.2 trip · the plan warns: schedule: "hero" needs 0.60 s to reach
  "b" … · at story.choreography.beats[1] · fix: name a longer phrase in at`. `accept` keeps one as a note. Verdict
  answers `passed` or `not run`, never fails; the line counts both (`check/text.mjs`: one table of warn kinds and their
  words): `clean — no errors · 1 warning on the plan · 2 warnings on what the kit draws`.
- **The drawn check** reads the planned world's `choreography` field, which StoryReel sets to `plan.checkInput`
  (`{plan, framings}`, the shape `drawn/check.mjs` · `planOf` already reads). A kit that also returns its own
  `choreography` while the recipe plans it is refused: one plan a world. Two checks of its own, over the same samples:
  - *presence*: a planned piece or label whose plan alpha is at least 0.5 with no mark of its id, or a mark of a planned
    id at alpha 0.5 or more while the plan has it gone (alpha 0): `planned: "name-b" is on screen at 3.1 s in the plan,
    and the kit draws no mark by that name · fix: draw it inside owned(ctx, {id: "name-b", role: "label"}, …), at the box the plan hands the draw`;
  - *the view*: each declared thing's recorded frame box equals its declared world box under the frame's view (each
    edge within **1.5 frame px**); else, once a thing, where it is worst: `"a" is drawn at [x0, y0, x1, y1] at 4.5 s, and
    its declared box under the frame's view {z, tx, ty} is [x0, y0, x1, y1]: the kit draws under another view than the
    plan's · fix: apply now.view before drawing, and draw each thing at its declared box`. In kit mode this keeps "the
    record is what was drawn" true; in sheet mode it catches a declaration that is not the drawing.
  - *drawn* (review round): each planned piece's and label's box beside the plan's at t under the frame's view (1.5
    frame px, plus the sheet's own 1.5 px × zoom in sheet mode) and its alpha within 0.02. All of these judge a planned
    world only while it is on screen; an anchor past the story's screen time is refused, naming its scene.
- **A film without the key**: nothing runs or is added; compile, record, pins and review byte-identical (row C26).

## 6. The record

The compile plans once, synchronously (`planChoreography`). `making-of.json` keeps `choreography` per planned world:
each mover, stand, callout, route and push with its `why`, the decisions and the findings, so "why does this label sit
on the left" is read in the build's own file (`callouts[k].why`). `storyreel check` runs `runChoreographyFlow` as it runs
`motionRuns` (`check/flowrun.mjs`: bounded, a throw said, never failing the check), keeps its record in the run log, and
`storyreel log --run 1 --why callouts --choreography story` walks it back (`why.mjs`, keys from `PLAN_STEPS`); a chart
whose plan differs from the compile's is a `drift` line.

## 7. Case table (a test a row)

| # | input | what the author sees |
|---|---|---|
| C1 | the example, planned | compiles; plan check `passed` (no warning); drawn check `passed`, 0 warnings; `clean` |
| C2 | `at: ["trip", "the hero flies"]` (no such phrase) | refused: `story.choreography.beats[1].at: Phrase not in trip: "the hero flies"` |
| C3 | a go on a phrase shorter than its need | `warn … the plan warns: schedule: "hero" needs 0.60 s …` at `beats[1]`; it lands late, drawn as planned |
| C4 | a label with no clear place (every side blocked) | plan warn naming each side's blocker; placed where it overlaps least |
| C5 | a route with no one-bend way past a device | plan warn `route "a→b": no way with one bend …`; least-bad drawn |
| C6 | a stop with no ports, used by a route; a device with none, used by no route | refused at `story.choreography.routes[0].from`: `… give it ports`; the device accepted |
| C7 | a `camera` focus key on the story + a planned close | hand camera wins; pushes stand back; plan warn `the plan's closes do not play: focus.keys[0] moves the camera …` |
| C8 | a camera move by name, or a push note, on the story + a plan | as C7, naming the move or the note |
| C9 | an attention-only focus (`spotlight`, `pulse`) + a planned close | both play: the close is drawn, the veil over it; no warning |
| C10 | a kit without `marks: true` | planned and drawn; plan findings listed, with a note that the drawing is not checked against the plan; the drawn check is not asked (as for any kit that marks nothing) |
| C11 | `story.choreography` on a kit that declares nothing | refused: `story.choreography: the kit "x" declares nothing to plan with — …` |
| C12 | a planned kit compiled without `context: true` | refused, naming the fix |
| C13 | a kit that returns its own `choreography` field too | refused: one plan a world, naming both |
| C14 | sheet mode: a thing off the sheet; a label whose role has no font | refused naming the thing and the sheet; refused naming `text.label` |
| C15 | the example's labels, measured, then drawn by the kit | each recorded box (the kit's own draw, at the world's scale) equals the planned one within 1 px |
| C16 | sheet mode: stops that fit only under 1× | plan warn: home shows the frame past the sheet's edge · fix: camera: 'kit' with a room |
| C17 | kit mode: a world twice the sheet wide, home under 1, a close at the planner's most (×2.31; footprint-story caps a close at ×2.5) | planned and drawn clean: no warning for the zoom; the record's view is the plan's |
| C18 | kit mode: the same kit applying another view than `now.view` | drawn warn: `"a" is drawn at … : the kit draws under another view than the plan's` |
| C19 | kit mode: a thing outside the room; a room past `worldMost` | refused naming the thing, or the room |
| C20 | the kit draws no mark for a planned label | drawn warn `planned: "name-b" is on screen at … and the kit draws no mark by that name` |
| C21 | each of the ten example faults | its critic's finding, as in 0.53.0 (faults the plan now prevents are drawn by the kit against it) |
| C22 | hostile: a getter at `beats[0].at`; 5,000 beats; `NaN`; `at: ["trip", 42]` | refused naming the field (the getter never runs), `beats` (most 4,096), the anchor's shape |
| C23 | hostile: `__proto__` and `constructor` as ids | read as data; no prototype touched |
| C24 | `accept: [{critic, who, because}]` | the finding shown as a note, its reason kept |
| C25 | `log --why callouts --choreography story` after a check | the callouts and each why; a chart ≠ compile prints `drift` |
| C26 | every existing example, no key | compile, record, golden pins and review byte-identical |
| C27 | `stages[2].choreography` | refused: the story world only this round, and why |
| C28 | a planned kit with depth layers | `drawLayer` gets `now` too |

## 8. Left out

Drawn roles for plates and pointers, the change beat and the hero (next round; the kit draws them now). A marked piece
as a name `regionsAt` gives, and `--witness` (a separate round). A world stage's plan: the planner judges the film's
opening on the film clock, so a later picture would be judged by an opening it is not in; the story only, for now.
Built as written, with three readings (src/choreography/README.md): a kit-camera sheet's marks are recorded as drawn,
not rounded to its pixels or cut at its edge (else a moving view moves the world's boxes); a recipe's getters are read by
the compile's own copy of the recipe before any entry reader (the intent's reader never runs one); a planned kit that does
not mark its drawing gets a plan note, not a drawn verdict. Labels drawn at one size on screen whatever the zoom: the planner places labels in world px, so they scale with the
camera; a kit-camera film wants this, and it is a planner extension in footprint-story (its own round). Until then such
a kit hands its fonts in world px at its home zoom. A close past ×2.5 is footprint-story's `closeMost`, not StoryReel's.
