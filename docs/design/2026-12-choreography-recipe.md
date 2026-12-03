# Choreography in the recipe: the author writes intent, the kit draws

Status: design, 2026-12-02, for review before any code. Round 4's second half of footprint-story's
`docs/design/2026-12-choreography.md` (section 9): StoryReel becomes the adapter between a recipe and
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
beside `compile`, `choreography(spec, {where, theme}) → {things, pieces, text, safe?, routeWidth?}`:
`things: {id: {role: 'stop' | 'device' | 'badge' | 'legend', box, owner?, ports?: {name: [x, y]}}}`, `pieces: {id:
{role: 'hero' | 'piece', size}}`, `text: {label: font, keyword: font}` (canvas font strings), all in **world px = the
kit's 1600 × 900 sheet** (a box off the sheet is refused: nothing past it is drawn). `frame` is the sheet; `safe` is
StoryReel's (`KEYWORD.safe`) unless the kit narrows it. StoryReel adds `measured`: each label's and key word's text is
drawn once, in its role's font, inside `owned(…)` on a recording `layer`, and the recorded mark's box is taken: the very
measure (`drawn/ink.mjs`) the drawn check applies to the kit's drawing, so the two boxes agree within the proven 1 px.

## 3. What the kit's draw receives

The plan is made after `choreography(spec)` and before `compile`. `compile(spec, {clock, …, choreography})` (context
form only) gets `{plan, at(t)}`: the frozen plan (routes' points, movers' times for a sound, the badge's cue) and the
sampler. Each frame StoryReel calls `draw(ctx, t, spot, now)` with `now = choreographyAt(plan, shown)` exactly as
footprint-story gives it (`{t, view, camera, pieces, labels, spots, change}`), each label given one StoryReel field,
`ink: {font, origin}`: `fillText(text, ...origin)` in that font lays the ink on `box`. Coordinates are world px; the
camera is StoryReel's (section 4), so the kit never applies `now.view`. The kit draws each piece at its box and alpha,
each plate, pointer, struck label and spot, and works out no motion. A world drawn without a plan gets no fourth
argument (byte-identical). **Ids are the plan's ids**: `owned(ctx, {id: 'hero', role: 'hero'})`, `{id: 'a', role:
'stop'}`, `{id: 'a→b', role: 'route'}`, `{id: 'name-b', role: 'label'}`, a plate as `{id: 'name-b.plate', owner:
'name-b', role: 'part'}`, so the critics read the plan's routes, key words and reactions against the marks of those
names with no mapping. StoryReel draws nothing for the kit this round: a planned thing the kit does not draw, or draws
while the plan has it gone, is said by the drawn check (`planned: "name-b" is on screen 3.1–6.0 s in the plan and the
kit draws no mark by that name`); a kit that draws one its own way may, and the critics judge what it drew.

## 4. The camera: the plan's views land as focus keys

The plan's framings go through the director's landing (`director/land.mjs` · `cameraTaken`, `applyPlacements`) into the
film's `focus` as camera keys, so one-camera turn-taking, flights (`flight/steps.mjs`), reduced motion and the record
are the ones every focus has. Two small additions to a focus key: `"view": "<framing>"` (a framing the planned world
gives, in place of `on`) and `at` in seconds. A plan lands as `{at: 0, view: "home", do: "cut"}`, then per push
`{at, view: "close-c", seconds: inSeconds}` and `{at: until, view: "home", seconds: backSeconds}`. A view `{z, tx, ty}`
is the focus framing `{cx: (sx − tx)/z, cy: (sy − ty)/z, z, sx, sy}` with (sx, sy) the safe area's centre: the point the
plan's `between` slides in a line, zoom by equal ratios, minimum jerk, same seconds (a test pins them equal mid-push);
a world hung under 1 gets it with the hang taken out, so the drawn record's `view` is the plan's.
**When the author also moves the camera** (their own `focus`, push notes, `camera` moves, a kit's `cameraMoves`):
**the hand-written camera wins**, StoryReel's standing law ("keys you write always win"). The plan's keys are kept in
`film.director` with why, and the check warns: `the plan's camera did not land: the recipe has its own focus (a film
has one camera); its labels were placed for home {z: 1.3, …} and close-c (10.4–15.5 s) · fix: leave the focus out, or
take the close beats out of story.choreography`. A framing StoryReel cannot draw as planned (under 1×, or moved in to
keep the frame covered, `flight/steps.mjs` · `covering`) is a warning naming it, never drawn silently otherwise.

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
  `choreography` while the recipe plans it is refused: one plan a world.
- **A film without the key**: nothing runs or is added; compile, record, pins and review byte-identical (row C26).

## 6. The record

The compile plans once, synchronously (`planChoreography`). `making-of.json` keeps `choreography` per planned world:
each mover, stand, callout, route and push with its `why`, the decisions and the findings, so "why does this label sit
on the left" is read in the build's own file (`callouts[k].why`: `left of "b": below lies device "crate" …`). `storyreel
check` runs `runChoreographyFlow` as it runs `motionRuns` (`check/flowrun.mjs`: bounded, a throw said, never failing
the check), keeps its record in the run log, and `storyreel log --run 1 --why callouts --choreography story` walks it
back (`why.mjs`, keys from `PLAN_STEPS`); a chart whose plan differs from the compile's is a `drift` line.

## 7. Case table (a test a row)

| # | input | what the author sees |
|---|---|---|
| C1 | the example, planned | compiles; plan check `passed` (no warning); drawn check `passed`, 0 warnings; `clean` |
| C2 | `at: ["trip", "the hero flies"]` (no such phrase) | refused: `story.choreography.beats[1].at: Phrase not in trip: "the hero flies"` |
| C3 | a go on a phrase shorter than its need | `warn … the plan warns: schedule: "hero" needs 0.60 s …` at `beats[1]`; it lands late, drawn as planned |
| C4 | a label with no clear place (every side blocked) | plan warn naming each side's blocker; placed where it overlaps least; drawn `labels-clear` agrees |
| C5 | a route with no one-bend way past a device | plan warn `route "a→b": no way with one bend clears device …`; least-bad drawn |
| C6 | a stop with no ports, used by a route; a device with none, used by no route | refused at `story.choreography.routes[0].from`: `stop "a" has no port "out" … give it ports`; the device accepted |
| C7 | the recipe's own camera `focus` + a planned `close` | hand focus wins; plan check warns `the plan's camera did not land …`; `film.director` keeps the keys with why |
| C8 | push notes, `camera` moves or a kit's `cameraMoves` + a plan | as C7, the why naming what moves the camera |
| C9 | the kit's draw at a flight's middle | `now.pieces[0].box` on the way, `travelling: true`; the drawn mark "hero" there (within 1 px) |
| C10 | a kit without `marks: true` | planned and drawn; plan findings listed; drawn check `not run`: the kit marks nothing |
| C11 | `story.choreography` on a kit that declares nothing | refused: `story.choreography: the kit "x" declares nothing to plan with — choreography: spec => ({things, pieces, text}) beside compile` |
| C12 | a planned kit compiled without `context: true` | refused, naming the fix |
| C13 | a kit that returns its own `choreography` field too | refused: one plan a world, naming both |
| C14 | a thing's box off the 1600 × 900 sheet; a label whose role has no font | refused naming the thing and the sheet; refused naming `text.label` |
| C15 | the same text twice in one font; 1,024 labels | measured once a (font, text), bounded by the intent's 1,024 |
| C16 | stops that fit only under 1× | plan warn: home under 1× cannot cover the frame, the camera holds 1×; drawn `home-frame` agrees |
| C17 | a close near the sheet's edge | warn: the close is drawn moved in N px to keep the frame covered |
| C18 | the kit draws no mark for a planned label | drawn warn `planned: "name-b" is on screen … and the kit draws no mark by that name` |
| C19 | each of the ten example faults | its critic's finding, as in 0.53.0 (faults the plan now prevents are drawn by the kit against it) |
| C20 | hostile: a getter at `beats[0].at` | refused naming that field; the getter never runs |
| C21 | hostile: 5,000 beats; `NaN` seconds; `at: ["trip", 42]` | refused naming `beats` (most 4,096), the field, the anchor's shape |
| C22 | hostile: `__proto__` and `constructor` as ids | read as data; no prototype touched |
| C23 | `accept: [{critic: "schedule", who: "hero", because}]` | the finding shown as a note, its reason kept |
| C24 | `log --why callouts --choreography story` after a check | the callouts and each why, walked back to the place step; a chart ≠ compile prints `drift` |
| C25 | `stages[2].choreography` | refused this round: the story world only (section 8) |
| C26 | every existing example, no key | compile, record, golden pins and review byte-identical |

## 8. Left out

Drawn roles for plates and pointers, the change beat and the hero (next round; the kit draws them now). A marked piece
as a name `regionsAt` gives, and `--witness` (a separate round). A world stage's plan: the planner judges the film's
opening on the film clock, so a later picture would be judged by an opening it is not in; the story only, for now.
