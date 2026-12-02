# kit-motion — motion by intent, for any piece

**Why:** a falling, thrown, swinging or sliding piece tuned by hand takes many tries and drifts from scene to scene,
and nothing checks it. The isometric kit's blocks move by intent: the author writes what happens, footprint-story's
intent decider (`footprint-story/human` · `planIntents`) decides the model, the duration from a law and the curve, its
critics say what reads wrong. This folder is that one path, shared: the isometric kit plans through `core.mjs`, and a
kit that draws its own pieces calls `planMoves` (`footprint-storyreel/kit-motion`). No second planner: one reader of
`wrap` / `model` / `accept`, one list plan, one set of timing rules, one record, one run for `storyreel check`.

```js
import {planMoves} from 'footprint-storyreel/kit-motion';
const moves = planMoves(spec.motion, {pieces: {card: {at: [360, -120], radius: 60}}, floor: 620, boxes: [WALL], clock, where, kit: 'cards'});
moves.poseAt('card', t);                                // {x, y, angle?, squash?, rope?} in the kit's px
return {...moves.world, summary: {motions: moves.summary}, draw(ctx, t) { /* draw at the pose */ }};
```

What the isometric kit adds on top (tiles, blocks, `reel:contact`, `reel:covers`, side-on planning of a roll on a floor
seen from a corner) stays in `src/kits/isometric/`. A drawing kit's frame is already side on, so its intents are
footprint-story's own keys in its own pixels, and its solid things (`boxes`) are read by footprint-story's own
`contact` critic. Full guide: the README's Kits section, "Motion by intent for your own pieces"; worked example:
`examples/kit-moves/`.

| file | one job |
|---|---|
| `core.mjs` | what every moving piece shares: `readIntentWords`, `planList`, `checkMoves`, `recordsOf`, `runOf`, `refusal` |
| `read.mjs` | a drawing kit's `motion` entries and `pieces`, checked: every refusal names the entry and the fix |
| `index.mjs` | `planMoves`: each entry made a footprint-story intent from where the piece is, planned, sampled at t (`poseAt`), its record, findings and run |
