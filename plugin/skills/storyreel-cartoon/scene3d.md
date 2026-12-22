# A 3D scene: written as data, drawn by a renderer

Use this when the picture should be solid: things with weight, light and shadow, and a camera that flies between them. A
flat cartoon with depth is [perspective.md](perspective.md) and needs none of it.

The order of work, so nothing slow runs before it is worth it:
1. **Write the scene.** Who is in it, what they do, where the camera goes: `footprint-story/scene3d`. Things are parts and
   dials: `footprint-story/model3d`. It comes with StoryReel; an installer that hides what a package brings (pnpm) needs
   `footprint-story` added by name.
2. **Read what the planner says.** `plan.findings` names what is wrong and the fix, before a frame exists. Fix them first.
3. **Sketch it.** Flat faces, in seconds, nothing to install. Judge who stands where and when things move.
4. **Draw it.** Blender 4.2 or newer: light, shadow, a lens. A small size first, the full size once it is right.

In a film with a voice, go straight to [In a film](#in-a-film): the same scene in the recipe, and the same order.

```js run file=scene.mjs
import assert from 'node:assert/strict';
import {planScene3d} from 'footprint-story/scene3d';

const lamp = {paints: {metal: {colour: '#39424e', metal: 0.7}, light: {colour: '#ffd27a', glow: 0, lit: {on: 6}}}, dials: {on: 0},
  parts: [{turned: [[0, 0], [0.18, 0], [0.18, 0.03], [0, 0.03]], paint: 'metal'}, {bar: [[0, 0.03, 0], [0, 0.6, 0]], thick: 0.03, paint: 'metal'}, {ball: 0.12, at: [0, 0.68, 0], paint: 'light'}]};
export const scene = {seconds: 4, frame: [1280, 720], models: {lamp},
  props: [{name: 'floor', at: [0, -0.1, 0], size: [8, 0.1, 6]}, {name: 'lamp', model: 'lamp'}],
  acts: [{who: 'lamp', at: 1.5, set: {on: 1}, seconds: 0.4}],
  shots: [{at: 0, on: 'lamp', from: {azimuth: 20, elevation: 15}, size: 0.6, drift: 'in'}]};
const plan = planScene3d(scene);
assert.deepEqual(plan.findings.filter(f => f.level !== 'note'), []);   // each names its fix: take it before drawing
```

```js file=draw.mjs
import {blenderRenderer, renderScene3d, sketchRenderer} from 'footprint-storyreel/render3d';
import {scene} from './scene.mjs';
await renderScene3d(scene, {out: 'out/sketch', renderer: sketchRenderer(), width: 960});
const {frames, fps, drawn, kept} = await renderScene3d(scene, {out: 'out/scene', renderer: blenderRenderer(), width: 1280, quality: 'good'});
console.log(frames.length, fps, `${drawn} drawn, ${kept} there already`);
```

`frames` is a PNG for each frame, in order. Each is kept under a name made from all it shows, so drawing again costs
nothing, and an edit draws only the frames it changed: change one thing at a time and look. `quality` is `draft`, `good` or
`best`. A renderer that stops half way loses only its unfinished frames; run it again to go on.

## In a film

`scene3dKit` makes the scene a world of the recipe, between any two shots, with the voice, captions, music and an
entrance (`"enter": "iris"` opens on it in a circle). Give the models and the renderer to the kit, in code:

```js file=film.mjs
import {scene3dKit} from 'footprint-storyreel/kits/scene3d';
import {blenderRenderer} from 'footprint-storyreel/render3d';
import {scene} from './scene.mjs';
export const room = scene3dKit({models: scene.models});                                          // sketched: for drafts
export const drawnRoom = scene3dKit({models: scene.models, renderer: blenderRenderer()});       // for the film
```

```json
{"type": "world", "scene": "light", "enter": "iris", "world": {"kit": "scene3d",
  "props": [{"name": "floor", "at": [0, -0.1, 0], "size": [8, 0.1, 6]}, {"name": "lamp", "model": "lamp"}],
  "acts": [{"who": "lamp", "at": ["light", "switched on"], "set": {"on": 1}, "seconds": 0.4}],
  "shots": [{"on": "lamp", "from": {"azimuth": 20, "elevation": 15}, "size": 0.6, "drift": "in"}]}}
```

- **Times are phrases.** `at` is what the voice says (`["light", "switched on"]`), or seconds after the scene starts;
  `until` a later phrase, in place of `seconds`. Never write `seconds`, `fps`, `frame`, `words` or `models` in the world: the
  film, the render, the voice and the kit say them, and each is refused with where it goes.
- **Who speaks** is the storyboard's: a scene's `"speaker": "bolt"` moves the mouth of the `cast` member of that name.
- **Read `film.kitNotes`** (`npx storyreel check` lists them): what the planner found, each with its fix. Take them before
  drawing. A check, a sheet and the studio show the scene sketched, so they need no Blender.
- **Count before you draw.** `npx storyreel changes` says `stages[0]: 24 of 336 pictures to draw first`. An edit draws only
  what it changed, and a longer scene before it draws none. Sketch until it is right, then draw once.
- **Drafts and the film keep apart.** A sketch and a drawn picture have different names; so do two sizes. Drafts at a small
  size cost nothing later.
- A whole one: `node_modules/footprint-storyreel/examples/room3d/make.mjs`.

## What a drawing keeps

- `npx storyreel log --folder out/scene` lists the runs; `--run 1` says what the planner put right, how many frames were there
  already, and why it stopped.
- No Blender on the machine: the refusal says how to install it or name it. The sketch always works.
- One picture to look at: `renderScene3d(scene, {out, renderer, times: [1.7]})`.
- `node_modules/footprint-storyreel/examples/robot3d.mjs` is a whole one: a robot, a chest, and a video at the end.
- Not here yet: skin that bends, cloth, hair, pictures on a surface.
