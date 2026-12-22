# kits/scene3d — a 3D scene as a world of a film

**Why:** a 3D scene and a film each knew half of the picture. `render3d` draws a scene's frames; a film has the voice, the
captions, the music and the changes of picture. This kit puts one in the other: the scene is written in the recipe, timed
by what is said, and stands between any two shots like every other world.

```js
import {scene3dKit} from 'footprint-storyreel/kits/scene3d';
import {blenderRenderer} from 'footprint-storyreel/render3d';
await makeFilm({storyboard, recipe, narrationDir, kits: [scene3dKit({models: {robot, lamp}, renderer: blenderRenderer()})], out: 'out/film.mp4'});
```

```json
{"type": "world", "scene": "room", "enter": "iris", "world": {"kit": "scene3d",
  "look": {"light": "evening"},
  "cast": [{"name": "bolt", "model": "robot", "at": [-1.7, 0, 0.2]}],
  "props": [{"name": "lamp", "model": "lamp", "at": [1.1, 0, 0]}],
  "acts": [{"who": "bolt", "at": ["room", "hopped over"], "until": ["room", "One push"], "to": [0.1, 0, 0.25], "by": "hop"},
           {"who": "lamp", "at": ["room", "light came on"], "set": {"on": 1}, "seconds": 0.4}],
  "shots": [{"on": ["bolt", "lamp"], "size": 1.05, "drift": "in"}, {"at": ["room", "One push"], "on": "lamp", "do": "fly", "seconds": 1.2}]}}
```

## What the recipe says

The words are `footprint-story/scene3d`'s own: `cast`, `props`, `look`, `shots`, `acts`. Two things are different in a film.

| | |
|---|---|
| **times** | `at` is a phrase the voice says (`["room", "One push"]`) or seconds after the scene starts. `until`, a phrase or seconds, says when an act or a flight is done, in place of `seconds`. The first shot's `at` may be left out. |
| **left out** | how long it is, its frame and its frames a second (the film and the render say), its words (the voice says them: a scene's `speaker` in the storyboard who is in the `cast` moves their mouth), its models (the kit is given them: a model is code's to share, and long) |

A phrase said while the scene is not on screen is refused, with the seconds it is on screen for.

## The options: `scene3dKit({…})`

| option | |
|---|---|
| `models` | what things look like, by the name a thing calls its `model` (`footprint-story/model3d`) |
| `pictures` | what their screens and posters show, by the name a paint calls its `picture`: PNG files or their bytes, `{desktop: 'art/desktop.png'}`. Read as the film is compiled: one drawn anew draws the frames that show it again, and an approval locks it |
| `renderer` | `sketchRenderer()` when left out: flat faces, for a draft. `blenderRenderer()` for the film |
| `quality` | `'draft'`, `'good'` (when left out) or `'best'` |
| `width` | pixels across a picture; left out, as fine as the render shows it |
| `dir` | a folder for the pictures that several videos share; left out, the video's own |
| `onProgress` | told `{done, of}` as pictures land |

One film in several sizes (a wide one and a tall one, say) draws its pictures once if they are asked for once: give `width`,
the widest that any of them shows, and the same `dir` for all.

## What a render does

1. The film is compiled: the scene is planned, and what the planner finds is in `film.kitNotes`, each with its fix.
2. The render says which moments it will show the scene at, its entrance and the next one's too, and how wide.
3. The renderer draws the pictures that are not there yet (`src/render3d`): the chart says why.
4. The film is drawn, each frame with its picture, on a sheet as fine as the frame.

So a second render draws no picture, and an edit draws only what it changed. The scene keeps a clock of its own, which
starts when it comes on: a scene before it that grows by a word moves it and changes none of its pictures. `storyreel
changes` says how many pictures an edit asks for before anything is drawn, and an approval locks what they are made from.

Where nothing renders — `storyreel check`, the studio, a contact sheet — the scene is sketched as it is asked for. A
sketch and a drawn picture show the same scene at the same moment; only the renderer differs.

## For the checks

Every thing is a region by its name, and a face is `<name>.face`, so `focus`, a push and `match` can frame it. Words on a
model are lines to read, timed for as long as they are large enough, turned enough and on the frame; whether something
stands in front of them is not known. A flight of the scene's camera takes turns with a push or a camera move, never both
at once. A film-wide speed (`{"speed": 0.7}`) does not reach the scene's camera, so a recipe with one is refused:
give the shot its own `seconds`.

## What it cannot do

- Nothing of the film is in the scene's light: a push or a tilt of the film's camera moves a flat picture.
- Motion blur inside the scene is not drawn. A film's `motionBlur` blurs the film's own moves over the picture.
- A freeze or a speed ramp shows the picture nearest its moment, to a quarter of a frame.

| file | its one job |
|---|---|
| `index.mjs` | the kit, its options, and the world it returns |
| `read.mjs` | the recipe's entry as the scene the planner reads |
| `seen.mjs` | what is where, what can be read, what the planner found |
| `pictures.mjs` | the pictures: which, made, and shown at their moment |
