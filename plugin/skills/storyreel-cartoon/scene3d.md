# A 3D scene: written as data, drawn by a renderer

Use this when the picture should be solid: things with weight, light and shadow, and a camera that flies between them. A
flat cartoon with depth is [perspective.md](perspective.md) and needs none of it.

The order of work, so nothing slow runs before it is worth it:
1. **Write the scene.** Who is in it, what they do, where the camera goes: `footprint-story/scene3d`. Things are parts and
   dials: `footprint-story/model3d`. It comes with StoryReel; an installer that hides what a package brings (pnpm) needs
   `footprint-story` added by name.
2. **Read what the planner says.** `plan.findings` names what is wrong and the fix, before a frame exists. Fix them first.
3. **Check it.** `npx storyreel check3d scene.mjs` for a module that exports `scene`: one picture, `out/scene.check.png`, from four sides,
   at eight moments and close to the first eight faults, and a numbered list: `"cup" floats 2 cm above "table"`, and what to do. Mend each, or know why it is
   meant, and check again. Of two things that stand on one ground, an apple in its bowl or someone on a chair, the way out it names can be the wrong one: look at
   the close picture first. Then look at the whole sheet: it says what it found, and cannot see all (a cloth, a moment between two looks).
4. **Sketch it.** Flat faces, in seconds, nothing to install. Judge who stands where and when things move.
5. **Draw it.** Blender 4.2 or newer: light, shadow, a lens. A small size first, the full size once it is right.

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

The check in code is `const {file, text, findings} = await checkSheet3d(scene, {out: 'out'})`, from the same place. Lengths are in metres; for a scene
written in centimetres give `metres: 0.01` (`--metres 0.01`).

`frames` is a PNG for each frame, in order. Each is kept under a name made from all it shows, so drawing again costs
nothing, and an edit draws only the frames it changed: change one thing at a time and look. `quality` is `draft`, `good` or
`best`. A renderer that stops half way loses only its unfinished frames; run it again to go on.

A character with legs walks there on them: `{who: 'robo', at: 1, to: [2, 0, 0], by: 'walk'}`. Leave the seconds out, for its
legs say how long it takes, and its feet stay where they stand. Its model says where they start (`body.legs`; `robotLimbs`
of `footprint-story/model3d` makes some). `follow: true` on the shot keeps the camera with it.

## Places in words

Say what a thing stands on, and leave the height to the planner, which knows the shapes:

```js run file=desk.mjs
import assert from 'node:assert/strict';
import {planScene3d, poseAt} from 'footprint-story/scene3d';
const paints = {p: {colour: '#8a6242'}}, box = (w, h, d) => ({paints, parts: [{box: [w, h, d], at: [0, h / 2, 0], paint: 'p'}]});
const scene = {seconds: 5, models: {table: box(1.2, 0.74, 0.6), book: box(0.24, 0.04, 0.17), phone: box(0.08, 0.01, 0.16), mug: box(0.08, 0.1, 0.08)},
  props: [{name: 'table', model: 'table'}, {name: 'book', model: 'book', at: {on: 'table', off: [0.2, 0]}, turn: 12}, {name: 'phone', model: 'phone', at: {on: 'book'}},
    {name: 'mug', model: 'mug', at: {beside: 'book', side: 'right', gap: 0.05}}],
  acts: [{who: 'book', at: 1, to: {on: 'table', off: [-0.3, 0.1]}, seconds: 1}],   // the phone goes with it
  shots: [{at: 0, on: 'table', from: {azimuth: 20, elevation: 25}}]};
const plan = planScene3d(scene), high = t => poseAt(plan, t).props.phone.at;
assert.ok(Math.abs(high(0)[1] - 0.78) < 1e-3 && Math.abs(high(4)[0] + 0.3) < 1e-3);
```

- **`{on: 'table', off: [right, forward]}`** lets it down until it touches: on a flat top, or a glass's thin rim. **`{beside: 'book', side: 'right', gap: 0.05}`**
  stands it next to that one, on the same ground.
