# choreography — the author writes intent, the kit draws

`story.choreography` in a recipe. Round 4's second half of footprint-story's `docs/design/2026-12-choreography.md`
(section 9); this package's design note is `docs/design/2026-12-choreography-recipe.md`.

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

```js
export const stopsKit = {name: 'stops', story: {context: true, marks: true,
  choreography: spec => ({things: {a: {role: 'stop', box: [240, 410, 360, 530], ports: {out: [360, 470]}}, b: {…}},
    pieces: {hero: {role: 'hero', size: [150, 90]}}, text: {label: '600 28px sans-serif'}}),   // what it draws still: world px
  compile(spec, {choreography: {plan, at}}) {
    return {hang: 1, draw(ctx, t, spot, now) { /* each piece at now.pieces[i].box, each label at its ink.origin, the routes along plan.routes */ }};
  }}};
```

## Why

A kit film was hand-directed: the kit wrote when each name entered, where it sat, where the hero stopped, how it
travelled, each route's points and each camera key. footprint-story now decides all of that from intent
(`planChoreography`) and judges what was drawn (`checkChoreography`). This folder is the adapter, and decides no place
and no time: it reads the intent in StoryReel's voice (anchors become seconds through the film's own clock), builds the
planner's kit argument from what the kit declares, measures each text with the drawn record's own measure, hands the
kit's draw the plan at t, lays the plan's view on the world as its own camera, and words what the planner could not do.

**One word, four places.** `choreography` is the recipe's key (the intent), the kit's declaration beside `compile` (what
it draws still), the world's field the drawn check reads (`{plan, framings}`: for a planned world, the plan's
`checkInput`, set by the film), and the review's check (`choreography`, what the kit draws; `choreography-plan`, what the
planner could not do).

## The files

| file | one job |
|---|---|
| `read.mjs` | a caller's value copied as plain data before anything reads it: own stored fields only, a getter refused (never run), every list bounded |
| `intent.mjs` | the recipe's intent read: footprint-story's keys as written, every time field an anchor turned into seconds (a phrase `[start, end]`, a moment one number) |
| `kit.mjs` | the kit's side read: `choreography(spec)` → things, pieces, fonts, the camera mode and its room |
| `measure.mjs` | each label's and key word's text measured by the drawn record (drawn once in its font inside `owned`), and where the kit lays its ink |
| `camera.mjs` | the plan's view as the world's own camera: the author's camera keys that compete (and only they), the pushes as `cameraMoves`, a sheet's edge |
| `world.mjs` | the plan made before the kit is compiled, and the world drawn with it: the draw's last argument, `choreography`, `cameraMoves` |
| `findings.mjs` | the planner's findings as the review's: at their entry in the intent and their moment; the `choreography-plan` check |
| `record.mjs` | what making-of.json keeps of a plan: every part with its why |
| `run.mjs` | the plan made again as a footprintjs chart, for `storyreel check`'s record and `log --why … --choreography story` |

## Readings (where the note left a choice, or the build had to differ)

- **Two camera modes, one path.** `camera: 'sheet'` (the default): the world is the 1600 × 900 sheet and StoryReel lays
  the sheet on the frame under the plan's view (inside the hang, as the push-in's camera is laid). `camera: 'kit'` with a
  `room`: the kit applies `now.view` in its draw, and StoryReel tells the drawn record the view (`drawn/tap.mjs` ·
  `insideView`), so the record's `view` is the plan's in both. The pushes are the world's `cameraMoves` in both; a planned
  world owns its camera for the director all through (its framing proposals never land on it).
- **Not the film's focus** (the reviewed draft's way): a film has one focus, so an attention-only focus would have taken
  it and cancelled the plan's camera. Only a key that moves the camera competes — a `camera` focus key, a camera move by
  name, a push note — and only while the story is on screen: then the author's camera wins, the plan's pushes stand back
  (not played, not registered), home stays, and the plan check warns.
- **A kit-camera world is recorded as drawn**: its marks are not rounded out to the sheet's whole pixels nor cut at the
  sheet's edge (the sheet is the frame there; under a moving view those would move the world's boxes where nothing moved).
  Within the drawn record's 1 px rule.
- **Ink**: a label is measured at (0, 0) in its font, default alignment and baseline; the sample hands
  `ink: {font, origin}` so `fillText(text, ...origin)` lays the ink on the planned box (within 1 px: the example's test).
- **Sizes a kit hands** (`measured: {id: [w, h]}` beside `text`): a text the kit draws its own way — a sign, words fitted
  to a box — is not measured and gets no `ink`. It is also how a test states sizes that no machine's glyphs change
  (`test/fixtures/sizes.mjs`): a claim about the plan must not depend on the fonts of the machine running it.
- **On screen only.** Every time the intent anchors must fall while the story is on screen (to the scene before its first
  stage, or a pushIn's board end): past it, refused naming the scene it lands in. The drawn check judges a planned world's
  samples only while it is on screen.
- **The story only.** footprint-story judges a film's opening on the film clock; a later world is not in it. A world stage
  with `choreography` is refused, saying so.
- **The recipe's getters**: the intent's reader never runs one, but a recipe as a whole is copied (strings, cast) before
  any entry is read, as every recipe entry is; a getter in a recipe is read there, as before.
- **A close past ×2.5** is footprint-story's `closeMost`, not StoryReel's: a kit camera takes any view the planner gives.

## Bounds

The intent's lists are footprint-story's bounds, refused before they are read (4,096 beats, 64 pieces, 1,024 routes,
labels and reactions, 64 accepts); a copy holds at most 200,000 values, 12 deep. At most 8,192 texts are measured, each
(font, text) once a process. The plan is made once a compile (the director's probe shares it). The drawn check's two
planned checks walk the samples it already read, once a name and a kind; the chart run is bounded by
`check/choreographies.mjs` (60 s, four worlds).
