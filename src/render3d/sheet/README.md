# sheet — one picture that shows whether a 3D scene is right

A cup 2 cm over a table, a hand inside a chest: easy to miss in a film, and found after minutes of drawing. `checkSheet3d`
looks at a scene before that, and puts what it found on one sheet.

```js
import {checkSheet3d} from 'footprint-storyreel/render3d';

const {file, text} = await checkSheet3d(scene, {out: 'out'});   // out/scene.check.png, sketched: nothing to install
console.log(text);
// 1 thing looks wrong — looked at 5 moments, at most 0.5 s apart
//   1. "cup" floats 2 cm above "table"
//      → lower it 2 cm: its foot at 0.75 high
```

From a terminal, for a module that exports `scene` (and `pictures`, when its models show any):

```sh
npx storyreel check3d scene.mjs                # out/scene.check.png and the list; --blender draws it with light and shadow
npx storyreel check3d scene.mjs --json         # the findings as data, for an agent
```

## What is on it

| row | what it shows | why |
|---|---|---|
| from four sides | who and what the scene is about from its front, right, back and left, half way through it, cut open just before them | a hand that is behind a chest from the front is not from the side, and a room's walls do not stand in the way, but for one close behind them |
| through the film's own camera | eight moments, the first and the last among them; those that look the same are one picture, with each of them under it: between two of them nobody looked | what a viewer sees |
| up close | each of the first eight faults that can be looked at, at the moment it was worst, marked at its corners | where to look |
| in words | the rest of the list, as much of it as sixty lines hold, and how many more there are | `text` and `findings` have them all; of many alike, twelve are written out and the others counted |

Every fault has its number in the whole list, so a picture and its line in `text` are found by it.

**What is checked** is two lists in one, the worst first: where things are (`footprint-story` · `checkScene3d`: what floats, sinks, goes
through, flickers or has come loose, and a shot that shows nothing of what it is on) and what the camera sees (the planner's own `findings`). What the first one cannot tell is in that
library's `src/check3d/README.md`: it does not look at cloths, it knows only the moments it looked at, and
of two things that stand on one ground, an apple in its bowl or someone on a chair, it can tell the wrong way out ("goes 38 cm into", where 2 cm up is enough): look at the
picture before doing what it says. **A sheet with nothing wrong on
it says that nothing was found, not that nothing is wrong**: look at it.

## Options

| option | what it is |
|---|---|
| `out` | the folder: the sheet as `<name>.check.png`, its pictures with the film's frames, its run for `storyreel log` |
| `name` | the sheet's title and file name (`scene`) |
| `metres` | how many metres a unit of the scene is, for the lengths it tells: 1; 0.01 for a scene written in centimetres. It cannot be worked out: a scene of one phone says nothing of how big it is |
| `renderer`, `quality` | what draws it (the sketch) and how well (`draft`) |
| `width` | the sheet's width in pixels (1600), four pictures across; 640 at the least |
| `pictures`, `signal`, `onProgress` | as `renderScene3d` takes them |

It gives `{file, text, findings, looked, every, drawn, kept, renderer, plan, record, unsaved}`: `findings` as data, `looked` the moments it
looked at, `every` the longest stretch between two of them.

## The parts

| file | its one job |
|---|---|
| `chart.mjs` | the wiring, nothing else: it plans and draws with the steps of `../chart.mjs` |
| `stages.mjs` | what its own two stages do |
| `views.mjs` | which sides, moments and faults are shown |
| `words.mjs` | the two lists as one, in words |
| `paper.mjs` | the pictures and their words on one sheet |

## The chart

<!-- chart: written by UPDATE_README=1 node --test test/check-sheet.test.mjs -->
```mermaid
flowchart TD
asked["what was asked"]
asked --> plan
plan["plan the scene"]
plan --> shapes
shapes["build its shapes"]
shapes --> check
check["look it over"]
check --> views
views["choose what to show"]
views --> pictures
pictures["read its pictures"]
pictures --> find
find["find what draws"]
find --> here
here["is it here"]
here --> missing
missing["say why it cannot start"]
here --> found
found["name each frame"]
here --> default
default["say why it cannot start"]
here --> look
look["see what is missing"]
look --> next
next["what next"]
next --> draw
draw["draw the next frames"]
draw --> look
next --> stuck
stuck["say why it stopped"]
next --> done
done["put them in order"]
next --> default_2
default_2["draw the next frames"]
default_2 --> look
next --> sheet
sheet["lay it on one sheet"]
```

## Stages

- **what was asked** (`asked`, stage) — The size, the frames a second and the quality asked for
- **build its shapes** (`shapes`, stage) — The scene as solids and paints, and how many frames
- **choose what to show** (`views`, stage) — Four sides, moments through the film’s own camera, and the first eight faults from close by
- **read its pictures** (`pictures`, stage) — What its screens and posters show, each known by what it holds
- **find what draws** (`find`, stage) — Whether the renderer is here, and which version
- **is it here** (`here`, decision) — Go on, or say what to install
- **say why it cannot start** (`missing`, stage) — Nothing to draw with, or asked to stop already: the run ends with what to do
- **name each frame** (`found`, stage) — Each frame named by everything it shows, so the same picture is drawn once
- **see what is missing** (`look`, stage) — The pictures the store does not have yet; before it is done, every one is looked at again
- **what next** (`next`, decision) — Draw some more, stop, or finish
- **draw the next frames** (`draw`, stage) — One pass of the renderer: each frame kept as it lands
- **say why it stopped** (`stuck`, stage) — It cannot go on: how far it came and why
- **put them in order** (`done`, stage) — The frames in order, each the file that shows its moment
- **lay it on one sheet** (`sheet`, stage) — The pictures in rows, each with its words

## Subflow mounts

- **plan the scene** (`plan`, eager, entry `read`) — Read the scene: who, what, the words, the acts and the shots; every problem at once
- **look it over** (`check`, eager, entry `choose`) — The moments to look at: as it begins and ends, as each thing comes to rest, and often enough between

## Loops

- `draw` → `look`
<!-- /chart -->