- **On one part**, by the name its model gives it: `{on: 'shelf', part: 'low board'}`. **On a side**: `{on: 'wall', side: 'front', off: [0.5, 0.3]}` hangs it there, half a metre to the right of its middle and 0.3 above.
- A hat is `{on: 'ana'}`: it sits on the hair and goes with the head.
- **What stands on a thing goes along with it**, moved, turned or tipped, until an act sends it elsewhere. So move the tray, and not each cup.
- **It goes straight there, through what stands between.** Say `by: 'leap'`, or go round in two acts.
- **What cannot be is told in words**: past the edge, and where the edge is; a part it does not have, and those it has.
- Two things put `on` the middle of one table are in one place. Give each an `off`, and look at the check.

## Someone who feels

A person by name, plain on purpose, who can walk, wave, talk and feel. Start here before you build a body of your own:

```js run file=waits.mjs
import assert from 'node:assert/strict';
import {person, PERSON_MOODS} from 'footprint-story/kits3d';
import {planScene3d} from 'footprint-story/scene3d';
export const scene = {seconds: 8, models: {ana: person({hair: 'bun', colours: {skin: '#8d5a3b', top: '#c4703f'}})}, cast: [{name: 'ana', model: 'ana'}],
  acts: [{who: 'ana', at: 0.4, mood: 'hopeful'}, {who: 'ana', at: 4, mood: 'sad'}],
  shots: [{at: 0, on: 'ana', size: 0.8}, {at: 2, do: 'cut', on: 'ana.face', size: 'close', from: {azimuth: 20, elevation: 2}, follow: true}]};
assert.deepEqual(planScene3d(scene).findings.filter(f => f.level !== 'note'), []);
assert.ok(['worried', 'relieved', 'determined'].every(name => PERSON_MOODS.includes(name)));
```

- **A feeling needs a cause the viewer sees.** Show the message, then the face. Without it hope looks like a smirk, and holding back looks like being tired.
- **Give each feeling a second and a half or more** before the next: the eyes go first, and the rest of the face and the body come after them.
- **Close, and turned to the camera.** A face is read from the front or a little aside; for one who looks at a thing, put the camera on that side, `follow: true`.
- **Turn the feeling down with `much`**, `{mood: 'bored', much: 0.6}`: held back is often stronger.
- **Judge the face in Blender**, one picture for each feeling: `renderScene3d(scene, {out, renderer: blenderRenderer(), quality: 'draft', width: 960, times: [3, 6]})`.
  The sketch shows where the brows are, and not how it feels.
- It has one build and one set of clothes. The rest of what it can and cannot do is in `footprint-story`'s `src/kits3d/README.md`.
- `node_modules/footprint-storyreel/examples/person3d.mjs` is a whole one: Ana waits for a message, with a phone on a book and a mug beside it.

## An animal: skin, fur and cloth

Hard parts make a robot. For an animal, melt balls and bars into one `skin`: it bends at the elbows with no gap, its paints run
into one another, and a paint with `fur` grows it. A tail or an ear is `loose` and comes late; a scarf or a flag is a `cloth`.

```js run file=cub.mjs
import assert from 'node:assert/strict';
import {modelProblems, softLimbs} from 'footprint-story/model3d';
const limbs = softLimbs({arms: {at: [6, 24, 0], long: [5, 5], thick: [4, 3.6], hand: 4}, legs: {at: [3, 10, 0], long: [5, 4], thick: [5, 4], foot: [3, 2, 0], size: [4, 4, 7]}, paints: {limb: 'coat', hand: 'bib', foot: 'bib'}});
export const cub = {unit: 0.01, body: {...limbs.body, neck: [0, 28, 0]},      // in centimetres; the part named 'head' turns at the neck
  paints: {coat: {colour: '#c06020', rough: 0.8, fur: {long: 2}}, bib: {colour: '#fff0e0', rough: 0.8, fur: {long: 1.6}}, dark: {colour: '#101010', rough: 0.1}, wool: {colour: '#207090', fuzz: 0.6}},
  parts: [
    {skin: [{ball: [7, 10, 6], at: [0, 18, 0], paint: 'coat'}, {ball: [5, 7, 3], at: [0, 17, 4], paint: 'bib'}, {name: 'head', parts: [{ball: 7, at: [0, 5, 0], paint: 'coat'}]},
      {name: 'tail', at: [0, 12, -5], turn: [-70, 0, 0], loose: true, parts: [{bar: [[0, 0, 0], [0, 12, 0]], thick: 4, paint: 'coat'}]}, ...limbs.parts]},
    {name: 'head', parts: [{ball: 1, at: [3, 6, 6.6], paint: 'dark'}, {ball: 1, at: [-3, 6, 6.6], paint: 'dark'}]},
    {cloth: [4, 12], held: 'top', at: [0, 20, 9], paint: 'wool'}]};
assert.deepEqual(modelProblems(cub), []);   // each says where it is and what to do
```

