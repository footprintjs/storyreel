# render3d — a 3D scene drawn, and only the frames that need it

A scene from `footprint-story/scene3d` says who is in it, what is said, what they do, where the camera goes, and what
things look like. This folder turns it into pictures, one per frame.

```js
import {renderScene3d, blenderRenderer, sketchRenderer} from 'footprint-storyreel/render3d';

// First a sketch: flat faces, nothing to install, good enough to judge who stands where and when things move.
await renderScene3d(scene, {out: 'out', renderer: sketchRenderer(), width: 960});

// Then the picture: shadows, glow, and a lens that blurs what is out of focus.
const {frames, fps, drawn, kept} = await renderScene3d(scene, {out: 'out', renderer: blenderRenderer(), width: 1920, quality: 'good'});
```

Before either, ask whether everything is where it should be: `checkSheet3d(scene, {out: 'out'})`, or `npx storyreel check3d scene.mjs`, draws one
sheet of the scene from four sides, at eight moments and close to the first eight faults, and says in words what floats, sinks in or goes through
something. [sheet/](sheet/README.md) has the rest.

`frames` is a file for each frame, in order. A moment that looks like another shares its picture.

`times: [1.2, 3]` draws those moments and no others: two pictures to look at, or the moments a film shows (`kits/scene3d`
puts a scene in a film, with its voice, music and changes of picture). `dryRun: true` draws nothing and says how many are
`missing`. `keep` names frames of another drawing into the same folder, which are never dropped to make room.

`pictures: {poster: 'art/poster.png'}` says what the scene's screens and posters show, by the names its models call them
(`{sheet: [2, 3], paint: 'print'}`, `paints: {print: {picture: 'poster'}}`): a PNG, 8-bit RGB or RGBA, or its bytes. The
picture goes on the sheet's front as it is, upright. A name nobody gave a picture is refused before anything is drawn, and
so is a picture that cannot be shown whole. Each is read once, when the scene is, and held until it is drawn.

## What it promises

- **Nothing is drawn twice.** A frame is kept in `out` under a name made from everything it shows: shapes, paints,
  lights, every pose, the camera, the size, the quality, the renderer, and what the pictures on it hold. Run it again and
  nothing is drawn; move one chair and only the frames that see it move are drawn; draw a poster anew and only the frames
  that show it are.
- **Nothing is lost.** A frame is kept as it lands. When a renderer crashes, the rest is asked for again; when it cannot
  go on, the run is refused with the renderer's own words, and the next run goes on from there. So it is when a frame
  cannot be kept: a full disk is said, and the renderer is told to stop.
- **Every file it gives is there.** Before it is done it looks at every frame again, and draws once more what has gone from
  the folder since. The folder keeps to 4 GB: the oldest frames go, never one of this drawing or of the last hour.
- **The renderer decides nothing.** Where a knee is, when an eye blinks and what the camera sees are settled by the plan.
  Two renderers draw the same scene.
- **It says why.** The run is kept for `storyreel log`: what the planner put right, how many frames were there already,
  how many passes it took, why it stopped.

## The parts

| file | its one job |
|---|---|
| `asked.mjs` | the options every drawing takes, read before anything is planned |
| `chart.mjs` | the wiring, nothing else, in two halves: plan it, draw it |
| `stages.mjs` | what each stage does |
| `run.mjs` | one run of a chart, and its record for `storyreel log` |
| `sheet/` | the check sheet: is it right, before it is drawn |
| `port.mjs` | what a renderer is: `{name, find(), draw(job)}` |
| `keys.mjs` | a frame's name |
| `pictures.mjs` | the pictures on sheets: read once, checked, each known by what it holds |
| `store.mjs` | where frames are kept, whole or not at all |
| `png.mjs` | a PNG read at once, checked as it is read |
| `lights.mjs` | the light sets: `studio`, `day`, `evening` |
| `blender/` | Blender as a renderer: finds it, runs `scene.py` in it, passes frames on; `soft.py` is what bends: skins, fur, cloths |
| `sketch/` | flat faces, the nearest at every pixel, in this process; `bends.mjs` is what bends |

A renderer of your own is an object of that shape. It is given shapes, paints, lights and pictures and, for each frame,
where everything is, which picture is on which sheet (`pictured`) and which holes are open (`holes`: a ball with nothing in
it, `{at, r}`, and round it a rim `wide` in the paint `object.hole.edge`). A frame with `near` is cut open: nothing nearer to the
eye than that is seen. A light with `shadow: false` throws none. It writes one PNG per frame, 8-bit RGB or RGBA,
not interlaced. `port.mjs` says exactly what it is given and what it gives back.

A skin is given once, as points, faces, bones and paints, and each frame says where its bones have gone; a cloth's points come
with each frame. The sketch draws both, and no fur: it shows where a body is, and Blender how it feels.

## Blender

Blender 4.2 or newer, installed by you (blender.org). It is looked for on the PATH and in its usual place; or name it with
`blenderRenderer({blender: '…'})` or `STORYREEL_BLENDER`. It runs with its factory settings, so your own preferences and
add-ons never change a frame. `quality`: `draft` and `good` use its real-time engine, `best` its path tracer.

Every lamp's shadows take time to draw, so many lamps make a slow frame. A scene of many small ones is drawn sooner when those give
`shadow: false` (`look.lights`): they then shine through walls, and what they light stands a little less firmly on its floor. So leave the main lights
their shadows, and the small ones too in a view from close by.

Fur is grown there, hair by hair, and is most of a frame's time. `draft` draws under a third of the hairs and `good` two
thirds, each wider to make up for it; one skin has 500,000 at the most.

## The chart

<!-- chart: written by UPDATE_README=1 node --test test/render3d.test.mjs -->
```mermaid
flowchart TD
asked["what was asked"]
asked --> plan
plan["plan the scene"]
plan --> shapes
shapes["build its shapes"]
shapes --> pictures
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
```

## Stages

- **what was asked** (`asked`, stage) — The size, the frames a second and the quality asked for
- **build its shapes** (`shapes`, stage) — The scene as solids and paints, and how many frames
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

## Subflow mounts

- **plan the scene** (`plan`, eager, entry `read`) — Read the scene: who, what, the words, the acts and the shots; every problem at once

## Loops

- `draw` → `look`
<!-- /chart -->