- **Eyes, a nose, a collar stand beside the skin**, in a part with the same name (`head`), and the fur keeps clear of them.
- **A loose part swings about its `at`**: put a tail's shapes in a loose group whose `at` is where it joins the body, as above.
- **A big head hides short arms.** Look at one picture of each gesture: arms about half as long as the body and head clear the cheek in a wave.
- **The sketch shows no fur.** Judge the shape and the acting there, and the coat in one picture from Blender:
  `renderScene3d(scene, {out, renderer: blenderRenderer(), quality: 'draft', width: 960, times: [1]})`.
- `look: {wind: [1, 0, 0.3]}` moves cloths and loose parts. A cloth lies on the body that wears it, and on nothing else: a table and its cloth are one
  model. A hard edge or a thin bar comes through it, unless written as `footprint-story`'s `src/model3d/README.md` says.
- Fur is slow: seconds a frame. The skin itself is made once, in a second or two.
- `node_modules/footprint-storyreel/examples/fox3d.mjs` is a whole one, a fox with a scarf: copy `fox3d-model.mjs` and change it.

## A picture on a screen, and a hole that opens

A flat `sheet` takes a picture, and any part can have a hole that a dial opens: a laptop shows its desktop, then the deck
melts away from the middle and the board is there. The model says a picture's name; the file is given to whoever draws.

```js file=laptop.mjs
export const laptop = {unit: 0.01, dials: {opened: 0},
  paints: {metal: {colour: '#aab2c0', metal: 0.7}, board: '#0b5d45', chip: '#12161f', rim: {colour: '#38d6ff', glow: 9}, desktop: {picture: 'desktop', colour: '#000000', glow: 1}},
  parts: [{box: [32, 1.2, 22], round: 0.5, at: [0, 2, 0], paint: 'metal', hole: {at: [0, 0.6, 2], r: 0, edge: 'rim', wide: 0.35}, moves: [{by: 'opened', hole: 8}]},
    {box: [31, 0.3, 21], at: [0, 0.4, 0], paint: 'board'}, {box: [5, 0.5, 5], at: [0, 0.8, 2], paint: 'chip'},
    {sheet: [30, 17], at: [0, 12, -11], turn: [-12, 0, 0], paint: 'desktop'}]};
```

- `renderScene3d(scene, {…, pictures: {desktop: 'art/desktop.png'}})`, and in a film `scene3dKit({models, pictures})`. An
  8-bit PNG; make the sheet its shape. Drawn anew, only the frames that show it are drawn again.
- `{picture: {of: ['wave 1', 'wave 2'], rate: 12}}` runs through several with the time; `by: 'page'` goes where a dial says.
- A screen lights itself: `glow: 1` and `colour: '#000000'`. A poster takes the room's light: no `glow`.
- Open the hole with an act, `{who: 'laptop', at: …, set: {opened: 1}, seconds: 1}`, and look from above, so that what is
  under it is seen. Give a group the hole when keys or feet stand on the lid: it goes through all of it.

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
- Not here yet: long hair that hangs, clothes cut to a body, a moving film on a screen (give its frames as pictures).
