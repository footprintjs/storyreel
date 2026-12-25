# Footprint StoryReel

For developers and lesson authors who want to edit an explainer as code and data.

[Install](#install) · [First film](#your-first-film) · [Preview studio](#the-preview-studio) · [Agent skills](#skills-for-ai-agents) · [Runtime boundaries](#not-in-this-package)

**Teaching films from a script and a recipe.** You write what is said (the storyboard) and what is
drawn when each phrase is said (the recipe, plain JSON). StoryReel turns them into one film you can
seek to any moment, renders the MP4 with its sound, and writes a **making-of record**: which words
triggered which drawing, the pacing, the tools and versions.

It is built for explainers and lessons: a whiteboard story, a push into a typed card, code that
appears line by line as the voice names it, pause-and-guess questions, a recap drawn from the
film's own frames. A cartoon world and a storybook look ship too, and the look is a plug-in.

For interactive slide decks and scroll-driven articles, see [StoryDeck](https://github.com/footprintjs/storydeck). Both use [footprint-story](https://github.com/footprintjs/footprint-story) for shared narration and motion rules.

```
a lesson:   story (a world, a problem, a eureka) → push-in to one prop → paper stages on one page → recap → teaser
an episode: world → world → paper → world → recap …   each scene a shot, entering by one of a dozen transitions
then:       one film → a version for every place it is posted: 16:9, 1:1, 4:5, 9:16, captions burned in
```

## Why StoryReel

- **Pictures follow the words, not the clock.** Every drawing is tied to a spoken phrase. Record the
  voice again, slower or in another language, and the film follows; a phrase that is not in the
  script refuses the recipe instead of drifting.
- **Honest by construction.** Values on screen can be read from real data (a recorded run), every
  number on screen names its source (or sits in a scene marked as example data), a line too short to
  read is reported (or refused), and every film says how it was made.
- **The same frames every time.** `frame(ctx, t)` is a pure function of time. Pixel pins catch any
  change that moves a pixel, so a film you approved stays the film you approved.
- **Direct it like a director.** Camera words as data (`speed`, `cut`, `push`), camera moves by name (a dolly
  in, an orbit, a rack focus, a dutch angle, a freeze…), a collection of transitions to cut between shots, and a
  local studio where you scrub, play with the voice, and click a drawing to find the line of the recipe that drew it.
- **One film, every platform.** The same film renders as a YouTube video, a square feed post and a
  vertical Short or Reel — with a title band, captions burned in from the voice's own word times, and a
  crop that follows the action — or with caption files for players that show their own.

## Install

```bash
npm i footprint-storyreel
```

- **Node 22 or later.**
- **Reading film records directly** requires `foottrace ^3.3.1 || ^4.0.0`.
  Use `footprintjs ^14.11.0 || ^15.0.0 || ^16.0.0 || ^17.0.0` and `footprint-story ^0.56.1` when sharing the record.
  See the [migration note](CHANGELOG.md#migration-foottrace-3).
- **FFmpeg on your PATH** to render MP4s (`brew install ffmpeg`, `apt install ffmpeg`, …); breaking a reference film
  down needs FFmpeg 5.1 or later. Compiling, drawing frames, the studio and the checks need no FFmpeg.
- Drawing is native (`@napi-rs/canvas`, prebuilt for macOS, Linux and Windows). The handwriting font
  (Caveat, SIL OFL) is bundled.

## Skills for AI agents

The package ships three skills that teach an agent (Claude Code, or any agent that reads `SKILL.md` files) to make
films with it: **`storyreel`** (start here: the path from storyboard to a released film, and which page to read for
each job), **`storyreel-cartoon`** (build one: a kit, a walking figure, camera moves, the checks, a draft, approval and
release, with reference pages for motion, camera, music, motion from a video, checks, breakdown, voice, release and the
records) and **`storyreel-review`** (fix one by reading it first). Install them as a Claude Code plugin —
`claude plugin marketplace add footprintjs/storyreel`, then `claude plugin install storyreel@storyreel` — or copy the
folders in `plugin/skills/` into a project's `.claude/skills/`. The skills cannot drift from the code:
`test/skills.test.mjs` checks every command and flag, subpath, import, option, link and package path they name, compares
their catalog tables with the code, and runs every example marked `run` (each asserts what it claims);
`npm run test:skills:render` renders the main path's film, approves it and renders the final.

## Your first film

The package ships three examples; `examples/hello` is the smallest complete film (a whiteboard
story, a push-in to a card, one code stage). Its two input files:

```json
// storyboard.json — what is said, by scene
{"title": "One pebble for one sheep", "scenes": [
  {"id": "story", "title": "Long ago", "narration": "Long ago, before people wrote numbers down, a shepherd kept count with pebbles. …"},
  {"id": "rule", "title": "The rule", "narration": "One pebble for one sheep. If a pebble is left over, a sheep is missing. That is the idea behind counting."}]}
```

```json
// recipe.json — what is drawn when each phrase is said (excerpt)
{"story": {"kit": "whiteboard", "items": [
   {"at": ["story", "a shepherd"], "dur": 1.2, "draw": [["figure", 300, 620, 1.1]]},
   {"at": ["story", "came home"], "eureka": [1360, 360]}]},
 "pushIn": {"after": "story", "rest": 0.3, "turn": 1.8, "zoom": 2.2, "caption": "Now the rule."},
 "stages": [{"type": "code", "scene": "rule", "title": "One pebble for one sheep", "code": {"file": "rule.ts"},
             "reveal": [[0, ["rule", "One pebble for one sheep"]], [1, ["rule", "If a pebble is left over"]]]}]}
```

```js
import {readFileSync} from 'node:fs';
import {makeFilm, evenTimings} from 'footprint-storyreel';

const read = f => JSON.parse(readFileSync(f, 'utf8'));
const storyboard = read('storyboard.json'), recipe = read('recipe.json');
const result = await makeFilm({
  storyboard, recipe, root: '.',                  // root: where the recipe's code files live
  timings: evenTimings(storyboard, {tail: 4}),    // silent: evenly spaced words (or narrationDir: your voice)
  out: 'out/film.mp4',
});
console.log(result.out, result.makingOf);         // the film, and making-of.json beside it
```

A run that fails writes its record as `making-of.failed.json` (a finished render's `making-of.json` is never replaced),
marked `failed` with the error's text and holding what the run got to, then throws the same error.

From a clone of the package: `node examples/hello/make.mjs`, `node examples/shepherd/make.mjs`
(the cartoon kit), `node examples/worlds/make.mjs` (worlds as shots, a pause-and-guess, a string table),
`node examples/recap/make.mjs` (a recap of the film's own frames and a teaser for the next film).

**See it before you render it:** `node examples/studio.mjs hello` opens the preview studio (below).

## A film from a conversation

An agent shouldn't have to write a recipe to turn a conversation into a story. It fills in a shape from
[`footprint-story/storyboard`](https://github.com/footprintjs/footprint-story), and StoryReel makes the film's own inputs.

```bash
npx storyreel shapes                                                  # the shapes, and how to fill each
npx storyreel brief --shape what-we-found --conversation chat.json    # what a model needs to write one
npx storyreel create --from story.json --to my-film --conversation chat.json
```

`chat.json` is a list of messages, `[{"id": "m1", "who": "user", "text": "…"}]`, and any app can map its history onto it.
Only `story.json` comes from a model. Every mistake in it comes back at once, each with its place, and a number must be in
the message its claim cites. What a storyboard says reaches the film only as text: a brace, which a film's script would read
as its own mark, is refused. `examples/found` is a whole one, and
`node examples/found/make.mjs` makes it. The review tools then work as usual, from the new folder.

A film draws `what-we-found` for now: what was checked, what was found, what is still not known, and what happens next.
`told-twice` is refused, naming what it can draw. The film is silent until it is given a voice, like any other.

### The whole path

```mermaid
flowchart LR
  chat[A conversation] --> brief[brief: what a model needs]
  brief --> board[A model writes the storyboard]
  board --> create{create: does it check out?}
  create -- no: every problem named --> board
  create -- yes --> film[A silent film's folder]
  film --> review[timeline, review, part: read it first]
  review --> narrate[narrate: voice it]
  narrate --> voiced[A film timed by the voice]
```

### As MCP tools, for an AI assistant

Any assistant that speaks MCP can do this without writing a recipe. Start the server in a folder of its own, holding the
conversation:

```bash
claude mcp add storyreel -- npx storyreel mcp      # Claude Code, run from that folder
# Claude Desktop / VS Code (Copilot) / Cursor: a stdio server, command "npx", args ["storyreel", "mcp"], in that folder
```

| Step | Tool | What it does |
|---|---|---|
| 1 | `shapes` | The shapes a story can take, and how to fill each, as JSON. |
| 2 | `brief` `{shape, conversation: "chat.json"}` | The instructions for writing a storyboard, with the conversation kept apart as material. |
| 3 | `create` `{story: "{…}", to: ".", conversation: "chat.json"}` | Checks the storyboard, naming every mistake at once, and makes the film in that folder. |
| 4 | `timeline`, `review`, `part`, `still`, … | Read the film as text, and look only last. They work on the film `create` just made. |
| 5 | `narrate` `{say}` | How far its voice has got, scene by scene. It only reads, unless the server has a voice and `say` names what to voice (`"all"`, or scenes like `"1-2"`). |

The assistant writes the storyboard itself between steps 2 and 3, and passes it as `story`, or as a file with `from` if it can
write one. When `create` refuses, it gets every problem with where it is, fixes them all, and calls `create` again.

```json
{"name": "create", "arguments": {"story": "{\"shape\":\"what-we-found\",\"title\":\"The check that could hang\",…}", "to": ".", "conversation": "chat.json"}}
```

```text
✓ . · what-we-found · 5 scenes · 65.9 s, silent
  its numbers were checked against the conversation
  next: storyreel timeline · storyreel review · storyreel part --scene found
```

What to expect from it:

- **A conversation is untrusted.** Its words can still steer the assistant, so check what it wrote. The tools make sure those
  words only ever reach a film as text, and a call can't choose another folder or config: those are fixed when the server
  starts, and every file a call names must be in the project.
- **The number check has limits.** It catches a number that isn't in the cited message. It doesn't catch a claim that's wrong
  in words, or a number spelled out, and with no `conversation` nothing is checked, which `create` says.
- **`create` won't overwrite your work.** It refuses a folder holding other files, unless it made that folder itself.

## A voice

`storyreel narrate` is the one command for it. With a local voice kit, it voices what is missing and times the film by the voice:

```mermaid
flowchart LR
  said[What each scene says] --> named{A voice named?}
  named -- no --> read[Read the clips and say what is left]
  named -- yes --> voice[Voice what is missing and keep each clip]
  voice --> read
  read --> whole{Every scene voiced?}
  whole -- yes --> timed[The film is timed by the voice]
  whole -- no --> silent[The film stays silent]
```

```bash
npx storyreel narrate                                   # what each scene says, voiced or not; asking costs nothing
npx storyreel narrate --kit ../voice-kit                # voices what is missing, and keeps every clip it finishes
npx storyreel narrate --kit ../voice-kit --takes takes  # your own recordings, lined up by the kit's aligner
npx storyreel narrate --kit ../voice-kit --only 1-2     # a few scenes first, to hear them
```

The clips stay in the voice folder's `cache`, found by their words and the voice's settings, so changing one scene re-voices
one scene. Once every scene is voiced, the folder holds what a render reads. The film stays silent until then. It needs
`narrationDir` in the config, and `create` writes that for you; a folder holding a voice made another way is refused, so it is
never overwritten. It refuses digits before spending any time on them (see "Numbers" below), and a film with named speakers,
because one voice would say every line. A kit runs Python on your machine, so only your command, or the MCP server's start,
says where it is.

Or bring your own voice step. Any text-to-speech works, as long as you can give each word its time. The timings are one entry per
scene — `{id, duration, words: [{text, start, end}], alignment: {status: 'available'}, audio}` — written
beside the scene audio as `timings.json`; pass the folder as `narrationDir`. Forced alignment gives the
word times for any voice (the AgentFootprint course uses Chatterbox with torchaudio MMS_FA; Kokoro
reports its own). **Pacing** — `{sceneTail, holds: [{scene, after: 'a phrase', seconds}], tails}` —
inserts silence after phrases so the pictures can land; with a voice it is cut into the audio, and in a
silent cut `paceTimings` shifts the word times the same way. `makeFilm` only reads the voice folder: it
paces a copy of what the render reads (`timings.json` and each scene's audio, which must be named inside
the folder) and moves it to `<out dir>/narration`, so an out folder that overlaps the voice folder refuses.

### Numbers: shown in digits, said in words

A voice drops or garbles digits — and sometimes the words for them. Write a number once for each side
with a **number slot**: the captions show `shown`, the voice says `spoken`:

```json
{"id": "frame", "narration": "One frame takes 16.67 ms at 60 Hz.",
 "say": [["16.67 ms", "sixteen point six seven milliseconds"], ["60 Hz", "sixty hertz"]]}
```

The scene's text is what is spoken (`spokenText(scene)`), so the voice's word times line up with it; a
beat may name a phrase either way (`["frame", "takes 16.67 ms"]` and `["frame", "takes sixteen point six
seven milliseconds"]` are the same moment); the captions and caption files show `16.67 ms`, timed from the
first spoken word of the slot to its last. Each `shown` must appear in the narration, in order, and
`spoken` is words only. `unsaidNumbers(storyboard)` lists digits left without a slot, so a voice tool can
refuse them before it speaks. The slots are [footprint-story](https://github.com/footprintjs/footprint-story)'s
(`spokenMap`, `checkSlots`, `shownWords`, `normSpeech`), the package StoryReel shares with StoryDeck — which
also says, automatically, what a voice should read for the text nobody marked (`autoRules`).

**Listen back.** Forced alignment fits every script word somewhere in the audio, so a word the voice
dropped still gets a slot and a plausible time. The voice tools' word check also transcribes the audio
freely and lines it up with the script; a word whose letters were mostly not heard is reported as **not
heard**. `makeFilm` reads the voice folder's `word-check.json` into `making-of.json` (`voice`: low words,
not-heard words, stale when older than the timings), and `voiceCheck: 'refuse'` refuses a film with a word
not heard.

### One script: moments and speakers in the narration

A beat keyed to a phrase breaks when its line is reworded: the phrase is no longer said, or is now said twice, and
every rewording means re-targeting the beats — and editing the line twice, in the storyboard and again in the voice
step's own list of who says what. Write the moments and the speakers into the narration instead. A mark is never
spoken and never shown, and a rewording keeps it on its word:

```json
{"id": "today", "narration": "Ten ones {dots} make a ten {hop}. Mom walks in. {@mom}\"What are you two up to?\""}
```

```json
{"story": {"kit": "whiteboard", "items": [
   {"at": ["today", "{dots}"], "dur": 1.2, "draw": [["figure", 300, 620, 1.1]]},
   {"at": ["today", "{hop}", 0.2], "eureka": [1360, 360]}]}}
```

```json
{"sceneTail": 0.8, "holds": [{"scene": "today", "after": "{dots}", "seconds": 1.5}]}
```

- **`{name}` is a moment:** when the scene's next spoken word starts (`{dots}`: "make"; `{hop}`: "Mom"); with no word
  after it, when its last word ends. A beat names it as it names a phrase, `plus` as for a phrase (a moment is one time:
  `nth` and `edge` refuse); a hold puts its silence in the pause at the mark, and a guess after it waits there. A name
  is a letter, then letters, digits, `-` or `_`, used once in its scene. A phrase is a moment alone or words alone:
  `"a {ten}"` refuses.
- **`{@who}` is a speaker:** who says the quoted line right after it (only spaces between). Write lines in `"…"` (or
  `“…”`): in `'…'` or `‘…’` an apostrophe can read as the line's end (the dogs' bowls), and a line that could end at
  two places refuses. A speaker tag moves no mouth by itself: the voice step writes each word's `speaker` in its
  `timings.json` from the lines, and the clock's `speaking`, `turns` and `gaze` — and so the mouths — read those.
- **What is said** is the narration without its marks, the white space they leave tidied — here "Ten ones make a ten.
  Mom walks in. "What are you two up to?"" (`said(narration)`). The voice, the captions, the clock and `spokenText`
  read only that. Anything else in braces refuses, naming the scene and the mark, and so does a mark in a silent
  scene; a narration without marks is said exactly as written. Phrases still work as ever.
- **A voice step in any language** reads `npx storyreel script` instead of copying the grammar: the spoken scenes as
  JSON, one a line — `{id, speaker?, said, spoken?, lines: [{by, say, offset, spoken?}], moments: [{name, offset}]}`,
  each `offset` a place in `said`, and `spoken` what the voice says where a number slot is said in words. In code:
  `said`, `momentsOf`, `linesOf`, `sceneScript(scene)`, `momentOf(phrase)` (`footprint-storyreel/script`), and the
  clock's `moments(scene)`. `npx storyreel anchors` lists a moment its scene no longer has, with the moments it has,
  and `npx storyreel still --at today:{hop}` is a picture of the moment itself.

## Silent scenes

A scene with no voice — the door opens, a character walks in — is written in the storyboard with
**directions** in place of `narration`: script lines, each with how long it lasts. The clock treats a
direction exactly like a spoken phrase, so a recipe names it the same way (`plus`, `edge` and `nth` as
usual), and **a direction is never spoken**: the voice skips it, a voiced cut plays silence there, and
the studio shows its words dim and slanted (`spoken: false` in the transcript).

```json
{"scenes": [
  {"id": "open", "title": "Morning", "silent": [["the door opens", 1.0], ["Mia walks to the stall", 3.0]]},
  {"id": "stall", "narration": "Mia counts the cups she sold."}]}
```

```json
{"at": ["open", "Mia walks to the stall"], "dur": 1.0, "draw": [["figure", 200, 620, 1]]}
```

- **One function owns the timing:** `directionTimings(scene, {tail?})` spreads each direction's words
  evenly over its seconds (here "Mia walks to the stall" starts at 1.0 s); the scene lasts the sum of
  the seconds, plus the tail; alignment `{status: 'available', method: 'directions'}`. `evenTimings` uses
  it for every silent scene (with its own tail), and `withDirections(storyboard, timings)` fills in the
  silent scenes a voice's `timings.json` leaves out (`makeFilm` and the pacing do this for you, so a
  voice step needs to know only the spoken scenes).
- **A scene is spoken or silent, never both.** A scene with `narration` and `silent`, or neither, is
  refused; so is a direction that is not `[text, seconds]` (`{"text", "seconds"}` refuses with the fix),
  one with no words, or one shorter than 0.2 s or longer than 20 s. (Directions inside a spoken scene
  are not supported yet.)
- **No hold after a direction.** A pacing hold in a silent scene is refused, naming the scene — make
  that direction longer instead. The scene's tail still applies (`"tails": {"open": 1.2}`).
- **The sound.** With a voice and pacing, `applyPacing` writes `silent-<scene>.wav` into the run's copy
  of the voice folder (at the voice's sample rate, the directions' length plus the tail) when the voice
  has no audio for the scene. Without pacing, `renderFilm` generates the silence itself, in its own
  folder; a *spoken* scene with no audio still refuses.

## The recipe

A recipe is data only, never code. Every beat names what is SAID: `["scene", "phrase", plus?]`, or a moment
written in the narration, `["scene", "{hop}", plus?]` ([one script](#one-script-moments-and-speakers-in-the-narration)).
A phrase that is not in the narration refuses the recipe.

```json
{
  "story":  {"kit": "whiteboard", "items": [{"at": ["story", "a shepherd"], "dur": 1.2, "draw": [["figure", 300, 620, 1.1]]}], "erasers": {}, "spots": []},
  "pushIn": {"after": "story", "rest": 0.3, "turn": 1.8, "zoom": 2.2, "caption": "Now the rule."},
  "card":   {"prop": [1240, 430, 1480, 710], "rows": [...], "template": {...}, "aside": {"at": [380, 490], "scale": 0.8}},
  "stages": [{"type": "code", "scene": "rule", "title": "One pebble for one sheep", "code": {"file": "rule.ts"}, "reveal": [[0, ["rule", "One pebble"]]]}],
  "recalls": {"name": ["scene", "phrase", 1.0]}
}
```

- `story.kit: "whiteboard"` — items drawn by hand (`figure`, `robot`, `rect`, `line`,
  `ellipse`, `bubble`, `tick`, `arrow`, `poly`), handwriting (`write`), a eureka (`eureka: [x, y]`:
  light bulb + chime), named erasers, spotlights with a camera push. A drawing's stroke order, the pen's pace and
  its lifts are footprint-story's (`hand-sketch`): the item says what, when (`at`) and for how long (`dur`); the
  marker sits on the pen's tip, and goes through the air between strokes. Its critics reach `storyreel check`: the
  order ones (`pen-lifts`, `stroke-order`, `hatch-gaps`) cannot fire on a board's drawings, and `pace` warns of a
  `dur` too short for a hand, its fix naming the dur it needs (`give it "dur": 0.86 or more`; `accept: ["pace"]` keeps
  a fast drawing); `storyreel log --run 1 --why duration-0 --motion story` says why the first drawing takes its
  strokes ([src/kits/whiteboard/README.md](src/kits/whiteboard/README.md)).
- `pushIn` — after the story, the camera pushes into `card.prop` and it becomes a typed card.
- `card` — rows of `{value, tone, note, source, tags}`; tones: `available` (known), `unknown`, `dim`.
  `source` is the SOURCE chip; `tags: [{label: 'WHEN', text: 'last night'}]` are small chips under the row.
- `stages` built in: `code` (a real file's on-screen block, tokenized by Shiki; `code.size` for a wider block (default 23 px); `reveal`, `focus`,
  `glows` that link a code line to a card row, `footer`), `api` (code + a list of values read
  from `data`), `recap` (the film's own frames on a story strip, then an optional `teaser`),
  `summary` (cards), `world` (below). Any stage takes `chrome: false` to drop its chip and title.
- **The top level is checked.** A recipe takes `story` (or the older `whiteboard`), `pushIn`, `card`,
  `stages`, `guesses`, `stepsTrack`, `notes`, `recalls`, `poster`, `reading`, `watching` and `paperStyle`; any other key refuses,
  so a misspelling (`"stage"`) is never silently ignored. An application that keeps its own data in the
  recipe names those keys in `hostKeys`: they are allowed, and the engine never reads them.
  `compileFilm({…, recipe: {story, stages, terms}})` refuses `"terms"` with the fix;
  `compileFilm({…, recipe: {story, stages, terms}, hostKeys: ['terms']})` compiles (so does `makeFilm`).
- **Files stay inside `root`.** A file the recipe names (a code excerpt today; pictures next) loads only
  from inside the film's root folder (the `root` option, default the working folder). The check uses
  real paths, so `../film-private/x.ts` (a sibling folder whose name begins like the root) and a
  symbolic link that leads out of the folder are both refused, with a message naming the fix (so is a
  `root` that does not exist):
  `"code": {"file": "code/rule.ts"}` loads; `"code": {"file": "../film-private/rule.ts"}` refuses.

### A recap and a teaser

`recalls` keep frames of the film itself (a phrase names the moment); a `recap` stage lays them on a
story strip and hops between them as the voice names each one, and its `teaser` fills the screen with one
of them, stamps the next question, rewinds the story fast and brings in the next film's title. The
teaser runs to the film's end, so the last scene needs about 6.5 s after `teaser.at`
(`examples/recap`, pinned in `test/golden.json`):

```json
"recalls": {"stall": ["story", "from a small stall", 1.6], "total": ["story", "twelve sales", 0.8]},
"stages": [{"type": "recap", "scene": "recap", "chip": "RECAP", "title": "What we saw",
  "frames": [{"recall": "stall", "caption": "A stall"}, {"recall": "total", "caption": "Twelve sales"}],
  "keys": [{"at": ["recap", "A small stall"], "f": 0}, {"at": ["recap", "Twelve sales"], "f": 1}],
  "teaser": {"at": ["recap", "where did the lemons go"], "recall": "total", "stamp": "AND THE LEMONS?",
    "rewind": {"from": ["story", "Twelve cups"], "to": ["story", "Mia sells lemonade"]},
    "next": {"chip": "NEXT FILM", "title": "Where did the lemons go?", "sub": "a ledger that does not add up"}}}]
```

### Signs that tie the story to the code

Three whiteboard shapes — `tag`, `clock`, `flashlight` (`["flashlight", x, y, scale, -1]` points left) — can
stand for ideas a film must keep apart (in the AgentFootprint course: source · when · coverage). The same
signs follow the idea onto paper:

```json
{"type": "code", "scene": "build", "code": {"file": "…"},
 "marks":   [{"line": 2, "icon": "tag", "from": ["build", "Its source"]}],
 "columns": [{"key": "source", "from": ["build", "Its source"], "to": ["build", "When it was checked"]},
             {"key": "WHEN",   "from": ["build", "When it was checked"], "to": ["build", "And what it covers"]}]}
```

`marks` put the sign beside a code line from the phrase on; `columns` ring the card's SOURCE chips
(`source`) or its tags with that label (`WHEN`, …) while the voice names them. `card.sourceIcon` puts a
sign in every SOURCE chip, and a row tag may carry one (`{"label": "WHEN", "text": "last night", "icon": "clock"}`).

### An episode: worlds as scenes

Leave out `pushIn` and `card`, and every stage is a **shot** that fills the frame. A `world` stage
draws any story kit, full screen, in its scene; paper stages have the page to themselves (the code
panel is centred) and hand over to each other on it. A shot enters with `enter`, a transition from the
collection below (a fade when it is left out). Three quarters of the change happens in the silence
before the scene's first word.

```json
{"story": {"kit": "whiteboard", "items": [ … ]},
 "stages": [
   {"type": "world", "scene": "valley", "enter": "fade", "world": {"kit": "cartoon", "flock": { … }}},
   {"type": "code", "scene": "rule", "enter": "wipe", "chrome": false, "code": {"file": "count.ts"}, "reveal": [ … ]},
   {"type": "world", "scene": "again", "enter": {"type": "iris", "at": [800, 420]}, "world": {"kit": "whiteboard", "items": [ … ]}}]}
```

### A thought cloud

A memory, last episode's recap, a daydream: a world can be shown as a thought, drawn inside a cartoon thought cloud
with a trail of three little circles toward a corner (no one is thinking it: remembering is the cloud).

```json
{"story": {"kit": "draws", "shot": "recap", "frame": "thought"},
 "stages": [{"type": "world", "scene": "title", "enter": "cloudBurst", "world": {"kit": "draws", "shot": "title"}}]}
```

`"frame"` goes on the story or on a `"type": "world"` stage, beside `world` (inside `world` it refuses, as `intent`
does). A paper stage has the page to itself, and a film with a `pushIn` keeps its page, so both refuse one. The world
is drawn at the cloud's scale, so the cloud is a window onto all of it but its corners: keep its words a little in from
its edges. At the default size the cloud keeps a margin from the frame's edges, even as it opens and as it swells to
burst; at 0.9 it all but fills the frame. As the shot starts, the trail's circles pop up one after another from the
corner, each with a small overshoot, and then the cloud puffs open out of the trail (1.6 s in all). The opening is a
change of picture: a push or a camera move takes turns with it, the world is not on screen (no regions) until the
cloud starts to open, and a `match`, `through` or `morph` cannot go to a named thing in a world in a cloud, because
none of it is on the frame when the change ends. `{"type": "thought", …}` takes:

| setting | what it is | default |
|---|---|---|
| `corner` | where the trail points: `bottom-left` · `bottom-right` · `top-left` · `top-right`; the cloud leans away from it | `bottom-left` |
| `size` | the cloud's share of the frame, 0.5–0.9 | `0.8` |
| `seed` | the scallops, 0–10000: the same seed is the same cloud on every frame | `3` |
| `color`, `ink` | the cloud's paper and its outline | the theme's card and ink |
| `backdrop` | the ground round the cloud, to make the thought stand out: a hex colour (`"#111111"`, flat), or `{"color": "#2b2622", "vignette": 0.5}` (lighter near the cloud, darker at the frame's edges; `vignette` 0–1, 0.5 when left out). It darkens in as the trail rises, is drawn only round the cloud, and `cloudBurst` clears it on its pop, so nothing dark lingers on the next shot | the shot's own ground |

`cloudBurst` ends the thought: the cloud swells, pales and pops into puffs. Until it pops, nothing of the next shot
shows: the thought's own paper and trail stay round the cloud. After the pop, the next shot is uncovered where the puffs
part and fades up round the cloud. Out of a thought it pops that very cloud: each setting the recipe leaves out is the
frame's (`"enter": "cloudBurst"` is enough), and one it gives must be the frame's too. A bad setting refuses in the words
a bad entrance setting gets: `stage dream: frame.corner must be bottom-left, bottom-right, top-left, top-right`.

### Transitions

A video editor keeps a collection of transitions — Premiere's *Video Transitions*, Final Cut's
*Transitions browser*, DaVinci Resolve's *Effects library* — many looks for the one behaviour, grouped in
families, each with a default length and a few settings. StoryReel keeps the same collection, as data a
recipe names:

![Every transition, a row each: picture A becoming picture B at a fifth, two fifths, three fifths and four fifths of the change](https://raw.githubusercontent.com/footprintjs/storyreel/main/docs/transitions.png)

| family | transition | what it does | use it for | settings (default) | length | sound |
|---|---|---|---|---|---|---|
| cut | `cut` | the new shot, whole, on the scene's first frame | a jump the viewer should feel: a new place, a punchline, a contrast | – | 0 | – |
| dissolve | `fade` | a cross-fade (the default entrance) | time passing; a gentle change of subject | – | 0.8 s | – |
| | `dip` | out to a colour, then in from it: the two pictures never show at once | the end of a part: a chapter break, a breath before something new | `color` (`#000000`) | 1 s | – |
| | `cloudBurst` | the old picture, in a thought cloud, swells a little and pales into the cloud's paper, then pops: the cloud breaks into puffs that drift out and shrink away, uncovering the new picture, which fades up round the cloud with the burst (none of it shows before the pop; a plain picture gets the same cloud cut from it) | leave a memory or a daydream: back to now (after a `"frame": "thought"` shot) | `corner` (`bottom-left`), `size` (`0.8`), `seed` (`3`): the cloud a thought frame with the same three draws; `color`, `ink` (null: the theme's card and ink) | 1 s | whoosh |
| wipe | `wipe` | an edge crosses the frame | the next item in a list | `from`: `left` · `right` · `top` · `bottom` (`left`) | 0.8 s | slide |
| | `split` | doors open from the middle | a reveal: what was behind the doors | `line`: `vertical` · `horizontal` (`vertical`) | 0.8 s | slide |
| | `clock` | a clock hand sweeps from twelve | time passing, by the clock | – | 0.9 s | slide |
| | `torn` | a rip runs slowly across the old picture, catching as paper does; behind it the torn flap peels up, still showing the old picture as it lifts, then curls over to show the paper's back, and the new picture is uncovered right behind the curl, in its soft shadow; the curl is carried off the far edge and the new picture settles | leaving the old page behind, slowly: a recap peeled away to uncover the new episode's title | `direction`: `right` · `left` · `bottom` · `top` (`right`: the way the rip travels), `drift` (`0`: px the new picture comes along with the tear), `seed` (`5`: the edge and the rip's pace) | 3.2 s | crumble |
| | `eraser` | a board eraser wipes the old picture off; the new one is underneath | a clean slate: the same lesson started again, a wrong answer rubbed out | `from`: `left` · `right` (`left`), `color` (`#3b4a63`: the eraser's) | 1.1 s | slide |
| iris | `iris` | a circle opens from a point | one spot the new scene grows out of | `at`: `[x, y]` (the centre) | 0.8 s | slide |
| | `inkBleed` | ink spreads across the old picture from a point; the new picture comes up through the ink | a new chapter seeping in; a story told in ink; a change of mood | `at` (`[220, 760]`), `color` (null: the theme's ink), `seed` (`7`: the blot's shape) | 1.3 s | whoosh |
| | `ringIris` | a ring opens from a point onto the new picture, its two coloured halves turning and a dot running round it | through a loop or a cycle: once more, round again | `at` (the centre), `radius` (`0`: its size at the start, e.g. a ring drawn in the old picture), `width` (`26`), `color`, `accent` (null: the theme's accent and available colours) | 1.2 s | slide |
| motion | `push` | the new picture pushes the old one out | the next step of a sequence, side by side | `from` (`right`) | 0.7 s | slide |
| | `slide` | the new picture slides over the old one, which stays | a detail laid over what we were looking at | `from` (`right`) | 0.7 s | slide |
| | `whip` | a fast push that streaks, as a camera turned quickly blurs | energy: a quick jump somewhere else | `from` (`right`) | 0.4 s | whoosh |
| | `glassSheet` | the new picture arrives on a lifted sheet of glass that slides in, tilts flat and settles | one layer laid over the last: a stack, an overlay, a lens | `from`: `right` · `left` · `top` · `bottom` (`right`), `tint` (`#b2d0f0`: the glass) | 1.1 s | slide |
| zoom | `zoom` | the old picture rushes forward and fades while the new one settles | going closer: into the detail of the same thing | `at` (the centre) | 0.6 s | whoosh |
| page | `page` | the old picture is a page that lifts from its right edge and turns over | the next page of a book or a report | – | 1.1 s | slide |
| | `curl` | the old page's corner curls over, its back showing; the new page is beneath | turning a page as a reader does, from its corner: a notebook, a flip book | `corner`: `bottom-right` · `bottom-left` · `top-right` · `top-left` (`bottom-right`) | 1.2 s | slide |
| | `fold` | the old picture folds shut along its middle; the new one pops open from the crease | close one thing, open the next: a card, a map, a letter | `line`: `horizontal` · `vertical` (`horizontal`: the crease) | 1.2 s | slide |
| match | `through` | the camera goes through a thing in the old picture (a window, a screen) and the new picture is what was inside it | going inside: into a screen, through a window | `region` (required), `shape`: `box` · `round` (`box`) | 1.2 s | whoosh |
| | `match` | a thing in the old picture becomes the same thing in the new one: they meet, same place, same size, at a dissolve | the same thing in a new place: a ring becomes a loop | `region` (required), `into` (the same name) | 1 s | – |
| | `morph` | a box in the old picture travels and reshapes into a box in the new one, the pictures crossing through the paper | this thing becomes that thing: a card becomes a page, a step becomes the whole picture | `region`, `into` (things in the pictures; left out, the boxes), `fromBox` (`[600, 320, 1000, 580]`), `toBox` (`[160, 90, 1440, 810]`), `color` (null: the theme's accent) | 1.2 s | – |

```json
"enter": "push"
"enter": {"type": "through", "region": "window"}              through the old picture's window into the new one
"enter": {"type": "match", "region": "ring", "into": "loop"}  the old ring becomes the new picture's loop
"enter": {"type": "push", "from": "left", "seconds": 0.5}
"enter": {"type": "dip", "color": "#ffffff"}                  a dip to white
"enter": {"type": "whip", "sound": false}                     no sound
"enter": {"type": "slide", "ease": "spring"}                  slides in, overshoots a little and settles
"enter": "torn"                                               a recap's page torn away: the new episode under it
"enter": {"type": "torn", "direction": "left", "drift": 40}  the rip runs right to left, the new picture coming along
"enter": {"type": "inkBleed", "at": [1400, 200], "seed": 3}   ink from the top right, another blot
"enter": {"type": "ringIris", "at": [1060, 400], "radius": 120}  opens through a ring drawn there in the old picture
"enter": {"type": "morph", "region": "card", "into": "page"}  the old picture's card becomes the new one's page
"enter": {"type": "cloudBurst", "sound": {"type": "found", "name": "bubble-pop"}}  the thought cloud pops: back to now
```

**Paper transitions.** `cloudBurst`, `torn`, `eraser`, `inkBleed`, `ringIris`, `glassSheet`, `curl`, `fold` and `morph` are drawn
as things done to paper and ink (`footprint-storyreel/transitions`; they live in `src/transitions/paper/`). Their
paper and ink are the film's theme's — its card, its well, its bg and its ink — so a storybook film tears storybook
paper; a colour one adds (the ring, the morph's outline, the ink) is a setting whose default, null, is the theme's
own, and a recipe may name another. A ragged edge (the tear, the ink blot) is a seeded shape, never chance: the same
seed is the same edge on every frame and every machine, and `seed` picks another. Each starts on the old picture and
ends on the new one exactly, so nothing jumps when the shot takes over. `torn` is a slow peel, one continuous move:
behind the rip front the old picture is gone (its paper peeled up as the flap) and the new one shows; the torn edge is
paper (a white fibrous core), never a dark line; and the rip keeps a seeded, uneven pace, slow to start and catching as
it goes, so the same seed tears the same way every time. `morph` goes from box to box: the things
`region` and `into` name (found as `match` finds them), or, left out, `fromBox` and `toBox` (`[x0, y0, x1, y1]`).

Every entrance also takes `seconds` (0.2–4), `ease` (a name from the ease table, or a four-number curve as CSS
writes it, `"cubic-bezier(0.16, 1, 0.3, 1)"`) and `sound` (a sound's name, or `false`). The sound plays from the
change's first moment, or hits where the change has its moment: `cloudBurst`'s on its pop, however long the change
takes and however it is eased. An ease that goes past
the end (`back`, `outBack`, `spring`, or a four-number curve whose y leaves 0..1) is refused where the frame's
edge would show — only `slide` takes one. An unknown name, key or setting refuses, naming what the transition
takes: `enter has unsupported key at (a push takes seconds, ease, sound, from)`.

**A move as an entrance.** A shot can also arrive the way a card or a logo does: by a move from the
vocabulary (see [Moves](#moves-motion-asked-for-by-name)), the new picture moving in over the old one on the
move's own seconds and curve:

```json
"enter": {"move": "soft-rise"}                                 rises a little and fades in, gliding to rest
"enter": {"move": "iris-open", "seconds": 0.8, "sound": "slide"}
"enter": {"move": "pop", "feel": "heavy"}                      the same move on the heavy spring
```

A move entrance takes `move`, `seconds`, `feel` (another curve: a move feel or a spring's) and `sound` (none
by default). The moves a whole picture can make are the entrances that fade, move, scale, blur or uncover it —
`fade-slide`, `soft-rise`, `mask-wipe`, `iris-open`, `overshoot`, `bounce-landing`, `spring-follow`, `pop`,
`blur-in`, `scale-in`, `drop-in`, `slam`; one that counts, draws or splits text needs the thing itself, and
refuses, naming these. A move of the recipe's own is data too: `"enter": {"move": {"name": "drift-in", "kind":
"entrance", "feel": "soft", "uses": ["ui"], "seconds": 0.5, "ease": "outQuint", "props": {"x": [400, 0]}}}`.
The old picture shows only where the move's own start shows it, and only until the new picture is in place: on
its way in a picture never goes past its place on the far side (where a sliver of the old picture would open at
the frame's edge) and never shrinks below the frame unless it started smaller; once each property first reaches
its rest it is held there, so a bouncy picture never swings back off its place and a `pop` never dips below full
size after its swell (it still swells past full size: that only covers more). The moment each property arrives is
worked out once, when the entrance is read, so every frame is still a pure function of time. A blurred picture is
blurred whole and exactly where it is, its edge blurring into its own colours (its edge rows stretched out under
the blur), so nothing moves when the blur ends. No kit transition setting may be called `move`.
Films that do not name a move draw exactly as before.

**Through a thing.** `through` and `match` go through something drawn in the pictures, named the way a
kit names what it draws (`regionsAt(t) → [{box, path, label, name}]`, the names a push note frames). The
built-in kits name things too: a whiteboard item's `"name": "pebble"`, and the cartoon's `sun`, `shepherd`,
`sack`, `pen`, `gate` and (after the eureka) `bulb`; `node examples/match/make.mjs` turns a board's circle into
the sun and goes back through the shepherd's idea. The
film finds each named thing once, when it is built: in the picture the change leaves at its first moment, in
the one it arrives at at its last — so every frame of the change is still a pure function of time, and a name
the picture does not have refuses then, naming the ones it has: `stage loop: the through looks for "window" in
the picture it leaves, and nothing in the picture is called "window" at 12.40 s; the names there are screen,
ring`. `through` zooms about the one point that leaves still while the new picture, fitted inside the
opening, grows to fill the frame; near the end the opening widens to the frame's edges. `match` pushes the old
picture in on its thing and pulls the new one back from its own, so the two meet half way at a quick
dissolve — at least 1.3 times the larger one's size, and larger when they are far apart, because a camera
that zooms only in must zoom far enough to carry its thing to the meeting point without uncovering an edge.
Both end on the new picture exactly.

**A kit adds its own**, as Final Cut takes Motion templates and Premiere takes `.mogrt` files, and a recipe
names it like a built-in one. Every transition — built in or not — draws through one contract:

```js
const stageKit = {name: 'stage', transitions: {curtain: {
  family: 'theatre', seconds: 1.2, ease: 'inOut', sound: 'whoosh',
  params: {color: {color: true, default: '#7a1020'}},          // settings: {oneOf}, {point}, {color}, {number: [min, max]} or {box}, each with a default; or {name: true}
  draw(ctx, {e, from, to, p, ghost, theme, boxes}) {          // e: 0..1, eased; from(c) / to(c) draw the two pictures
    (e < .5 ? from : to)(ctx);                                // cover the whole frame at every e
    const closed = 1 - Math.abs(1 - 2 * e);
    ctx.fillStyle = p.color; ctx.fillRect(0, 0, 800 * closed, 900); ctx.fillRect(1600 - 800 * closed, 0, 800 * closed, 900);
  }}}};
// "enter": {"type": "curtain", "color": "#000000"}
```

**Held layers.** A world may draw an `overlay(ctx, t)` on the frame: it is drawn over the picture and outside
its camera, so a transition or a director's push never moves it — a presenter in the corner stays in the corner
while a match cut zooms the pictures under him. Through a change of picture the leaving shot's layer crosses into
the arriving one's, mixed as light is, so the same layer in both shots stays exactly itself (and a layer only one
shot has fades out or in with the change).

`ghost(alpha, paint)` paints a picture whole into a scratch picture and lays it over at that alpha (a
see-through picture must be drawn whole: canvas alpha on its parts shows the seams). A transition that goes
through things says which with `regions: p => ({from: [p.region], to: [p.into]})` and reads where they are in
`boxes.from[name]` / `boxes.to[name]` (`[x0, y0, x1, y1]` on the frame); a `{name: true}` setting is the
recipe's name for one (no default: the recipe must give it). A `{box: true}` setting is a box the recipe gives
(`[x0, y0, x1, y1]`, x0 < x1 and y0 < y1), and a `{color: true}` setting may default to null: the draw picks the
colour then, the theme's say (`theme.palette.ink`), as the paper transitions do. `hitAt` (0 by default, below 1) moves
its sound to its moment: the e its draw reaches it at (0.3 for a pop three tenths of the way in), placed in time
through the entrance's ease, so an eased change still sounds on its moment. A kit's transition
may not take a built-in name or another kit's. `transitionSheet({catalog})` draws any collection on one
PNG (`node examples/transitions.mjs` wrote the picture above), and the studio shows it under
**Transitions**. To choose one by eye, the studio's gallery plays each and tries it on your scene
([Pick a move by eye](#pick-a-move-by-eye-the-gallery-try-keep-and-apply)); `storyreel apply "scene-05 enter torn"`
then sets it without reading the recipe.

### Pause and guess

```json
"guesses": [{"after": ["valley", "How many sheep went out"], "question": "How many sheep went out?", "answer": "Three!", "place": "top"}]
```

The card appears when the phrase ends, a ring runs out over the pause the narration holds there,
and the card FLIPS as the voice gives the answer: it closes on the question and opens on the answer,
so the two never overlap, then a tick and a chime. A theme sets the card's look in its `guess` section:
`{"look": "storybook", "card": "#fbf2dc", "ink": "#3b2b1a", "answer": "#2f6b3a"}` draws a paper card with
an inked, hand-drawn border (the package ships a `storybook` theme with it: `theme: 'storybook'`). The pause IS the pacing hold
(`holds: [{"scene": "valley", "after": "How many sheep went out", "seconds": 3}]`): a guess with
no hold of at least 1 s after its phrase refuses the recipe — a countdown never runs while the
narrator keeps talking. `place`: `top` (default), `center` or `bottom`, so the picture the
question is about stays in view; `until` (a phrase) sets when the answer leaves (default: 2.6 s,
and before its scene hands over). The answer is given in the question's own scene: a pause that
ends less than 1.9 s before its scene does refuses the recipe (say the answer after the pause).

### A steps track

Use it for **a process walked backward, then played forward**: one finished picture taken apart need by need, then
built again in order. A slim band over every shot holds a row of stations; the playhead hops to each one as the voice
names it. The current station is lit, the ones behind are ticked, and the NEXT one is a "?" until it is reached, so
the viewer sees where the walk is and that another step is coming. Walking `back`, the mark is ⏪ and the playhead
runs right to left, toward it. A `flip` turns the finished rewind into play: the ⏪ turns over into ▶, the walk back
is ticked through, and the track plays forward, left to right, through its own station list, which may name more
steps than the walk back did. `rewind` is the cue as the track enters: for `seconds` (1.5 unless given, 0.5–4) the
picture plays back to `to` under the teaser's rewind look (a tint, rolling scanlines, a red REWIND badge).

```json
"stepsTrack": {"place": "bottom", "direction": "back", "from": ["picture", "Let's walk backwards"],
  "rewind": {"to": ["picture", "Here is a picture"]},
  "stations": [{"label": "picture", "at": ["picture", "need by need"]}, {"label": "x, y", "at": ["place", "an x across"]},
    {"label": "layout", "at": ["layout", "That's layout"]}, {"label": "HTML", "at": ["source", "a written page: HTML"]}],
  "flip": {"at": ["forward", "Now play everything forward"], "stations": [{"label": "HTML + CSS", "at": ["forward", "the HTML becomes the DOM"]},
    {"label": "layout", "at": ["forward", "Layout walks the render tree"]}, {"label": "picture", "at": ["forward", "plus the loop's first turn"]}]}}
```

- **Labels are the film's own words.** Each is one line of 1 to 18 characters, the word the narration says there; an
  empty, longer or broken label refuses, naming the fix. A station may carry a tiny `glyph` (`tag`, `clock`,
  `flashlight`). A walk holds 1 to 8 stations, at least 0.6 s apart (the playhead's hop is 0.5 s and lands as the
  voice names the station).
- **It keeps off the scene's words.** The band has no backdrop: its labels on their own small pills, a dotted path,
  the playhead's glow and one round mark at its start. The review reads its labels like every other word (words over
  words, under the captions, cut off), so a label laid over a scene's words is found. `bottom` (the default) sits under the landscape caption band; `top` leaves the corner label room.
  It enters at `from` (default: 0.6 s before its first station) and leaves 2.5 s after its last station, or at `until`.
- **A rewind replays its own shot.** `rewind.to` must fall inside the shot the rewind plays in, after its entrance,
  and the rewind must end before the next shot arrives, so what a segment draws stays inside the segment.
- **The same moment draws the same pixels.** It is a pure function of time in the theme's colours: ⏪ in its
  `reject` red, ▶ in its `available` green, the lit station in its `accent`. `footprint-storyreel/kits/paper/steps-track`
  draws it outside a film: `readStepsTrack(spec)` (moments in seconds), `stepsTrackAt(track, t)` (each station's
  state, the mark, the playhead), `drawStepsTrack(ctx, pen, track, t)`; `footprint-storyreel/kits/paper` ·
  `drawRewind(ctx, pen, u)` and `rewindAt(k, from, to)` are the rewind it enters with.

### Director notes

Watching a draft, a director speaks in camera words: *the zooms feel rushed*, *hard cut into the loop*,
*push in on the card at the order line*. A recipe's `notes` say exactly that, over the film, without
touching its beats — so a note can be tried, kept or dropped in one line:

```json
"notes": [
  {"note": "The zooms feel rushed", "speed": 0.7},
  {"note": "Hard cut into the loop", "cut": "inside"},
  {"note": "Push in on the card at the order line",
   "push": {"at": [380, 490], "zoom": 1.3, "from": ["build", "The order line"], "to": ["build", "The policy line"]}}
]
```

Each note carries its words (`note`) and exactly one camera word:

- **`speed`** (0.25–4) — every camera move takes its seconds divided by it: the push-in, spotlights,
  a story kit's camera moves, the pushes. One speed per film. A world drawn by a kit that cannot follow
  it (below: `motion`) refuses the note, and so does a push-in that would still be running when the card
  moves aside for the first stage (lengthen the tail of the scene before it).
- **`cut`** (a scene id) — that scene's stage arrives on its first frame, whole, instead of by its
  hand-over or entrance. Not into the story (it is one continuous world) or the first stage of a
  lesson (it arrives with the push-in). A recipe may also write the entrance itself: `"enter": "cut"`.
- **`push` on a named thing** — `{"on": "robot", "size": "close", "from": …, "to": …}` frames a thing the world's
  kit names (its regions carry `name`), the way a crew frames a subject: **`medium`** (it fills half the frame),
  **`close`** (about three quarters) or **`insert`** (a detail, nearly all of it). The zoom follows from how big
  the thing is when the push starts (its worlds ready, before any other push), so a director says *close on the
  robot* instead of guessing a number. A name nothing in the picture has refuses, listing the names there, and so
  does a name two things share; a thing that already fills the frame refuses, naming the framings that would push
  in (or none); a thing so small a framing would need more than ×3 refuses too (push at a point with `at` and
  `zoom`), so a framing word always means what it says. `on` takes `size`, never `zoom` ("wide" is the shot itself).
- **`push`** — the camera pushes in on `at` (a point on the 1600×900 frame; the studio gives it to you)
  by `zoom` (default 1.25), easing in (`seconds`, default 1) from the phrase `from` and out from `to`.
  The picture always covers the frame; guess cards stay where they are. A push stays on one picture:
  one that runs across a hand-over, an entrance, a cut, the push-in or the teaser refuses, and so does
  one over a spotlight, a kit's own camera move (`cameraMoves`) or another push — one camera move at a time.

The film returns the notes as applied (`film.notes`: what each one changed, and when), and the
making-of record lists them.

### The string table

Write an on-screen word as `{"$string": "key"}` anywhere in the recipe, and pass the language's
table (`strings: {"key": "text"}`). (The older spelling `{"string": "key"}` is refused with this one as
the fix when the table has that key.) A key the table lacks refuses the recipe, and so does a key
with no table; the making-of record lists the language and the keys used. (A second language
also needs its own narration; the recipe's phrases are its English cues for now.)


## Planning the shots

A film crew plans every shot before it rolls: what the shot is FOR, what is true when it starts and when it
ends, and how much it asks the viewer to take in. StoryReel keeps the same plan as data, beside the story and
each stage, so a film can say what each shot does, and the compile can catch a story that contradicts itself.

```json
{"type": "world", "scene": "race", "enter": "push",
 "intent": "Show the app refusing an offer the person made stale.",
 "continuity": {"start": {"order": "none", "size": "M"}, "end": {"order": "none", "size": "L"}},
 "world": {"kit": "shop", …}}
```

- **`intent`** — what the shot is for, in **one sentence** (at most 140 characters): one shot, one clear beat.
  A second sentence refuses ("give the second idea a shot of its own"); abbreviations and initials ("Mr. Robot",
  "e.g. Here", "U.S.", "3 p.m.") are not sentence ends. The check reads punctuation, so its refusal says where
  it saw a second sentence and how to spell an abbreviation out.
  `film.shots` lists every shot — the story, then each stage — with its intent and when it is on screen, and
  the studio's *Shots* list shows them.
- **`continuity`** — the facts true when the shot starts and when it ends: `{start: {…}, end: {…}}`, each fact
  a word, a number or true/false. The film walks the shots in order, carrying the facts forward: a shot's
  `start` must agree with what the shots before it left, or the recipe is refused, naming both shots:
  `Continuity: stage race starts with order = "none", but stage second left it "placed". Show the change …`.
  A shot may change anything between its own start and end (that is what it shows). The facts are your
  words: the check compares what you declared, and never pretends to see the pictures.
- **Where they go.** On a stage (beside `world` for a world stage — inside `world` they refuse, because that
  is the kit's own spec) and on the story (`"story": {"kit": "…", "intent": "…", …}`; the engine reads them
  and hands the kit the rest).
- **Too much, too fast.** The moments of a shot are the phrases the recipe names while it is on screen;
  moments closer than a quarter of a second count as one, and phrases that are nothing to see are left out
  (a push's camera words, a teaser's rewind, the poster, the recalls). More than **4 moments in 2 s** is a
  burst — too fast to take in. `film.watching` lists the bursts (the studio's *Too much, too fast*, and the
  making-of record); `"watching": "refuse"` refuses. How many moments a shot carries is information, never a
  verdict — `film.shots[i].moments` — because a list revealed one item per spoken word is many moments and
  one beat. Whether a shot is one beat is what its one-sentence intent says.
- **Film order.** The shots are listed and checked in the order they play, whatever order the recipe lists
  its stages in.

```js
const film = await compileFilm({storyboard, timings, recipe, kits});
film.shots.map(s => `${s.where}: ${s.intent ?? '(no intent)'}`);   // what each shot is for
film.watching;                                                      // [{kind: 'burst', where, at, moments, seconds}]
```

### Reads: what the viewer must take in

An intent says what a shot is for; **reads** say what the viewer must understand, and when — timed by
meaning, not by movement. Each read starts on a phrase, needs a least time to land (`min`, 2 s by
default) and may name the thing it is about (`region`, a name the kit gives in `regionsAt`):

```json
{"type": "world", "scene": "loop", "intent": "Name the loop: change the picture, show it, at a speed.",
 "reads": [{"what": "the ring is a loop that keeps turning", "at": ["loop", "That is a loop"], "min": 2},
           {"what": "each turn changes the picture", "at": ["change", "It changes the picture"], "min": 2.5, "region": "ring"}],
 "world": {"kit": "draws", "shot": "ring"}}
```

One read at a time: `film.reads` lists every read, timed, with a `problem` when two overlap, when the shot
ends before one lands (lengthen the scene's tail), or when its region is not drawn at that moment; with
`"reading": "refuse"` the recipe refuses them. A short label gets a fairer reading time with
`"reading": {"pace": "letters"}`: 1.5 s to find the line, then a fifteenth of a second a letter
("change the picture": 2.6 s instead of 1 s).

### The five scene questions: one world, scene by scene

An intent says what one shot is for. It does not say how the shots add up. A film that teaches or explains
something is one world that changes, scene by scene: each scene starts where the last one left it and moves it on
by one change. Each shot may say so in five short answers, one sentence each:

- **`exists`**: what exists now;
- **`changed`**: what changed;
- **`why`**: why it changed;
- **`opens`**: what became possible;
- **`remains`**: what constraint remains.

**Why.** The answers are the story as data. `film.shots` and the making-of record carry them, so the next reader
(a person, or the next AI) reads five sentences a scene instead of working the story out again from the stills and
the script. That costs fewer tokens and gives fewer wrong guesses. The answers draw nothing: every frame is the same with
or without them, and the module that reads them is in no piece's drawing code.

The "refused" scene of an explainer about a checkout:

```json
{"type": "world", "scene": "refused", "intent": "Show the app refusing a stale offer.",
 "exists": "The cart holds three items and an offer made yesterday.",
 "changed": "The app refuses the offer at checkout.",
 "why": "The price changed after the offer was made.",
 "opens": "The person can ask for a fresh offer.",
 "remains": "A fresh offer still needs the seller's approval.",
 "world": {"kit": "shop", …}}
```

The film reads the answers in film order and lists what does not progress (`film.progression`, the making-of's
`progression`), each with its fix:

- **a scene that changes nothing**: a scene after the first that says no `changed`;
- **a change not carried**: a scene's `changed` that the next scene's `exists` shares no word with, or a next scene
  that does not say what exists;
- **an opening never used**: an `opens` that no later scene's `changed` picks up;
- **a constraint never answered**: a `remains` that no later scene's `changed` answers. The story ends with it;
  when the last scene leaves one, nothing can answer it.

It is reported by default; `"progression": "refuse"` refuses, as `watching` and `reading` do. A refusing recipe whose
shots answer no question at all refuses too: nothing checked is never a pass. Only the shots that answer a question
take part (a title card that answers none is passed over), and the first of them sets the world up.
The check reads **words**, never the pictures and never the meaning. Two answers agree when they share a word that
names something: the little words ("the", "is", "now") are left out, a number word is its digits ("two items" is
"2 items"), and a plural or a tense is its stem ("refused" is "refuse"). So it catches a scene that jumps to a world
the last change never mentioned, and a missing answer. It cannot tell a change carried in other words ("the offer is
refused", then "checkout stops"), and a name used in every answer always agrees. A word is its letters, its marks
(the vowel signs of Devanagari, Tamil, Telugu, Bengali, Thai) and its digits, read in NFC. The words it leaves out
are English; in another language every word counts.

```js
const film = await compileFilm({storyboard, timings, recipe, kits});
film.shots.map(s => `${s.where}: ${s.changed ?? '(no change)'}`);   // the story, scene by scene
film.progression;   // [{kind: 'not-carried', where: 'stage refused', next: 'stage fresh', text: '… shares no word with it: say what exists now that it changed'}]
```

## Checking a film

**After an edit, one call: `npx storyreel check`.** Nothing is rendered. It checks every phrase the film is keyed to,
reads the film as text (the review's checks and verdicts) and counts what the edit redraws, and answers once:

```
fix 1 — 1 error
the whole film: 0.00–9.04 s of 9.04 s — read: under-captions, words-overlap, cut-off, …
fix  0:02.0–0:03.8 one · words over words: "Alpha" and "Beta" · at story · fix: move it 36 down, clear of "Alpha" (story)
not run · Drawn parts hold together: no kit on screen gives its parts (parts(t))
changes: 2 of 2 pieces changed (0:09 of 0:09)
since the run before: 1 fixed, 0 new · round 2
```

The first line is the verdict: `clean`, `fix <n>`, or `broken` (the film does not compile, and why). Then what to
fix, worst first (`fix` an error, `note` advice; the first 8, `--full` for all), what could not be run, and what
changed since the check before. `anchors`, `timeline`, `review` and `changes` give a closer look at each part.
How it decides, and its chart: [src/check/README.md](src/check/README.md).

What the film knows of itself is said too (0.51.0): a key the `director` left out, at the moment it would have landed
(`at director`) — a fix when the voice's timing lost a shot the author asked for (a line's close-up, a key moment) or a
change of picture left it no time, its seconds in the fix (`give the line 4.32 s more before the change, or frame it in
a scene of its own`), advice when it was the director's own key or its grammar held it back — and what a world's kit says of
the world it built (`at story.wires[0]`: a wire hidden behind a block, a name that does not fit, a face whose paper
grain was thinned), a kit's `warn` a fix and its `info` advice.

A check keeps its record, so the log can say where a value came from without running anything again:
`npx storyreel log --run 1 --why verdict` gives the value, the stage that wrote it, the rule that chose that stage
and what the rule read, walked back (`--why errors`, `--why round`, any value a stage wrote).
A film with isometric worlds keeps each map's own record too: `npx storyreel log --run 1 --why at --map story` says
why the blocks stand where they do, through the place step and the decision that let it run (`--why view` the grid,
`--why names` a name's size): [src/check/README.md](src/check/README.md) · Asking why a map is so.
A world whose blocks move by intent keeps its moves' record the same way: `npx storyreel log --run 1 --why duration-1
--motion story` says why `motion[1]` takes its time — the law's numbers, the plan, the rule that chose its model
(`model-<i>`, `findings-<i>`): [src/check/README.md](src/check/README.md) · Asking why a move is so.
A focus that flies the camera between its shots keeps its flights' record: `npx storyreel log --run 1 --why flight-0
--camera focus` says why `focus.keys[0]`'s flight takes its time — footprint-story's reason, its kind, its seconds and
the limit that set them (`findings-<k>`): [src/check/README.md](src/check/README.md) · Asking why a flight is so.

- **Reading time.** Every line meant to be read — titles, footers, list lines, captions, the board's
  writing, guess questions and answers, the push-in caption — must stay up, whole, about **0.3 s a word**
  (at least a second), counted from when it is fully shown until it starts to leave. `film.reading`
  lists the lines that are too short (the making-of record and the studio show them); a recipe with
  `"reading": "refuse"` is refused while any line is. Code is left out: it is studied, not read in a beat.
- **Stills.** `film.moments()` gives each scene's picture once it has settled and each change of
  picture half way through; `contactSheet(film)` puts them on one PNG (the studio's *Stills sheet*).
  A muddy double exposure, a collision or text caught mid-flight shows up in the half-way stills.
- **A poster.** `"poster": ["summary", "What to keep", 1]` names the film's best settled frame. The
  renderer writes it beside the video (`poster.jpg`) and makes it the video's first frame, so every
  platform's thumbnail shows it; the length and the sound's sync do not change.
- **Pixel pins.** `frameHashes(film)` hashes frames at 24 evenly spaced moments; store them beside a test
  and compare with `changedFrames(pinned, now)`. `frameHashes(film, {times})` hashes the moments you
  name instead (seconds inside the film, each rounded to the millisecond and used as its key), so a short
  pop that even spacing would miss can be pinned: `frameHashes(film, {times: film.moments().map(m => m.t)})`.
  Give `count` or `times`, not both; two moments that round to the same millisecond refuse (one would be lost).
  Hashes depend on the machine's fonts: record them again on a new machine, and otherwise only for a
  change you meant. This package also pins, for every example film, what its pixels never show —
  `film.reading`, `film.moments()` and the refusal a push note gets across each change of picture
  (`test/behaviour.json`; `node test/behaviour.mjs --write` re-records it, only for a change you meant).
  The pins must reach a plain hand-over on the page, a director's cut and a line too short to read —
  `examples/recap` carries all three (`"notes": [{"note": "Go straight to the code", "cut": "code"}]`,
  then a `summary` stage handed over to on the page, whose closing line is up too briefly) — and a test
  says so if an edit to the examples drops one.
- **Loudness, in two passes.** `renderFilm` measures the whole mixed film first (FFmpeg's `loudnorm`),
  then sets it with **one fixed gain** from that measurement (`linear=true`), so a quiet opening stays
  quiet instead of being raised to the voice's level. The target is `loudness: {I: -16, TP: -1.5}` (LUFS,
  dBTP; `LRA` in LU is optional). It is checked before anything renders: I and TP are required, each a
  finite number in FFmpeg's range (I -70..-5, TP -9..0, LRA 1..50), and any other key refuses with the fix
  (`loudness.lra is not a key: use LRA (loudness range, LU, 1..50)`). With one gain, `loudnorm` reads the
  range target only to decide whether to stay linear, so **when you set no `LRA` the second pass asks for
  the measured range** (rounded up, at least 7, at most 50) — a quiet stretch beside a louder voice no
  longer forces the varying gain, and the sound is the same. `result.loudness.target` is what the second
  pass asked for. `result.loudness.type` is FFmpeg's reported normalization type: `linear` (one gain),
  `dynamic` (loudnorm varied the gain: the true-peak limit, a film under 3 s, or a measured range above an
  `LRA` you set still blocks one gain) or `skipped` (nothing usable to measure, so the sound is left as it
  is: `reason` says "the audio is silent" for pure silence — a render of only a silent opening works —
  or names the fields FFmpeg left unread). When the true-peak limit is what blocked one gain, the record says
  how loud one gain can go (`… reaches the -1.5 dBTP limit at I = -18.6 LUFS — ask for loudness I -18.6 or
  lower to keep one fixed gain`). A perfectly steady sound measures a range of exactly 0, which
  FFmpeg reads as "not measured"; it is sent as 0.1 and `measured` keeps the 0. The making-of record keeps
  it all and **flags every type that is not `linear`**:
  ```json
  "loudness": {"type": "linear", "target": {"I": -16, "TP": -1.5, "LRA": 15},
    "measured": {"I": -37.97, "TP": -25.21, "LRA": 14.2, "thresh": -50.36, "offset": 21.5}}
  ```
- **The making-of record** (`making-of.json`, written by `makeFilm`): every phrase → the recipe entry it
  triggered and when, the director's notes as applied, the lines too short to read, the pacing, the
  poster, the loudness as measured and set, the tools and versions — the film's own footprintjs run —
  and, under `compile`, the compile stage by stage (the narrative of its record, below). A version made
  for a platform says so: `"version": {"format": "vertical", "motionBlur": 4, "captionFiles": ["captions.vtt"]}`.

## The verdicts: no slideshow, parts that hold, the same picture, words that stand out, numbers with a source

Some questions about a film have a yes or a no: is it a slideshow? Does the drawing hold together? Does each moment
draw the same picture every time? Can every word be read against what is behind it? Does every number on screen say
where it comes from? StoryReel answers each with a **verdict** — `passed`, `failed`, or
`not run` — decided with footprintjs's `decide()`, so the record of the run that asked keeps *why*: the rule that
matched, the values it read and the thresholds it compared them with. A check that cannot run (no parts, no facts)
says `not run` and why; it never passes.

```js
import {reviewPart} from 'footprint-storyreel/review';
const r = await reviewPart(film);     // the hello example
console.log(r.verdictText);
// No slideshow · passed: the shots move inside themselves: most of their running time is never held still for more than 3 s (32 % of 27.8 s dead, 63 % still; held still: stage rule 75 %)
// Drawn parts hold together · not run: no kit on screen gives its parts (parts(t))
// Every moment draws the same · passed: every moment drawn again, in the other order, gives the same picture (8 moments drawn again)
// Words stand out · passed: every word read stands at least 4.5:1 against what is behind it (3:1 when large) (70 words measured)
// Every number has a source · not run: the storyboard names no facts, so the numbers outside example scenes cannot be checked (4 numbers on screen: 0 sourced, 0 in example scenes, 4 unchecked)
r.record.filter(e => e.type === 'condition').map(e => e.text);
// [Condition]: It evaluated Rule 2 "the storyboard names no facts, so the numbers outside example scenes cannot be checked": factsGiven false eq false ✓, open 4 gt 0 ✓, and chose claims/not run.
```

`r.verdicts` is the same as data, `[{check, label, verdict, why, measured, summary}]`, every verdict check in order.
A failed verdict's reasons are findings too (`r.findings`, `r.text`): the stretches held still, the parts that break,
the numbers with no source. `npx storyreel review --full` prints the verdicts under the findings (by default, the
counts and the verdicts that did not pass). A verdict check of your own
is `{label, why, notRun, when(scope), measure(review) → {measured, hits}, verdict: {rules, passed}}` in `checks`:
each measured value goes on the scope by its name, for the rules' filters (`{deadShare: {gt: .5}}`).

The example films, as the review answers them (pinned in `test/slideshow.test.mjs`):

| film | no slideshow | drawn parts | numbers |
|---|---|---|---|
| `hello` | passed: 32 % dead, 63 % still (`stage rule` 75 % dead) | not run (no parts) | not run: 4 numbers drawn (the card's "sheep 1", a 0 in the code), no facts |
| `recap` | passed: 15 % dead, 58 % still (`the story` 22 %, `stage code` 37 %) | not run (no parts) | not run: 12 numbers, no facts |
| `shepherd` | passed: 0 % dead, 0 % still | passed (21 parts) | passed: no number |
| `worlds` | passed: 0 % dead, 34 % still | passed (17 parts) | not run: 3 numbers drawn, no facts |

### No slideshow

A film whose shots do not move inside themselves is a slideshow, however well it cuts: a still picture, a cut,
another still picture, a voice over all of it (the anti-slideshow gate huashu-art-motion's film_gate runs). It is
measured, not guessed (`footprint-storyreel/slideshow`):

- **Each shot in its middle.** A shot (`film.shots`: the story, then each stage) is measured with every change of
  picture cut out (`film.changes`: its own entrance, the next shot's, a hand-over on its page, a cut — a cut has no
  length, and no step crosses it), so a transition never counts as the shot moving.
- **Frames drawn small.** The middle is read as frames 160 px wide, each pixel a 10×10 cell of the frame, a few
  times a second (the review's own frames: the picture is drawn once for every check). A step between two frames
  **moves** when at least `area` of the cells (0.0002: about 300 px² of the frame) changed by more than `level` (4
  grey levels: a 1-px line of ink drawn across a cell moves it 19; the tail of a fade moves less). A frame is a pure function of time, so a picture that does not move
  draws exactly the same pixels; on the example films the verdicts are the same for any `area` from 0.0001 to 0.001.
- **Dead time.** A still stretch is **dead** when it holds for more than `hold` (3 s: a slide held up, where a pause
  between two moves is a beat) — or when it is all of a shot that never moves, however short (slides of 2.5 s,
  crossfaded, are all dead). The film **fails** when more than half (`most`) of its shots' running time is dead. The
  dead stretches are its findings (`stage two holds still: 100 % of its 6.5 s is dead (still for more than 3 s at a
  time)`); one frozen for 5 s or more is the **still** check's to name when it runs, so it is said once — and the
  shots that hold still are listed with a passing verdict too, as data. Measured: still cards with cuts, 100 %; slides
  of 2.5 s, 100 %; a card turning to a new page every 5 s, 63 %; every 1.5 s, 0 %. A kit cannot exempt itself.
- **Two ways round it, closed.** A shot whose changes, all its steps together, touch less than `cover` of the frame
  (0.25 %) never moves: a still card with a blinking caret is all dead (a thin caret changes no cell past `level` at
  all; the test's touches 0 %), while the example shot that moves least (worlds' code stage) touches 0.94 %. And the film fails, too, when more than `still` (85 %) of its
  shots' running time is still at all, however short each stretch: a deck swapped every 3 s holds no stretch past 3 s
  and is still 93 % of the time (its findings say so: `is still 93 % of its 10.5 s, in stretches of 3 s or less (a deck
  of slides)`); the stillest example film, hello, is still 63 % of the time. Real code films stay well under the cap
  (measured, compiled with their own voices and read every 0.25 s at 160 px): two lessons of a video course, 29 % and
  45 %; a starter film, 54 %; two episodes of a browser series, 26 % and 18 % (the second not voiced yet: even
  timings); the stillest single shot of any, 80 %.
  Their code stages animate what they reveal (no more than one change in five moves for a single step), so a word
  swapped in one step every 2 s — 88 % still — is a slide shown fast, not a code stage.
- **The two rules meet at a deck that changes a word.** Slides that differ by one digit or one short word fail on every
  platform, but which rule fails them rides on the font: where the changed glyph is a different width (proportional
  digits, as macOS's sans-serif has: "1" is 21 px wide at 60 px, "2" 32 px) the rest of the line shifts, the changes
  cover 1.1 % of the frame, and the still cap fails it; where it is the same width (tabular digits) only the glyph
  changes, under 0.25 %, and the shot never moves — all of it dead. The verdict is the same; the reason differs, and the
  record says which.
- **A film's pace.** The numbers above are a lesson's pace — `hold` 3 s, `most` a half, `still` 85 % — the pace a
  children's film or a course needs, where a pause is part of teaching. A recipe may name another (`"pace": "promo"`,
  or its own `{hold, most, still, spare}`): footprint-story/motion's `PACES`, the one table StoryReel's check and
  StoryDeck share. A promo may not hold still past 0.6 s at all (`most` 0), is still at most 40 % of the time, and its
  last shot (`spare` 1: an end card) is not measured — Scenario's published numbers for a fast launch film. The verdict
  says the pace's numbers (`the shots hold still for more than 0.6 s at a time: too slow for its pace`); a film that
  names none is held to a lesson's, with the words it always had.

It is not the **stale** check, and does not repeat it: stale asks whether anything *new* comes (a scene, a beat, a
word not on screen a moment before) while the picture moves; this asks whether the picture *moves* between the new
things. A code stage that reveals a line every few seconds is never stale, and can still be a slide; a world that
drifts for ten seconds with nothing new is stale, and moves. Nor is it **still**, which names one stretch frozen
for 5 s; this weighs every stretch held more than 3 s against the shots' running time. All four example films pass:
`hello` and `recap` (a whiteboard and code stages, still between their reveals) hold still for a third and a sixth of
their time.

```js
import {slideshowOf, SLIDESHOW} from 'footprint-storyreel/slideshow';
const s = slideshowOf(film);             // {shots, seconds, still, dead, deadShare, deadShots: [{where, deadShare, deadAt, …}]}
slideshowOf(film, {rule: {...SLIDESHOW, hold: 4}});    // the thresholds are data
```

### Every moment draws the same

Everything after the drawing trusts that a frame is a pure function of time: a piece re-rendered alone, a still, a
part, the studio's frame at the playhead. StoryReel's own kits are tested for it; **a film's own kits are checked by
the review.** Eight of the review's samples, spread over the part, are drawn again in the other order, the last
first, and each must give the very picture it gave the first time (`purityOf`, on `footprint-storyreel/review`). A kit that keeps
state between frames (a position stepped on each draw), or draws with `Math.random` or the clock, gives another one,
and the moment is a finding that names the fix: draw from `t` alone, with seeded randomness, no clock, nothing kept
from the frame before.

```js
import {purityOf} from 'footprint-storyreel/review';
import {frameHashes} from 'footprint-storyreel/pins';
purityOf(film, {times: [1, 2, 3], hashes: frameHashes(film, {times: [1, 2, 3], width: 160})});   // {moments: 3, changed: []}
```

### Words stand out

A word the eye cannot pick out of what is behind it is not read, and a film watched on a phone in the sun, or by
someone who sees less contrast, loses it first. The review measures every word it reads on **the frame's own
pixels**, as WCAG measures text: the ground is the median of a ring just outside the word's box, the ink the pixel
inside it furthest from the ground (at the 95th percentile, so one stray pixel never decides), and the ratio
`(lighter + 0.05) / (darker + 0.05)` must be at least **4.5:1**, or **3:1** for a large word (a box at least 1.6 % of
the frame's height: about 18 pt). A word fading in (alpha under 1) is on its way, not read yet; a word is judged by
its **best** moment over the part, so one written on stroke by stroke or typed in is read once it is whole; one with
no ink at all (clipped away, not revealed yet) is counted as never seen, not read. A faint word is a finding with its
ratio and the fix. The verdict keeps its evidence word by word: each faint word with its ratio and the time (the first
50; `low` counts them all, `faintNotListed` the rest) and the closest call, the word read nearest its threshold, so a pass says what it stood on
(`storyreel log --run 1 --check contrast`).

```js
import {wordContrast, luminance, contrastRatio, CONTRAST} from 'footprint-storyreel/review';
contrastRatio(luminance(0x76, 0x76, 0x76), 1);   // 4.54: #767676 on white just reads
```

### A scene that differs from the real thing says so

A picture is believed. A process run 30 times faster, or a part drawn far larger than it is, reads as how the thing is
unless the film says otherwise. A scene declares how it differs, and the film says so, on screen, in the voice, or both:

```json
{"id": "inside", "narration": "Here it runs thirty times faster than life.",
 "differs": {"time": 30, "scale": "The dots are drawn far larger than real", "said": "thirty times faster"}}
```

- **`time`** is how many times faster the picture runs than the real thing (`30`; `0.04` is 25 times slower). A factor a
  label can say is 1.01 or more, or 0.99 or less, up to a billion times either way; past that, say it in words in `scale`.
  **`scale`** is what is out of scale, in words (at most 70 characters). **`analogy`** is what stands in for what:
  `"people stand in for the services"` shows "An analogy: people stand in for the services". Give any of them.
- **On screen, by default.** A label per statement in the top right corner, in the example label's look, under it when
  that is up, over the scene and no longer: "Time shown 30 times faster". In a format that crops the frame it stays
  inside what is shown, a long one broken between words, and a word too long for its chip broken between its letters.
  `"shown"` gives the words in the film's language, or `false` for the voice alone. A film in another language must give
  them: the default words are English. The labels are lines to read, so the reading-time check covers them.
- **Which numbers are claims.** The time words, or a line whose only number is the declared time, are the film's own
  declaration, so they need no source. Any other number in a label is a claim like any on screen: "Drawn 1000 times
  larger" needs a fact, or an example scene. A number in the time's line that is not the one declared is refused.
- **In the voice.** `"said"` names the phrase of the scene's narration that says it, found as every phrase in a recipe
  is: a phrase the scene does not say refuses, and `storyreel anchors` lists it with the others. A silent scene says
  nothing, so it names no phrase. A number in the voice is a claim like any other, so say it in words or give it a fact.
- **Every statement is said.** A scene that declares more than one of `time`, `scale` and `analogy` gives each a line or a phrase of its own:
  `"shown": false` with `"said": ["thirty times faster", "far larger than real"]`, or one line and one phrase. Nothing
  checks what the words mean, so the verdict prints them for you to judge.
- **The verdict** (`Says how it differs from the real thing`) is asked only of a film that declares, so any other film's
  verdicts stay as they were. It reads the part it is given, and only that part's own scenes, not what its handles show.
  A label counts when the frame draws it whole, inside the film, clear of the title band and the app's UI, for as long as
  it takes to read. A phrase counts where it is said whole, at any place it is said. A part cut to lose the phrase
  fails (`storyreel review --from 3`), and the finding says what to keep. A render's report on the app's UI names a label
  under it (`kind: 'label'`). `film.differs` and the making-of list every declaration, with each place a phrase is said.
- **It goes with the picture.** A camera freeze that holds a scene's picture into the next scene holds its label too, and
  the verdict reads it there. A teaser's rewind shows it with the moment it replays.
- **What it cannot do.** It reads what is declared, and cannot see a speed-up nobody declared. A kit that runs its own
  clock reads the same `time` from its scene to keep the two together; nothing ties them for it. A world held on screen
  through the next scene loses the label at the scene's end, though its picture is still up: declare the next scene too.
  A render's cuts (`edit`) are not checked yet, so review the part you cut.

### Drawn parts hold together

An arm that floats off its shoulder for three frames, two legs that pass through each other, a foot that skates
while the body walks: the eye catches these at once, and nothing that reads the picture as text can. A kit that
wants its drawing audited gives its **parts** — the numbers it draws them from, in its own coordinates (before any
camera) — and the audit checks them over time, as an anatomy check reads a figure (`footprint-storyreel/geometry`):

```js
parts(t) {   // on a world (a stage kit: parts(handle, t))
  return {
    segments: {
      'arm left':  {a: [x - 26, y - 135], b: [x - 52, y - 110], width: 16, mount: 'robe'},   // a: the root, on its mount
      'hand left': {a: [x - 55, y - 108], b: [x - 55, y - 108], width: 18, mount: 'staff'},  // a hand on the staff
      'staff':     {a: [x - 58, y], b: [x - 58, y - 250], width: 9},
      'foot 1':    {a: heel, b: toe, mount: 'leg 1', contact: planted ? 'a' : false},  // resting on its heel (walk.mjs)
      …},
    regions: {robe: [x - 52, y - 150, x + 52, y]},       // boxes a part can be mounted on
    apart: [['arm left', 'arm right']],                  // pairs that must never cross
  };
}
```

- **Mounted.** A segment's root `a` lands on its `mount` — a segment (touching it, both widths counted) or a region
  (inside it) — within `reach` (2 px); `ends: 'mounted'` holds its tip `b` there too (a strap, a hand rail).
- **Apart.** A declared pair's centre lines never cross; a joint they share (two legs from one hip) is no crossing.
- **Planted.** `contact` names the end a segment rests on — `'a'`, `'b'`, or `true` (flat: both) — and `false` in
  the air. A planted end may never be more than `slide` (1 px) from where it was first planted, until the part lifts:
  a drift of a fraction of a pixel a moment adds up, and fails. Read it from the pose — walk.mjs's feet are planted
  while their `lift` is 0 — and, for a foot that rolls, name the end it rolls about: the heel while its toes are up
  (`angle > 0`, as it lands), both when it is flat, the toe while its heel is up (`angle < 0`, as it pushes off). A
  figure walked by it passes; one whose feet skate under the body fails, and so does a foot turned about its heel
  while it should rest on its toe.
- **Sampled.** Every `every` seconds (a frame at 30 fps), over the part reviewed (`film.partsAt(t)` lists what the
  kits on screen give, on the picture's clock, `film.pictureAt(t)`); moments further apart than that (the parts were off
  screen in between) start the planted ends again, and so does a jump of the picture's clock (`jump`: it ran more than
  3 × the film's — a camera freeze letting go; a speed ramp, at up to 2.5 ×, is the same picture moving on, and a freeze
  holding still keeps its feet where they were). It **fails** when anything breaks, naming the part and when (`story: "foot 1" slides while it is planted`);
  it is **not run** when no kit on screen gives its parts, or when the parts declare nothing to check.

The cartoon kit gives its parts — the shepherd's staff, arms and hands, each sheep's body and legs, a standing
sheep's feet planted — from its shape: the same numbers it draws from (`shepherdShape`, `sheepShape`), so the audit
checks the drawing itself, and fails when the drawing does (pinned: the staff and arms are strokes the frame draws).

### Every number has a source

A number on screen reads as a fact. Every number the film shows — its lines (titles, footers, list lines, a world's
words, guess cards, the push-in caption), its emphasis words, its captions as shown (a number slot in its digits) and,
in the review, every word the picture draws (a kit's own words, a card's rows, code) — must match a **fact** the
storyboard names, or sit in a scene marked as **example data** (`footprint-storyreel/claims`):

```json
{"title": "Frames", "facts": "facts.json", "scenes": [
  {"id": "rate", "narration": "A screen draws at 60 Hz, so one frame takes 16.67 ms."},
  {"id": "shop", "example": true, "narration": "Say a stall sells 12 cups in a morning."}]}
```

```json
[{"value": 60, "text": "60 Hz", "source": "https://example.org/display-rates"},
 {"value": 16.67, "source": "docs/frames.md"},
 {"value": -5, "text": "−5 °C", "source": "met-office/2026-01-12.csv"},
 {"value": "3:15", "text": "at 3:15", "source": "run.json#steps[2].at"}]
```

- **A fact** is `{value, text?, source}`: `value` the number as the screen shows it, its sign too (`16.67`, `-5`,
  `1000000` for "1,000,000"; as written when it is not one value: `"1,000"`, `"3:15"`); `text` the words it is shown
  with — they must stand around it in the line that shows it, so `60 Hz` is not `60 sheep`, and `6 Hz` is not the 6 in
  "6 apples and 16 Hz"; `source` where it comes from: an http(s) URL; a file inside the film's root that is there (a
  document, or a record with a pointer into it after `#`: `run.json#steps[2]`) — a path that is there outside the root
  refuses; or anything else ("Smith, 2020", "trust me", "/r/science thread": words that lead to no file are words,
  whatever they start with), which passes, kept as **unverified**: the verdict counts the
  numbers that rest on a source nobody can follow, and says so (`4 sourced (1 on a source nobody can follow:
  unverified)`). `facts` is a JSON
  file inside the film's root, or the list itself. The facts draw nothing, so they are in no segment's key (a source
  corrected redraws nothing): they are hashed on their own, `film.inputs.facts`, and an approval locks them. A fact
  that is not one refuses, naming the fix.
- **An example scene** (`"example": true`) says so on screen: an "Example data" label in the top right corner (the
  emphasis corner label's look) — in a format that crops the frame (portrait, vertical), in the corner of what the crop
  shows — over the scene, and on after it while any line the scene shows is still on screen (a whiteboard keeps its
  writing into the next scene; the label stays with it: `film.claims.labels`), to the line's last ink: an eraser that
  starts 0.4 s after the cut and wipes for 0.8 s keeps the label up until 1.2 s, not 0.4 s (a kit's `texts()` says
  when a line's last ink goes as `gone`). `"example": "Beispieldaten"` puts the
  label in the film's language. Its numbers need no source while they are labelled, and the label is in the key of
  every segment that shows it. Beside a real number, a lingering label seems to cover that number too, so the review
  says so (**example data over real numbers**: `an example line lingers into scene real beside real numbers (60):
  erase it before the scene`) — erase the example line before the next scene starts.
- **The numbers** are found the way the voice tools find digits (footprint-story's `unsaidDigits`), with their
  sign — a minus, the minus sign or an en dash standing on its own: "−5 °C" and "–5 °C" are −5, which a fact for `5`
  does not source — less a digit run that is part of a name: right after a cased letter (H2O, MP4, v2), or after a
  hyphen after one (COVID-19, B-52, ISO-8601, A-1000, UTF-8) — unless it is a year (1000–2199) after a lower-case word
  or a time prefix (mid-, pre-, post-, early-, late-, in any case): "mid-2024", "pre-2020", "post-1990" are numbers,
  which need a source. A unit written onto a number stays a number
  (60Hz, 4K), and a number after a CJK character is a number (価格は100円).
- **Read in the film's language.** A number is read by the language the film is shown in: `lang`, one BCP 47 tag
  (`compileFilm({…, lang: 'de'})`, `film.lang`; `makeFilm`'s `lang`, which also names its string table, is the same
  value), its group and decimal symbols and its grouping taken from `Intl.NumberFormat(lang)`. In `de` "2,5 kg" is 2.5
  and "1.299,99 €" 1299.99; in `fr` "2,5" is 2.5 and "1 299,99" (a narrow or plain no-break space) 1299.99; in `en-IN`,
  `ta`, `te` and `hi` "1,00,000" is 100000 (Indian grouping); in `en` "1,000" is a thousand. What the language does not
  write as one number ("16.67" in `de`, "2,5" in `en`) is kept as written. Without a language, a number the languages
  read apart — "1,000" and "1.000" (a thousand, or one?), "2,5" (a decimal comma, or a list?), "1,00,000" — is
  **ambiguous**: kept as written, so only a fact that writes it the same way (`"value": "2,5"`) sources it, never `2.5`,
  and the fix says how to give the film its language. What every language reads alike is one value ("1,000,000",
  "1,299.99" and "1.299,99", "16.67"). Typed and drawn numbers are read by the same rule, and the language is in what an
  approval locks (`film.inputs.lang`). An as-written number is sourced only by a fact written the same way: `"2,5"`
  sources "2,5", and a fact of 2.5 does not, however its digits print.
  A language's own digits are numbers too — Arabic-Indic (`ar-EG`: "١٢٣٤", and "1٬234٫5" with its own separators is
  1234.5), Persian (`fa`), Devanagari (`hi-IN-u-nu-deva`: "१,००,०००"), Bengali (`bn`), Telugu, Tamil, Thai, the
  full-width digits and separators of Chinese and Japanese text (`ja` "１，０００円" is 1000, "３．５kg" 3.5, "－５℃" −5;
  the ideographic comma 、 separates a list, never a group) — and in a
  film with no language a digit of any script is read as a digit; a number that mixes scripts ("١2٣") is ambiguous. Two
  writings to watch:
  - **French with a plain space.** `fr` groups with a no-break space ("1 299,99": U+202F, which is what
    `Intl.NumberFormat('fr')` writes, or U+00A0). Typed with a plain space, "1 299,99" is two numbers, 1 and 299.99: write
    the no-break space (`'1\u202f299,99'`), or give the fact as written.
  - **International grouping in an Indian film.** `en-IN` groups 1,00,000; "1,000,000" is not how it writes a million, so
    it is kept as written: source it with a fact written the same way (`{"value": "1,000,000", …}`), or write 10,00,000.

  ```js
  const film = await compileFilm({storyboard, recipe, timings, lang: 'de'});   // facts: [{"value": 2.5, "text": "2,5 kg", "source": "…"}]
  film.claims.numbers[0];   // {number: '2,5', lang: 'de', source: '…', …}; with no lang: {number: '2,5', ambiguous: 'no language', source: null, …}
  ```

  `film.claims` lists them all: `{facts, examples, numbers: [{number, line, offset, at, to, scene, path, example,
  source, lang?, ambiguous?}]}` — one per place in a line (the same number twice in a line is two claims), from when the line is whole on
  screen to when it starts to leave, decided in the scene where the line is first shown.
- **What is drawn.** The review also reads the numbers in every word its frames draw — the words it reads for every
  check, so no frame is drawn again: measured, 1.9 ms for the 1,495 words of the hello example's 128 samples, against
  about 4 s for its whole review. Words on one line are read with a space between them, and as one only where their
  ink touches (a gap under 8 % of their height), a sign or a decimal point is written onto its digits ("16" then ".67
  ms" is 16.67; code tokens "-" then "5" are −5), or a lone point stands between digits within half their height (a
  code panel's tokens "16" "." "67" are 16.67, "$1" "," "299" "." "99" are 1,299.99, and `f(4,5)` drawn token by token
  is read as typed) — so "12" and "30" drawn 4 px apart are two numbers, never 1230, and so are two digit
  groups of different sizes: "$1,299" with a raised "99" is 1,299 and 99, since the picture does not say whether a
  raised group is cents, a power (10²) or a note. A number drawn a digit at a time reads as its digits (they stand
  5–22 % of their height apart, as two numbers drawn close do): draw a number as one string, as every built-in kit
  does. A drawn number counts once it **holds** — the same number, in the same place of the same line (the line with
  its numbers masked: "Sold 40 cups" and "Sold 40 kg" are two claims, each checked against its own facts), up for 0.5 s
  (`HOLD`) — so a typewriter's partials ("1", "12", "129" on the way to 1299, 0.33 s each at 3 characters a second) and
  a counter's passing values are no claims, and a line typed on past its number ("We sold 1299" while "cups" is typed)
  is one claim, the line it becomes. The hold is timed, whatever the review's step: the claims check reads the frames
  every 0.25 s or finer (the review's own reads when they are that fine; measured on the four examples at the default
  0.25 s, no frame read again and under 20 ms; at `every: 1` it reads 4 times the frames, 0.9–2.3 s against 0.3–0.7 s
  for their whole review, and finds the numbers the coarse reads missed — worlds' three), and reads a number's edges
  again every 0.05 s where the reads cannot tell: a number up for 0.5 s or more always counts, one up for less than
  0.4 s never does. A drawn number counts as example data only while the label is up the whole time it holds. A drawn number is a
  declared one when a declared line holds it and the drawn words are that line, or a word-bounded start or end of it;
  any other is a claim of its own (`path: 'drawn'`). `makeFilm`'s `check-claims` reads the declared lines only (it
  draws no frame).
- **Decorative text.** Words a kit draws that the film does not say — a code panel's line numbers, a strip's frame
  badges — are drawn through `decorative` (`footprint-storyreel/decorative`): the review reads them for every check
  (under the captions, over each other, cut off, how much there is to read), and the claims check leaves them out.

  ```js
  import {decorative} from 'footprint-storyreel/decorative';

  lines.forEach((line, i) => {
    decorative(ctx, () => ctx.fillText(String(i + 1), x + 52, y + i * lh));   // the line number: read, never a claim
    ctx.fillText(line, x + 72, y + i * lh);                                     // the code: its numbers need a source
  });
  ```

  The mark rides on the context while the function runs (a shared symbol, so a kit with its own copy of the library
  marks words the engine reads); a frame drawn without the review is unchanged by it. Mark the context the words are
  DRAWN on: text drawn onto an offscreen canvas and then laid on the frame is marked through that canvas's own context,
  never the frame's:

  ```js
  const sheet = createCanvas(400, 900), s = sheet.getContext('2d');
  decorative(s, () => s.fillText(String(i + 1), 40, y));   // marked where it is drawn; ctx.drawImage(sheet, 0, 0) carries the mark
  ```

  A step counter is decorative too — it counts the film's own steps, it claims nothing about the world:

  ```js
  decorative(ctx, () => ctx.fillText(`Step ${step} of 300`, 1500, 60));   // neither the step nor the 300 needs a source
  ```

  The built-in code stage draws no line numbers.
- **Code is read as code.** A code panel's numbers follow its programming language, not the film's: in a `de` film
  `x = 16.67` is 16.67 and `f(4,5)` is 4 and 5. Draw code inside `code` (the same module): its words are read with "."
  as the decimal mark, "," always a separator, never any grouping, and "_" between digits joining them as JavaScript
  and Python write it (`1_000_000` is 1000000; outside code "_" joins nothing) — and they still need a source. The built-in code
  stage marks its own code; a kit's code panel marks its own:

  ```js
  import {code, decorative} from 'footprint-storyreel/decorative';

  lines.forEach((line, i) => {
    decorative(ctx, () => ctx.fillText(String(i + 1), x + 52, y + i * lh));   // the line number: no claim
    code(ctx, () => ctx.fillText(line, x + 72, y + i * lh));                    // "f(4,5)": 4 and 5, in any film
  });
  ```
- **The verdict**: `failed` when a number outside an example scene has no source — each listed with its scene, its
  recipe entry and the fix (`"120" (scene rate, story.items[1]) has no source: add {"value": 120, "source": "…"} to
  the facts, or mark scene rate "example": true`); `not run` when the storyboard names no facts and a number shows
  outside an example scene; `passed` otherwise (a film that shows no number passes).

It is a verdict in the review (the numbers whose span meets the part reviewed), and a stage of `makeFilm`'s
pipeline, `check-claims`, right after the compile: the making-of record keeps it (`"claims": {verdict, why, numbers,
sourced, examples, unsourced: [{number, scene, path, at, fix}]}`) and the pipeline's record its `decide()` evidence. `makeFilm({…, claims: 'refuse'})` refuses a number
with no source before anything is drawn — and a film whose numbers cannot be checked — leaving the voice folder and
the last render's narration as they were:

```js
await makeFilm({storyboard, recipe, timings, out: 'out/film.mp4', claims: 'refuse'});
// The film shows 1 number with no source (claims: 'refuse'): "120" (scene rate, story.items[1]) has no source: …
```

The pipeline's check sees **declared lines only** — it draws no frame — and its refusal and record say so (`"saw":
"declared lines only (the review also reads what the picture draws)"`); a number only the picture shows (a card's row,
a kit's own words, code) is caught by the review.

### How each claim is known: evidence classes

A source says where a fact comes from. It does not say how sure the film can be of it. A figure read off a spec
sheet, a sentence someone said on a call, a total added up from two reports and a trend carried on to 2030 all read
the same on screen. **Why:** a viewer cannot tell them apart, so the film's record must. Then a claim nobody has
settled yet cannot slip into a release, and anyone who reads the record can see how each claim was checked.

A fact may say how it is known, with `evidence`, one of five classes, and `checked`, how it was checked:

| `evidence` | means | needs |
|---|---|---|
| `verified` | a source says so | `source`, `checked` |
| `reported` | a named person said it | `by` (who), `source` (where they said it), `checked` |
| `derived` | grouped from verified facts, directly or through derived ones | `from` (their `id`s: verified or derived), `checked` (how it was grouped) |
| `extrapolated` | carried past what is known | `from` or `source`, `checked` (the method) |
| `open` | unresolved | `checked` (what is still unresolved) |

A claim in words, with no number, is a fact with `says` in place of `value`. It is found wherever the film says
those words (its captions, timed by the words) or shows them (a line on screen): case and the marks between words
are ignored, but the words must stand together and never inside a longer word. A word is its letters, its marks (a
vowel sign is part of its word in Devanagari, Tamil, Telugu) and its digits, and both sides are compared in NFC. No
`from` chain, derived or extrapolated, may lead back to itself. Once one fact says how it is known,
every fact does (an unclassed one refuses, naming the fix), and a fact that says nothing is read exactly as before.
A product explainer's `facts.json`:

```json
[{"id": "battery-hours", "value": 18, "text": "18 hours", "evidence": "verified", "source": "https://example.org/spec", "checked": "the spec sheet, 2026-10-20"},
 {"id": "support-quote", "says": "most returns are a loose cable", "evidence": "reported", "by": "Asha Rao, head of support", "source": "call notes, 2026-10-18", "checked": "read back to her by email"},
 {"id": "sales-march", "value": 120, "evidence": "verified", "source": "https://example.org/q1", "checked": "the quarterly report"},
 {"id": "sales-april", "value": 80, "evidence": "verified", "source": "https://example.org/q2", "checked": "the quarterly report"},
 {"id": "sales-spring", "value": 200, "text": "200 sold", "evidence": "derived", "from": ["sales-march", "sales-april"], "checked": "added the two months"},
 {"id": "full-day", "says": "the battery lasts a full day", "evidence": "open", "checked": "the vendor has not confirmed it yet"}]
```

- **Every claim carries its class.** `film.claims.numbers[i]` and `film.claims.statements[i]` (the claims in words,
  when a fact `says` one) carry the fact's `evidence`, `checked`, `by`, `from` and `id`. A number made from facts
  (derived or extrapolated) is sourced when its `from` leads back to sources, so the "every number has a source"
  verdict passes it. One made from an open fact, however many steps away, is not: a week extrapolated from an open
  day is as open as the day. A number whose open fact gives no source has none yet, and its fix says to settle it.
- **The making-of lists every claim with its class**: `claims.evidence` is `{classes: {verified, reported, derived,
  extrapolated, open, unclassed}, claims: [{claim, kind: 'number' | 'words', evidence, said: 'spoken' | 'shown', scene,
  path, at, source?, checked?, by?, from?, id?, restsOnOpen?}]}`. `unclassed` is a number no fact backs;
  `restsOnOpen` names the open facts a claim's `from` leads to. Example scenes are left out, because they say so on
  screen.
- **A release refuses an open claim** it says or shows: one whose fact is open, or made from an open fact. A release is
  `makeRelease`, or `makeFilm({…, release: true})`; a draft only lists the claim. The check runs once the render is
  planned, before a frame is drawn, and reads only what the render shows: its part (`from`, `to`) or its edit's cuts.
  A Short that cuts the claim away passes. The refusal names each open claim and the fix: settle it, cut it, or allow
  the open fact in the recipe with a reason:

  ```json
  "evidence": {"allowOpen": {"full-day": "the vendor confirms it next week, and the film says so on screen"}}
  ```

  ```js
  await makeRelease({storyboard, recipe, timings, out: 'release', targets: ['youtube'], post});
  // This release says or shows 1 open claim (unresolved): "the battery lasts a full day" (said in scene spec;
  // fact "full-day"; open: the vendor has not confirmed it yet). Settle each one (…) or cut it from the film; to
  // release it unresolved, allow the open fact in the recipe with a reason: "evidence": {"allowOpen": {"full-day": "…"}}
  ```

  Only an open fact can be allowed, by its `id`, with a reason in words. Allowing it lets what is made from it go out
  too. The record keeps the reason (`claims.evidence.allowed`), and says the render was a release (`"release": true`)
  only when its facts are classed, because only then did the check have something to read.

The classes are the author's words, as the sources are. The film checks that each class has what it needs, that a
derived claim rests on verified facts (directly or through derived ones), and that nothing rests on itself. It never
checks a claim against the world.

## One film, every platform

Most people meet a film in a feed, on a phone, with the sound off. `renderFilm({…, layout})` renders the
same film in the shape each place plays — the film is always drawn on its 1600×900 frame, and the
layout puts that frame into an output picture of another shape, with a title band and a caption band
where the shape leaves room:

| format | size | where it is posted | the picture |
|---|---|---|---|
| `landscape` | 1920×1080 | YouTube, X, LinkedIn | the whole frame; captions over its foot |
| `square` | 1080×1080 | LinkedIn, X and Facebook feeds | title band · the whole frame · captions |
| `portrait` | 1080×1350 | Instagram and Facebook feeds | title band · a 4:3 crop · captions |
| `vertical` | 1080×1920 | YouTube Shorts, Instagram Reels, TikTok | title band · a 4:3 crop · captions |

```js
await renderFilm({film, storyboard, timings, narrationDir, out: 'out/shorts/teaser.mp4', motionBlur: 4,
  layout: {format: 'vertical',
    header: {title: 'Yes, no, or not enough evidence', sub: 'a talk'},
    captions: true,
    crop: [{at: ['story', 'a shepherd'], x: 330}, {at: ['story', 'for every sheep'], x: 900}]}});
```

- **Captions** are the voice's own word times (the forced alignment, or the even times of a silent cut),
  so they say exactly what is spoken, when: short chunks broken after punctuation (a chunk takes one word
  more rather than leave a word alone), the word being said in yellow. A silent scene's directions are
  never captioned, and the poster (the thumbnail) shows the title band without a caption. `captions: {maxWords, size, box}` changes the chunk length, the type size and the band.
- **The bands sit where the apps leave room.** A phone's full-screen player covers its top with its own
  bar, its foot with the account name and the post's text, and its right side with a column of buttons;
  Instagram shows a vertical video in its feed cut to 4:5. So in the vertical format the title, the film and
  the captions all sit between y 285 and 1460: the film is a 4:3 crop, so the captions fit under it and
  never cover the picture — a teaching film's picture has words in it too. Where each app draws is that
  platform's own data (`ui`, [below](#the-apps-own-ui-safe-zones-as-data)); a band's `box` moves it by hand.
- **A crop follows the action**: `crop` keys tie the crop's centre (an x on the 1600-wide frame) to spoken
  phrases, like every other key, and it eases from one to the next (centred until the first). A key's
  `width` (400–1600; the format's is 1200) shows more — `{"at": [...], "x": 800, "width": 1600}` is the whole
  frame, with the paper above and below, for a wide title card — or less, to come closer. The portrait and
  vertical formats crop; the others show the whole frame.
- **The bands take the film's own paper and ink** and its sans type (`film.theme`); `background` and
  `ink` change them.
- **Caption files.** `captionFiles: true` writes `captions.vtt` and `captions.srt` beside the video, on
  its clock (a partial render or an intro moves them), in cues of whole sentences on at most two lines —
  YouTube, LinkedIn and X play their own captions from a file, so a landscape version can carry a file
  instead of burned-in words. The chunks and the files are footprint-story's (`captionChunks` over the
  film's `spokenTracks(film)`, `captionFile`, `readCaptions`).
- **Motion blur.** `motionBlur: 4` (or `{subframes, shutter}`) makes each frame the average of that many
  moments over half the frame's time, so a fast push or a whip streaks as a camera's would. It costs one
  drawing per subframe; the bands and the poster are never blurred.
- **One folder per version.** A render writes `poster.jpg` and `chapters.txt` beside its video, so give
  each version its own folder. `node examples/formats.mjs` renders the hello film in all four.

A layout is data, checked like a recipe: an unknown key refuses, a header in the landscape format
refuses (it has no band), a crop key out of spoken order refuses. Only the landscape format takes an
`intro`.

How the title breaks is a named rule, `header.break`: `"even"` (the usual) sets as many lines as filling them takes,
as alike as that many lines allow ("The map tells us where / the packets go next");
`"fill"` fills each line as full as it goes ("The map tells us where the / packets go next"), as the end card does.
Both are footprint-story/layout's `wrapWords` rules, so a deck that breaks a title breaks it alike; any other value
refuses.

### The app's own UI: safe zones, as data

A Short is watched inside an app that draws over it: a bar at the top, a strip with the channel's name and the post's
text at the foot, a column of like-comment-share buttons on the right. A caption under the buttons loses its last word,
and nobody sees it until the post is up. So each vertical target says where its app draws, in fractions of the frame
(`ui.zones`, `footprint-storyreel/zones`), and the layout uses it: the title band and the captions are laid out clear
of it, and the render says what is still under it.

```js
await renderFilm({film, storyboard, timings, out: 'out/tiktok/film.mp4',
  layout: {format: 'vertical', header: {title: 'One sheep, one pebble'}, captions: true,
    ui: {zones: [{name: 'action column', box: [0.7222, 0.4375, 0.2778, 0.5625]}],   // [x, y, width, height], 0–1
      faces: ['hero face'],                                                           // named regions to keep clear (the kits name them)
      covered: 'report'}}});                                                          // or 'refuse': stop before a frame is drawn
// result.ui: {zones, fitted: {captions, title}, ok: false, findings: [{kind: 'face', name: 'hero face', zone: 'action column', at: 0, until: 2,
//   text: '"hero face" at 0.00 s–2.00 s is under the action column (x 810–900, y 1020–1110)',
//   fix: 'frame "hero face" off the action column (it covers x 780–1080, y 840–1920): a crop key that moves the window, …'}]}
```

- **Fitted, not moved by hand.** A block under a **bar or strip** (a zone across the band's whole width) moves out of
  it. A caption under a **column** is narrowed about its centre to what the zones leave clear, wrapped balanced — but
  only while that keeps it to two lines (or the lines it already had) inside its band's rows; a column never moves it
  up or down. A caption that cannot be narrowed so — a word wider than the clear stretch, a chunk that would take three
  lines — is drawn as it was, and the check reports it. A line already clear is drawn exactly as without zones — byte for
  byte (pinned against 0.22.0's drawing code).
- **The check** reports each caption chunk, the title band and each named face (`faces`) still under a zone, with when,
  where and the fix — on renderFilm's result (`ui`), the release's (`covered`) and in `making-of.json` (`ui`). With
  `covered: 'refuse'` a render refuses before a frame is drawn, and a release before any target renders or any folder is
  made (the film compiled once to ask). The exception: a voiced film (`narrationDir`: timed by pacing its audio) or one
  with a song (`music` moves its scenes) cannot be timed before its render, so its target refuses as its own render is
  prepared — before that target's frames, after the targets listed before it. A face is a region a kit names
  (`regionsAt`).
- **In a release** the target's adapter gives the zones (`{target: 'tiktok'}` needs nothing more). `ui: {zones: 'ads'}`
  checks against the platform's published **ad** safe zone instead (larger at the foot: an ad has its own button there),
  `ui: {covered: 'refuse', faces: [...]}` tightens it, `ui: false` turns it off.

The zones each platform's target declares, at 1080×1920. No platform publishes where its app draws over an
**organic** post; each publishes a safe zone for **ads**. So a number read off the platform's own ad figure is
**measured** when the same UI is there in a post (the top bar, TikTok's button column), and **estimated** otherwise: the
foot's strip (the ad figure also holds the ad's own button), the side edges (a margin the figure asks for, or a band it
does not label — read as what a tall phone crops, not UI the app says it draws), and the columns no figure gives. Each
zone says which (`basis`), and each target says where and when in `facts.ui` (checked 2026-10-27).

| target | zone | at 1080×1920 | basis | source |
|---|---|---|---|---|
| `youtube-shorts` | top bar | y 0–288 | measured | Google Ads Help, vertical video ads safe zone (288 top, 48 left, 192 right, 672 bottom) |
| | left edge | x 0–48 | estimate | the same figure's 48 px margin (not UI drawn there) |
| | action column | x 888–1080, y 960–1920 | width measured, start estimated | the same figure's 192 px right margin; the buttons sit in the lower half |
| | caption strip | y 1500–1920 | estimate | the figure's 672 px includes the ad's button |
| `tiktok` | top bar | y 0–240 | measured | TikTok Ads Manager, In-Feed safe-zone template (720×1280: 160 top, 80 each side, 120-wide column from 720 above the foot, 440 at the foot) |
| | left / right edge | x 0–120, 960–1080 | estimate | the same template's 80 px side bands (not labelled) |
| | action column | x 780–1080, y 840–1920 | measured | the same template |
| | caption strip | y 1500–1920 | estimate | the template's 440 of 1280 includes the ad's button |
| `instagram-reels` | top bar | y 0–269 | measured | Meta Ads Guide, Reels (14% top, 35% bottom, 6% each side) |
| | left / right edge | x 0–65, 1015–1080 | estimate | the same guide's 6% margin (asked of ads, not UI drawn there) |
| | action column | x 960–1080, y 960–1920 | estimate | Meta gives no column |
| | caption strip | y 1500–1920 | estimate | the guide's 35% includes the ad's button |

The published ad zones are each target's `ui.ads` (measured, but for the edges). With these zones the captions' band
(y 1298–1460) never meets a foot strip, and no title meets a top bar: the title band's box starts at y 285, 3 px above
Shorts' top bar (288), and its words are drawn lower (a test holds titles of one to three lines, with and without the
line under them, clear of every target's top bar). The columns reach the caption band (x 120–960), so captions change
from 0.22.0 where a line would pass under one, and only there: on **TikTok** a line passing x 780 is narrowed to
x 300–780; on **YouTube Shorts** a line passing x 888 is narrowed to x 192–888; Reels' column (x 960 on) never reaches
the default captions. A long title may narrow off TikTok's edges (x 120 and 960).

### A phone-size review still

A still at 1600 px wide on a monitor tells you nothing about a caption read on a phone in the hand. `storyreel still
--phone <target>` draws each moment as that platform shows it — its format, its title band, its captions fitted clear
of its app's UI — 390 px across (about the points a phone measures), with the app's UI on top as plain grey shapes, and
anything still under it outlined in red:

```
$ npx storyreel still --phone tiktok --at one+2.5,two+0
out/stills/phone-tiktok-one+2.5_two+0.png · 2 phones (TikTok, 390 px wide): one+2.5 (2.50 s), two+0 (5.28 s)
the app's UI: top bar (measured), left edge (estimate), right edge (estimate), action column (measured), caption strip (estimate)
nothing of the title, the captions or the named faces is under the UI
```

It takes the moments as `still` does (`--at`, or `--beats <scene>`); `--width` is each phone's (200–1080); `--title` the
band's words (default: the config layout's, else the storyboard's title). The config's layout lends its crop, fill and
keep when it is of the same format, and its `ui.faces`. Lower down: `phoneSheet(film, {layout, moments})` (`src/phone.mjs`).

### Release: one call, every platform

A layout makes a version; a **release** makes the whole post for each place it goes. One interface,
`makeRelease`, and one adapter per platform (`youtube`, `youtube-shorts`, `linkedin`, `tiktok`,
`instagram-reels`, `x`), each imported only when a release names it. What differs between platforms lives in
the adapter as data: the video's shape, its length, the text fields and their limits — counted as the platform
counts them (X: a link is 23, an emoji 2) — the thumbnail, who the platform is for, and how the text is composed
(YouTube's description gets the film's chapters; X's post gets them when it has room).

```js
import {makeRelease} from 'footprint-storyreel/release';

await makeRelease({storyboard, recipe, narrationDir, pacing, out: 'release/ep01',
  post: {title: 'One sheep, one pebble', description: 'How counting began.', audience: 'kids', thumbnail: 'ep01.jpg'},
  targets: ['youtube', {target: 'youtube-shorts', from: 51, to: 110, crop: [{at: ['past', 'a shepherd'], x: 900}]}]});
// release/ep01/youtube/  the film 1920×1080, captions.srt + .vtt, thumbnail.jpg, post.json, post.txt (made for kids: yes) — nothing else
// release/ep01/work/youtube/  the render's working files and its record (making-of.json), kept apart
// release/ep01/youtube-shorts/  a 59 s part, 1080×1920 with the title band and captions, post.json, post.txt
```

- **Who it is for.** `post.audience` is `'kids'` or `'general'`. YouTube marks a kids' film made for kids;
  TikTok, Instagram, X (13 and over) and LinkedIn (16 and over) refuse it, with the fix: the full film goes where
  children watch, and a teaser for parents goes there as `'general'`.
- **Refused before a frame is drawn** when it can be known then (the audience, a title over the limit, a
  thumbnail of the wrong shape, a part too long, a picture larger than the platform takes); the film's own length
  and the text with its chapters are checked after the render.
- **X** takes a square video of at most 140 s and a post of 280 as X counts it (an account with Premium posts longer
  videos and up to 25,000 characters: `{target: 'x', limits: {seconds: {max: 3 * 3600}, text: {text: {max: 25000}}}}`
  — how X counts stays). X autoplays videos in the timeline and its own captions are speech-to-text, not on every
  video, so the captions are burned in; the release gives X no caption file and no thumbnail. X takes a picture of at
  most 1920×1200 (1200×1900 tall): `{target: 'x', scale: 2}` (2160×2160) is refused before it renders. A time in a
  post with one video (`1:05`) becomes a link to that moment — on iOS for now, X says, and at most 50 in a post — so
  the chapters go in when there are at most 50 and the post has room.
- **How X counts.** The X target counts a post with twitter-text 3.1.0's count (`parseTweet(text).weightedLength`; the
  function is the adapter's `limits.text.text.count`, `(await loadTarget('x')).adapter.limits.text.text.count`), the library X
  publishes for counting a post, ported (`src/targets/x-count/`, Apache-2.0, its licence beside it) and pinned to it:
  `test/fixtures/x-counts.json` holds over 300 texts with twitter-text's count, and `xLength` gives every one. A link is 23
  — a name with a dot only when it ends in a top-level domain twitter-text knows (`storyreel.dev` is a link, `Node.js`
  is not, `README.md` is: md is Moldova's), and not in an address, after `#`, `$` or `-`, or for localhost and IP
  addresses; punctuation after a link is text. Its top-level domains are its own 2019 list: a name under a newer one
  (`film.music`) counts as text here though X may make it a link (23), so keep such names out of a post near the limit. An emoji is 2; a code point 1 up to U+10FF (Latin, Greek, Cyrillic,
  Hebrew, Arabic, the Indic scripts…) or among the general punctuation's spaces, dashes, quotes and primes, else 2
  (Chinese, Japanese, Korean, the ellipsis…). An emoji newer than that library (Emoji 11.0) counts here as its
  parts, never less than the 2 X counts. `scripts/x-counts.mjs` remakes the table from a scratch install of
  twitter-text@3.1.0 — never a dependency.
- **Limits change.** Each adapter says when its facts were checked and where (`facts`); a target may override
  one (`{target: 'tiktok', limits: {seconds: {max: 3600}}}`), checked as the adapter's are; a key given as
  `undefined` is not given (the platform's value stays). A platform that takes a picture only up to some size says
  so (`limits.frame`, the largest frames, one per orientation). An adapter of your own is an object of the same
  shape (`checkAdapter` names what is missing), passed in `targets`.
- **Uploading is not a release's job:** it needs the account owner's sign-in, and stays a separate step.
- **For a big screen.** `{target: 'youtube', scale: 2}` makes the picture 3840×2160 (4K): every line and word is
  redrawn at that size, not enlarged. Pair it with the render's `quality: 'high'`, a slower and finer encode whose
  colours are converted and tagged as HD video's (BT.709), the way players read them.
- **The thumbnail from the film.** `post.thumbnail: 'poster'` draws the recipe's poster (a phrase that is said) at
  the platform's thumbnail size; a film without a poster is refused before anything renders. Where the thumbnail
  is uploaded (YouTube) the video starts on the film's own first frame; elsewhere the poster stays in the first frame
  (the render's `posterFrame`).
- **Made with AI, said so.** `post.synthetic` lists what in the film is realistic and made with AI (`['voice']` for a
  synthetic voice narrating). YouTube asks creators to disclose that, so its post says `alteredOrSynthetic: yes`:
  tick "Altered or synthetic content" when you upload.
- **Chapters come from titled scenes.** A titled scene starts a chapter and an untitled one goes on with the one
  before it; a storyboard with no titles at all makes every scene a chapter, named by its id.
- **Loudness per platform.** Short-video apps turn a loud post down and a quiet one stays quiet, so one level for every
  place is wrong for some. A target whose adapter names a goal is normalised to it: YouTube Shorts, TikTok and Instagram
  Reels −14 LUFS integrated, −1 dBTP true peak (`adapter.loudness`); YouTube, X and LinkedIn name none and keep the
  render's −16 LUFS, −1.5 dBTP. None of these platforms publishes its target: −14 LUFS is the level they are widely
  measured to turn louder videos down to (an estimate), −1 dBTP the AES TD1008 ceiling for lossy streams (`facts.loudness`
  says so, with sources). The film's own `render.loudness` (one value for every target) or a target's
  `render: {loudness: {I, TP}}` goes over it; the release's result says what each was set to (`loudness`).

  ```js
  await makeRelease({...film, out: 'release/ep01', post, targets: ['youtube', 'tiktok', {target: 'youtube-shorts', render: {loudness: {I: -16, TP: -1.5}}}]});
  // youtube −16/−1.5 (the default) · tiktok −14/−1 (its goal) · youtube-shorts −16/−1.5 (its own)
  ```
- **This machine is asked first.** Before anything renders, the release runs the doctor ([Before a long render](#before-a-long-render-storyreel-doctor))
  for what its renders need: an FFmpeg without `loudnorm`, or no FFmpeg at all, refuses in seconds, naming the fix.

### A Short cut from the film: cuts, joins, an end card, a picture that fills and follows

A Short is not a part of an episode: it is the episode's best moments, joined, with a card at the end that sends
people to the whole story. Made by hand that meant a script of FFmpeg calls per series — one render per moment, a crop
worked out frame by frame, a card drawn apart, the poster flashing at every join, a caption from the moment before
showing for a frame or two after each cut. Now a release target says it as data, and the library makes it as ONE
render: one picture, one sound mixed and measured once, the captions and the chapters on the Short's own clock.

```js
await makeRelease({storyboard, recipe, narrationDir, pacing, kits, theme, out: 'release/ep01',
  post: {title: 'Learn to Count: Amaira\'s Missing Crayon #Shorts', audience: 'kids'},
  targets: [{target: 'youtube-shorts', header: {title: 'Who has the missing crayon?', sub: 'Little Aha Stories'},
    fill: true,                                          // the picture fills the frame between the title band and below the captions
    render: {posterFrame: false},                        // starts on the film's own frame (YouTube picks a Short's)
    cuts: [
      {from: {scene: 'lend'}, to: ['lend', 'a crayon is missing', 0.4], follow: 'focus'},   // follows the speaker, then what the focus names
      {from: ['shop', 'Who took it'], to: {scene: 'shop'},
        follow: [{at: ['shop', 'Who took it'], x: 600}, {at: ['shop', 'the pebble left over'], x: 980, y: 420}]},
      {from: {scene: 'pebbles'}, to: ['pebbles', 'one pebble for every crayon', 0.6], follow: 'focus', join: {overlap: 6}},   // a 6-frame cross-fade
    ],
    join: {pop: 2},                                      // every other join: a hard cut, 2 frames of paper hiding the seam
    end: {lines: ['Watch the whole story', 'Counting: From Pebbles to 10', 'Little Aha Stories'], seconds: 2.5}}]});
// release/ep01/youtube-shorts/  the Short, 1080×1920; the release's result and making-of.json keep the edit as cut
```

- **Cuts.** `cuts: [{from, to, follow?, join?}]`, joined in order; `from`/`to` are a beat (`[scene, phrase, plus?]`,
  so a reworded line moves the cut with it — Law 2) or a scene (`{scene}`: its start for `from`, its end for `to`);
  seconds on the film clock are the fallback, for a moment no phrase names. Crop keys' `at` reads the same way. An end
  card on one part is `{from, to, end}` (the part is the one cut).
- **A join has the three settings an editor gives one.** `cut`: where the cut point lands — `'silence'` (the default:
  a cut point inside a spoken word moves to the silence beside it, so no word is clipped; the record says where each
  one moved) or `'exact'`; `overlap`: frames the two sides cross-fade, picture and sound (0: a hard cut, faded over
  10 ms so it never clicks); `pop`: 1–3 frames of the theme's paper over the picture just after a hard cut. `join` on
  the target is every join's; a cut's (or the end card's) own is the join into it.
- **A caption never outlives its cut.** A frame shows only words said inside its own cut — a caption that stays up
  0.6 s past its last word, or a chunk that began before the cut point, is reset at the join, on the join's first frame
  (an overlap's frames belong to the later side). The caption files hold each cut's own words, where it plays.
- **The end card** (`end: {lines, seconds}`) is drawn in the film's theme: its paper, a panel with its edge, the first
  line biggest in its ink, the second in its accent, any others smaller; the title band stays above it.
- **A picture that fills.** `fill: true` (vertical) makes the film 1080×1165, from under the title band to below the
  captions — which sit over its foot on their dark pill — instead of the 1080×810 4:3 box; the crop is a window the
  frame's whole height at its default width (834 of 1600). Crop keys gain `y` (up and down, for a narrower window),
  `cut: true` (jump there), and seconds for `at` (the fallback); in a filled picture, and wherever the crop follows, a
  move never runs across a scene cut (one a cut would fall inside jumps there at the cut).
- **A crop that follows.** `follow: 'focus'` (a cut's, or a layout's `crop: 'focus'`, or a key `{at, follow: 'focus'}`)
  frames the speaker's region while someone speaks (the kits name people in their regions; the speakers are the
  script's `{@who}` lines), with the thing the recipe's focus names when both fit, else that thing; it moves only when
  the target leaves the window's middle, eased, at most once a second, and jumps with the picture at a scene cut.
- **No face cut at the edge.** When a crop follows or fills, each key is moved the least it must so its window never
  cuts a kept thing — every speaker, or `keep: [names]` — whole inside or whole outside. A key you wrote moves at most
  15% of the window (what it frames was chosen: past that it stays where you put it). One it cannot keep whole (wider
  than the window, no place keeps them all, or a written key that would move further) is reported: `clipped` on the release's result, `framing` in the
  making-of record (with every key as used and every nudge).
- **The poster stays off the joins.** It replaces frame 0 only (`posterFrame`, the default where the platform takes
  no thumbnail); a target's own `render: {posterFrame: false}` turns it off. A target's `render` takes `posterFrame` and
  `quality`. In an edit the poster is framed at its own moment, the way cut 0 frames (its follow, or its keys read
  there), and kept off every speaker's edge like any key; its framing is reported with the cuts'.
- **A cut keeps to its cut points on the frame grid.** Where rounding to whole frames would take in the next word (or
  the one before), the cut ends (or starts) a frame short; a cut point where the words touch, with no silence to land
  in, is reported (`snapped.noSilence`), so it can be moved by hand.
- **Lower down.** `renderFilm({…, edit: {cuts, end, join}})` is the same edit without a release; `footprint-storyreel/edit`
  has its pure parts (`placeEdit`, `editFrame` — what any output frame shows — `snapToSilence`, `captionInCut`).
  A render with `check` refuses an edit (the checks read the film's own clock), and so does a release, before any
  target renders: check each cut's render. An edit is drawn whole: `segmentedVideo` refuses one (its pieces are keyed
  on the film clock), naming `wholeVideo()`.

### The cast: one film, another language and place

A film made for another language should feel native there: the hero's name, her clothes, the shop on her
street. The cast holds that as configuration, so the recipe and the kits stay the same.

```js
const cast = {hero: {name: 'Amaira', outfit: 'pavadai'}, mom: {name: 'Amma'}};
await makeFilm({storyboard, recipe, cast, narrationDir, out});   // storyboard: "{{hero}} is helping today."
```

- **`{{role}}` in the text** (the storyboard, the recipe's phrases and labels, the string table) becomes the
  role's name before anything reads it: the voice says it, a beat's phrase finds it, a card shows it. Voice the
  storyboard after `withCast(storyboard, readCast(cast))`, so the voice says what the film expects.
- **Kits read the rest of a role** (a look, an outfit, a skin or hair colour, a voice) from `context.cast` (a story
  kit with `context: true`) or a stage kit's compile options; what a role carries besides its name is the kit's to
  define.
- The cast is part of what the film is made from (`film.inputs.cast`): an approval locks it. A `{{role}}` the cast
  lacks, or a role without a name, refuses with the fix.

## Where the viewer looks: focus and emphasis, as strategies

The recipe says WHAT the voice is about and WHEN — a beat and a thing the kit names in its regions — and a
strategy says HOW, so the same film can be shown another way by changing one word:

```json
"focus": {"strategy": "camera", "keys": [
  {"at": ["leak", "leaves the building"], "on": "database", "size": "medium"},
  {"at": ["turn", "the front door"], "on": "wide", "do": "cut"}]},
"emphasis": {"strategy": "pop", "words": [{"at": ["rules", "acts as"], "text": "YOUR RULES"}]}
```

- **Focus strategies** (`footprint-storyreel/attention` · `FOCUS`): `camera` flies the camera to frame the named
  thing (medium, close, insert — as a director's push; `"wide"` is the whole frame; `"on": ["mia", "sam"]` frames the
  box round several: see [The camera's flights between shots](#the-cameras-flights-between-shots)), `spotlight` darkens the rest,
  `dim` veils the rest in the paper, `circle` draws a teacher's marker loop round the named thing as the voice names it
  (it draws itself at each key and is gone at `"wide"`; the theme's `palette.marker`, else a bright pink), `none`. A camera focus and the director's push notes cannot share the camera,
  and the recipe's camera moves take turns with a moving focus ([Camera moves by name](#camera-moves-by-name)).
  `safe` keeps framed things where captions cannot cover them (`[0, 0, 1600, 700]` above burned-in captions).
  Strategies compose: `"strategy": ["camera", "dim"]` moves the camera and veils the rest of its view;
  `["camera", "circle"]` frames each thing and circles it — what an explanation over a still picture needs, so the
  words and the picture meet.
- **Emphasis strategies** (`EMPHASIS`): `pop` lands the words big on their beat and settles them into a label in
  the top corner until the next words; `corner` is the label only; `none`.
- **One thing speaks** (0.52.0): a focus key can say how long it holds, how much the rest steps back, and mark the
  moment its thing is named; a key word can grow out of its subject. Each is intent the film resolves the same way on
  every host, and the check says when the recipe asks for two things at once.

```json
"focus": {"strategy": "dim", "share": 0.3, "keys": [
  {"at": ["speaks", "Watch the card"], "on": "card", "pulse": true, "until": ["speaks", "Now the wall"]},
  {"at": ["speaks", "Now the wall"], "on": ["wall", "sign"], "pulse": true, "until": ["speaks", "Then the whole desk"]}]},
"emphasis": {"strategy": "keyword", "words": [{"at": ["speaks", "and lands"], "text": "LANDS", "from": "card", "until": ["speaks", "Now the wall"]}]}
```

  - `share` (`dim`, `spotlight`): how much of its contrast the rest of the picture keeps, 0.15 to 0.85. Left out, each
    veil's strength since it was made (0.38 under `dim`, 0.42 under `spotlight`), so a film that writes none draws as
    before. WHY about two fifths: the rest stays readable as context while only the subject reads at full strength.
  - `until` (a key of a focus that moves no camera): the focus lets go on that phrase and eases back to the whole
    picture. A key still held when the next one lands is two focuses at once: the check says it (`one thing speaks`,
    naming the key and the fix). A camera focus lets go with a `"wide"` key.
  - The veil follows a named piece that moves (a kit's piece on its motion): it spares the piece where it is drawn now.
  - `pulse: true`: a short glow round the thing as its key lands (up in 0.08 s, gone within about 0.7 s), inside the
    margin a veil spares. One glow a phrase: a second key pulsing on the same phrase is a finding.
  - `keyword` (an emphasis strategy): each word names its subject (`from`, a thing the picture names) and grows out of
    it to big type beside it: 0.1 of the frame's height (90 px), 24 px off the subject and never more than 120 px, inside
    the frame's margins and above the caption band (y 700). Its place is decided from its letters' count, never from a
    host's font, so every host places it the same. No room on any side is a finding naming the word and the fix. It is a
    word the review reads: text density, contrast and the caption band apply.
  - **Dimmed words that must be read:** the contrast check measures the veiled pixels, so a word read only while it is
    dimmed is said as too faint. `readableShare({ink, ground})` (`footprint-storyreel/attention`) is the least share
    that keeps 4.5:1 (the paper theme's ink: 0.64); or name the word's thing in the key's `on`.
  - **A ground shadow** is a kit's drawing: `shadowOf(pose, {floor, radius})` and `drawShadow(ctx, shadow, ink)`
    (`footprint-storyreel/kit-motion`) put a soft shadow under a piece from its motion pose — darkest and tightest on the
    floor, lighter and narrower as it rises. Worked example: `examples/emphasis` (`node examples/emphasis/make.mjs`).
- **Your own strategy** has the same shape, by name: `compileFilm({…, strategies: {focus: {mine: {show(ctx, view,
  paint, theme)}}, emphasis: {mine: {draw(ctx, t, word, theme)}}}})`.
- **Springs** (`footprint-storyreel/motion`): named feels — `snappy`, `default`, `heavy` (a veil's, the default),
  `playful` (pops) — or `{k, d}`; `spring(t, feel)`, `pop(t, at)`, and `track(t, keys)` for a value with many
  targets (one spring per change, so it never jumps). Kits use the same functions for their own motion. A focus that
  does not move the camera (`spotlight`, `dim`, `circle`) eases on its `feel`; a `camera` focus takes none (its flights
  are planned, below). `settleTime(feel)` is how long a feel's spring takes to arrive (within half a percent: `heavy`
  about 0.8 s).

### The camera's flights between shots

Each key of a `camera` focus is a shot. The author says what it frames (`on`, `size`) and, when it matters, how the
camera gets there; footprint-story (`footprint-story/shot` · `planCameraMove`) decides the path and the time, the same
planner StoryDeck can ask; StoryReel draws it. **Why:** tuning a camera path until nothing is lost and nothing rushes
costs many tries; a rule table picks the move, the minimum-jerk law times it, and critics say what still looks wrong.

```json
"focus": {"strategy": "camera", "keys": [
  {"at": ["map", "reads the database"], "on": ["api", "db"], "size": "medium"},
  {"at": ["map", "to the logs"], "on": "wide"},
  {"at": ["desk", "Under the desk"], "on": "switch", "size": "close", "seconds": 2.5, "accept": ["travel-speed"]},
  {"at": ["desk", "up to the router"], "on": "wide", "do": "cut"}]}
```

- **`do`**: `"fly"` (left out, the default) or `"cut"` (there at once, no path). `"orbit"` is refused: footprint-story's
  orbit circles the subject in 3D, and a StoryReel picture is drawn flat, seen from the front (for depth, a layered
  world's camera move `orbit` slides its layers). **`seconds`** (0.2–60) flies over a length of its own; left out, the
  planner's. **`accept`**: the critics this flight keeps as written (`in-sight`, `turn-speed`, `travel-speed`,
  `line-of-action`, `horizon`, `reel:cut-short`): shown as accepted, never a fault.
- **How it flies.** StoryReel frames each shot (`footprint-story/layout` · `frameZoom` within `safe`, from 1× to 3×) and
  hands the two framings to the planner as cameras seen from the front, level, through the normal lens — a point of
  the picture lands exactly where the framing puts it. So a flight never turns: it is a `slerp` of 0°, its target
  sliding in a line and its zoom growing by equal ratios, over minimum jerk. Its seconds are the fewest that keep the
  slide under 1 frame height a second and the growth under 2× a second (at 90% of each, footprint-story's numbers),
  at least 0.5 s; a fly that would take longer than 12 s is a cut. A framing ×3 takes 3.31 s; a two-shot ×1.3, under a
  second. The picture still covers the frame at every moment (the framed point moves in as far as the edges ask).
- **One move at a time.** A key that lands before the flight to the key above it has arrived cuts that one short: the
  next sets off from where the camera is, from rest — a jolt — and the check says so (`reel:cut-short`, a finding to
  fix, with the time to move the key by). The camera list's moves take turns with a flight, from its key until it
  arrives. The director spaces its focus keys by the same flights, and lands the wide key for a new picture the flight
  back's seconds before it.
- **The record.** `film.attention.focus.keys[k].flight`: `{kind, rule, seconds, limitedBy, reason, cutShort?}`, the
  reason in the planner's words ("do: 'fly' → slerp: the look turns 0°, … over 2.12 s of minimum jerk, set by its
  zoom …"). `storyreel check` runs the same steps as a footprintjs chart and keeps its record:
  `storyreel log --run 1 --why flight-0 --camera focus` says why `focus.keys[0]`'s flight takes its time,
  `findings-<k>` what its critics found. The critics' findings are the review's `motion` check, at the critic's own
  level, each naming its key and the fix in the recipe's words.
- **Drawn on twos** (`heldTime(t, 'twos')`): a hand-drawn cartoon holds each drawing for two frames while its camera
  moves on every frame; a figure that changes on every frame slides like a puppet. A kit works out everything about
  a figure (its pose, its place, its mouth) from `heldTime(t)` and leaves the camera and the room on `t`. Timings:
  `ones`, `twos`, `threes`, or a number of frames; frames are counted at 30 a second (`{fps}` for another rate).
- **Follow-through** (`follow(body, t, {from, feel, drag})`, `lag`): a part that hangs off a moving body (hair,
  a hem, a bag) hangs on a springy joint: it swings back as the body sets off, on past as the body stops, and
  settles; while the body moves steadily it hangs as it does at rest. `drag` adds the air: a hem or a scarf also
  trails a moving body. `body` is the point the part hangs from (`u → x` or `u → [x, y]`); `lag` is how far the part
  trails it, the number a kit bends the part by. Still a pure function of time: steps of 1/240 s from `from`, each
  solved exactly, so any stiffness is steady. Give `from` as the scene's start (not 0) and make `body` once.
  ```js
  const momX = u => momAt(u).x;                                  // made once, when the world is compiled
  const th = heldTime(t, 'twos');                                // her drawing on twos; the camera stays on t
  const from = clock.start('shop');                              // the scene's start: the steps begin there
  drawMom(ctx, th, {x: momX(th), hair: lag(momX, th, {from}), hem: lag(momX, th, {from, drag: 5})});
  ```

- **A walk, the whole flow of it** (`footprint-storyreel/walk`): feet that never slide. `walk({from, to, start, size,
  style})` plans it once; `at(t)` gives the body's place, its rise and lean, each foot's place and lift, the arm
  swing and the turn. It sets off (a dip and a lean back, turning to face the way it goes), steps (each foot planted
  where the body passes over it; the body bobs, the arms swing against the legs), stops with the feet together and
  settles (it rocks on past its feet and turns back). The steps come from the distance and the figure's size. Styles
  are strategies: `stroll`, `brisk`, `bouncy`, `tiptoe`, or `{cadence, stride, bob, …}` of your own. A kit draws the
  legs to the feet it is given (its adapter); the walk never draws.
  ```js
  const exit = walk({from: 130, to: 1800, start: clock.at(['shop', 'Mom goes']), size: 475, style: 'stroll'});
  const p = exit.at(heldTime(t));       // her walk, on twos
  drawMom(ctx, heldTime(t), {x: p.x, walk: p});
  ```
  **The feet roll heel to toe** (`feet[j].angle`, radians, + toes up): a foot lands on its heel, flattens while the
  body passes over it, lifts its heel before it pushes off its toe — what makes a walk read as a person's, not a
  puppet's. How far is the style's `roll` (stroll .32, brisk .38, bouncy .26, tiptoe 0; a style of your own without it
  rolls like a stroll). The first step starts flat and the last lands flat, so a foot's roll never snaps. A kit turns
  the shoe about the end that rests on the floor: about its heel while the toes are up (`angle > 0`, as it lands),
  about its toe while the heel is up (`angle < 0`, as it pushes off) — `ctx.rotate(-foot.angle)` about that point, in a
  figure drawn facing +x, the heel at `foot.x` and the toe a shoe's length ahead — so the end on the floor never moves.
  Turned about its heel all the way, the toe would sink into the floor as the heel rises; the geometry audit catches
  it when the kit names the end it rests on (`contact: 'a'`, `'b'` or `true`, Three verdicts below).
- **A turn that reads as a turn** (`footprint-storyreel/motion · turnaround`): a cartoon turnaround swaps drawings —
  front, three-quarter, side — as a walk's `turn` passes each step between them, and `turnaround(turn, {views})`
  says which drawing (`view`) and how wide to draw it (`squash`): the figure narrows for a moment across each swap,
  so the change reads as the body turning, not a jump. Two drawings (front and side) swap at half way.
  ```js
  const {view, squash} = turnaround(p.turn, {views: 2});
  ctx.save(); ctx.translate(p.x, y); ctx.scale(squash, 1); ctx.translate(-p.x, -y);
  (view ? drawSide : drawFront)(ctx, t, p); ctx.restore();
  ```

## Camera moves by name

Directors and prompt guides name camera work — *dolly in on the shepherd*, *a slow orbit*, *rack focus to the
hills*, *a dutch angle as it goes wrong* — and naming it gets the effect. A recipe says the same in its `camera`
list: each move by name, on a beat (or at seconds on the film's clock), easing by a curve or a spring feel. The
film places every move, checks it against the rest of the film, and says in its record how each one was played.

```json
"camera": [
  {"move": "dolly-in", "at": ["farm", "shepherd"], "until": ["farm", "his sheep"], "on": "shepherd", "amount": 1.4},
  {"move": "orbit", "at": ["farm", "at the gate"], "seconds": 2, "amount": 140},
  {"move": "rack-focus", "at": ["farm", "the hills"], "from": "shepherd", "on": "hills"},
  {"move": "dutch", "at": ["turn", "something is wrong"], "amount": 6, "feel": "heavy"}
]
```

The moves (`footprint-storyreel/camera` · `CAMERA_MOVES`), a catalog like the transitions':

| family | move | what it does | settings (default) | length |
|---|---|---|---|---|
| view | `pan` | the camera looks across the picture (at most 600 px from the middle) | `amount`: px, + right (240) | 2 s |
| | `tilt` | it looks up or down (at most 337 px from the middle) | `amount`: px, + down (140) | 2 s |
| | `dolly-in` | it moves closer, toward a named thing as far as the picture's edges allow | `amount`: times closer (1.3); `on`: a named thing (none: where it looks) | 2 s |
| | `dolly-out` | it moves back, never past the whole frame, recentring as it goes | `amount` (1.3); `on` | 2 s |
| | `crane` | it rises (or descends) and comes a little closer | `amount`: px it rises, − descends (120); `scale` (1.12) | 2.5 s |
| | `dutch` | the frame rolls to an angle; 0 levels it again | `amount`: degrees, + clockwise (8) | 1.5 s |
| follow | `truck` | it follows a named thing sideways | `on` (required) | 2 s |
| | `track` | it follows a named thing wherever it goes | `on` (required) | 2 s |
| depth | `orbit` | it circles the subject: what is behind slides one way, what is in front the other, the nearer the more | `amount`: px a layer infinitely far would slide; a layer at depth d slides `amount × (1 − 1/d)` (120) | 3 s |
| | `dolly-zoom` | the subject keeps its size while the background grows behind it | `amount` (0.35; − gives it back) | 3 s |
| | `rack-focus` | the focus pulls from one layer to another; the rest goes soft by its distance from the focus | `on` (required), `from`, `amount`: px of blur (8) | 1.5 s |
| texture | `handheld` | a small, slow drift, the same every time for its `seed` | `amount`: px (6), `seed` (1) | to the film's end |
| time | `speed-ramp` | the picture runs slow in the middle and makes the time up on either side: in step with the voice at both ends | `amount`: its speed half way (0.3) | 2 s |
| | `freeze` | the picture holds while the voice goes on, then jumps to where the voice is | – | 1.5 s |

- **When and how it eases.** `at` is a beat or seconds; `until` a beat or seconds, or `seconds` its length (left
  out: the move's own; with a `feel`, the time its spring takes to settle). `ease` names a curve from the ease table or writes one (`cubic-bezier(…)`)
  (`inOut` by default); `feel` a spring (`heavy`, `snappy`… or `{k, d}`), fitted to the move's seconds. A time or
  texture move takes neither. List the moves in the order they start. A whip pan is a transition between two shots,
  not a move inside one: `{"move": "whip"}` refuses and says to write `"enter": "whip"`.
- **The frame stays covered.** There is nothing past the picture's edge, so a move never uncovers it: a pan at the
  whole frame, a dutch angle or a follow scales the picture up just enough (the record says how far: `covers`). The
  zoom it needs grows as the camera looks away from the middle — `800 / (800 − px)` across, `450 / (450 − px)` up or
  down: a pan of 240 px from the middle needs ×1.43, of 600 px ×4 — so the camera looks at most 600 px across and
  337 px up or down from the middle, whatever the `amount` ranges allow (they are for a camera already moved). A dolly
  keeps the zoom it asks for, times the zoom on screen as it starts (a pan's or a dutch's included: a dolly is always a
  change of what the viewer sees), and goes toward its thing only as far as the edges allow, as a push note does; it
  then stays on the thing's place in the picture, so a push or the focus that moves the picture under the camera
  later does not leave it framing an empty spot (a thing that walks away is followed by a `truck` or a `track`). As it
  re-aims it keeps the thing on its framing, with its own roll: a later dutch scales the picture up to cover, as a
  dutch does anywhere. A move that starts while another runs aims from where that one is going — a dolly beside a pan
  from the zoom the pan ends on — and starts from what is on screen, so it never jumps; reduced motion ends on the same
  framing. A move past ×4 refuses, naming the move that moves: each is checked over its own span, then a dolly on a
  thing over its hold (until moves have taken over both where it looks across and up and down, or its picture
  changes) — a dutch that would take a held dolly past ×4 refuses, naming the dutch. A dolly-out that cannot widen — a
  dutch's cover need holds the zoom up, or the camera is already at the whole frame — refuses as the no-op it is (it
  would play as nothing, or as a zoom in); it is judged from where the camera is headed, not from a moment on screen.
  A recipe is checked as written and as cut, whichever version is made, so the moving film and the reduced-motion
  film accept and refuse the same recipes, with the same words. Every move's framing is a pure function of time.
- **Depth.** A world gives its layers a depth: `layers: [{name, depth}]`, back to front, and `drawLayer(ctx, t, name,
  spot)`, which draws one layer on a clear sheet (all of them, in order, draw what `draw` does). The depth is how far
  the layer is from the camera, as a multiple of the subject's distance: **1 is the subject's plane**, 2 twice as far,
  0.5 half way to the camera. An orbit slides each layer by `amount × (1 − 1/depth)`; a dolly zoom scales it by
  `(1 + amount) × depth / (depth + amount)`; a rack focus blurs it by its distance from the focused plane, `|1/depth −
  1/focused|` (a lens's circle of confusion). The farthest layer is scaled just enough to keep covering the frame. A
  world's first rack focus starts with everything sharp: over its first third the depth of field narrows on `from`,
  then the focus pulls to `on`; a later one starts where the last ended (`from` may be left out). A depth move on
  paper, or on a world with no layers, refuses, naming what to add. **Cost:** a moved world draws each layer on its
  own sheet (a plain 1080p frame of a three-layer world: about 3 ms; layered, about 8 ms), and a blur is made on a
  copy at 1/k of the size (k about blur ÷ 1.5, at most 8; a blur under half a pixel is not drawn): a held rack focus
  costs about 10–20 ms a 1080p frame on a laptop (a full-size blur cost about 60).
- **One picture, one camera.** A move (handheld aside) stays on one picture: one that runs across a hand-over, an
  entrance, a cut, the push-in or the teaser refuses, as a push does. Its framing holds until the picture changes,
  then eases back to the whole frame over the change (at a cut, at once), so every new picture opens wide. A film has
  one camera: a move cannot run while a moving focus (the `camera` strategy, from each key until its flight arrives),
  a push note (while it eases in or out), a world's spotlight or a world's own camera moves it (a kit says when its
  camera moves with `cameraMoves: [{from, to}]`: the cartoon kit's `camera` keys do — a push note takes turns with
  them too), and two moves cannot move the same thing at once (a pan and a dutch may). They take turns, and they compose: the push moves the picture, the focus frames it, and the camera's
  moves are the outermost lens, so a dolly in after the focus has framed a thing pushes in on that framing; handheld
  drifts over everything. The picture keeps its own clock under a freeze or a speed ramp, and so do the depth moves;
  the push, the focus, the camera, the held layers, the guess cards and the words keep the voice's.
- **Reduced motion.** `compileFilm({…, reducedMotion: true})` (and `makeFilm`) is the version for a viewer who asks
  for less motion: each move cuts to its end framing on its first moment (a truck or track at its last, where its
  thing then is), the return over a change cuts at its start, handheld is off, a speed ramp plays in step and a
  freeze is kept — a still is not motion. It changes only these camera moves: a moving focus, the push notes, a kit's
  own camera and spotlights, the transitions and everything a kit animates play as written (give a reduced-motion
  version its own recipe for those). A film without camera moves is the same either way; one with them carries
  `reducedMotion: true` in its inputs, so an approval of the moving film does not cover it.
- **The record.** The plan is a footprintjs flowchart — read moves, one picture, one camera, a `decide()` on reduced
  motion, cuts or moves, aim — so `film.camera` says how the film was played and why: `motion` (`moves` or `cuts`),
  `decision` (the rule and its evidence), each move as placed (`at`, `until`, its settings, `played`: `move`, `cut`,
  `off` or `kept`, `covers`, `lasts`, and `ends`: the framing it resolved to, `{x, y, z, r}`, with a hash of the path
  for a follow — so an edit under it, a push a dolly aims through, changes the record and the keys) and the plan's
  narrative. `film.cameraAt(t)` is the framing at t (`{x, y, z,
  r}`: the point it centres, the zoom, the roll), the making-of record keeps `camera`, the compile record writes
  `camera.camera[i]`, and a cached segment's key holds the moves that reach it, so changing one redraws only those.
  A film without `camera` draws exactly the frames it drew before (the pixel pins hold).

`node examples/camera.mjs` makes the film above and its reduced-motion version and writes stills of both:

```js
import {writeFileSync} from 'node:fs';
import {compileFilm, evenTimings, contactSheet} from 'footprint-storyreel';

const storyboard = {scenes: [{id: 'farm', narration: 'The shepherd counts his sheep at the gate, and the hills go quiet behind him.'}]};
const paint = {hills: c => { c.fillStyle = '#9cc29a'; c.fillRect(0, 0, 1600, 900); },
  shepherd: c => { c.fillStyle = '#8a5a2b'; c.fillRect(700, 380, 200, 420); },
  gate: c => { c.fillStyle = '#5b4636'; for (let x = 1100; x < 1560; x += 70) c.fillRect(x, 560, 26, 340); }};
const farm = {name: 'farm', story: {compile: () => ({hang: 1,
  draw: c => Object.values(paint).forEach(layer => layer(c)),
  layers: [{name: 'hills', depth: 6}, {name: 'shepherd', depth: 1}, {name: 'gate', depth: .6}],   // back to front
  drawLayer: (c, t, name) => paint[name](c),
  regionsAt: () => [{box: [700, 380, 900, 800], path: 'shepherd', label: 'the shepherd', name: 'shepherd'}],
})}};
const recipe = {story: {kit: 'farm'}, camera: [
  {move: 'dolly-in', at: ['farm', 'shepherd'], until: ['farm', 'his sheep'], on: 'shepherd', amount: 1.4},
  {move: 'orbit', at: ['farm', 'at the gate'], seconds: 2, amount: 140},
  {move: 'rack-focus', at: ['farm', 'the hills'], from: 'shepherd', on: 'hills'},
]};
const film = await compileFilm({storyboard, timings: evenTimings(storyboard), recipe, kits: [farm]});
console.log(film.camera.moves.map(m => `${m.move} at ${m.at} s: ${m.played}`));   // dolly-in at 0.68 s: move, …
writeFileSync('camera.png', await contactSheet(film, {moments: [1, 2.5, 4.5, 6.5].map(t => ({t, label: `${t} s`}))}));
// reducedMotion: true → each move a cut on its first moment: film.camera.motion === 'cuts'
```

## The automatic director: direction proposed from the script

Placing every close-up and every face by hand makes a recipe long, and each rewording means placing them again. Most
of it follows from the script itself: a question or an exclamation is a moment for the speaker's face, two people
talking are framed together, a new scene opens wide, a thing the narrator names is worth a look, and whoever answers
a pause and guess is thinking. Say `"director": "on"` and the film proposes that direction as the recipe keys a person
would write, records each one with the rule behind it, and lets every key you write yourself win — so a person or an
AI writes only the exceptions. It is restrained by default: a camera that cuts on every line is the director you have
to correct.

```json
{"scenes": [{"id": "hall", "narration": "Mia waits in the hall. {ask}{@sam}\"Where did you put the key?\" {@mia}\"I have no idea!\" {look}The lamp is on. {found}{@sam}\"Oh, here it is!\""}]}
```

```json
{"story": {"kit": "room"}, "director": "on"}
```

With the voice's timings, a room that names `mia`, `mia.face`, `sam`, `sam.face` and `lamp` (and frames several names
together) gets these framing keys in its spec, as if they had been written there — the first sentence keeps the
establishing wide shot, Sam's question is his close-up, Mia's answer frames the two of them:

```json
"camera": [{"at": ["hall", "{ask}", -0.2], "on": "sam.face", "size": "close"},
           {"at": ["hall", "I", -0.2], "on": ["sam", "mia"], "size": "medium"},
           {"at": ["hall", "{look}", -0.2], "on": "lamp", "size": "insert"},
           {"at": ["hall", "{found}", -0.2], "on": ["mia", "sam"], "size": "medium"}]
```

- **What it reads.** The narration's sentences, who says each (the voice's word speakers, else `{@who}` lines, else
  the scene's `speaker`), how each ends, the moments written in it (a key names the moment right before its sentence,
  else the fewest words said only there), the recipe's `guesses`, and what each picture names (its kit's
  `regionsAt`). A face is the region `<who>.face`, else `<who>`. Every key lands on a sentence, `lead` seconds (0.2)
  before its words — and only where the picture names what it frames at that moment (a thing first drawn on its own
  sentence is framed on its words, with no lead).
- **The shot grammar** (`director/framing.mjs`):
  - **wide** — a new scene in the same picture opens wide. A world's own camera starts each world wide and keeps
    that establishing shot through its first sentence; the film's focus, which spans every picture, goes back to wide
    for each new picture (arriving as it comes: a key no gap leaves out).
  - **close on a speaker** — a line a shot rule names (by default a question or an exclamation), within the
    **close-up budget**: only the first such line of a turn that follows someone else (another speaker or the
    narrator), at most `closeUps.perTurn` (1) in a turn and `closeUps.perScene` (2) in a scene. A line the budget holds
    back changes nothing when the camera already holds its speaker (so a run of one speaker's exclamations keeps their
    shot); otherwise the rules below decide. A rule's key moment (`"key": true`) is framed whatever the budget says.
  - **a two-shot** — when the other speaker answers within `exchange` seconds (4), the two are framed together
    (`on: [a, b]`, medium) and held while they go back and forth, with no close-ups between but key moments.
  - **an insert** — a narrated sentence that names a thing the picture names (by its region name, or an alias)
    frames it; named again once the camera has looked elsewhere, it is framed again.
  - **a person** — a narrated sentence that names someone the picture draws frames them medium, the first time in the
    scene — not when a thing is named too (the thing is what to look at), nor on an attribution (`"…," says Mia`).
  - **back** — medium after a close-up, wide after a thing, wide when someone else speaks while the camera holds
    people who are not them. One move at a time: a key less than `gap` seconds (2) after the last is left out, unless
    it is a line's or an exchange's own framing, which takes the place of a lower key.
- **The acting** (`director/moods.mjs`): a line a mood rule names gives its speaker the first of the rule's moods the
  kit can act; whoever answers a pause and guess thinks from the question until they answer; a held mood goes back to
  the kit's rest mood when someone else speaks, or a new scene opens in the same picture. Listeners get no keys: they
  react through `reactionAt` (above), read from the same voice.
- **The rules are a strategy, as data** (`director/rules.mjs`). The library's own are neutral, end marks only, so they
  work in any language: a question or an exclamation is a close-up line; a pause and guess is `thinking`. Rules with
  words are the film's own — the recipe's `director.rules`, then an application's tables by language,
  `compileFilm({…, lang: 'en', strategies: {director: {en: table}}})` — read before the neutral ones; the first rule
  that matches wins, and a rule whose `shot` or `mood` is `null` takes its lines out of the later rules' hands. A
  pattern is the line as said, with `…` for any words: `"Oh…!"` (starts with Oh, exclaimed), `"…of course…"`,
  `"Why…?"`, `"Yes!"` (exactly). Case, commas and quotes never count. A mood may be a list in order of preference.
  `aliases` let the narration name a thing however it likes — a word → the region name, or `{on, size}`; the recipe's
  win over the application's, and none are built in.
  ```json
  {"lang": "en", "shots": [{"name": "found", "when": ["Got it…!"], "shot": "close", "key": true}],
   "moods": [{"name": "surprise", "when": ["Oh!", "Oh…!"], "mood": "surprised"}],
   "aliases": {"sacks": "row", "clay": {"on": "tablet", "size": "close"}}, "guess": "thinking"}
  ```
- **Where the keys land, picture by picture** (`director/land.mjs`). A story kit says what it takes — `direction:
  {camera: 'camera', acting: 'acting', moods: [...], rest: 'calm', groups: true}` beside its `compile`, or a function
  of the world's spec — and each of its worlds gets framing keys `[{at, on, size?}]` and mood keys `{who: [{at, mood}]}`
  in those spec keys; `groups: true` says its camera frames several names (a two-shot), otherwise the other speaker
  gets their own shot. Before the worlds are built, each directed world is built once to read what it names (its beats
  are not logged twice). Every other picture is framed by the film's own `focus` (`"strategy": "camera"`, which frames
  a list of names as the box round them). `"camera"`: `"auto"` (that, the default), `"worlds"` (only the worlds that
  take keys; the rest recorded as not framed, with why), `"focus"` (every picture through the focus), `"off"`. With
  `"acting": "worlds" | "off"`, `"lang"`, `"rules"`, `"gap"`, `"lead"`, `"closeUps": {"perScene", "perTurn"}` (`null`:
  no limit) and `"exchange"` (`0`: no two-shots).
- **One camera, and explicit keys always win** (`land.mjs · cameraTaken`, asked by both landings). A world whose spec
  has its camera key keeps it and takes none (`"camera": []` keeps it still); acting is kept person by person; push
  notes or the recipe's `camera` moves take the camera from the director everywhere; the recipe's own `focus` from the
  focus (and, when it moves the camera, from the worlds); a world whose own camera moves (its `cameraMoves`) takes
  nothing from the focus. What did not land is still recorded, `placed: false` with why.
- **The record.** `film.director` and the making-of record's `director`: the rules read (`rules`), the settings, each
  picture and how it was framed (`pictures`: by its world, by the focus, or not, with why), where keys landed
  (`placed`, in recipe shape, ready to copy), every proposal with its rule, sentence, time and
  `placed`/`why`, what the grammar left out or held back (`dropped`, each with why: the budget, the gap, the
  establishing shot) and who listens where. Each directed key's beat names the entry it landed in
  (`story.camera[1].at`), the recipe as compiled is what the segment cache keys on (an explicit `segmentedVideo({recipe})`
  is keyed with the director's keys placed in it too), and `film.inputs.director` hashes
  what the director chose, so an approval covers it. **Off** — `"director": "off"`, or no director — reads nothing
  and changes nothing: the same frames, beats and keys.
- **Outside a film.** `direct({storyboard, timings?, guesses?, names?, director?, lang?, rules?, moods?, rest?,
  groups?})` (`footprint-storyreel/director`) returns the proposals for one picture, planned as a world's camera plans
  them, with nothing compiled: `{focus, acting, proposals, dropped, listeners}`. `matchLine(line, readRules({lang, rules, tables}))` says which rules a line hits.

## Perspective: a room with depth

`footprint-storyreel/perspective` is the layout artist's grid: one horizon and one vanishing point for a scene, and
every thing placed by where it stands on the floor (across, and how far back). It answers where that lands on the
frame and how small it looks, so flat drawings sit in a room with depth, angled things line up with it, and things
drawn back to front always overlap the right way.

```js
import {perspective} from 'footprint-storyreel/perspective';
const room = perspective({horizon: 430, vanish: 860, front: 900, focal: 900});
room.at(1150, 300, 280)                 // {x, y, scale}: 300 px back, 280 px off the floor
room.along({x: 1150, depth: 0, height: 300}, {x: 1150, depth: 700, height: 300}, 10)   // a rail into the room
room.backToFront(items)                 // the furthest first (painter's order)
room.toward(200)                        // a floor board running to the vanishing point
room.parallax(depth, shift)             // far things move less when the camera pans
```

One-point perspective, the cartoon room's: a wall that faces us stays flat; what runs into the room meets at the
vanishing point. The `storyreel-cartoon` skill's perspective page has the rules and a worked example.

## A 3D scene, drawn frame by frame

A scene written as data (`footprint-story/scene3d`: who is in it, what they do, where the camera goes, what things look
like) becomes pictures, one per frame, and only the frames that need drawing are drawn.

```js
import {renderScene3d, sketchRenderer, blenderRenderer} from 'footprint-storyreel/render3d';
await renderScene3d(scene, {out: 'out', renderer: sketchRenderer(), width: 960});                       // flat faces, in seconds, nothing to install
const {frames, fps, drawn, kept} = await renderScene3d(scene, {out: 'out', renderer: blenderRenderer(), width: 1920});   // light, shadow, a lens
```

- **Look before you draw.** `checkSheet3d(scene, {out: 'out'})`, or `npx storyreel check3d scene.mjs`, makes one picture of the scene from
  four sides, at eight moments and close to the first eight faults, with what is wrong and what to do: `"cup" floats 2 cm above "table"`, a hand
  that goes into a chest from 3.1 s to 4 s. Sketched, it takes seconds. It finds much and not everything:
  `src/render3d/sheet/README.md` says what it cannot tell.
- **The planner decides, the renderer draws.** Every pose, blink, flight and light is settled before a frame exists, and
  `findings` says what is wrong with the scene and the fix. Two renderers draw the same scene; you can write your own.
- **An edit costs what it changed.** A frame is kept under a name made from all it shows. Draw again and nothing is
  drawn; move one thing and only its frames are.
- **A crash costs what was not finished.** Frames are kept as they land. The rest is asked for again, and a run that
  cannot go on is refused with the renderer's own words.
- **It says why.** The run is a chart, kept for `storyreel log --folder out`.
- **A screen shows a picture, and a lid can open.** `pictures: {desktop: 'desktop.png'}` puts a file on the sheets whose
  model says `{picture: 'desktop'}`. A part with a `hole` that a dial opens shows what is behind it, in a glowing rim.
- **An animal looks like one.** A model's `skin` bends, its fur grows, its tail and ears come late, and a scarf hangs and
  blows. Blender draws the fur; a sketch shows the shape without it.
- **Things stand where words put them.** `at: {on: 'table'}`, `{beside: 'book', side: 'left'}`: each is let down until it touches, and what
  stands on a thing goes along with it.
- **Someone feels, by name.** `person()` of `footprint-story/kits3d` walks, talks and goes from hope to sadness with the whole body.

Blender 4.2 or newer is yours to install; it is found on the PATH, in its usual place, or where `blenderRenderer({blender})`
or `STORYREEL_BLENDER` says. `times: [1.2, 3]` draws those moments and no others; `dryRun: true` draws nothing and says how
many are `missing`. `examples/robot3d.mjs` goes from a scene to a video, `examples/fox3d.mjs` with a fox, and `examples/person3d.mjs` with
someone who waits for news;
`src/render3d/README.md` has the chart, the parts and what a renderer is given.

### A 3D scene in a film

`scene3dKit` makes the same scene a world of a film: with the voice, captions, music, and any change of picture before and
after it. It is written in the recipe, and its times are phrases the voice says.

```js
import {scene3dKit} from 'footprint-storyreel/kits/scene3d';
await makeFilm({storyboard, recipe, narrationDir, kits: [scene3dKit({models: {robot, lamp}, renderer: blenderRenderer()})], out: 'out/film.mp4'});
```

```json
{"type": "world", "scene": "room", "enter": "iris", "world": {"kit": "scene3d",
  "cast": [{"name": "bolt", "model": "robot", "at": [-1.7, 0, 0.2]}], "props": [{"name": "lamp", "model": "lamp", "at": [1.1, 0, 0]}],
  "acts": [{"who": "lamp", "at": ["room", "light came on"], "set": {"on": 1}, "seconds": 0.4}],
  "shots": [{"on": ["bolt", "lamp"], "drift": "in"}, {"at": ["room", "One push"], "on": "lamp", "do": "fly", "seconds": 1.2}]}}
```

- **Its pictures are drawn first, then the film.** Only the moments the render shows, as wide as it shows them. A second
  render draws none; an edit draws what it changed; a longer scene before it draws none, for its pictures only come later.
- **`storyreel changes` counts them** before anything is drawn (`stages[0]: 24 of 336 pictures to draw first`), and the
  making-of record says what drew them (`worldPictures`).
- **A draft needs nothing installed.** With no `renderer` the scene is sketched, and so it is in `storyreel check` and the
  studio. A storyboard scene's `speaker` who is in the `cast` moves their mouth.

`node examples/room3d/make.mjs`; every key and option: src/kits/scene3d/README.md.

**A kit of your own** can do the same with pictures of any kind: say `pictures: true` beside `compile`, and return
`pictures: {from, make(job), key(spans, made)}` from it (src/film/pictures.mjs says what each is given and gives), with
`sharp: true` for a world drawn as fine as the frame. What `make` gives as `made` is given back to `draw(ctx, t, spot, made)`:
keep none of it in the world, for one film may be drawn by two renders at once. A script that prepares a render job itself
calls `await makePictures(job)` (`footprint-storyreel/render`) before it draws, and draws `job.film`, which shows them.

## Moves: motion asked for by name

A designer asks for "a soft rise" or "a pop", not for a curve and two numbers — and a film that asks by name
gets the timing right without anyone working it out again. `footprint-storyreel/moves` is that vocabulary,
modelled on the motion-reference libraries that sort motions by how they **feel** (`smooth`, `crisp`, `soft`,
`heavy`, `bouncy`) and what they are **for** (`ui`, `text`, `logo`, `character`, `3d`). Every move is data —
`{name, kind, feel, uses, seconds, ease | spring, props}` — so a recipe can name one (or write its own), and
a shot that enters with one says which in `film.rows`:

| kind | moves |
|---|---|
| entrance | `fade-slide` `soft-rise` `mask-wipe` `iris-open` `overshoot` `bounce-landing` `spring-follow` `pop` `text-reveal-word` `text-reveal-letter` `count-up` `line-draw` `blur-in` `scale-in` `drop-in` `slam` |
| exit | `fade-slide-out` `soft-sink` `mask-wipe-out` `iris-close` `pop-out` `blur-out` `scale-out` `drop-out` |
| feedback | `shake` `wiggle` `nod` |
| ambient | `marquee` `pulse` `float` (they loop) |

The practitioners' timing rules are numbers in the data, not advice: an exit takes half its entrance's seconds
(`pairs` names the entrance it closes, and it accelerates away on `in`); a reveal puts 0.09 s between words
(`WORD_GAP`, a move's `gap`); overshoot moves ride `outBack`; a spring move plays its spring in real time, and its
seconds last at least until the spring comes within 1% of rest for good (worked out exactly; a refusal gives the
number) — a spring that would take longer than 10 s cannot drive a move. Laws every move keeps — built in or your
own, checked by `readMove` each time you give it one: an entrance ends at rest, an exit starts at rest, feedback
starts and ends at rest, an ambient move loops from rest.

- `moveAt(name, t, {start, seconds?, feel?, reduced?})` → `{opacity, x, y, scale, rotate, blur, clip, progress,
  mask}`: every property, at rest where the move leaves it alone (`x`/`y` and `blur` in frame pixels, `rotate` in
  degrees, `clip` the share its `mask` uncovers, `progress` how much of the thing's own content shows — a line
  drawn, a number counted). `seconds` stretches it; `feel` drives it on another curve (a move feel, a spring
  feel — `snappy`, `playful` … — or `{k, d}`); `reduced: true` is reduced motion: no in-between, the end state
  from `start` on.
- `stagger(items, gap)` → `[{item, index, delay}]`: gap in seconds, or a text reveal's own (`'text-reveal-word'`).
  It spaces the pieces of ONE item — the words of a line, the letters of a word — and they may overlap (0.09 s
  apart, each word 0.45 s): the reader reads the line, not its words one by one. Such a cascade of n pieces counts
  as arrived at (n − 1) × gap + seconds, and its reading time starts then. Separate things the narration counts
  (the members of a repeat group) are a different matter: there each must arrive before the next starts
  (docs/design/2026-10-motion-grammar.md, section 4.8).
- `movesBy({feel, use, kind})` finds moves; `readMove(name | move)` checks one of your own; an unknown name
  refuses, listing the moves by kind.
- `applyMove(ctx, values, {box})` puts the values on a canvas for a thing drawn in `box` (opacity, offset, scale
  and turn about its centre, mask, blur); save before, restore after; it returns false when nothing shows.

```js
import {createCanvas} from '@napi-rs/canvas';
import {moveAt, stagger, applyMove, movesBy} from 'footprint-storyreel/moves';

const ctx = createCanvas(1600, 900).getContext('2d'), t = 1.3;      // any moment: a pure function of time
ctx.font = '700 64px sans-serif';
let x = 200;
for (const {item, delay} of stagger('One sheep, one pebble'.split(' '), 'text-reveal-word')) {   // 0.09 s apart
  const v = moveAt('text-reveal-word', t, {start: 1 + delay}), w = ctx.measureText(item).width;
  ctx.save();
  if (applyMove(ctx, v, {box: [x, 400, x + w, 470]})) ctx.fillText(item, x, 460);
  ctx.restore();
  x += w + 20;
}
movesBy({feel: 'bouncy', use: 'logo'}).map(m => m.name);   // ['overshoot', 'bounce-landing', 'pop', 'pop-out', 'wiggle']
moveAt('pop', 1.2, {start: 1, reduced: true}).scale;       // 1: reduced motion, already at rest
```

A shot can enter with a move too (see [Transitions](#transitions)).

### The principles: anticipation, squash and stretch, one-shot events, arcs

Four of the animator's principles, as plain numbers any move can use (`footprint-storyreel/principles`; pure
functions of time, like every frame). The walk and acting already do their own versions of these — a dip before
setting off, a squint before a change of mood; these are the same ideas for everything else.

- `anticipate(t, {at, distance})` — the small counter-move before a move: over 0.15 s before `at` the thing winds
  back by a tenth of the distance (at most 40 px), and lets go over the 0.1 s after it while the move begins.
  `distance` is a number or `[dx, dy]`; the offset comes back the same shape.
- `squash(t, {velocity, landings, axis})` → `{sx, sy}` with `sx × sy = 1` (the volume is kept): stretched along the
  motion by its speed (1000 px/s stretches 20%), flattened on each landing `{at, speed}`, then a quick wobble past
  round that settles within about a third of a second; landings that overlap add.
- `envelope(age, shape)` and `burst(t, events, shape)` — a one-shot event (a `flash`, a `pop`, a `shake`, or
  `{attack, decay}`): it rises over 40–120 ms (smoothstep, so it starts gently) and fades exponentially. `burst`
  works each event out from its own age, so two events close together add instead of restarting.
- `arc(from, to, u, {bend, toward})` — a point-to-point path that curves a little, as a hand's does: the middle
  sits 12% of the distance off the straight line, bulging `up` unless told otherwise.

```js
import {createCanvas} from '@napi-rs/canvas';
import {anticipate, squash, burst, arc} from 'footprint-storyreel/principles';
import {EASES} from 'footprint-storyreel/ease';

const ctx = createCanvas(1600, 900).getContext('2d'), t = 2.85;    // any moment: a pure function of time
const go = 2, from = [200, 600], to = [1300, 600], u = EASES.inOutCubic((t - go) / .8);
const [x, y] = arc(from, to, u);                                    // a slight curve, like a hand
const back = anticipate(t, {at: go, distance: to[0] - from[0]});   // a step back before it goes
const {sx, sy} = squash(t, {landings: [{at: go + .8, speed: 1400}]});
const glow = burst(t, [go + .8], 'flash');                          // the landing flashes; two flashes add
ctx.save(); ctx.translate(x + back, y); ctx.scale(sx, sy);         // squashed about the point it lands on
ctx.fillStyle = `rgb(${Math.round(180 + 75 * Math.min(1, glow))}, 80, 60)`;
ctx.beginPath(); ctx.arc(0, -40, 40, 0, Math.PI * 2); ctx.fill(); ctx.restore();
```

## The stage: places, props and actions as data

A cartoon spends most of its code on choreography, not drawing. Someone walks in, a bag pops onto a table, things
hop into it one per word with a count over it, someone picks it up and walks out, a door swings open. Written by hand,
every new place repeats all of it: the walk, the arcs, the landing, the badge, the camera's names, and the checks that
nothing impossible happens. `footprint-storyreel/stage` makes the choreography data. A scene is a **place**, a
**cast**, **props** and **actions** from a small fixed vocabulary. The library times every action and refuses an
impossible one. It names everything for the camera and keeps a continuity record. The kit only supplies the drawings,
through three adapters. Measured on a real series, a shop and a walk home are 28 lines of stage data
(`test/stage-measure.test.mjs` holds the data and checks it plays). The same two places took 343 lines of world code
in that series' own repository, counted by hand there and not checked here; about 100 of those lines draw the places
and props, which drawings still draw once.

```js
import {compileFilm, evenTimings} from 'footprint-storyreel';
import {demoDrawings} from 'footprint-storyreel/stage';

const storyboard = {scenes: [{id: 'shop', narration: 'The shopkeeper counts the apples. {a1}One, {a2}two, {a3}three! {full}The bag is full, and the girl comes to take it. {take}She picks it up, {bye}and off she goes.'}]};
const recipe = {story: {kit: 'demo', place: 'shop',                        // a place the drawings have
  cast: {shopkeeper: {as: 'adult', x: 1300, facing: 'left'}, girl: {as: 'child', x: 380}},
  props: {crate: {kind: 'crate', at: 'counter'}, bag: {kind: 'bag', at: 'table'}, apples: {kind: 'apple', count: 3, in: 'crate'}},
  actions: [                                                                // in the order they start; every time a beat
    {do: 'count', what: 'apples', into: 'bag', who: 'shopkeeper', at: [['shop', '{a1}'], ['shop', '{a2}'], ['shop', '{a3}']]},
    {do: 'walkTo', who: 'girl', to: 'bag', at: ['shop', '{full}']},
    {do: 'pickUp', who: 'girl', what: 'bag', at: ['shop', '{take}']},
    {do: 'exit', who: 'girl', at: ['shop', '{bye}']}]}};
const film = await compileFilm({storyboard, timings: evenTimings(storyboard), recipe, kits: [demoDrawings]});
film.shots[0].end;                     // {crate: 'on the ground', bag: 'with girl', 'apples in bag': 3, …}
film.shots[0].ledger.map(e => e.said); // ['apples: 1 of 3 into bag', …, 'girl picks up bag', 'girl goes out']
// {do: 'pickUp', who: 'shopkeeper', what: 'bag', …} → shopkeeper (at x 1300) is 600 px from bag (at x 700) … give shopkeeper a walkTo to it first
```

- **The vocabulary** (`ACTIONS`): `walkTo`, `enter`/`exit` (a person walks on or off; a prop pops in or out),
  `pickUp`, `give` (`from` → `to`), `putInto`, `takeOutOf`, `count` (one thing a beat hops into a container, with a
  badge), `fade` (n things are gone), `point` (`on` a thing), `open`/`close` (a door or lid), `lookAt`, and
  `countOnFingers` (`fingersAt`'s fingers on the beats). A thing travels by a strategy (`TRAVELS`: `hop`, `toss`,
  `lift`, `drop`, `slide`), and a count's badge is one too (`total`, `each`, `none`). A person walks by their kit's
  walk style unless an action names one.
- **The motion is the library's**, as pure functions of time. Things fly on arcs, wind back before they go and squash
  as they land, then settle (`principles`). Arms and doors wind back, swing past their end and settle. Walks are
  `walk`'s, and props pop in and out with `moves`. The numbers are in `STAGE` and `TRAVELS`.
- **Impossible sequences refuse** when the film compiles, naming the action and the fix: giving or putting away what
  you do not hold, taking more than a container has, an 11th thing into 10 slots, a shut lid, picking up a container
  still being filled, someone out of reach or off stage, one person doing two things at once, and actions out of order.
  An unknown place, person or prop refuses, listing what the kit has.
- **Names for the camera**: each person and each prop by its id (a group is the box round all its things), and the
  place's own regions. A push, a focus or a camera move frames them by name.
- **Continuity.** The actions run as events in time order: each action on its beat, and each beat of a count or a count
  on fingers on its own. After every event the stage's ledger says who holds what, how many are where (a thing on its
  way counts where it is going) and who is on stage (`film.shots[i].ledger`, also in the making-of record), and every
  refusal sees the story as it stands at that moment. The facts it starts and ends with join the shot's declared
  continuity, so a park that starts with 9 apples in the bag, after a shop that ended with 10, refuses by name.
  `aside: true` keeps a flash-forward or a memory out of that check.
- **What the drawings supply:** `stageDrawings({name, places, people, props, badge?})`, a kit a film takes. A place gives `{floor, spots?,
  regions?, draw, front?}`, a person `{size, reach?, hand?, mouth?, walk?, draw(ctx, pose)}`, and a prop `{size,
  slots?, slotAt?, opens?, draw(ctx, look), front?}`. A prop draws with its bottom centre at (0, 0); the stage places,
  scales and fades it. `compileStage(spec, {adapters})` plays a stage without a film, with times in seconds.
  `demoDrawings` are tiny drawings of plain shapes. Faces, clothes, the look and anything outside the vocabulary stay in
  kits. A prop that goes may come back (`exit`, then `enter`); an arm or a pair of hands that starts while the last is
  still coming down carries on from there, turning to its new target over the time a look takes.
  See docs/design/2026-10-stage.md.

## Where StoryReel writes, and what it cleans

A render writes only where you point it, and leaves only what you asked for. The system's temp folder holds only
two passes' scratch, for the moment they run, each removed in a `finally`: the FFmpeg filter that reads a video's stills
(`stills.mjs`), and the sound a breakdown hands its beat map (`breakdown.mjs`). Each is named
`storyreel-scratch-<host>-<pid>-<XXXXXX>` and swept like a render's folders (below), so a killed pass leaves nothing for good.

Every scratch folder — those two, a render's working folder, `makeFilm`'s voice copy — is made one way
(`scratch.mjs` · `makeScratch`): `mkdtemp`, which creates a NEW folder with a random suffix, at once, that only you can
open (mode 0700). It never takes a name that is already there, so a folder or a link someone else planted in a shared
temp folder, at a name StoryReel might pick, is never written into. The voice copy gets 0755 at most (less your umask)
before it is renamed to `narration/`, never the out folder's mode: in a shared folder
such as `/tmp` (1777) that would let anyone rewrite the voice the other tools read. In such a shared folder, a
`narration` another user put there cannot be removed: `makeFilm` stops (EPERM) rather than write into it, so make
films into a folder of your own.

Every output — the video, `poster.jpg`, `chapters.txt`, the caption files, `making-of.json`, a release's post, a
breakdown's spec and sheets, a tool's stills, a paced or fitted voice's files, a kept segment — is written one way
(`files.mjs` · `writeOutput`): made under a new name (FFmpeg's video in the work folder; anything else beside it, under a
random name created exclusively), then renamed onto its own name. A rename replaces whatever is at the name, a link
included, and never follows one: a link someone planted at `chapters.txt` in a shared folder is replaced by the
chapters, and the file it pointed at is never written. A folder at an output's name is refused before anything is
drawn, never removed. The folders StoryReel names inside yours (a release's `<target>/` and `work/<target>/`, a
breakdown's `shots/`, the tools' `stills/`) are made 0755 and written into only when they are real folders you own that
no one else can change (not writable by group or others, unless sticky): a link there, another user's folder, or one
of yours left open (0777) is refused, naming the fix. Every folder StoryReel makes asks for 0755, which your umask can
only narrow (077 gives 0700); nothing is chmod-ed afterwards.

**The one rule for where StoryReel writes** (`files.mjs` · `securePath`, the rule of sshd's StrictModes and sudo's
secure_path): first, at every entry that writes into a folder you name — `renderFilm` (and its `work`), `makeFilm`,
`makeRelease`, `breakdown`, the tools' stills, `folderStore`, `applyPacing`, `fitVoice` — the out folder is resolved to
its real path (links followed, so a link is judged by where it leads; for an out still to be made, the nearest folder
above it that exists), and every folder on that path, up to the root, must be a real folder owned by you or root and
writable by no one else, unless it is sticky (then anyone may add an entry, but only its owner may replace or remove
one). The first folder that fails refuses, named, with the fix: render into a folder of your own and copy the film
out. Everything is then written through that real path only, so a link swapped in the path you gave changes nothing.
This is needed because Node cannot open a file relative to a folder it has checked: in a folder another user could
rearrange — a team folder at 0775, a 0777 folder anywhere above, a sticky folder someone else owns — they could swap a
folder StoryReel made for a link to yours between the check and the write. Your home folder, macOS's per-user temp
folder (`/var/folders/…/T`) and a sticky `/tmp` owned by root all pass; in the sticky one, another user's entry at an
output's name can at worst make the write fail. Group-write is fine on Linux when the group is provably yours alone
(a user private group, where umask 002 makes a project folder 0775): `/etc/nsswitch.conf` names exactly `files` for
`passwd` and `group` (or `compat`, with no `+` line), `/etc/group` lists no other member and `/etc/passwd` no one else
with it as a primary group. With a directory (sss, ldap, systemd's userdb) or files that cannot be read, and always on
macOS (its groups come from Directory Services; `staff` is everyone's), `chmod g-w` the folder. The path is judged as
the disk spells it, so `/volumes/ext` on a disk that ignores case is `/Volumes/Ext`. Folders StoryReel makes are
checked again once made, so one another user slips in on the way is refused before anything is written. On macOS, a
drive mounted with "Ignore ownership" (`noowners`) shows every folder as yours, so it is refused: render on the
internal disk and copy the film out. If the mount table (`/sbin/mount`) cannot be read, a path under `/Volumes/` (where
external drives mount) is refused the same way; the internal disk never is. exFAT and FAT drives keep no owners and
show 0777, so they are refused too. Not read: an ACL
granting others write (macOS's `chmod +a`), and a network folder's owners, which are what the server says (SMB, NFS) —
keep out in a folder of your own, and render locally.

| where | what | kept? |
|---|---|---|
| beside `out` | the video, `poster.jpg`, `chapters.txt`, the caption files; with `makeFilm`, `making-of.json` and (with a voice) `narration/`, the paced copy the render read | yes: the outputs |
| `.storyreel-work-<host>-<pid>-<XXXXXX>` beside `out` | the working files: the picture without its sound, the voice and the effects as WAVs, the lists FFmpeg joins, segment files on their way to the cache | removed when the render ends, finished or failed |
| `.narration-<host>-<pid>-<XXXXXX>` beside `out` (`makeFilm` with a voice) | the paced copy of the voice, which the render reads; it becomes `narration/` once the film is made | removed if the film is refused or fails |
| `work` (a folder you name: `renderFilm({…, work})`, `makeFilm({…, render: {work}})`) | the same working files, when you want to look at them | yes: you chose the place |
| `.storyreel/runs/` in the out folder | each run of a review, an apply, a note, a Try, a reading of the notes; a breakdown's and a remake's in their own folders ([The run log](#the-run-log-how-each-result-was-made)) | yes, the newest 50 of each |
| `.storyreel/segments/<format>-<W>x<H>-<quality>/` beside `out` | the picture's cache: each piece drawn, as `<key>.mp4` and `<key>.json` ([Re-render only what changed](#re-render-only-what-changed)) | yes, held to 4 GB: the pieces used longest ago go first |
| `.storyreel/render3d/` in the out folder | a 3D scene's frames, each as `<key>.png` ([A 3D scene, drawn frame by frame](#a-3d-scene-drawn-frame-by-frame)); a renderer's working folder in it is removed when it is done | yes, held to 4 GB: the oldest go first, never one the last drawing used or one of the last hour |
| `folderStore(dir)` | a piece cache you named (`segments: {dir}`, or `segmentedVideo({store})`) | yes: you chose the place, held to its cap |
| `makeRelease({out})` | each target's post in `<out>/<target>/`, the render and its making-of in `<out>/work/<target>/` | yes |

```js
await renderFilm({film, storyboard, timings, out: 'renders/film.mp4'});                          // renders/: film.mp4, chapters.txt (and poster.jpg)
await renderFilm({film, storyboard, timings, out: 'renders/film.mp4', work: 'renders/work'});   // the working files kept in renders/work/
```

`renderFilm` and `makeFilm` remove the working files in a `finally`. A picture strategy of your own that prepares a
render itself (`prepareRender`) writes its working files to `job.work` and ends with `closeRender(job)`.

**A render that was stopped** (Ctrl-C, a killed process) cannot clean up: no library sees a SIGKILL, and StoryReel
installs no signal handler. Its hidden folders are named for the host and the process, so the next render
into that folder on the same host sweeps the ones whose process is gone (and a `makeFilm` the voice copies), and the
making-of record lists what it swept (`swept: {count, names}`). A folder of this host's is judged only by whether its
process runs: a live render's is never touched, however long it has been quiet. Any other such folder untouched for more
than a day (by the newest write inside it) is swept too: an older name, another host's, this host under a name it had
before. A folder you named with `work` is never touched; a fresh folder another host left is left for that host's own
next render, since its process cannot be seen from here. A sweep touches only real folders that you own: a link with
such a name, or another user's folder, is ignored (not removed, not followed, not listed). Cleaning up never fails a
render: a left folder of yours that cannot be removed (a read-only folder in it, a locked file) is skipped and listed
(`swept.failed: [{name, why}]`). Two films made at once into one
folder each read their own copy of the voice; `narration/` is the one made last (placed once more if the other slipped
in between; the record says `narration: {placedAgain}`). The tests
make their folders through one helper (`test/tmp.mjs` · `tempDir`), each removed when its test or file ends;
`npm run test:temp` runs the whole suite with a temp folder of its own and fails if anything is left (stopped,
it stops the suite and removes that folder too). It runs as many test files at once as the machine has cores (less
one) and 4 GB of memory each (`STORYREEL_TEST_CONCURRENCY` sets it), and ends with the suite's peak memory and its
heaviest files (`memory: peak 3.0 GB …`, on the run's page in GitHub Actions too). CI and
the publish run the same gates — `test:temp`, publint, attw on every typed entry point
(`scripts/typed-entrypoints.mjs`, read from `package.json`'s exports), and the skills' renders.

## Re-render only what changed

A film is edited many times. Fixing one word, one beat or one drawing should not mean drawing all 4 000 frames again,
and it does not: **every render is drawn in pieces kept in a cache beside the video**, and a piece is drawn again only
when something that draws it changed.

### The edit loop

1. Look at what you changed first: `npx storyreel part --scene <id>` (seconds; a part is drawn whole, never cached).
2. Render the whole film as often as you like: only the pieces an edit reached are drawn again, the rest are reused.
3. Read what was drawn, and why, in one line: `result.video.line` (and `making-of.json` → `picture.line`).
4. Keep the draft stamp's label steady: a new label costs one re-encode at the join, never a redraw.
5. `whole: true` draws every frame in one pass: only to debug the cache, never for a final render.

```js
import {makeFilm} from 'footprint-storyreel';

const result = await makeFilm({storyboard, recipe, kits, narrationDir, out: 'out/draft.mp4', render: {stamp: 'DRAFT'}});
console.log(result.video.line);
// picture: 3 of 41 pieces drawn (title: shot code changed; forward 12–18 s: words changed), 38 reused
```

### The chat edit loop

An edit asked for in chat is seen in seconds, and only the frames it touched are drawn:

1. Edit the recipe (or a shot's code, when its kit names its `sources`).
2. `npx storyreel changes`: one line per changed stretch and why (`0:12–0:18 left · its recipe entries changed`), then the count (`3 of 41 pieces changed (0:16 of 4:17)`); nothing is drawn.
3. `npx storyreel changes --render`: only those pieces drawn, into the cache; `<out>/changes/review.mp4` plays them back to back with 1 s of the film either side (`--handles`), each labelled with its time, the film's voice under it.
4. Show that clip; frames of your own choosing: `npx storyreel part --from 0:12 --to 0:18`.
5. The full render at the end draws nothing the preview drew. What the keys cannot see (a kit with no `sources`, said
   after `note:` on the count) only the full render's spot check catches.

### When the words change: anchors

A recipe times its drawings by what is said (`["shop", "two tens"]`). Change the narration and some of those phrases
are no longer said — the compile stops at the first one, so they are found one render at a time — and some are now
said twice, so the drawing quietly lands at the first place, where nothing says it is wrong. `npx storyreel anchors`
checks every phrase the film is keyed to in one pass — the recipe's beats and the pacing's holds — and says where each
is named and what to write instead:

```
125 phrases checked: 1 not said, 2 said more than once
not said:
  past "he keeps them in one clay envelope" → recipe.stages[0].world.close — not said; the nearest words said: "clay envelope" (91.47 s)
said more than once (the first place is used):
  shop "two tens" → recipe.story.add.packs[1] — said 2 times; the first is used (25.11 s). Each alone: "two tens Then" (25.11 s) · "Two tens and" (33.78 s)
```

A fix keeps the beat's time: words are added after a beat's phrase, before a pause's (a hold, or `edge: "end"`). Run
it after every edit to the narration, the recipe or the pacing. In code: `compileFilm({…, anchors: 'note'})` notes each
phrase not as written in `film.anchors` instead of stopping (a missing one stands at the nearest words said, so the rest
still compiles; a compile that stops anyway carries what it noted on its error, `error.anchors`, and the tool then
reads the rest from the recipe itself), and `film.clock.places(scene, phrase)` is every place a phrase is said. A beat keyed to a moment written in the narration
(`["shop", "{two-tens}"]`) stays on its word through a rewording ([one script](#one-script-moments-and-speakers-in-the-narration));
`anchors` lists one its scene no longer has, with the moments it has.

### Showing a film to a person

- **The whole film at a glance:** `npx storyreel sheet --every 4` writes contact sheets — a frame every 4 s, 20 to a
  sheet, each labelled with its time and scene (`--scene`, or `--from`/`--to`, for part of it). Hand them with the
  script to whoever checks the film: a person, or an agent that reads pictures.
- **A copy to send:** `npx storyreel share out/ep1.mp4` writes `ep1.share.mp4` (854 wide, H.264 and AAC, its index
  first, so it starts playing before it has all arrived) and `ep1.poster.jpg` beside it (`--width`, `--crf`,
  `--poster`, `--out`; `footprint-storyreel/tools` · `shareCopy`). A page that plays it on a phone loads the whole file
  and plays it from memory, behind one big button on the poster: a host may not answer the range requests a bare
  `<video src>` needs.
- **Many viewers, one list:** the `storyreel-review` skill's [showing a person](plugin/skills/storyreel-review/showing.md)
  gives each reviewer — a child, a parent, a teacher, an animator, a historian — the script and the sheets, and
  merges what they find into one list, most important first.

`changes` compares with the full render's cache, so the project's config names that render — makeFilm's own `render`
and `code`, its video in `out` — and the render script makes it from the same config:

```js
// storyreel.config.mjs
export default {film: flags => ({storyboard, recipe, kits, narrationDir, out: 'out/ep1',
  render: {quality: 'draft', stamp: 'DRAFT', layout: {format: 'landscape', captions: true}}})};

// render.mjs: the full render (its video is out/ep1/film.mp4)
import {makeFilm} from 'footprint-storyreel';
import {loadInputs, fullRender} from 'footprint-storyreel/tools';
await makeFilm(fullRender(await loadInputs({ep: 'ep1'})));
```

In code, `previewChanges(film, {render})` takes makeFilm's own options and returns the lines (`text`), each piece and
why it would be drawn, the changed ranges and, with `render: true`, the pieces drawn and the clip (none when every piece
changed: the clip would be the film). It makes the film ready as makeFilm does — the cast, the voice paced in a copy of
its own, the compile, the plan — so its keys are the full render's; a piece kept where an earlier scene's growth moved
it is spot-checked, as the render checks it. It draws nothing but the changed pieces (a neighbour shown either side is
the cache's, spot-checked), and the 0.18 cache laws hold for what it keeps. A listing reads no video: in the bench, 0.5 s
for a three-minute silent film after a recipe edit; a voiced film paces a copy of its voice first, and a piece that moved
is painted for its check. A film fitted to a song (`music`) is refused: the fit moves its scenes, and a preview does not
run it.

- **The cache** is `<out folder>/.storyreel/segments/<format>-<W>x<H>-<quality>` (one per format, size and quality), a folder
  of its own: a link there is refused, never followed. It is held to 4 GB (`segments: {cap}` in bytes): after each
  render the pieces used longest ago go first, never one that render used. `segments: {dir}` keeps it elsewhere.
- **Pieces, not shots.** A film is cut by rows of pictures (a shot, from the moment its entrance starts, so a
  transition is never cut in two), then each row where a scene or a sentence starts and every 6 s from there
  (`segments: {chunkSeconds}`; `Infinity` keeps rows whole). Each piece is whole frames and starts on its own key frame.
- **A key is on the piece's own clock.** It is built from what draws the piece: its recipe entries (whole), the beats,
  words, burned-in captions, director's notes, camera moves, focus and emphasis around it, what reaches every frame —
  the strings its entries name, the data, the theme, the cast, every file the film read — the frame settings, the
  FFmpeg build that encodes it (pieces are joined by copying) and the code. A time near the piece (within 3 s:
  `segments: {margin}`) counts exactly; one farther off counts only by the side it is on. So a re-voiced word redraws
  the pieces around it to the end of its sentence; the sentences and scenes after it move whole and keep their keys. (A kit that draws on the film's clock, as the cartoon's drifting clouds do,
  is drawn again wherever it moved: the spot check sees it.)
- **Only the code that paints.** The key holds StoryReel's drawing code (`footprint-storyreel/segments` ·
  `drawingCode`: the painter, the film, the layout and what they import), not its sounds, reviews or command line,
  and a transition, a steps track or a thought cloud only in the pieces that draw it: a release that changes a
  transition your film never plays keeps your cache. (An approval still locks all of StoryReel: [Approve a film](#approve-a-film).)
- **Your kits' code, per shot.** A kit says where each entry's code lives, and a piece is keyed by the code of the
  entries it draws, so editing one shot redraws only the pieces that show it:

  ```js
  export const myKit = {name: 'draws', story: {compile},
    sources: {entry: spec => [new URL(`./shots/${spec.shot}.mjs`, import.meta.url)],   // followed through its imports
      shared: [new URL('./index.mjs', import.meta.url)]}};                              // hashed as it is
  ```
  What a shot imports from StoryReel (`footprint-storyreel` or a subpath) is keyed by the StoryReel modules it reaches,
  never by StoryReel's version: a release that changes none of them keeps the pieces.
  A kit that says nothing is keyed by `makeFilm`'s `code` (`codeFingerprint(['film/kits'])`) wherever it draws, or,
  without it, only by the spot check; a kit whose code loads files at run time (`import(\`./shots/${name}.mjs\`)`)
  names those files in `sources`. The line says either, after `note:`. A focus or emphasis strategy of your own is
  keyed by its function's text (not what it imports). `segmentedVideo({code: sourceCode(…)})` still takes code per
  piece written by hand. If a file a key reads changed on disk after the render started, the render draws with the
  older code it loaded: its pieces are drawn and not kept (`note:` says so).
- **The stamp is burned at the join.** Pieces are drawn without it; the joined picture gets it once, from a picture
  the painter drew (one re-encode at the render's quality). A render with no stamp joins its pieces by copying.
- **Look at one part, with its handles.** `renderFilm({…, part: {scenes: ['chapters'], handles: 1.5}})` renders
  those scenes and 1.5 s of the film either side — the end of the part before and the start of the part after,
  as a film editor's handles — so both of its cuts are seen without rendering the whole film. With
  `quality: 'draft'` (the quickest encode) and `layout: {…, scale: .5}` (half size) it is a quick look while
  editing; a part render is checked as a part and can never be approved (an approval is of the whole film).
  `partTimeline(film, {from, to})` lists the scenes and beats in it with their times (`timelineText` as lines;
  `filmTimeline` gives the same rows on the film clock): read when "the network does the waiting" lands instead of
  rendering stills to guess.
- **Review a part by reading it.** `reviewPart(film, {part, layout})` (`footprint-storyreel/review`) reads the
  picture as text — every line a frame draws, where it lands and how faint — and names what is wrong, with times:
  words under the captions while a caption shows, words over other words, words cut off at the edge, the picture
  frozen for 5 s (`still`), nothing new for 5 s while it moves (`stale`: no scene, no beat and no new words —
  `newEvery`), a camera freeze over the voice (`frozen-voice`: the voice names a drawing while the picture is held, or
  a mouth stays still while its speaker talks), an example line beside real numbers (`example-lingers`: its "Example
  data" label stays up with it into a real scene), and — with `loop: true`, for a part made to loop — an end that does not come round to its start (the
  part's own scenes, not its handles: its last moment against its first, as the eye takes them in and word for word).
  Motion that steps rather than runs (a flipbook, a blink, a part drawn on twos) is read one drawing short of coming
  round, so such a loop reads as a jump even when it loops cleanly: look at a strip of the seam before changing it.
  Read the findings and the timeline first; look at a frame only to confirm:

  ```js
  import {reviewPart} from 'footprint-storyreel/review';
  const r = await reviewPart(film, {part: {scenes: ['chapters']}, layout: {format: 'landscape', captions: true}});
  console.log(r.timeline); console.log(r.text);
  // 2:02.5–2:05.3 chapters · under the captions: "one turn" · at stages[2].title · fix: move it 48 up, clear of the captions
  ```
  Every finding names the recipe entry it is about (`where`: `story.items[1]`, `stages[2].world.items[0]`,
  `pacing.holds`, or the storyboard's scene) and one change that clears it (`fix`, in that entry's own units: a new
  `x`, `y`, a beat keyed on a phrase said there, a hold to add), read from the film's own regions
  ([src/fix/README.md](src/fix/README.md)). The whiteboard and the paper mark their drawings, so two more checks
  name them: words laid over a drawing (`words-over-drawing`) and a drawing run off its sheet (`drawing-off-frame`).
  The review is a footprintjs flowchart: a selector picks each check by what the part has (no caption band, no
  caption check), each check runs as its own subflow, and `r.record` says what ran and why. A check of your own
  is `{label, why, when(scope), find(review)}` in `checks`; `find` answers at once with its hits, `[{kind, t, what, where?, fix?}]`.
  A check that throws, or answers with anything else (a promise, no list, a hit without its time or its words),
  fails the review with one error naming every check that failed, so a review that returns has run every check it
  picked. Three checks answer with a verdict — no slideshow, drawn parts that hold together, every number with a
  source (`r.verdicts`, `r.verdictText`; [below](#the-verdicts-no-slideshow-parts-that-hold-the-same-picture-words-that-stand-out-numbers-with-a-source)).
- **The same, from the command line — and as a skill for agents.** `npx storyreel timeline | review | part | anchors |
  still | sheet | strip --scene <id>` (`anchors`: [every phrase, checked at once](#when-the-words-change-anchors);
  `script`: [the film's script as JSON, for a voice step](#one-script-moments-and-speakers-in-the-narration);
  `sheet`: [the film at a glance](#showing-a-film-to-a-person)) (`part --from 0:12 --to 0:18`: a window of the film clock instead of scenes, with the same handles;
  `changes`: [the chat edit loop](#the-chat-edit-loop)) (`strip --at <scene>+<seconds>`: a fast move frame by frame — 12 consecutive frames around
  the moment, side by side — to catch a pop, a jump or two things crossing) (the film named in the project's `storyreel.config.mjs`: `export default {film: flags =>
  ({storyboard, recipe, kits, root, narrationDir?, pacing?, layout?})}`; every flag also reaches `film()`). The
  package ships the skill that teaches the order — timeline, review, fix, part, one still last — `storyreel-review`,
  beside the skills that build a film ([Skills for AI agents](#skills-for-ai-agents)). `footprint-storyreel/tools` is the one core both use.
  `npx storyreel beats <song>` needs no project: it prints a song's beat map for settling its tempo (see Music: cut on
  the beat); neither does `npx storyreel share <video>` ([a copy to send](#showing-a-film-to-a-person)), nor `npx storyreel doctor`
  ([what this machine has](#before-a-long-render-storyreel-doctor)). `still --phone tiktok` shows the moments at phone size inside
  that app's UI ([a phone-size review still](#a-phone-size-review-still)). **Short by default:** `review` and `part` print a summary an agent can afford to read — the counts, the
  verdicts that did not pass with why, the first 5 findings (errors before advice), the rest counted
  (`footprint-storyreel/review` · `reviewSummary`); `--full` prints every finding and every verdict's why. Every
  command takes `--help` (`npx storyreel still --help`). A config's `pacing` paces a film with no voice too (its even
  timings), as `makeFilm` paces the timings it is given.
- **The timeline's times paste straight into `--at`.** `npx storyreel timeline --scene today` prints each time as
  `scene+seconds` from the start of that scene — the still tool's own form — with the film clock beside it; a line in
  the handles counts from its own scene, the one before or after, so no time is negative. A window (`--from`, `--to`)
  or the whole film prints seconds on the film clock. The header says which:

  ```
  today: 198.90–272.50 s of 400.00 s (times: scene+seconds from that scene's start, then the film clock)
  before+40.10 (3:19.0)  "the last words" → stages[2].world.close
  today+0.00 (3:20.4)  ── today
  today+64.70 (4:25.1)  "Ten ones" → stages[3].world.beats.ones
  ```

  `npx storyreel still --at today+64.70` takes that frame, with no sum to do. `--at` (a still's and a strip's) also
  takes m:ss on the film clock (`4:25.1`, as the review prints its times) and what is said there:
  `today:Ten ones`, or a moment written in the narration, `today:{hop}`, with `+seconds` after either
  (`today:{hop}+0.5`). It is found as a recipe's beat is, and refused, with why, when it names no one place: not said
  (the nearest words said are named), said more than once (each place, and words said only there), a moment the scene
  does not have (its moments are named). A phrase's own commas are left out: `--at` is comma-separated, and words match
  whatever the punctuation. **Every beat at once:** `npx storyreel still --beats today` puts a frame at each beat the
  timeline lists for the scene in one picture, each labelled with its `scene+seconds` and what is said there; a still
  holds 30 frames, and with more the text says so and gives the call that shows the rest (`--from`, `--to`).
- **And as an MCP server,** for any assistant that speaks MCP: `storyreel mcp [--flag value …]` serves the same
  nine tools over stdio, `changes`, `anchors` and `script` among them (its flags apply to every call; a still or a strip comes back as the picture, a sheet as its pictures). Each call runs in
  a fresh process, so an edit to a kit between two calls is always seen. The project is fixed when the server starts:
  `--config`, `--cwd` (the folder every call runs in) and the film's own flags are set there only. A call passes only
  its tool's arguments (they reach `film()` too, as every flag does), and one that passes anything else is refused, so
  text an agent reads cannot make the server run another module or work in another folder:

  ```bash
  claude mcp add storyreel -- npx storyreel mcp --ep ep1 --voice work/ep1/voice      # Claude Code
  # Claude Desktop / VS Code (Copilot) / Cursor: a stdio server, command "npx", args ["storyreel", "mcp", …]
  ```
- **A reused piece must pass a spot check.** A few of its frames (6, `segments: {samples}`, at least 1: it cannot be
  turned off) are painted again exactly as the piece shows them (layout, motion blur, poster) at the same places in
  it, and must match the ones kept when it was drawn. A piece that moved is reused only when its frames did not move
  with the film's clock: a kit that animates on it (the cartoon's drifting clouds) makes it draw again ("it moved").
  A key whose frames changed anyway is drawn again, saying the key missed something. Six frames are a spot check, not
  a proof: a change the key misses that shows only between them is not seen, which is why the key lists what it does.
  What only the spot check holds: a drawing that keeps changing more than 3 s after its beat (a flock walking out over
  twelve seconds), and code the key cannot see — a kit with no `sources` and no `code`, your own focus or emphasis
  `strategies`.
- **The cache trusts nothing it reads back.** A key is 24 hex digits and names the piece's files; a manifest is read
  only when small and of a piece's shape, for that key; the video must be the bytes it recorded (size and SHA-256), so
  a file cut short, damaged, unreadable or put there by something else is drawn again. A piece lands whole or not at
  all, and each piece the render joins is held in its working folder from the moment it is checked or drawn. Two
  pieces of one film whose materials match (two quiet stretches of a long scene) are told apart by their place.
- **The sound is never cached.** It is mixed for the whole film on every render (it takes seconds), so it never has a
  seam.
- **You decide when a part is drawn fresh.** `segments: {force: [2, 'race']}` draws the third piece and every piece
  covering the scene `race` again, whatever their keys say. Pieces are drawn a fair share of the cores at a time
  (`segments: {parallel}`: the cores less one, at most 6); the drawing itself is one thread, so this overlaps encoding.
- **Three seams.** The strategy (the default, `segmentedVideo({store, …})` for a cache of your own, `wholeVideo()`),
  the store (`folderStore(dir, {cap})`, or your own `{get(key), put(key, file, manifest)}`) and the joiner
  (`ffmpegJoin()`, or your own `{join(files, out, {stamp})}`, which burns `stamp` when there is one) are each
  replaceable. A segmented render covers the whole film: a part or an intro is drawn whole by default, and refused by
  an explicit `segmentedVideo`, naming `wholeVideo()`.
- **In `makeFilm`**, each piece is its own footprintjs subflow (a fan-out over the plan), and `making-of.json` gets a
  `picture` entry: every piece, its key, whether it was drawn or reused, and why ("words changed", "shot code
  changed", "torn code changed", "new"), and `line`, all of it in one line.

## Approve a film

A "final" render should be the film someone actually watched. Every `makeFilm` render's `making-of.json`
lists what the film was made from, hashed (`inputs`): the storyboard, the timings, the recipe, the strings,
the data, the theme, every file the film read through its root, the pacing, the voice's audio, and — when you
pass `code: codeFingerprint(['film/kits'])` — the kits' drawing code, and every file it reads: imports followed
transitively, JavaScript and TypeScript (a helper in `../lib` the kit imports is its code too; `./x.js` finds `x.ts`), a
package linked or in a workspace (`npm link`, a `file:` dependency) as code, each package in `node_modules` by its
installed version — but StoryReel itself, read by content (the modules a kit imports from it, never its version) — and
the assets a module loads by `new URL('./font.ttf', import.meta.url)`. Imports are read as code, so one in a comment or
a string is none. What it cannot follow it lists, never throws on: an import that leads nowhere
(`missing`), one chosen at run time (`unfollowed`: `import(\`./scenes/${name}.mjs\`)`, `new URL(name, import.meta.url)`)
and a module the reader lost its way in (`unparsed`, with the line: it ends inside a string or a template, as a regular
expression holding a backtick can make it). **A kit that loads files another
way (a path it builds, a folder it reads) names that folder too: `codeFingerprint(['film/kits', 'film/art'])`.** The
record lists what the fingerprint covered (`"code": {fingerprint, files, packages, missing?, unfollowed?, unparsed?}`, files from the
film's root) — and what draws the film: StoryReel's version and its code (`inputs.engine`, the engine's whole fingerprint:
every file of its code and the versions of what it draws with — a cached piece's key holds only the code that paints),
and footprintjs's version
(`inputs.storyreel`, `inputs.footprintjs`). An `npm update` between the draft and the final render is named
("storyreel version (0.12.0 approved, 0.13.0 now)"), and so is a change under the same version — a `file:` dependency,
a local edit ("StoryReel's code (same version 0.12.0)"). `approveFilm` takes the record of the
render the person watched, and `makeFilm({…, approval})` refuses to render anything else, naming what changed:

```js
import {approveFilm, makeFilm} from 'footprint-storyreel';

// When the person signs off on the draft they watched (its making-of.json):
writeFileSync('film/approval.json', JSON.stringify(approveFilm({record: 'out/draft/making-of.json', by: 'Sanjay', note: 'v12, for the conference'}), null, 2));

// The final render: refuses if anything changed since.
await makeFilm({storyboard, recipe, pacing, narrationDir: 'work/voice', code, out: 'out/final/film.mp4', approval: JSON.parse(readFileSync('film/approval.json', 'utf8'))});
// → "The film changed since Sanjay approved it on 2026-10-02: the file rule.ts differs from what was approved. …"
```

The hashes are of the data, not its spelling (keys are sorted first), so reformatting a file changes
nothing; a changed word, phrase, number, file or take does. The check runs once the film is compiled, before
a frame is drawn. `making-of.json` keeps the approval it was rendered under, and says what an approval does
not lock: the render settings (the same approved film is made for every platform) and, without a code
fingerprint, the kits' code. A draft is rendered without one.

### A scored self-review: a rubric

The checks catch what can be measured. Whether the opening holds attention or the one idea comes across has to be
judged, by a person or by a model looking at the film. **Why a rubric:** a judgement asked the same way each time, on
the same stills and evidence, can be compared between drafts and recorded. And "good enough to approve" becomes a
number the recipe sets, not a mood. The library ships the mechanism only. A rubric is data that you write: a name,
a scale, points, and the least score each point needs before approval. The library lays out what to look at for each
point and records the scores. It never scores anything, and it calls no model.

```json
"rubric": {"name": "explainer", "scale": [1, 10], "least": 8, "points": [
  {"id": "opening", "label": "The opening holds attention", "ask": "Do the first seconds give a reason to keep watching?", "look": "opening"},
  {"id": "words", "label": "Words and numbers read easily", "look": "words"},
  {"id": "idea", "label": "The one idea is clear", "look": "shots"},
  {"id": "sound", "label": "Sound lands on what it marks", "look": "sound"}]}
```

A point's **`look`** says what to lay out for it, from what the film already knows. Each look gives up to six stills
and the evidence beside them:

| look | stills | evidence |
|---|---|---|
| `opening` | across the first 3 s (the review's hook) | the words said then, the review's hook check, what the first shot is for |
| `words` | the lines meant to be read as they settle, the ones too short first | lines too short to read, the review's findings on words, the numbers and their sources |
| `faces` | moments where a kit draws a mouth (or each scene's settled picture) | who speaks; when no kit draws a mouth, it says so |
| `shots` | each scene's settled picture | each shot's intent and its answers to the five scene questions, what does not progress |
| `sound` | at the effect sounds | each sound against the beat nearest it, what the sound asks of the ear, the voice check |
| `settled` (the default) | each scene's settled picture | none |

`least` is the least score every point needs (a number), or some points' (`{"opening": 9}`); without it the scores
are recorded and nothing is required. The `scale` is `[1, 10]` unless it names another.

```sh
npx storyreel review --rubric            # the review, then each point: its picture (stills/rubric-<id>.png) and its evidence
npx storyreel review --rubric --scores opening=9,words=7,idea=8,sound=8 --by "a reviewer"
# rubric "explainer" scored by a reviewer, recorded in out/making-of.json: opening 9, words 7, idea 8, sound 8;
# under the least score: words 7 (at least 8) — an approval refuses it until it is fixed, rendered and scored again
```

The layout is the same every time: the rubric and what it requires, then each point with its id, label and look, its
question, its stills and its evidence, and the line that records the scores. `--rubric rubric.json` reads a rubric
file inside the project instead of the recipe's. The scores go into the full render's `making-of.json` (`rubric:
{name, scale, points, least?, scores, by, scored, met?, short?}`). The render writes the recipe's rubric there unscored
(`{name, scale, points, least}`). Scores are recorded only against that rubric (the same name, scale, points and least
scores: one of the same name that asks less refuses), only for a render of the whole film, and, from `storyreel review`,
only when the record is of the film just laid out (its storyboard, recipe, facts, strings, data, files, theme, cast and
language: `SEEN_INPUTS`); otherwise it says to render again, then score. `approveFilm` refuses a record whose recipe asks
for least scores while they are missing or one is under its least, naming the point:

```js
approveFilm({record: 'out/making-of.json', by: 'Sam'});
// approveFilm: the recipe's rubric "explainer" asks for least scores before approval (opening 8, words 8, idea 8,
// sound 8), and words scored 7 (by a reviewer): fix it, render again and score it again
```

The same as code (`footprint-storyreel/rubric`): `readRubric(spec)`, `rubricSheet(film, rubric, {review?, record?})`
(the points with their stills and evidence, as data), `rubricText(sheet, {files?})`, `readScores`,
`recordScores(makingOf, {rubric, scores, by})` and `rubricRefusal(record)`.

## Listening

A sound on every change of picture stops meaning anything — the ear learns to ignore it — and the same cue
twice running sounds like a loop. The film lists what its changes of picture ask of the ear (`film.listening`):
more than 60% of them making a sound (about half should be silent: an entrance's `"sound": false`), or two
entrances in a row with the same sound. A render measures the voice and the effects apart before it mixes them
(`result.loudness.roles`, in LUFS) and says when the effects are less than 10 LU under the voice, where they
start to bury the words. `"listening": "refuse"` refuses the film's own findings. The rules are
`footprint-storyreel/listening` · `LISTENING`.

```json
"stages": [{"scene": "loop", "enter": {"type": "zoom", "sound": "whoosh"}}, {"scene": "frame", "enter": {"type": "push", "sound": false}}]
```

## Found sounds: recorded effects, fetched once

The built-in sounds are synthesized: quiet, original and always there, but a page turning or paper tearing sounds best
when it is the real thing. A **found sound** is a recording with an open licence, from
[Openverse](https://openverse.org) (no key needed). It is fetched **once** into the film's `sounds/` folder and
recorded in `sounds/sounds.json` with its source, id, creator, licence, attribution line, sha256 and size. From then on
the film plays it from that file: a render never touches the network.

```sh
npx storyreel sounds search "page turn"            # the top 5: id · title · licence · seconds · source
npx storyreel sounds add ec2e245c-465b-4ba7-9ea4-620f3555b291 --as page-turn --film films/ep2
npx storyreel sounds list --film films/ep2         # each sound: ok, or what is wrong and the command that fixes it
```

A sound event names it as `{time, type: 'found', name, gain?}`, from a kit's `sounds` like any other. An entrance can
name it as its `sound`, for example to tear the recap away with a real tear:

```json
"enter": {"type": "torn", "sound": {"type": "found", "name": "paper-tear", "gain": 0.7}}
```

A long recording can be cut to fit with `from` and `to`, seconds into it (the slow tear above:
`{"type": "found", "name": "paper-tear", "from": 1.35, "to": 4.25}`). A span outside the recording refuses when the
film is built, naming the recording's length.

It is mixed the way the music is (`render.mjs · mixFound`):

- decoded from its file and cut to its span, the cuts faded over 10 ms so they never click;
- turned down if its span peaks over the effects' ceiling (never up);
- set at its `gain` (default 1) and placed at its second.

The effects-vs-voice check then measures it with the other effects.

**The licence gate** has one table (`footprint-storyreel/sounds` · `LICENCES`):

- CC0 and CC BY are used.
- CC BY-SA is used only when the recipe says `"foundSounds": {"allowShareAlike": true}` (and `sounds add
  --allow-share-alike`), because it puts the whole film under CC BY-SA. Version 1.0 is refused even then: it lets
  the film be shared only under 1.0 itself.
- NC, ND, the Public Domain Mark and any licence the table does not know are refused, saying why.

The gate reads each sound's own stored record when the sound is added, when the film is built, and again at every
render, just before the file is mixed. Each time, it also refuses a sound whose file is missing or whose size or
sha256 differs from its record, naming the `sounds add` command that fixes it. A sound added again after the film was
built refuses until the film is built again. The found sounds' hashes are part of the film's inputs, so an approval
locks them.

**Credits are written for you.** Each found sound a film plays goes into its making-of record (`foundSounds`), and
`makeRelease` puts each one's attribution line under **Sounds** in CREDITS.txt. The line also carries:

- its licence's deed, when the attribution lacks it;
- for CC BY and CC BY-SA, "adapted: mixed into this film", because a sound set to a picture is an adaptation under
  those licences, with a link to the work where one is known.

When a CC BY-SA sound is used, a line says the film is shared under CC BY-SA 4.0.

**What it trusts.** Everything a source sends is treated as untrusted:

- **Text**: titles, creators and attributions are made plain before a terminal or CREDITS.txt sees them (no
  control, bidi or line-break characters) and capped in length.
- **The file's address**:
  - https only, every redirect checked, at most 3 redirects;
  - never a localhost (trailing dot or not) or loopback, private, link-local or NAT64 address written as one;
  - 20 MB at most, 30 seconds at most.
- **The file name** is never the server's. It is `<name>.<ext>`: the name is a strict slug (`--as`), and the extension
  is the one ffprobe finds (mp3, wav, ogg, flac). ffprobe and FFmpeg run as their own programs. They may read a
  found sound only as a local file in one of those formats (`-protocol_whitelist file -format_whitelist …`), so a
  playlist hidden in a download cannot make them fetch anything. Anything that is not a sound is refused.
- **Rate limits**: Openverse's limits are read from each answer and shown after a search. A 429 stops, saying when to
  try again; StoryReel never retries on its own.
- **Your key**: `OPENVERSE_TOKEN`, when set, goes to Openverse's API only, never to a file's host or into a message.

## Music: cut on the beat

A cut that lands just off the beat feels late even when nobody can say why, so an editor cuts on the beat — and does
not trust an automatic beat grid blindly: a grid can be a half or a double of the real tempo, and a song's drop is not
always where its loudest moment is. StoryReel measures the song, says how sure it is and what else the tempo could be,
and fits the film to it only where asked, never further than you allow.

```js
import {beatMap, peakOf, safeBeats, likelyTempi} from 'footprint-storyreel/beats';

const map = await beatMap('music/theme.mp3');
map.bpm;            // 123 — a line through the beats
map.beats;          // [0.3, 0.788, 1.275, …] seconds, each on the transient it sits on
map.bars;           // every bar's first beat (a 4/4 guess; the downbeat from low-band onsets)
map.drop;           // 8.105 — the largest sustained rise in low and mid energy after a quieter build, on its beat (null: none)
map.confidence;     // 0..1: the share of beats that sit on a measured onset
map.verdict;        // 'tempo-close' — or tempo-measured, -faster, -slower, -given; map.sure is false only when close
map.alternatives;   // [{bpm: 123.02, score: 1, phaseDoubt: 0.4, beats: […]}, {bpm: 61.51, score: 0.82, …}, …] — the tempos the onsets also fit, each with its grid
map.levels;         // [{bpm: 61.51, score: 0.82, fails: ['kicked']}, …] — every level of the beat tried, and why it is not sure
safeBeats(map);     // {beats: [0.3, 1.275, …], grid: 'shared', shared: 20, of: 40, tempi: [123.02, 61.51, …]} — what a film may cut on
likelyTempi(map);   // [123, 62] — an unsure map's candidates scoring 0.5 or more: the tempi to settle it with
map.nearestBeat(12.4); map.nextBeat(12.4); map.onBeat(12.4, .05);
peakOf('sfx/door.wav');   // 0.322: start the door at eventTime − 0.322 and its thud lands on the event
```

- **How it measures** (plain functions, `src/dsp.mjs`): the song read through FFmpeg as mono samples; onset strength as
  spectral flux on a radix-2 FFT, log-compressed and split into low (< 200 Hz), mid and high bands (a hit in the song's
  first milliseconds is a beat; a pad or a noise floor already sounding at its first sample is not, and neither is
  its end; a first click anywhere in the first 60 ms — an encoder's delay — is found where it is, over a pad too); the tempo by autocorrelation of the
  onsets, weighed by a prior that prefers 70–180 BPM (`range`), with the ranked alternatives (a peak within 1% of a
  stronger one is the same tempo: 192.5 beside 192.0 is one candidate); the beats by dynamic
  programming (Ellis 2007), each moved onto the transient it sits on (an attack heard over a held note: the energy of
  the samples' first difference), the beats the chain carried through a quiet intro or a fading end left out (each
  must stand out from what surrounds it); the bars from low-band onsets; the drop where low
  and mid energy rise most and hold, and arrive at once.
- **The map is a flowchart, and its record explains it.** decode → onsets → choose-tempo → track-beats → find-bars →
  measure-rise → find-drop, each verdict `decide()` evidence in `map.record`: `It examined "One level of the beat passes
  both tests — the kick pulse and the in-betweens agree — and it is the strongest": passing=(1 item), strongest=92.12,
  and chose tempo-measured.` `map.levels` lists every level tried and the tests each failed.
- **One rule for being sure: two pieces of evidence must agree.** The same beat scores well at other levels — a steady
  pulse also repeats every two and three beats, hats on the eighths twice a beat, a syncopated snare between them — so
  the map tries every level from a quarter to four times the strongest tempo (`map.levels`), and a level is certain
  only when it passes both tests (`levelTests`, `BEATS.level`):
  - *the kick pulse*, when the song has one (eight kicks or more): a kick is a low-band peak that DIES — within 0.1 s
    it falls below 0.55 of its peak — and arrives with a broadband transient, so a sustained bass note is not a kick
    (`dsp.mjs · lowPulse`). The kicks land on the level's beats (in phase), on nearly every one of them (`kicked`
    0.75, not loosened), and never between them;
  - *the in-betweens*: the beats carry the song's body evenly, and no subdivision is filled — the half-beats may sound
    (hats on the eighths) but not as strongly as the beats, the thirds and quarters not at all, and nothing sounds as
    strongly anywhere between the beats (a level whose every quarter-beat sounds is too slow; one with a hit on the
    fifth sixteenth is wrong too). With no kick pulse, the level's own score must also stand 0.3 over every other.
  - *a backbeat names the tactus*: a snare or a clap (`dsp.mjs · backbeatPulse`: noise rising in the mid and high bands
    at once that RINGS — 45 ms on, the high band still holds a fifth of its rise, where a kick's beater click or a closed
    hat has died) on every other beat of a level — 2 and 4 of a bar — makes that level the beat, and no other level can
    be certain (`backbeatEveryOther`): not a faster one (`backbeat slower`) — a kick and a bass on every eighth fill
    every beat of the double, but the snare is on only every fourth — nor a slower one whose beats are the backbeat
    (`backbeat faster`): an 808 on the quarters under a snare on 2 and 4 at 150 was heard, sure, at 75, its grid on the
    snares. A level
    that keeps the backbeat on at most 3 in 8 of its beats fails `half-time` on its own: it is twice too fast.

  When exactly one level passes, the verdict is certain: `tempo-measured` (the strongest), `tempo-faster` or
  `tempo-slower` — unless another level was refused by the kicks alone (`refusedByKicksAlone`: it failed only kick
  tests, and passes the in-betweens once the kicks are masked): a level that wins only because the right one failed
  "no kick between" is never certain. Otherwise — none passes, or more than one — it is `tempo-close`: the strongest is
  taken and `alternatives` lists eight, each with its own grid. A wrong tempo claimed as certain is the one failure that
  matters, so many songs come out close: a backbeat (the kick on one and three is not a kick on every beat), a click
  track with a kick every fourth click, a dembow, a breakbeat; give `bpm` to settle them.
- **Checked against a corpus** of 269 songs made sample by sample (`test/songs.mjs · tempoCorpus`,
  `test/tempo-corpus.test.mjs`): 56 drum patterns; nine rhythm families — dembow, son clave, half-time shuffle, trap,
  four on the floor, breakbeat, sixteenths with the kick on one, bossa nova, funk — at seven tempi; 66 songs; and 84 of
  bass, hands, meters and echoes — a backbeat over eighth-note bass, eighth-note kicks with the snare on 2 and 4, four
  on the floor humanised (±12 ms), a backbeat drifting ±3% in tempo, 6/8, a kick on the and of two, bass on quarters
  with chords, a kick (with its beater's click) and a bass on every eighth under a snare on 2 and 4, a dotted-eighth
  delay on the rim and the snare, an 808 sub on the quarters under a snare on 2 and 4, a backbeat with a dub echo (0.5)
  on the snare, a backbeat fading out over its last 8 s. **None is wrong and certain**; 65 are right and certain, 110
  right but close, 94 wrong but close, each of those with the right tempo among its alternatives — and **no beat a film may cut on lies off a true beat, sure or
  unsure** (phase is checked for both). **The thresholds are calibrated on these synthetic
  songs only**, with room to spare (loosening every one of them but `kicked` together still claims nothing wrong);
  for a real mix, read the verdict and `map.levels` (`storyreel beats <song>`), and give `bpm` to settle it.
- **An unsure map cuts only where every candidate agrees and the song hits** (`safeBeats(map)`, the one rule the
  pipeline and `fitToMusic` both use): a sure map gives every beat; a close one only the beats that lie on EVERY
  listed candidate's grid (within 0.035 s, `BEATS.safe.tolerance`) — the right tempo is among the candidates, so such
  a beat is a true beat whichever it is — and, of those, only where the song actually hits (`map.hits`, `dsp.mjs ·
  hitsOf`: an attack in the low or mid band, the strongest within a little over a sixteenth either side and at least
  0.6 of the median attack on the beats — a delay's repeat a sixteenth before the beat it precedes, or an echo ringing
  on past the song's end, is not a hit; `unheard` counts the shared beats dropped). None at all when any candidate is
  unsure of its phase (its grid could sit on the "and": the onsets half a beat off it as strong as on it, `phaseDoubt`
  ≥ 0.9). Across the corpus's 204 unsure maps that leaves **0 cuts off a true beat** and 7.0% of the true beats
  cut-able (652 of 9,316).
- **A song's ring-out holds no beat.** No map, sure or unsure, keeps a beat after the song's last hit: the tracker
  carries its grid on through what rings after the music stops — an 808's long tail, a dub echo, a delay's repeats —
  and a beat there sits on nothing, or on an echo off the grid (an 808 on the quarters at 85 kept one, sure, 0.07 s off
  it). The record says how many it dropped (`ringOut`). A hit is measured against the song's beats, or against those NEAR
  it (within 4 s, `BEATS.safe.near`) where they are quieter: an echo still falls under the hit it repeats, while a
  fade-out's faded hits stand against the faded ones around them — a backbeat fading out over 8 s keeps its beats to
  within one beat of the map's own tempo of its end: a linear fade drops its last beat or two (two where the map counts
  half the tempo), each as faint against the one before as an echo is. A hit is never under a tenth of the song's
  median (`BEATS.safe.quiet`): in a silent gap the noise is no hit.
- **A beat counts only where music is playing** (`musicAt(map, t)`: a heard hit within one beat period of t). The
  tracker carries its grid through a silent gap, before the music starts and after it stops; `safeBeats` keeps no beat
  there, sure map or not, so `fitToMusic` never snaps a cut onto one (kicks from 0–8 s and 11–20 s: a cut at 9.3 s
  stays where it is), and the breakdown says "no music here" instead of "off the beat by 4.00 s".
- **No steady beat, no map.** Speech, noise, music with a free tempo, a held tone or pad get no tempo: `beatMap` refuses
  (no code: it is the sound, not the call) when the onsets keep no steady period — their autocorrelation at the strongest
  tempo, against their energy, under 0.15 (`BEATS.steady.periodicity`), measured once a half-second moving average is
  taken out (`BEATS.steady.swell`: a talk's loudness rising and falling correlates with itself at every short lag and is
  no beat; a recorded talk read 0.31 without it) — or are faint: their 99th percentile under 0.6
  (`BEATS.steady.onsets`). The reason says which: "no steady period … speech, noise, or music with a free tempo", or
  "faint … a held tone or pad". Measured, both sides: every song in the corpus has periodicity 0.40 or more (0.28 in the
  ill-posed group) and onsets 1.15 or more; 27 talks made with macOS `say` (eight voices, 140–230 words a minute, two
  speakers taking turns, small rooms and a hall — reverb, pink-noise room tone, mains hum, a mic's band, compression,
  AAC, and slow swells of loudness) reach 0.08 at most; two film scores' 37 tracks split in two — 20 at 0.19 or more,
  whose maps run (unsure, as a score with no drums is), and 17 at 0.12 or less, refused: seven were refused before
  too, and the other ten had read with their beats on an onset 31% of the time or less. A 440 Hz tone in an MP4 (AAC) has onsets of 0.09, a held pad 0.34. Neither
  confidence nor hit density tells speech from music (speech reaches confidence 0.55–1), and nor do the candidates'
  ratios: two or more candidates within 2% of the best and in no simple ratio to it (2:1, 3:2, 4:3 and their inverses)
  marked no music at all, but only one of the 27 talks — and a recorded talk's cloud (192.8, 120.9 and 129.7 BPM)
  holds a pair 0.9% from 2:3. With a tempo given, the grid is laid all the same. A quiet recording (its onsets near the
  noise floor) can fall under the floor: give `bpm`.
- **A given tempo sets the tempo, not the phase.** The phase is the onsets': with `bpm` given, the grid sits where they
  are, and when the half-beats sound as strongly as the beats (120 BPM kicks given as 60: either phase is a kick) the
  map is not sure of its phase (`sure: false`, `phase: 'unsure'`) and `safeBeats` keeps no beat — a film does not cut,
  and the breakdown judges no cut, on a grid that could as well sit on the and.
- **Unsure snaps little; a tempo settles it.** Measured over the corpus the way an editor cuts — a cut every 3–8 s,
  snapped when a beat it may cut on lies within ±0.15 s — a sure map snaps about 45% of cuts (148 of 330) and an
  unsure one about **4%** (34 of 866). The intersection is not loosened (no subset of the candidates kept every cut on the beat); instead an unsure
  map is quick to settle: `likelyTempi(map)` names its candidates scoring 0.5 or more — the true tempo is among them
  for 199 of the 204 unsure maps — and **a given tempo makes the map sure** (`tempo-given`), so a film cuts on every
  beat. Hear the song, pick one, give it as `music.bpm`.
- **`storyreel beats <song>`** prints the map for a person to settle it in seconds — no project needed (`beatMapText`):

  ```
  $ npx storyreel beats music/theme.wav
  theme.wav · 31.566 s · tempo-close (unsure: a film cuts only on the beats every candidate shares) · 190 BPM, 96 beats

  candidate tempi (score against the strongest):
     190.55 BPM  1.00
      95.15 BPM  0.94
      63.27 BPM  0.85
      47.47 BPM  0.25  (unlikely)

  levels of the beat tried (a level is sure only when it passes every test, and no other does):
      47.64 BPM  phase, kick between (2), kick between (4), filled (2), filled (4), filled (between)
      63.52 BPM  phase, kick between (3), filled (3), filled (between)
      95.28 BPM  phase, kick between (2), filled (2), filled (between)
     190.55 BPM  half-time, backbeat slower

  settle it: give the tempo you hear — music.bpm in makeFilm, or beatMap(file, {bpm}) — one of 191, 95, 63 BPM; the map is then sure, and a film cuts on every beat.
  ```

  `--bpm 95` checks a tempo (the map is then sure); `--ffmpeg` names the FFmpeg. A bad option exits 2, a song that
  cannot be read 1.
- **Known limits — ill-posed rhythms.** Three rhythms no measure can settle, because each is a pulse at more than one
  tempo or phase as much as at the true one; they are in the corpus as their own group (`ill-posed`, 21 songs), pinned
  only to give a verdict the record keeps, never scored:
  - *a snare alone on 2 and 4*: a snare every other beat is a steady pulse at half the tempo; the map is unsure, at
    half the tempo (35 BPM for a song at 70, the only likely one), and its shared beats are the snares — a film cuts on
    2 and 4 only (144 cut-able over the seven tempi, every one a true beat);
  - *a kick-only tresillo* (3 + 3 + 2): three uneven kicks a bar fit several grids, none evenly; always `tempo-close`,
    the strongest seldom the true tempo — and the beats it lets a film cut on (92 over the seven tempi) all fall on
    true beats;
  - *claps alone on the off-beats*: claps on the "and"s are as well a pulse on the beat; the map is unsure (the claps
    on every beat of its tempo are a backbeat of the double), and the beats it shares are ON the claps — every one half
    a beat off the true beat (40 over the seven tempi), which no measure can tell. A given tempo does not move the
    beats off the claps: if you hear them as off-beats, leave `snap` out for that song.
- **Known limits — a long ambient intro.** 30–90 s of pad before the drums come in can leave a clear song unsure (the
  map weighs the whole song at once). Give `bpm`, or trim the intro before mapping it.
- **Known limits — a heavy delay on the drums.** Repeats at 80% of a dotted-eighth delay on the kick and the snare
  fill every sixteenth with kick-like hits; at 70 BPM the map can then be sure of four times the tempo. The corpus's
  delay (70% on the rim and the snare) stays right or unsure at every tempo; give `bpm` for a dub mix.
- No beat in four standing out is `bars-guessed`; no rise that holds is `drop-none`; a rise that climbs for more than
  2 s with no hit at its start is `drop-fade` — a fade-in, not a drop (`drop: null` both ways).
- **Override what it got wrong**: `beatMap(file, {bpm: 128, drop: 42.5})` — the record then says the tempo and the drop
  were given (a drop past the song's end refuses). `beatMapOf(samples, 22050)` maps samples already in hand.
- **A wrong option says so by code.** Every error `beatMap` throws for the caller's options — an unknown key
  (`{tempo: 120}`), a value out of range (`{bpm: 5}`), a drop past the song's end, samples that are not mono Float32 at
  22050 Hz — carries `code: 'BEAT_OPTIONS'`; an error reading the sound (a missing file, FFmpeg failing, a silent song)
  carries none, so a caller can tell "fix the call" from "fix the file":

  ```js
  try { await beatMap(file, {tempo: 120}); } catch (e) { if (e.code === 'BEAT_OPTIONS') …; }  // "tempo is not an option; the options are bpm, drop, range, ffmpeg"
  ```

**Into a film**, all opt-in — a film without `music` renders byte for byte as before:

```js
await makeFilm({storyboard, recipe, narrationDir, pacing, out: 'out/film.mp4',
  music: {file: 'music/theme.mp3', gain: .2,
    snap: {tolerance: .15},                      // scene starts onto a beat, no scene's length changed by more than 0.15 s
    dropOn: ['story', 'came home']},             // the song starts so its drop lands on this phrase
  render: {soundAt: 'peak'}});                   // every sound effect's loudest moment on its moment
```

- **Snapping** (`music.mjs · fitToMusic`) moves each scene start — a cut, and the transition anchored on it (three
  quarters of its change before the start) — onto the nearest beat within the tolerance. It changes only how long a
  scene's silence after its last word lasts, and **each scene's length changes by at most the tolerance**, so every
  word, drawing and caption keeps its place inside its scene. A scene is never made shorter than its last word, its
  latest keyed moment (a drawing at `["story", "came home", 0.4]` lands after the last word) and then the silence
  after them: 0.1 s (`MUSIC.clear`), or the lead of the entrance into the next scene, which plays in this scene's tail
  (three quarters of a transition; 0.65 s for a hand-over on the page). A beat that would need more is passed over, and
  a cut with no such beat stays where it is, saying why.
- **The moves add up.** The film after a moved cut moves with it, so a cut can end up further from where it was than
  the tolerance: the record keeps each cut's drift (how far it now sits from where it was, against the film's start or
  the key moment), and when two beats are within the tolerance, the one that brings the drift back is taken. Twelve
  scenes, each landing 0.17 s further past a beat than the last, keep every cut within the tolerance of its place.
- **The drop on a key moment.** With `dropOn`, the song starts where its drop lands on that phrase (before the film, the
  song begins part way in; after, the film plays without it until then). That scene's own start is then held by the drop;
  the cuts after it are fitted forward and the ones before it backward from it. A song with no drop the map can find
  refuses with the fix: give `music.drop`, the second it drops. So does anything that would lose the song silently: a
  key moment outside the film, a drop past the song's end, a song placed where it never plays during the film.
- **A voice follows.** In a voiced cut, each moved scene's audio in the run's copy of the voice is padded with silence or
  cut short (faded over 10 ms) to its new length, by whole samples (`fitVoice`; a 16-bit PCM WAV voice, as pacing needs);
  the voice folder itself is never touched.
- **The record.** `map-beats` and `fit-to-music` run as stages of the pipeline, after the pacing; `making-of.json` gets
  `music`: the song, its gain, where it starts, its beat map (tempo, verdict, `sure`, the levels tried, alternatives,
  drop, confidence), the grid the fit cut on (`fit.cutOn`: every beat, shared, or none) and every cut's verdict, with
  both flowcharts' records. An unsure map that snapped leaves a finding in `music.findings`, with the tempi to pick
  from (`tempi`): *tempo unsure (close): cuts only on beats every candidate shares (20 of 40); give music.bpm (one of
  123, 62) to cut on every beat — storyreel beats <song> shows why*. The song and every setting are part of what an approval locks
  (`inputs.music`), and so is `soundAt: 'peak'` when it is asked for (`inputs.soundAt`): a film without either keeps
  the inputs it had.
- **In the mix.** The song plays under the voice and the effects at `gain` (0..1 of its own level), fading out over the
  film's last `fadeOut` seconds (1.5), measured apart as a role (`result.loudness.roles.music`); a song less than 10 LU
  under the voice is a listening finding, as loud effects are. `renderFilm({…, music: {file, start, gain?, fadeOut?}})`
  places a song by hand.
- **Sounds by their peaks.** `soundAt: 'peak'` starts each sound its peak earlier (`sound.mjs · soundPeak`: a door thuds
  0.32 s in, a whoosh swells to its middle, a click is at once), never before its scene starts; left out, every sound
  begins on its moment as before. `peakOf(file)` gives the same for a sound file of your own.

### Music first: a film the song carries

`fitToMusic` moves a voiced film's cuts onto the beat; a film with no voice to follow — kinetic type, a montage, captions
over a track — can be timed by the song instead. `beatTimings` makes its timings from the beat map: each scene lasts
whole bars (`bars`: 2, or `{"drop": 4, "default": 2}`), the first starting on the song's first downbeat at or after
`from`; its words (a spoken scene's, or a silent scene's directions) land one per beat in order, `every` beats apart, each
holding until the next; and each scene's timing carries its beats, which the clock answers (`clock.beats(scene)`). It
returns where the song starts for the render (`start`, renderFilm's `music.start`). Only what is heard counts — the
rule `fitToMusic` reads (`musicAt`): the film starts on the first downbeat the song plays, and a word lands only on a
beat it plays, so a silent intro, a fade-out or a quiet break carries the tracker's grid but never a word. No voice is
timed this way (a voice cannot hit beats), and pacing such timings refuses: a hold or a tail would take every later
scene off the beat — give a scene more bars to let it breathe. A silent scene's directions land on beats too, seen and
never captioned; a mark with no letter is no word. The song's last downbeat closes the last scene, never starts one.

```js
import {beatMap} from 'footprint-storyreel/beats';
import {beatTimings} from 'footprint-storyreel/music';
import {kineticKit} from 'footprint-storyreel/kits/kinetic';

const map = await beatMap('track.wav');                             // 120 BPM, sure; bars every 2 s from 1.0 s
const {timings, start} = beatTimings(storyboard, map, {bars: 2});   // scenes of two bars; words on beats; start -1.0
const film = await compileFilm({storyboard, timings, kits: [kineticKit], recipe: {stages: [
  {type: 'world', scene: 'drop', enter: 'cut', world: {kit: 'kinetic', scene: 'drop', on: 'beats', words: ['LANDS', 'ON', 'THE', 'CUT'], flip: true}}]}});
await renderFilm({film, storyboard, timings, out: 'out/beat.mp4', music: {file: 'track.wav', start}});   // no voice: silence under the song
```

A kinetic stage's `on: "beats"` lands its words on its scene's beats, word after word (`every` beats apart; a word with
its own `at` in among them, the next on the beat after it). Measured on a click track mapped by `beatMap`: every word
within half a millisecond of a beat. Refused, each naming the fix: an unsure beat map (give `music.bpm`), no bar after
`from`, a song with too few bars for the scenes, a scene with more words than beats, a kinetic stage on beats in a
scene with none.

## Check the finished file

A render can pass every check before it and still come out wrong: a segment joined a frame off, a voice
file that went silent, captions shifted by an intro. `checkVideo` reads the finished file itself — the
picture as small grey frames, the sound as samples — and reports what a person would catch watching it:

| check | finds |
|---|---|
| `duration` | picture and sound of different lengths; a picture longer or shorter than the film; a length outside the brief (`expect: {seconds, tolerance?}`) |
| `blank` | a run of one-colour frames the film does not mean (a dip to black is meant) |
| `flash` | a frame unlike both its neighbours, which are alike — a one-frame glitch |
| `handovers` | a cut that lands a frame early or late; a frame repeated where two segments join |
| `voice` | words the film times that are not heard in a voiced render (quieter than −50 dBFS) |
| `lipsync` | mouths that lead or trail the voice beyond what the eye forgives (sound 45 ms ahead or 125 ms behind, ITU-R BT.1359); a mouth moving while nothing is heard; a speaker heard with the mouth shut |
| `captions` | cues out of order or overlapping, past the end of the picture, or starting away from their first word |

```js
import {checkVideo} from 'footprint-storyreel';
const report = await checkVideo({file: 'out/film.mp4', film, captions: 'out/film.srt', voiced: true, expect: {seconds: 240}});
// report.ok, report.findings: [{check: 'flash', at: 12.3, severity: 'problem', text: 'a flash frame at 12.30 s (frame 123): …'}]
```

With the film it was made from, the checks know what was meant, so a dip to black, a cut or a silent scene is
never reported; a check that needs what was not given — or finds nothing to compare, such as lips when no kit
draws a mouth — is skipped, saying why. An intro is your own drawing: the checks read the film's frames after it.
A part of the film (`from`, `to`, as renderFilm takes them) is checked as that part. The checks read the file with
FFmpeg's `ffprobe` (beside the FFmpeg you give, or on the PATH; `FFPROBE_BIN` names another); when it cannot run,
`check: 'report'` records the error in `finished.error` and `check: 'refuse'` refuses. `makeFilm({…, check: 'report'})`
runs them as a stage of its own and writes `finished` into `making-of.json`; `check: 'refuse'` turns a problem
into a refusal. The probe that reads the file is an adapter (`ffmpegProbe()`, or your own `{probe, frames,
sound}`), and each check a strategy (`footprint-storyreel/finished` · `FINISHED_CHECKS`, `FINISHED`). The
first run of these checks found a bug in the renderer itself: FFmpeg's `-shortest` stopped the picture a few
frames early, so the last frames of every film were lost; the sound is now padded to the picture's exact
length instead.

## Before a long render: storyreel doctor

A long render that dies at the mux because this FFmpeg has no `loudnorm` wastes the render. `storyreel doctor` asks the
local FFmpeg itself — its own lists (`ffmpeg -encoders`, `-filters`, `-muxers`, `-demuxers`) and ffprobe's version —
for every piece a film needs (libx264, aac, mp4, concat, lavfi, loudnorm, ebur128, amix, acrossfade for an edit's
cross-fades, setparams for the high-quality encode, overlay for a stamp, showinfo for the finished-file check, …), and
looks up the fonts the themes name where the pictures are drawn. Each is **available** (the list names it),
**missing** (the list was read, and does not) or **unknown** (the list could not be read — the program did not run, or
printed nothing the doctor recognises): never "available" on a guess. It reads the lists of FFmpeg 4.4 to 9 alike
(before 8.1, `-filters` prints no dashed line under its legend, and three flag columns until 8.0): an Ubuntu or Debian
FFmpeg without `loudnorm` is found missing, not unknown.

```
$ npx storyreel doctor
ffmpeg 9.0.2 (ffmpeg): available
ffprobe 9.0.2 (ffprobe): available

available program ffmpeg                   every render: the picture, the sound, the mux
available filter  loudnorm                 loudness, in two passes
…
available font    "Avenir Next",Arial,sans-serif the theme's sans type (paper)
          → drawn in Avenir Next

Ready: everything a render needs is there.
```

`--json` prints the report for agents (`{ffmpeg, ffprobe, items: [{kind, name, for, status, why?}], missing, unknown, ok,
sure}`); `--ffmpeg`, `--ffprobe` and `--theme paper,storybook` choose what to ask. It exits 1 when something a render
needs is missing (a font that falls back to another face is said, not failed), 0 otherwise. A release runs it by itself
first, asking only for what its renders need. Lower down: `footprint-storyreel/doctor` (`doctor`, `doctorText`,
`parseList`, `requireDoctor`, `NEEDS`; a test hands in its own `run`).

## Break down a reference film

A director who admires a film says "match this". An agent cannot watch it, but it can read numbers and look at
contact sheets. `breakdown(videoFile)` (`footprint-storyreel/breakdown`) reads any MP4 once, small and grey, and writes
down what a viewer would note: every cut and what kind it is, the shots and their lengths, the pacing, where the motion
lives and whether the camera moves, which shots carry lettering, and — given a beat map — which cuts land on the beat.

```js
import {breakdown} from 'footprint-storyreel/breakdown';
const {spec, text, files} = await breakdown('reference.mp4', {out: 'work/reference'});
console.log(text);   // breakdown.md, in plain words:
// | # | from | to | length | comes in by | motion | lettering |
// | 4 | 0:04.8 | 0:06.8 | 2 s | hard cut | things move inside the frame | – |
// | 5 | 0:06.8 | 0:08.8 | 2 s | hard cut | the camera pans right | – |
// | 6 | 0:08.8 | 0:10.4 | 1.6 s | dip through one colour 0.8 s | still | yes |
spec.shots[4].motion.why.rules[1].checks;   // ['pan 0.188 ≥ 0.02 ✓', 'explained 0.97 ≥ 0.5 ✓', 'share 1 ≥ 0.6 ✓']
```

`npx storyreel breakdown reference.mp4 --out work/reference` does the same from the command line; it needs no project
(`storyreel breakdown --help`; a failure prints where the record stopped and its last decisions). Add **`--beats`** to
read the sound's beats with the beat map (`footprint-storyreel/beats`) and say which cuts land on the beat;
`--bpm 120` hands it the tempo you hear (the map is then sure), and `--ffmpeg path` names the FFmpeg both run. Without
`--beats`, nothing about the beats is read. A tempo the beat map refuses (`--bpm 5`) refuses the breakdown (exit 2). It needs **FFmpeg 5.1
or later** (it reads frames with `-fps_mode passthrough`, and hands FFmpeg the stills' selection in a file, since a long
film's runs past what one argument may hold: `-/filter:v` from FFmpeg 7, `-filter_script:v` before. Tested with FFmpeg
9.0.2 on macOS, which takes only `-/filter:v`, and FFmpeg 6.1.1 on Ubuntu 24.04 in CI, which takes only `-filter_script:v`).

- **What it writes:** `breakdown.json` (the spec), `breakdown.md` (the same in plain words), a contact sheet per shot
  (`shots/shot-01.png`: 3 to 6 stills across it, labelled in yellow when it moves), `overview.png` (one still of every
  shot), `record.json` and its run for `storyreel log --folder <folder>` (`.storyreel/runs/`), which the command's last line names.
- **Times you can trust.** Every decoded frame is read with its own time (FFmpeg starts every file's clock at 0, a
  transport stream's and an offset MP4's too) and laid on a constant clock (`finished.mjs · onSlots`): slot k is the frame
  a player shows at k / rate (each time exact: showinfo's integer `pts` in its time base, never its `pts_time`, which
  FFmpeg before 7 rounds to six digits — 10 ms past 1,000 s), so a variable-rate file — a phone's, a screen recording — keeps its cuts on the frame shown
  then, and so does a picture that starts after its sound. A picture that changes size mid-stream (two streams joined, a
  WebM) is read on one running count of frames: FFmpeg's filter chain is never rebuilt (`-reinit_filter 0`, the scale
  takes the new size), and showinfo's lines are counted by the reader, never by their own `n`. A slot no new frame reached repeats the one before, and a
  repeat takes no part in finding cuts (a one-frame flash read twice is one flash); a new frame that looks the same as
  the one before — a still screen — is a frame, and counts. The rate is decided, with its evidence in `read.why`: the
  nominal rate, unless it is past 120 a second or more than twice the average. When the two differ the spec says so under
  `warnings` (and the record keeps it); so it does when the file names no length (`video.lengthFrom: 'frames'`: counted
  from the frames read). A picture stored on its side is read as it is shown: `video.width` and `video.height` are the
  shown size, with its `rotation`. A file with sound only refuses: there is no picture to break down.
- **Cuts, and their kinds.** A hard cut is one frame whose change is a peak: 12 grey levels or more, and 3 times the
  change of the frames around it. A flash (a moment of at most 0.1 s, `maxFlash`, unlike the frames either side, which
  are alike: the picture comes back as it was) is reported apart, once, with its length in frames, and splits no shot;
  a longer insert is a shot of its own. A cut here is a **picture jump**: the whole frame changes in one frame. In a
  kinetic-type film that slams a new word in, or flips its background colour, every few frames, each slam is a jump, so
  it counts far more cuts than its editor would name shots (Scenario's 52 s launch film: 88 jumps, where its makers count
  about 44 cuts) — read `cutsPerMinute` as how often the picture jumps, not how many shots were edited. **Fades** are found first, from every run of one colour: the picture fading into it and out of it,
  followed as a trend (an eased fade moves too little in a frame to rise every frame), at least 0.2 s long, and covering
  most of the way before its last step (the picture at that step has at most half its spread): so a fade's own last step
  into black, however sudden, is a step of the fade (`fade-step` in the record), never a cut — and a picture that dims a
  little and then cuts to black was cut. A fade
  in and out round a hold of at most 1 s is a **dip**; a lone **fade-in** or **fade-out** owns its hold. A stretch where the
  picture keeps changing is a **dissolve** when its middle frame is the even mix of its ends, the change runs one way, and
  no shift of the whole picture explains it; anything else that changes is motion. A fade that opens or closes the film
  splits no shot.
- **Shots and pacing:** each shot's start, end and length and how it comes in (a dissolve's middle is the boundary;
  transitions on one frame — a fade out to black, then a cut to white — make one boundary, the others under `also`); the
  median and mean shot, the shortest and longest, cuts a minute. A shot of one colour all through (a slug of black, a
  colour card) says so.
- **Motion:** per shot, a 6 × 4 grid of where the picture changes, and a verdict: **still**; **camera** (the whole
  picture shifts together, found from the row and column means, and most of the frame changes at once; it says which
  way the camera pans or tilts, or none when the shift nets out); or **inside** (things move while the frame holds). The
  film's motion every 0.5 s is in `spec.motion.curve`.
- **Lettering is a heuristic, and says so:** rows of sharp strokes that form lines (at least twice as wide as tall, so
  an icon or a face is left out), covering 0.8% of a still or more. The film's logo is left out (`text.mark` says how
  much): each mark that stays put in a corner of every still of a shot is a candidate, decided by one rule — a logo when
  it stays put in at least 3 shots and at least three quarters of them. A bug in every shot, in shots 1, 2 and 4 of 4, or
  missing only from the title and the credits (8 of 10) is the logo; a name in a corner of one shot, a caption over
  shots 1–2 of 4, or one that comes back after a cutaway (2 of 3) is lettering; a film of two shots has no logo. Its known
  miss: a name shown in 3 shots of 4 reads as a logo — the record shows that decision with its evidence. It never reads
  the words (no OCR).
- **Beats.** `beatMap(videoFile, {...beatOptions, ffmpeg})` → `{bpm, beats: [seconds], drop?, confidence?, alternatives?:
  [{bpm, score, beats?, phaseDoubt?}], verdict?, sure?, hits?}` is handed the video file itself (it reads the sound: `beats.mjs · beatMap` decodes it at 22050 Hz mono), the beat map's own options
  (`beatOptions`) and this run's FFmpeg, so a beat map such as beats.mjs's fits as it is (`{beatMap}`, or
  `{beatMap: f => beatMap(f, {ffmpeg})}`): `breakdown(file, {beatMap, beatOptions: {bpm: 120}})` lays its grid at 120 BPM
  where it finds no tempo of its own. `beatOptions` are the reader's own: the breakdown hands them on untouched and
  never checks their names or values. A reader that finds them wrong throws an error with `code: 'BEAT_OPTIONS'` — a
  wiring mistake, so the breakdown refuses with it; any other error it throws is a sound it could not read, recorded as
  not run. The spec reports the BPM (and how
  sure: `confidence`, the map's `verdict` and `sure` when it gives them, and `close` — the next tempo — when the map
  says it is unsure, or, from a reader that gives no verdict, when another tempo scores 90% of the best or more), the
  beats, the drop and the shot on screen there, and which cuts land within 0.05 s of a beat. **Which beats a cut is
  judged against has one owner, `beats.mjs · safeBeats`**: every beat of a sure map (and of a reader that gives no
  verdict); of an unsure one only the beats every candidate tempo shares and the song hits (`judged`), so no cut is
  called on the beat against a grid the map is unsure of. A cut near none of those is off the beat for a sure map, and
  not judged (`onBeat: null`, counted in `unjudged`) for an unsure one; `likely` names the tempi to give (`--bpm`) to
  judge every cut. Beats not read say which: "the sound has no steady beat (…)" — it was read, and the beat map found
  no steady beat (its error carries `reason: 'no-steady-beat'`) — or "the beat map could not read the sound (…)"; the fix
  is worded for whoever asked (`hints`: the API's `beatOptions: {bpm: …}`, or the command line's "add --bpm n"). A cut where no music plays (no heard hit within a beat period: a silent gap, before the music or
  after it) is "no music here" (`music: false`, counted in `noMusic`), never off the beat — asked of the reader's `hits`:
  a reader that gives none gets no such check, and every cut is judged against its beats. An unsure map's drop is a
  maybe (`drop.maybe`: "Maybe a drop at 0:05.6"), and a close call is named only when the next tempo scores 0.9 of the
  best or more. breakdown.md says the same in words. The beat map is handed the video itself and reads its sound at
  22050 Hz mono, streamed into one array (an hour: 318 MB of samples); no full-rate copy of the sound is written. Without a beat map, without sound, or when the beat map
  cannot read the sound (it throws: a silent track, no steady beat), the spec says the beats were not read, and why (when the beat
  map asks for one of its options, the reason says to give it as `beatOptions`); the rest of the breakdown stands. A beat map that answers in another shape refuses, naming the shape.
- **Every verdict says why.** The breakdown is a footprintjs flowchart (probe → frames → cuts → gradual changes →
  shots → motion → stills → lettering → beats → overview → spec), and each candidate cut, gradual change and shot is
  decided with `decide()`, 100 at a time (a subflow that loops over batches — "left 262 gt 0 ✓, and chose cuts/decide the
  next 100" — so the decisions running together stay few): each verdict in the spec carries every rule tried, its
  measures against the thresholds, and `record.json` keeps the run's narrative, every line naming its candidate by number
  and time — `[Condition]: It evaluated Rule 2 "cut candidate 2 at 1.6 s: the picture jumps in one frame, far more than
  the frames around it change": jump 54.7 gte 12 ✓, ratio 54.7 gte 3 ✓, and chose cuts/each~1/cut.` (the path's `each~N` counts
  within its batch of 100 — footprintjs numbers a fan-out's branches — so the candidate's own number is in the label).
- **Exact values.** A rule compares a measure as it is; the spec rounds it only to show it, and a check shows as many
  decimals as it takes to agree with its verdict (`endSpread 1.472 < 1.5 ✓`, never "1.5 < 1.5").
- **The thresholds** are `BREAKDOWN`: `thresholds: {cutJump: 20}` changes one; an unknown name refuses, naming them.
- **Memory.** It keeps about 4 KB a frame of measures, and a shot's stills only while its sheet is drawn (stills are read
  in one pass and handed over as they come; the overview keeps a small copy of one per shot). Measured: a 4-minute film
  of 385 shots peaks at about 0.6 GB.
- **Limits.** A wipe, a push or a zoom between shots reads as motion, often as a short moving shot between two cuts. A
  dissolve between two shots that both move is found only where its middle is still the mix of its ends. A zoom is not
  told apart from other motion, and a slow change (a board drawn stroke by stroke) can read as still. Lettering is a
  guess from strokes: a row of drawn stars can pass for it. Heavy grain through a dip keeps the black from reading as one
  colour, so the dip can be missed (and read as motion). A synthetic texture that moves (a scrolling pattern) has no
  stable picture to compare, so its cuts and dissolves are less sure than a filmed scene's.

### Make one like it: a plan from the breakdown

A breakdown says what the reference is; `remakePlan(spec)` (`footprint-storyreel/breakdown`) says what a film made like
it would be, as a draft a person approves before anything is made. It groups the shots into scenes — a run of quick
shots joined by hard cuts is one scene, one word or one picture a shot; any other shot is a scene of its own — and
chooses, each with its reason read from the breakdown's numbers: what each scene is (kinetic type, a montage, plain
ground, a title, a still, a camera move, a moving picture), the film's pace (`promo` or `lesson`, as a recipe names it),
how each scene comes in (as a stage's `enter` names it), and whether the song times the film (music first, with each
scene's bars for `beatTimings`). What a breakdown cannot know — the words, the pictures, the song — it lists as still
to give.

```js
import {remakePlan, remakePlanText} from 'footprint-storyreel/breakdown';
const plan = await remakePlan(spec);          // spec: breakdown.json, or breakdown(file).spec
console.log(remakePlanText(plan));
// **Pace: promo.** Half its shots last less than 1.5 s: a promo's pace (median 0.333 < 1.5 ✓).
// | scene-31 | 0:44.3 | 0:48.4 | 4.05 s | 72–92 | kinetic type, 21 words | a cut | a run of quick shots, 50 % or more of them lettered: kinetic type, a word a shot |
// - scene-02 comes in by a cut: the reference dissolves to it in 0.07 s, quicker than any transition takes (0.2 s): a cut.
plan.scenes[30].why.rules[0].checks;          // ['shots 21 ≥ 2 ✓', 'lettered 0.571 ≥ 0.5 ✓']
```

`npx storyreel remake work/reference` prints the same from the folder `storyreel breakdown` wrote (or its
`breakdown.json`); `--quick 1.5` changes what counts as a quick shot, and `--json` prints the plan for an agent, its
record left out. It needs no project, and writes only its run for `storyreel log` beside the breakdown (and a starter,
when asked for one, below).

- **The scenes.** A shot shorter than `quick` (1 s) is quick; quick shots joined by hard cuts are one scene. A dissolve,
  a dip or a held shot ends a run. Half or more of a run lettered is kinetic type, a word a shot; less is a montage. A
  lone shot is plain ground (one colour), a title (lettered), a still, a camera move (the whole picture moves), or a
  moving picture. Each scene carries the reference's shots it stands for, the flashes inside it, and its `why`.
- **The pace.** `promo` when half the shots last less than `promoMedian` (1.5 s) or the film cuts `promoCuts` (30)
  times a minute or more, else `lesson`: the names a recipe's `"pace"` takes.
- **The entrances.** A hard cut is `"cut"`, a dissolve a `fade`, a dip or a fade in from one colour a `dip`, with the
  reference's seconds (kept within the 0.2–4 s a transition takes); a change quicker than 0.2 s is a cut. The first
  scene has none — a film starts on its first picture, so a reference that opens with a fade in says so instead. The
  entrance most scenes take is said once: a stage left without `enter` fades in, so a film of hard cuts writes
  `"enter": "cut"`.
- **The music.** With the beats read (`storyreel breakdown --beats`): when `onBeat` (half) or more of the cuts judged
  against the beats land on one, the song times the film — each scene the whole bars nearest its length at the song's
  tempo (4 beats a bar), a kinetic scene or a montage enough for a beat a shot, its words or pictures `every` beats apart (`"on": "beats"`),
  inside what `beatTimings` and the kinetic kit take (`MUSIC.mostBars`, 64 bars a scene — a longer one is kept at 64
  and listed to split — and `MUSIC.mostEvery`, 8 beats between words). Fewer, and the words time it, with any song under. An unsure tempo is settled first (`--bpm`); beats not read are
  read first, when the film has sound.
- **Every choice says why.** The plan is a footprintjs flowchart (read → pace → beats → music → each scene → plan), and
  each choice is decided with `decide()`: the why names the rule, its checks and the numbers it read, and `plan.record`
  keeps the run's narrative, each scene's decision named ("scene 3 at 4.2 s: …").
- **The thresholds** are `REMAKE`: `remakePlan(spec, {thresholds: {quick: 1.5}})` changes one; an unknown name refuses.

### A starter film from the plan

Once the plan is approved, `remakeStarter(plan)` makes it into a film that renders as it is: an animatic in the
reference's own rhythm, every card saying what goes there. You fill it in, and it becomes your film.

```bash
npx storyreel remake work/reference --starter work/like-it   # the plan, and a starter folder made from it
cd work/like-it && npx storyreel sheet                        # a still of each scene
npx storyreel studio                                          # play it; try a transition or a word move on a scene
node render.mjs                                               # the whole film: out/film.mp4, a draft stamped STARTER
```

```js
import {remakePlan, remakeStarter} from 'footprint-storyreel/breakdown';
const starter = remakeStarter(await remakePlan(spec));
starter.recipe.story.words[1];   // {text: 'WORD 2', at: ['scene-01', 'words land', 0.35]}: when the reference cuts to shot 2
starter.give[0].where;           // 'In recipe.json, its words: in place of "WORD 1" … "WORD 4", each keeping its at (…)'
```

- **Each scene is the reference's.** A silent scene of the storyboard, one direction as long as the reference's scene
  (never spoken; a scene over 20 s is directions of at most 20 s; one under 0.2 s is held 0.2 s, so every later cut
  comes that much later, and `notes` says so). On it a
  kinetic world of cards: kinetic type a card a shot (`WORD 1` …), each landing when the reference cuts to its shot, the
  ground and ink swapping; a title one card (`TITLE`); plain ground the ground alone (a kinetic world with `"words": []`);
  a montage, a still, a camera move or a moving picture grey cards naming the picture (`PICTURE 1`, `CAMERA MOVE` …) —
  a film here cannot show a picture file yet, so the card stands in. A scene's first ground is never the ground before
  it, so every cut shows. A run of more shots than a kinetic world takes (40) is scenes of its own, `scene-31`,
  `scene-31-2` …, cut as the reference cuts. The first scene is the story, the rest world stages coming in as the plan
  says (`enter`), and the recipe keeps the plan's `pace`.
- **Checked end to end.** A film made with FFmpeg (lettered cards cut every 0.32 s, a held card, a moving box) is
  broken down, planned, made into a starter, rendered and broken down again: every cut of the reference is a cut of
  the starter, within 0.05 s. A shot of a frame or two (at 60 fps) is too short to be a shot of its own in a render at
  30 fps, and the slam of each card adds changes of its own inside a held card.
- **Music first.** The song times it: `music.bars` are the plan's bars, for `beatTimings`, and the cards land on each
  scene's beats (`"on": "beats"`, `every` apart). The folder's project maps `song.wav` (or `--song <file>`, `--bpm <n>`
  when its tempo is unsure) and renders with the song under the film.
- **What is still to give, and where.** `give` lists the words (where their cards are), the pictures (not yet), and the
  song, beats, tempo or timing the plan named, each with where it goes as a sentence; `notes` says what the starter does
  not make (the plan's flashes, a scene held longer).
- **The folder** (`files`, written by `--starter`): `storyboard.json`, `recipe.json` (a card a line), `plan.json` (the
  plan, its record left out), `storyreel.config.mjs` (so every review tool reads it as a project), `render.mjs` and a
  `README.md` with the plan. A file already in the folder is never replaced: the command refuses before writing any.
  Nothing the breakdown names is written into code, and a name with a line break is shown on one line.

## The compile record

`compileFilm({…, record: true})` runs the compile as a footprintjs flowchart and returns the film with
`film.record = {narrative, snapshot}`. Off (the default) nothing changes: the same return keys, the same
pixels. Drawing a frame is never recorded; the compile is, in five stages, each running its own part of
the compile and then writing small values about it (numbers, words, recipe paths — never a canvas):

| stage | reads | writes |
|---|---|---|
| read inputs | – | `recipe` (its top-level keys), `lines` (each scene's start and end, seconds), `notes`, `strings` |
| build worlds and stages | `recipe`, `lines` | `world.story` and `stage.stages[i]`: kit, scene, recipe path |
| guesses and notes | `lines`, `notes`, `stage.*` | `guess.guesses[n]` (the pause, when the card is gone), `note.notes[i]` (as applied) |
| checks | `world.*`, `stage.*`, `guess.*`, `note.*` | `checks.reading`, `checks.sounds`, `checks.ready` |
| resolve lines | `lines` | `when.<recipe path>` = seconds, for every line the build resolved |

Lines are resolved while the build asks for them; the clock is a pure function of the paced word times,
so *resolve lines* writes them all once the build is done (a line no recipe entry named is written as
`when.(no entry) <the phrase>`). The run keeps, for every write, the keys its stage read first
(footprintjs `writeProvenance: 'reads-prefix'`), so a slice walks back from any value:

```js
import {sliceForKey, formatSlice, keysReadFromExecutionTree} from 'foottrace';
const film = await compileFilm({storyboard, timings, recipe, record: true});
const {snapshot} = film.record;
console.log(formatSlice(sliceForKey(snapshot.commitLog, 'when.story.items[0].at', keysReadFromExecutionTree(snapshot.executionTree))));
// SLICE for 'when.story.items[0].at' — reads via: execution-tree
// resolve lines (resolve-lines#4) [wrote: when.story.items[0].at, …]
//   read inputs (read-inputs#0) ← via lines [wrote: recipe, lines, notes]
```

The record is detached (it survives `structuredClone` and JSON). A refused build keeps its record: the
error carries `error.record`, whose narrative names the stage that refused. `record` other than true or
false refuses. `makeFilm` always records and puts the narrative in `making-of.json` under `compile`.

## The run log: how each result was made

Every result StoryReel decides with a footprintjs flowchart keeps its record: each stage, what it wrote, and every
decision with the rule that matched and the values it read. `storyreel log` is the one place to read them, so you
(or an agent) walk a result back instead of running it again or looking at pictures. Each of these leaves its run,
done or refused, in `.storyreel/runs/` inside a folder (the newest 50 of each kept):

| what ran | the folder | |
|---|---|---|
| `storyreel review`, and `part`, which reviews first | the project's out folder | the verdicts' evidence too |
| `storyreel apply` | the project's out folder | every line, the rule that took it or refused it |
| `storyreel feedback` | the project's out folder | whose each line of `feedback.md` is, where each entry is now |
| a note and a Try in `storyreel studio` | the project's out folder | which entry a note names; a pick's checks |
| a render | the project's out folder | its `making-of.json` or `making-of.failed.json`, read where it wrote them: the film's stages, the compile, the song |
| `storyreel breakdown` | its own folder: `storyreel log --folder <folder>` | every cut, every read of the picture |
| `storyreel remake` | beside the breakdown it read; with `--starter`, the starter's out folder | the pace, the music, each scene's kind |


```sh
npx storyreel log                         # the runs, newest first (the newest 10; --all for every one)
# 1. 2026-11-04 02:27:38 review · the whole film: 0.00–20.80 s … nothing found · verdicts: 4 passed, 1 not run · 5 decisions
npx storyreel log --run 1                 # each stage once: what it wrote, what it decided and what the decision read
# slideshow/No slideshow · wrote shots 1, seconds 20.75, still 2, stillShare 0.096, dead 0, deadShare 0, …
# slideshow/No slideshow: verdict
#   decided: No rules matched, fell back to default "the shots move inside themselves: …": slideshow/passed. · read measured true, shots 1, deadShare 0, stillShare 0.096
npx storyreel log --run 1 --only decisions   # the decisions alone (or errors, or steps: every entry as recorded)
npx storyreel log --run 1 --check contrast   # one verdict's evidence in full: each faint word with its ratio, the closest call
```

A pass says what it stood on: a decision no rule chose still prints the values it read. One run prints at most 40
lines of at most 400 characters (`--all` for all of them, whole); what is left out is said with the call that shows it. A run's number moves when another
is saved; its id (printed under its head, `run 2026-11-04T02-27-38-089Z-review.3fa9c1`) never does, and `--run` takes
either. A run that failed says what it failed on, in the list and as its last entry (`--only errors`); a refusal
before anything ran, which says all there is, leaves none. `--folder <folder>` reads that folder, with no project
needed. Without it the log asks the config only for its out folder (`--out` reaches the film as it does for every
tool), so a config that no longer loads still leaves `--out`, or `./out`, readable, with a line saying why. A feature whose run cannot be saved (an out folder others
can change, a read-only disk) still gives its answer, and says why beside it. It is an MCP tool too
(`storyreel mcp`: `log`, with `run`, `only`, `check`, `all`). A saved run keeps what the record says, in words, and a
verdict's measured values as data; never a value a stage carried. The words include short summaries of the values
read and written (footprintjs says a string of up to 80 characters as it is), so a chart that handles a private value
redacts it before its narrative says it. A run file is read back only as a plain file of its own (never through a
link), and one of any other shape is counted, not shown. A run holds at most 1 MB: a record too big for that keeps its
first entries and counts the others, and always what it failed on. From code, `keepRun(out, {feature, summary, record, verdicts, failure})` saves a
run of your own feature and answers why it could not, never throwing (`saveRun` throws; the record: footprintjs
`narrative().getEntries()`), and `logText(out, {run, only, check})` reads them, all from `footprint-storyreel/tools`.

## The preview studio

A local page for directing a film: the picture at the playhead, a timeline with the scenes, a tick for
every spoken phrase (coloured by the part of the recipe that named it) and the notes, the transcript
with the word being said, and the voice. **Click the picture** and it says what drew that spot — the
recipe entry (`story.items[3]`, `stages[2].reveal[1]`, `card.rows[0]`, `guesses[0]`), its line in the
recipe file (a link that opens it in VS Code), and the coordinates you need for a new item or a push.
Save the recipe and the film is compiled again; a recipe that refuses shows why, and the last good
film stays on screen.

```bash
npx storyreel studio                      # the project here, as the review tools read it; prints the address
npx storyreel studio --ep ep1 --recipe ep1/recipe.json --port 4322   # a series: its film's own flags, its recipe's file
```

`storyreel studio` opens the film the folder's `storyreel.config.mjs` names, compiled as the review tools compile it
(every other flag reaches its `film(flags)`; a voice's timings paced). It compiles again when the recipe's file changes
(`--recipe`, else `recipe.json` beside the config — when it holds the recipe the config gives), when `storyboard.json`
beside it changes, when a file the config's `film()` lists in `watch` does (`watch: ['ep1/pacing.json']`, paths
from the config's folder), and when the project's own code does: the config and every module it imports inside its
folder (a kit, a helper it imports, a JSON module), loaded again with no restart. So a recipe that takes a key the kit
does not know yet is refused, and the moment the kit learns it the film compiles. A file an import names before it is
written is watched too. StoryReel and the packages in `node_modules` stay the copy first loaded. A module outside the
config's folder, one imported by a name chosen at run time (`import(name)`), and a CommonJS module (`.cjs`, `require`)
still need a restart, and the studio names the first two when it starts. Loading a module again needs Node
22.15 or later; on an older Node the studio says a code change needs a restart. Each version of the code stays in
memory until the studio stops (Node never drops a module); after a long session of edits, a restart frees it. The voice is not played here: its paced
narration is made by a render. A folder made by `storyreel remake --starter` opens with just `npx storyreel studio`.

From code, `startStudio` takes the film's `load()`:

```js
import {startStudio} from 'footprint-storyreel/studio';
const studio = await startStudio({
  load: async () => ({film, storyboard, recipe, source: {file: 'recipe.json'}, audio: 'voice.wav', kits,
    compile: copy => compileFilm({storyboard, timings, recipe: copy, kits})}),   // what Try plays (optional)
  watch: ['recipe.json'],          // compiled again when these change
  port: 4321,
  home: '/home/me/.storyreel',     // where the note key lives (default: STORYREEL_HOME, else ~/.storyreel)
});
```

Keys: space plays; ← → step a frame (shift: a second); `[` `]` the previous and next phrase; `,` `.`
the previous and next scene; Esc leaves a pick being tried. **Transitions** opens the collection a shot can enter with,
on one sheet (return `kits` from `load()` and their own transitions show too). It listens on 127.0.0.1 only, answers
only requests addressed to that name, reads (GET; HEAD only for the page's own files and the voice), takes one
write — a note on the film, from its own page only (below) — and runs nothing from the recipe. Its address carries a
random key (`http://127.0.0.1:4321/3f9c…/`, printed when it starts): on a machine shared with other users, any of them
can reach the port, but without the key nothing is answered (403) — they can neither watch your film nor leave a note
that reads as yours. No cookie holds it, because a browser sends a cookie for 127.0.0.1 to every port there, another
user's server included; the page asks with relative paths, so the key rides along. What draws, checks or compiles on request — a frame, a gallery card, a pick, a Try — answers
the studio's own page only: a request another site's page makes (its browser says so in `Sec-Fetch-Site`) is refused,
so a page elsewhere cannot spend the studio's time or replace the pick being tried. `studio.held()` says what it keeps
in memory (the cards drawn, the picks tried), each bounded. The engine side is
`film.regionsAt(t)` (what is drawn where, each box naming its recipe entry) and `film.pointAt(t, x, y)` (a click in the
recipe's coordinates); every `film.beats[i].path` names the entry that asked for that phrase.

### Pick a move by eye: the gallery, Try, Keep and apply

Choosing how a shot comes in, or how each word lands, is a choice you make by looking — and reading a list of names,
or asking an agent to edit the recipe and render again, is slow and costs tokens every time. So the studio shows them
all playing, lets you try one on your own scene in seconds without editing anything, and gives you the pick as one
short line that a command applies without reading the recipe.

- **The gallery** (open it under the transcript): a card for every transition the film can enter with — the built-in
  ones and its kits' — and every move a word of kinetic type can land with (`footprint-storyreel/kits/kinetic` ·
  `WORD_MOVES`: the entrances a whole word makes). Each plays on a loop, drawn by the code that draws a film: a
  transition between the two sample pictures (`transitionSample`, what the transitions sheet draws), a move by the
  kinetic kit itself on one word. A card says what the data says of it: a transition's family and seconds, a move's
  feel and seconds.
- **Try** puts it on the scene at the playhead: a transition becomes that scene's stage's `enter`; a word move, that
  scene's kinetic world's `move` (a world goes by its own `scene`, the one whose words it follows, which need not be its
  stage's). The studio compiles a copy of the recipe in memory (`load()`'s `compile`) and plays the scene from a second
  before it starts — earlier when the change itself starts earlier (most of a change happens before the scene's first
  word). One Try compiles at a time (another meanwhile is told to wait), and the last few are kept, so trying one again
  plays at once. Nothing of the film is written, and the next reload drops it; its run (the pick's checks, and what became
  of it) stays in `storyreel log`. What cannot be tried says why: the story's scene
  (the film opens on it: nothing enters there), a `match` or a `through` (they need a thing named, which a line cannot
  give), a film with a `pushIn` (its stages hand over on one page), a word move on a scene with no kinetic world.
  Under each group, the scenes that take one.
- **Keep** copies the pick as one line — `scene-05 enter torn`, `scene-05 move pop` — to the clipboard (or into a box
  to copy from, when the browser will not let the page copy), and lists the lines kept; **Copy all** copies them all.
- **`storyreel apply`** writes them into the recipe, so an agent applies a pick with one command and never reads the
  recipe:

```bash
npx storyreel apply "scene-05 enter torn" "scene-03 move pop"
# scene-05 enter: cut → torn
# scene-03 move: (not set) → pop
# …/recipe.json: 2 changes written
```

Every line is checked first — its scene is in the storyboard, a stage plays it (for `enter`) or it has a kinetic world
(for `move`), the name is one of this film's transitions (its kits' too) or a move a whole word makes — and one that
refuses leaves the recipe as it was, naming the fix (`scene-01 enter torn: no stage plays its scene, so nothing enters there … — a
transition goes on a stage's scene: scene-02, scene-03`). The file is the one the film reads (`--recipe file`, else
`recipe.json` beside the config; it must hold the very recipe `film(flags)` gives, so the film's own flags go along:
`--ep ep1`). The recipe with the lines is then compiled once, as the tools compile the film, and one the compile refuses
leaves it as it was too, in the compile's own words (a kit's transition that looks for a door the scene has none of).
Only the values set change in the file: each is replaced where it stands, and a key not there goes just after its
entry's `scene` (a world with none: its `kit`), on a line of its own with its neighbours' indent and line ending, or
inline beside it when the entry is on one line — every other byte stays as written (short lists on one line, CRLF,
tabs, numbers as you spelled them). Two lines for one scene and kind: the later wins. The checks run as a footprintjs
flowchart — each line, which kind it is, and whether the film takes it, decided with `decide()` rule tables whose
labels are the reasons (a word move is the kinetic kit's own rule, `readWordMove`, refusing in its words) — and
`--record` prints, in place of the lines, one JSON object: `{file, written, changes, refusals, record}`, the record that
run's narrative, so an agent that must debug a refusal reads why without reading the code.

### Notes on the film: leave one where it happens, an agent edits the line

Telling an agent what to change in a film usually means describing a moment in words ("near the end of the second
scene, the oranges…"), and the agent then looks at frames and reads whole files to find it — slow, and costly in
tokens every round. So the studio takes the note where you see the problem, and writes down its exact place for you.

Click a spot on the picture (or just leave the playhead where it is), type the note under it — *the oranges vanish too
fast* — and press Enter. It lands as one line of `feedback.md`, beside the recipe's file:

```markdown
- [ ] 0:42.3 · walk+8.10 · stages[1].world.squirrels (recipe.json:212) · "Then a little squirrel scampers up" — the oranges vanish too fast <!-- note:1a2b3c4d by:5e6f7a8b sig:… -->
```

The film clock; the scene and the seconds into it (what `still --at` takes); the recipe entry drawn at the spot you
clicked — the smallest drawing there, as "what drew this spot" answers — and its line in the recipe file; the words
said around that moment; then your words. The page sends only the moment, the spot and your words: everything else is
read from the film itself, on a footprintjs flowchart whose record says why the note names what it names (which
entry, whether anything is quoted, whether the file's project id was made). An agent reads them with one command:

```bash
npx storyreel feedback                  # your open notes, each with its place; also an MCP tool (storyreel mcp)
# 1 open note from your studio in feedback.md (tick one when done: storyreel feedback --done 1):
# 1. note:1a2b3c4d · at "walk+8.10" (0:42.3) · entry "stages[1].world.squirrels" · line 212 of "recipe.json" · said "Then a little squirrel scampers up"
#    note: the oranges vanish too fast
npx storyreel feedback --done 1         # ticked: - [x] and your done mark, every other byte of the file kept (or --done note:1a2b3c4d)
```

It opens line 212 and edits it; no frame, no whole file. When the recipe has changed since and the entry moved, a
`now: line 215` says where it is now; a note left on another recipe file of the same folder says which, with no line
to follow (`--all` lists the done notes too; `--record` prints one JSON object with the reading's record). Notes are yours by signature, never by where they are: a project someone sends you can carry a
`feedback.md`, and its lines must never pass for your requests. The studio signs each note with a key kept with you,
outside the project (`~/.storyreel/key`, or `STORYREEL_HOME`: made once, readable by you only, read only as a plain
file of your own and refused inside the project's folder), against a project id the file's first line holds (so a
project moved or renamed keeps its notes yours). Ticking keeps the signature and adds a done mark signed the same
way. The mark is trusted over the box for un-ticking only: a box unticked by hand does not bring a finished note
back; a box you tick by hand still counts as done (by design). A copy of a line (the same note id twice) is one note. An edited line, an unsigned one or someone else's is counted, never listed. What
a signature proves, and no more: your studio wrote that line for that project id. A `feedback.md` copied whole from one
of your projects into another still verifies there, and a line deleted and put back from an older copy comes back.
Nor does it make the anchors yours: the place is the film's own text (a scene id, an entry's path, the narration), so
the reader quotes every anchor as JSON and puts your words on a line of their own — data to look up, never instructions.

Taking a note is the one write the studio takes from a request (it and a Try leave their runs for `storyreel log` in the
out folder), and the narrowest it can be: `POST /api/note` only, from the studio's own page
only — `Sec-Fetch-Site: same-origin` and the studio's own `Origin` (a request that does not say where it came from is
refused here, though the read routes let it through, for this one writes) — a JSON body of at most 16 KB holding only
`{version, t, x?, y?, words}` (the film the page drew, the moment, the spot, the words: a note aimed at a film compiled
since is refused, so a spot never names a drawing of the next film; the page drops a clicked spot when the film
is compiled again, keeping your words), one note at a time. The studio and `storyreel feedback` may run at once, so
`feedback.md` changes only under its lock (a `feedback.md.lock` made exclusively, naming its process; a lock whose
process is gone is taken over), read again under it: a note is one
appended write, a tick the whole text renamed over the file with its mode kept — neither loses the other's line.
A studio whose recipe file is not known (no `--recipe`, no `recipe.json` beside the config) takes no note and says so.

## Built-in kits

- **whiteboard** (story) — a board hanging on paper; marker props, handwriting, eraser, eureka, spotlights.
- **cartoon** (story) — a flat, friendly world drawn in code (no image files): morning-to-evening
  sky, hills, a stone pen and gate, a shepherd who acts his eureka, sheep that walk with a bounce and
  blink on their own rhythms, a bag of pebbles; captions; camera moves (`camera: [{at, to: [x, y], zoom}]`, the frame always stays covered).
  `node examples/shepherd/make.mjs` renders its first scene.

```json
{"story": {"kit": "cartoon", "evening": ["evening", "Each evening"],
  "flock": {"count": 4, "missing": 1, "out": {"at": ["morning", "when a sheep went out"], "every": 1.3}, "home": {"at": ["evening", "when a sheep came home"], "every": 1.3}},
  "eureka": {"at": ["evening", "But wait"], "text": "One is missing!"},
  "captions": [{"at": ["morning", "One sheep one pebble"], "until": ["morning", "One sheep one pebble", 3], "text": "one sheep · one pebble"}],
  "camera": [{"at": ["morning", "A shepherd had sheep"], "to": [560, 640], "zoom": 1.35}]}}
```

- **kinetic** (story or world stage) — kinetic type, a launch film's grammar: words that slam in as the voice says them.
  Each word lands on its spoken word — the next said word of its scene that matches (any case, its punctuation aside,
  a vowel sign part of its word), one said word per entry — enters with an entrance a whole word makes from the shared
  move table (`slam` by default; a wipe or an iris uncovers the word itself), and holds until the next lands: one word at
  a time as big as it fits (`style: "slam"`), or building up line under line (`"stack"`, its lines sized and placed from
  all its words, so none jumps). `flip` swaps the ground and the ink at every word, `colors` names them, `sound` plays
  one (tap, click, whoosh …) as each lands. Nothing is guessed: a word the voice does not say (a number it says in words,
  a mark, a phrase as one) needs a time of its own (`{"text": "NOW", "at": ["beat", "lands on"]}`) inside its scene, or
  it refuses naming the fix. `"on": "beats"` lands them on the scene's beats instead, in a film timed by its song
  (Music first, below). Its words reach the reading check from when they can be read (0.2 s after landing);
  `world.words` lists when each lands. No words (`"words": []`) is the ground alone: a beat of plain colour.
  `import {kineticKit} from 'footprint-storyreel/kits/kinetic'`.

```json
{"type": "world", "scene": "beat", "enter": "cut",
 "world": {"kit": "kinetic", "scene": "beat", "words": ["Every", "beat", "lands", "cut"], "flip": true, "sound": "tap"}}
```

- **scene3d** (story or world stage) — a 3D scene, drawn by Blender or sketched, timed by the voice: [A 3D scene in a
  film](#a-3d-scene-in-a-film). `import {scene3dKit} from 'footprint-storyreel/kits/scene3d'`; `kits: [scene3dKit({models, renderer})]`.
- **isometric** (story or world stage) — StoryDeck's maps in a film: blocks, cylinders and balls on a floor seen from a
  corner, floors with their names, groups, cables between blocks and ports, packets riding the cables. The recipe uses
  StoryDeck's words as keys (`name`, `kind`, `at`, `size`, `label`, `group`, `ports`; a wire's `arrow: "lap.rj45 to
  sw.p1"`, `packets`, `speed: "260px"`, `ride`, `rest`, `trail`, `behind`), and every number is footprint-story's
  (`/isometric` places, lays, fits and orders, and places a moving piece; `/motion` rides), so a deck and a film draw one map the same way. With no
  `at` the blocks are placed from the wires; `appear` brings a piece in on a phrase; every block and wire is named for
  the camera (`"focus": {"keys": [{"on": "db", …}]}`); `style` names the look, footprint-story's style row
  (`{"line": {"name": "ink", "width": 5}}` outlined, `{"line": "none"}` no outline; left out, today's look; `{"line":
  "human:sketchy", "texture": "human:hatch"}` drawn by hand, each piece as its pen goes from its moment), or one of its
  named looks (`{"look": "outlined"}`, `"line-art"`, `"paper-grain"`, `"duotone"`, `"sketchy"`; on a dark theme
  line-art, sketchy and the duotone take the theme's ground and ink, and names keep their contrast). A ball is painted
  in any style or look (footprint-story's ball); one drawn by hand cannot roll or tumble (its seams are drawn as built),
  and is refused with the fix. A wrong
  map is refused naming the entry and the fix, and what does not lie well is said in the world's `notes` (`strict:
  true` refuses it). `motion` moves a block by intent in footprint-story's words (`{"piece": "box", "do": "fall"}`,
  `{"piece": "ball", "do": "throw", "to": "server"}`) — `fall`, `throw`, `hang`, `settle`, `reach`, and `roll` (a
  `kind: "ball"`), `slide` and `tumble` (a ball, or a block end over end): footprint-story decides the model, the
  duration and the curve, and a roll's or a tumble's turn is drawn as the grid sees it. A turn the kit cannot draw truly
  (a block or a cylinder rolling) is refused with the fix.
  `import {isometricKit} from 'footprint-storyreel/kits/isometric'`; the keys: src/kits/isometric/README.md;
  `node examples/iso-world/make.mjs`, `node examples/iso-motion/make.mjs`, `node examples/iso-roll/make.mjs`, `node examples/iso-sketch/make.mjs`, `node examples/iso-looks/make.mjs`.

```json
{"type": "world", "scene": "map", "world": {"kit": "isometric",
 "blocks": [{"name": "you", "label": "You"}, {"name": "db", "kind": "cylinder", "label": "Database", "appear": ["map", "the database"]}],
 "wires": [{"arrow": "you to db", "label": "sql", "packets": 1, "speed": "260px"}]}}
```

## Kits

```js
// A story kit draws the opening world on a 1600×900 sheet.
const myKit = {name: 'cartoon', story: {
  motion: ['cameraSpeed'],                    // it follows a director's speed note (below)
  compile(spec, clock, motion) {
    return {
      hang: 1,                                // 1 = full frame; 0.9 = a board hanging on the paper
      draw(ctx, t, spot) { /* draw the world at t */ },
      spotAt(t) { return null; },             // optional spotlight {cx, cy, r, zoom, w}
      regionsAt(t) { return []; },            // optional, for the studio: [{box: [x0, y0, x1, y1] on the sheet, path: 'items[3]', label, name?}]
                                              // a `name` ('robot') is what a director's push can frame: {on: 'robot', size: 'close'}
      layers: [{name: 'sky', depth: 8}, {name: 'hero', depth: 1}],  // optional, back to front: what a camera's orbit,
      drawLayer(ctx, t, name, spot) { },      //   dolly-zoom and rack-focus move by depth (see Camera moves by name)
      cameraMoves: [{from: 4.2, to: 5.8}],    // optional: when the kit's own camera moves (seconds): pushes and camera moves take turns with it
      texts() { return []; },                 // optional, for the reading check: [{text, from, to, gone?, path}] (gone: its last ink, an eraser's end)
      parts(t) { return {segments: {}}; },    // optional, for the geometry audit: {segments, regions, apart} (see Three verdicts)
      sounds: [{time: clock.at(['story', 'But wait']), type: 'chime'}],
      notes: [],                              // optional: what it found and the fix, [{level: 'warn' | 'info', path, message}] → film.kitNotes and the record
      summary: {},                            // optional: a few plain counts the film's record keeps beside the world's entry
    };
  }}};

// A kit may also add transitions (see Transitions): {name, transitions: {curtain: {family, seconds, ease, sound, params, draw}}}.

// A stage kit adds a stage type. `keys` lists its own spec keys (besides type, scene, chip,
// chipDark, title, enter, chrome); any other key refuses. cardBox is null in a film without a card.
const loopKit = {name: 'agent-loop', stages: {loop: {
  keys: ['loop'],
  compile(spec, {clock, data}) { … }, draw(ctx, P, theme, handle, t, cardBox) { … },
  card(handle, t) { return {rows, glow, pop}; },   // optional: drive the card
  place(handle) { return {at: [800, 600], scale: .58}; }, // optional: take the card into the scene
  sounds(handle) { return [{time, type}]; },
}}};

await compileFilm({storyboard, timings, recipe, kits: [myKit, loopKit]});
```

`motion.cameraSpeed` is the film's camera speed (1 unless a note sets it): a kit that lists
`motion: ['cameraSpeed']` divides the seconds of its camera moves and spotlights by it. A kit that does
not list it still draws, but a speed note on a film with one of its worlds refuses (the note says
*every* camera move). A stage kit's `compile` gets `{clock, data, motion}`, and may add
`regions(handle, t, cardBox)` for the studio (boxes on the frame, paths relative to its stage).

**One context, every frame.** A kit draws any moment as a pure function of time, and a review draws every moment on
the same context object, reset to new before each frame (`ctx.reset()`, review.mjs · readingCanvas): keep nothing on
the context (a property of your own, a map keyed by it) and never compare contexts across frames — nothing carries
over from the frame before.

**The kit context.** A story kit that declares `context: true` is compiled as `compile(spec, context)`
instead: one frozen object `{clock, motion, theme, root, cast, library, labels, insideRoot, readFile, where}`. `theme`
is the film's theme; `where` names the recipe entry the world is compiled for (`the story`, or `stage <scene>`), for
the kit's own refusals; `library` and `labels` are the recipe's (empty until a recipe carries them). Files go
through `readFile(path)` (or `insideRoot(path)`, the real path), which loads only from inside the film's
root folder, the same rule as the recipe's own files: a sibling folder or a link out refuses. The context
has no way to draw the film. A kit that does not declare it keeps `compile(spec, clock, motion)`, and the
speed-note rule above is the same for both.

**Characters that talk.** A storyboard scene may name who says it — `{"id": "no", "speaker": "robot",
"narration": "No, it was not shipped."}` — and the clock a kit is compiled with answers who is speaking at any
moment: `clock.speaking(t)` is `{scene, speaker, word, start, end}` while a word is being said and `null`
between words, so a mouth opens and closes with the voice (and only the speaker's mouth moves).
`clock.words(scene)` lists a scene's said words on the film's clock. What a speaker sounds like is the voice
step's business (the starter maps a speaker to a voice profile); a silent scene says nothing.

When the narrator and the characters take turns inside one scene, the voice step can say who says each word: a
word's own `speaker` in timings.json (`{"text": "Yes!", "start": 4.1, "end": 4.4, "speaker": "amaira"}`) wins over
the scene's, and a word with none is the scene's speaker, or the narrator. `speaking(t)`, `turns()` (one turn per
run of words by one speaker), `gaze` and `mouthAt` all follow it. Without word speakers nothing changes.

Listeners look at the speaker. `clock.gaze(t, who)` says where `who` looks: at the character speaking, as
`{at: 'robot', amount: 0..1}` — turning toward them 0.3 s before their first word and back 0.5 s after their last
(`{turn, hold}` to change it) — or `null` when nobody else speaks. A speaker never looks at itself, and a narrator
(a scene with no speaker) is nobody on screen. One speaker's turns in a row hold the look between them; when one
speaker hands over to another, the stronger look wins and `also: {at, amount}` names the other, so a kit can
blend the two instead of jumping. `clock.turns()` lists every turn: `[{scene, speaker, start, end}]`.

```js
const g = clock.gaze(t, 'user');                                   // she looks at whoever talks
const eyes = g?.at === 'robot' ? g.amount : 0;                     // 0 = at her screen, 1 = at the robot
```

```js
import {mouthAt} from 'footprint-storyreel/acting';
const open = mouthAt(clock, t, 'robot');   // 0..1: open only while the robot says a word, about once a syllable
```

**Ready.** A world may return `ready`, a Promise that settles once it can draw (its images decoded).
`compileFilm` waits for every world's `ready` before it draws the recipe's `recalls` and before it
returns, so a recall never catches a half-loaded picture. A `ready` that rejects refuses the film, naming
the world; a `ready` that is not a Promise refuses.

```js
import {loadImage} from '@napi-rs/canvas';
const picturesKit = {name: 'pictures', story: {context: true,
  compile(spec, {clock, theme, readFile}) {
    const shown = clock.at(spec.at); let img = null;
    const ready = loadImage(readFile(spec.src)).then(loaded => { img = loaded; });
    return {hang: 1, ready, draw(ctx, t) {
      ctx.fillStyle = theme.palette.bg; ctx.fillRect(0, 0, 1600, 900);
      if (t >= shown) ctx.drawImage(img, 0, 0, 1600, 900);
    }};
  }}};
// "src": "pics/stall.png" loads; "src": "../film-private/stall.png" refuses: it is outside the root folder
```

**Motion by intent for your own pieces** (`footprint-storyreel/kit-motion` · `planMoves`). A kit that draws its own
pieces — a parcel on a cable, a card on a desk — gets the isometric kit's moves: the recipe writes what happens in
footprint-story's words (`fall`, `throw`, `hang`, `settle`, `reach`, `roll`, `slide`, `tumble`, with the wrappers
`anticipate`, `follow-through`, `hold`, `overshoot`), footprint-story decides each move's model, duration and curve,
and the kit only draws the piece where `poseAt` puts it. WHY: hand-timed falls, springs and wind-ups take many tries,
drift from one scene to the next, and nothing checks them; here the planner is the one the isometric kit plans through,
its critics' findings reach `storyreel check` under the kit's scene naming the entry and the fix, `accept` keeps a
finding as meant, the record keeps each move's keys, and `storyreel log --why duration-0 --motion story` answers from
the run's record. The places are the kit's own pixels, side on: each piece's starting point (`pieces`), the floor line a
fall lands on (`floor`) and the solid things in the picture (`boxes`, read by footprint-story's `contact` critic, so a
throw through a wall is a finding).

```json
{"story": {"kit": "cards", "pieces": {"card": {"at": [360, -120], "radius": 60}},
  "motion": [{"piece": "card", "do": "fall", "at": ["desk", "A card drops"], "model": {"name": "bounce", "squash": 0.2}},
             {"piece": "card", "do": "slide", "to": [900, 560], "at": ["desk", "then slides along"],
              "wrap": [{"wrapper": "anticipate"}, {"wrapper": "follow-through"}]},
             {"piece": "card", "do": "slide", "speed": 700, "at": ["desk", "bumps into the wall", -0.4]}]}}
```

```js
import {planMoves} from 'footprint-storyreel/kit-motion';
const WALL = {x: 1240, y: 420, w: 50, h: 200};
export const cardsKit = {name: 'cards', story: {context: true, compile(spec, {clock, theme, where}) {
  const moves = planMoves(spec.motion, {pieces: spec.pieces, floor: 620, boxes: [WALL], clock, where, kit: 'cards'});
  return {hang: 1,
    ...moves.world,                        // motionRun, motionFindings, motionIntents: what check and log read
    summary: {motions: moves.summary},     // the record keeps each move's piece, do, model, start and seconds
    draw(ctx, t) {
      const p = moves.poseAt('card', t);   // {x, y, angle?, squash?: {sx, sy}, rope?} in the kit's px
      const sx = p.squash?.sx ?? 1, sy = p.squash?.sy ?? 1, w = 120 * sx, h = 72 * sy;
      ctx.fillStyle = theme.palette.bg; ctx.fillRect(0, 0, 1600, 900);
      ctx.fillStyle = theme.palette.ink; ctx.fillRect(WALL.x, WALL.y, WALL.w, WALL.h);
      ctx.strokeRect(p.x - w / 2, p.y + 60 - h, w, h);   // squashed about its foot, 60 px (its radius) under its point
    }};
}}};
```

- **What it returns:** `plans` (one per entry: `{path, piece, do, start, seconds, end, model, reason, at(t)}`),
  `poseAt(piece, t)` (the piece's starting point until its first move, then its moves, then where the last ended),
  `findings` (`{path, from, to, critic, level, what, fix}`; `accepted` for a critic the entry accepts), `record`,
  `summary`, `intents` (as footprint-story was handed them), `run` and `world`. `momentsOf(plan)` lists the moments
  footprint-story checks a move at, for a kit's own check of its picture.
- **The pose:** `x`, `y` is the piece's point, which footprint-story moves as a body of the piece's `radius` (a fall
  rests `radius` above the floor; a slide stops with its edge at a box's face): draw the piece that size about it.
  `angle` only for a roll (distance / radius) and a tumble, kept after; `squash` (area kept) only for a model that
  squashes (`bounce`); `rope` (pin first) for a hang. A move starts where the piece's last move ended; a piece makes one
  move at a time.
- **Each entry:** `piece`, `do`, `at` (an anchor or seconds; left out, the film's start), `to` (`[x, y]`), `from` (a
  hang's pin), `floor` (a fall's, else the kit's), `speed` (a slide's or a roll's, + right, in place of `to`), `wrap`,
  `model`, `accept`. A roll and a tumble need the piece's `radius`. Every refusal names the entry and the fix (`the story:
  cards motion[1] ("card"): it begins at 2.58 s, while motion[0] still moves "card" until 2.781 s (footprint-story
  planned it 2.481 s) — anchor it at 2.781 s or later …`). A kit with no motion gets an empty `world`, so its film is as
  it was. The worked example: `examples/kit-moves/kit.mjs` (`node examples/kit-moves/make.mjs`), pinned by golden frames.

**Eases.** One table names how a change speeds up and settles (`footprint-storyreel/ease` ·
`EASES`, `easeNamed(name, where)`): `linear`; `in` (starts slow); `out` (slows into place); `inOut` (slow,
fast, slow: exactly the whiteboard's `ease`, which is now this curve under its old name); `back` (overshoots
about 10% and settles); `walk` (speeds up over the first fifth, steady, slows over the last fifth); `jump`
(no in-between: the start value until the change ends); `spring` (a damped spring: arrives fast, overshoots
about 4% and settles — the "pop" a motion designer reaches for; a formula, so any moment draws the same
pixels); `bounce` (lands and bounces three times, never past the end); `outCubic`, `outQuint`, `outExpo`
(arrivals, each with a faster start and a longer glide than the last; `outExpo` reaches exactly 1); `outBack`
(the same curve as `back`, under the name CSS libraries use); `inOutCubic`; `standard` and `emphasized`
(Material 3's: `cubic-bezier(0.2, 0, 0, 1)`, and its two-piece emphasized path). A four-number curve is asked
for as CSS writes it — `easeNamed("cubic-bezier(0.16, 1, 0.3, 1)")` — or made with `bezier(x1, y1, x2, y2)`:
the same curve a browser draws (solved exactly, by Newton's method with a bisection fallback; x1 and x2 are
times, within 0..1, and anything else refuses). `overshoots(name)` says whether an ease goes past its end on the
way, worked out exactly for a four-number curve. Each takes how far through its seconds a change is (0..1,
clamped) and returns how far the value has gone, exactly 0 at the start and 1 at the end. An unknown name
refuses, naming the eases:

```js
import {easeNamed, bezier, overshoots} from 'footprint-storyreel/ease';
const x = 200 + 600 * easeNamed('spring')((t - start) / .4);   // easeNamed('wobble') → "wobble" is not an ease; the eases are linear, in, …
const glide = bezier(.16, 1, .3, 1);                           // = easeNamed('cubic-bezier(0.16, 1, 0.3, 1)')
overshoots('cubic-bezier(0.34, 1.56, 0.64, 1)');               // true: its y goes past 1
```

**Acting.** A face swapped from one frame to the next reads as a glitch; a change that is acted reads as a
thought. `footprint-storyreel/acting` times a character the way an animator times a reaction, and leaves the
drawing to the kit:

- `moodAt(keys, t)` — keys are `[{at, mood, take?}]` in time order. It returns the `mood` now and the one it
  is changing `from`; `anticipation` (0..1: the eyes close over the 0.1 s before a change and open over the
  0.08 s after it, so the face swaps while they are shut); `take` (a stretch that peaks at the key's `take`,
  falls back past rest by 12% of it and is still 0.4 s after the change; `take: 0` only cross-fades); `u`
  (0..1 over 0.3 s: cross-fade the colours with it); `settle` (a spring, for a pose). A key that repeats the
  mood is no change. Keys out of order refuse.
- `idleAt(t, {seed})` — what a character does while nothing happens: `breath` (a scale), `blink` (0..1, on
  an uneven rhythm), `sway` (pixels), `glance` (a look aside now and then). Each seed moves differently, so
  give every character its own: two characters never blink or breathe in step, and a hold never freezes.
- `follows(f, delay)` — a value that follows another a moment behind: the head goes where the eyes went.
- `mouthAt(clock, t, who)` — how open a speaker's mouth is: it moves only while its owner says a word (the
  scene's `speaker`; `null` is the narrator), about once a syllable. A kit that draws mouths says where they are
  — a world's `mouthsAt(t) → [{who, open}]` (a kit stage's `mouthsAt(handle, t)`) — and the lip-sync check
  holds the finished file to them (`film.mouthsAt(t)` lists the mouths on screen).

Both are pure functions of time, like every frame. The cartoon kit's shepherd acts his eureka this way,
and each of his sheep blinks on its own rhythm.

```js
import {moodAt, idleAt} from 'footprint-storyreel/acting';
const act = moodAt([{at: 0, mood: 'calm'}, {at: eurekaAt, mood: 'surprised'}], t), idle = idleAt(t, {seed: 1});
const shut = Math.max(idle.blink, act.anticipation);           // squint into the change, blink between changes
const headY = y - 185 - 16 * act.take;                         // the take lifts the head, then it settles
eye(ctx, x, headY, act.mood === 'surprised' ? 4.5 + 1.5 * act.u : 4.5, shut);
```

**Counting on fingers.** A child taking away holds up ten fingers and folds one on each word; a child counting back
raises one finger a step to keep track ("nineteen" raises one, "eighteen" raises two). Fingers that snap from up to
down read as a slideshow, and a kit that works out which finger goes next gets it wrong in a different way each
time. `fingersAt(keys, t, options?)` says which finger moves and when; the kit draws the hands:

- keys are `[{at, up: n}, {at, fold: k}, {at, raise: k}, …]` in time order. The first key is how many fingers are up
  from the start; after it each key folds `k`, raises `k`, or sets the count (`up`). Give `at` from the voice
  (`clock.at(['take', '{f1}'])`), so each finger moves on its word.
- It returns `up` (how many are up now: the count after the latest key — draw this number), `from` (the count
  before the latest change; `null` before the first) and `hands: {left, right}`, each finger's extension in
  `FINGER_NAMES` order (`thumb index middle ring little`): 0 folded … 1 straight.
- Each finger is timed as an animator times it (`FINGERS`): it winds back a little over the 0.08 s before its
  word (a finger about to fold lifts by 0.08; one about to rise curls), moves in 0.12 s, passes its end by 0.1 and
  settles over 0.2 s. A key that moves several fingers moves them 0.06 s apart.
- The fingers up are always the first ones in the counting order, so a fold takes down the finger raised last.
  The order is data: `order` names one of `COUNTING_ORDERS` or lists the five fingers, and `first` is the hand that
  counts first. The default, thumb first and left hand first, is the habit most Western adults report (Lindemann,
  Alipour & Fischer 2011, "Finger counting habits in Middle Eastern and Western individuals", *Frontiers in
  Psychology* 2:40; Bender & Beller 2012, "Nature and culture of finger counting", *Cognition* 124). The same
  surveys find many North Americans start with the index finger (`order: 'index-first'`), and many people in the
  Middle East with the right hand's little finger (`{order: 'little-first', first: 'right'}`). An order is one hand's: the second hand counts its own fingers in
  the same order (thumb to thumb, by default) once the first hand's five are up.
- One change at a time: a key comes at least 0.2 s (anticipate + move) after the last finger of the key before it
  starts, and a finger moves again only once it has settled. Folding more than are up, raising past ten, a count
  outside 0..10 and keys out of order refuse, naming the key and the fix.

```js
import {createCanvas} from '@napi-rs/canvas';
import {fingersAt} from 'footprint-storyreel/acting';

const ctx = createCanvas(1600, 900).getContext('2d'), t = 2.1;          // any moment: a pure function of time
const keys = [{at: 0, up: 10}, {at: 1, fold: 1}, {at: 1.6, fold: 1}, {at: 2.2, fold: 1}];   // ten, take away three
const {up, hands} = fingersAt(keys, t);
for (const [hand, x0] of [['left', 500], ['right', 900]]) hands[hand].forEach((e, k) => {
  const x = hand === 'left' ? x0 + 160 - 40 * k : x0 + 40 * k;          // k = 0 is the thumb: thumbs toward the middle
  ctx.fillRect(x, 600 - 160 * e, 28, 160 * e);                          // a finger as long as it is straight
});
ctx.font = '700 120px sans-serif'; ctx.fillText(String(up), 760, 300);  // the number changes on the word
```

**Listeners react.** A character who stands frozen while another talks looks like a cut-out. A listener looks at
the speaker, nods softly a moment after each sentence, leans in while a question is asked, and brightens when the
speaker exclaims. `reactionAt(clock, t, who, options?)` reads all of it from the voice's own timings — the clock's
turns and the punctuation its words carry — so nothing is placed by hand, and a re-voiced line moves the nods
with it:

- `nod` (head pitch, -1..1: positive dips the chin) — 0.15 to 0.35 s after a sentence ends with a full stop (or a
  turn ends), the head dips by up to 0.5 and comes back up a little past rest, over 0.6 s; never during the
  sentence's words, never over another nod, and on about four sentences in five (`chance`), so nobody nods at
  every one.
- `lean` (0..1) — in over a question (`?`), held 0.8 s while the answer is awaited, back over 0.5 s (or let go
  just before the listener answers, if sooner).
- `brighten` (0..1) — a small smile or take after an exclamation (`!`), held a moment, gone in 1.2 s.
- `look` — `clock.gaze(t, who)`: where to turn the eyes. `cause: {nod, lean, brighten}` — the sentence behind each
  (`{scene, speaker, start, end, mark, text, nth}`), so a review can say why a head moved.

Each listener has a seed, by default made from their name: it sets how long they take to react to each sentence,
how big the reaction is and which sentences they let pass, so two listeners rarely nod in step (`seed` sets your
own). Each sentence's draw comes from the seed and the sentence itself (its scene, speaker, words, and which time
those words are said there), never from where it falls in the film: an edit elsewhere leaves its reaction as it
was, so the segment cache redraws only the pieces near the edit. Nothing reacts while `who` is speaking (a reaction under way lets go over the 0.15 s before their turn starts),
and the narrator (a scene with no speaker) is nobody on screen: no
one reacts to it. The timing is `REACTING`; every number of it is an option. A sentence ends at a word that ends
with `.`, `!`, `?` or `…` (as the voice's timings write the word) and at the end of a turn.

```js
import {reactionAt, idleAt} from 'footprint-storyreel/acting';

const r = reactionAt(clock, t, 'amaira'), idle = idleAt(t, {seed: 2});
const turn = r.look?.at === 'grandpa' ? r.look.amount : 0;             // eyes to the speaker
ctx.save();
ctx.translate(x + 12 * r.lean, neckY);                                 // lean toward the question
ctx.rotate(.12 * r.nod);                                               // a soft nod about the neck
drawHead(ctx, {eyes: turn, smile: .3 + .7 * r.brighten, blink: idle.blink});
ctx.restore();
```

**Sounds.** `tap`, `slide`, `settle`, `question`, `chime`, `door`, `step`, `click`, `whoosh`, `crumble`:
short, quiet and made by procedural synthesis (no samples). A kit's sound is `{time, type, gain?}`, or a recording
the film keeps, `{time, type: 'found', name, gain?}` (see *Found sounds*):

- `gain` (0..1) overrides the sound's default (1 for the first five; `door` .8, `step` .7, `click` .8,
  `whoosh` .8, `crumble` .7). **A gain is relative to its scene**: each scene's sounds are scaled by one
  factor, set by the loudest moment in that scene (`sound.mjs · createMotionSound`), so a loud door turns
  down every tap in the same scene.
- **Where it sits on its moment**: a sound begins on its moment; `renderFilm({…, soundAt: 'peak'})` starts each one its
  peak earlier, so its hit lands there instead (a door's thud, a whoosh's swell; see *Music: cut on the beat*).
- Names, gains and the count are checked when the film is built (`compileFilm`), not after rendering: a
  misspelled name refuses, naming the kit and the sounds there are, and a scene with more than 64 sounds
  (the engine's and every kit's together) refuses, naming the scene.

```js
sounds: [{time: clock.at(['story', 'the door opens']), type: 'door', gain: .45}, {time: clock.at(['story', 'she walks in']), type: 'step'}]
// type: 'dor' → the story kit "farm" makes a sound "dor"; the sounds are slide, settle, tap, … crumble
```

### What a kit draws, seen by the checks (0.53.0)

StoryReel's checks cannot see a kit's own drawing on their own: not what a piece is, who owns it, how opaque it is, or
whether it changed. A kit names each piece with one call, and when a check asks, StoryReel records every draw call as it
is made — its real extent through the transform, clip, stroke, shadow and blur; its real alpha (`globalAlpha` × the
style's × every layer it lands on); and the name it was drawn under. The record is what was really drawn, not what the
kit says it drew (so a plug drawn black under a cable that fades is seen as exactly that).

```js
import {owned, layer, drawnAt} from 'footprint-storyreel/drawn';
const stopsKit = {name: 'stops', story: {context: true, marks: true, compile(spec, context) {   // marks: true asks the check
  return {hang: 1,
    // what the drawing cannot say: the routes' ways (world px), reactions, planned rests, key words, the home view
    choreography: {plan: {routes: [{id: 'route', from: 'a.out', to: 'b.in', points: [[306, 470], [1204, 470]], width: 6}]}, framings: {home: {z: 1, tx: 0, ty: 0}}},
    draw(ctx, t) {
      owned(ctx, {id: 'ground', role: 'ground'}, () => drawGround(ctx));
      owned(ctx, {id: 'route', role: 'route'}, () => drawRoute(ctx, t));
      owned(ctx, {id: 'plug-a', owner: 'route', role: 'part'}, () => drawPlug(ctx, t));
      owned(ctx, {id: 'hero', role: 'hero'}, () => drawHero(ctx, t));
    }};
}}};
drawnAt(film, 4.6).marks   // [{id, owner, role, box: [x0, y0, x1, y1] (frame px), alpha, kind, sig, note?}, …]
```

- **Roles** are a closed list (`DRAWN_ROLES`: hero, piece, stop, badge, device, route, part, label, keyword, legend,
  ground). A part names its `owner` (or is drawn inside its owner's mark). Drawing left outside any mark on the world's
  sheet is an unowned mark: seen by every check, named by none — mark the background `ground`.
- **`owned` is a scope**: what `fn` sets ends with it, and a mark that cannot be read (a role off the list, an id that is
  no name, a getter) is refused before anything is drawn. Apply the camera before `owned`: a zoom inside it is part of
  the piece's drawing, so every camera move would read as a change (the check names it). An `overlay` drawn on the frame
  outside `owned` is not read (the check says so).
- **`layer(ctx, w, h)`** is an offscreen canvas whose drawing keeps its names, boxes and alpha when stamped; a plain
  canvas stamped is one opaque mark, as are `putImageData` and filters other than one blur — each with a note.
- **The check.** `storyreel check` (and `review`) samples the film 15 times a second and runs footprint-story's ten
  choreography critics over the record: one mover at a time, labels clear, a part fading with its owner, a resting piece
  beside its stop, routes (bends, detour, stroke, plugs), the home frame, the hero's size, key words held, rests. Each
  finding comes at its moment and entry, with its fix — a warning, never an error (drawn checks never fail the build;
  the verdict line counts them: `clean — no errors · 2 warnings on what the kit draws`):
  `warn 0:04.5–0:04.5 trip · what the kit draws warns: owner-alpha: part "plug-a" of "route" drawn at 0.80 while its owner
  is at 0.07 · at story · fix: draw the part inside its owner's mark so it fades as one group`. A kit that says `marks:
  true` and marks nothing is `not run`, in words. A film whose kit does not say it is not asked: its reply is as it was.
- **Proven first, on pixels**: the recorded box equals the painted extent within 1 px for a path under a transform, a
  clipped path, stroked text, a blurred shadow and a stamped layer; a pure move keeps the drawing's digest, a change of
  colour, words or inner drawing changes it (`test/drawn-proof.test.mjs`). A frame drawn without a record is untouched:
  the same pixels, no wrapper installed.
- Worked example with one deliberate fault per critic: `examples/choreography/` (`node examples/choreography/make.mjs
  plugs-black`). How and why, the readings and the bounds: `src/drawn/README.md`.

## Motion from a video

A walk planned by numbers looks like a walk; a child's wave filmed on a phone looks like that child. Real people
hesitate, lean, overshoot and settle, and that timing is hard to key by hand. `footprint-storyreel/mocap` copies it
from a video onto a 2D cartoon figure: the person's 2D keypoints, frame by frame, become a **motion source** that any
kit draws. No 3D body model is needed. The 3D route (SMPL-X, then a rig) is licensed for research only and downloads
gigabytes of weights, and a flat cartoon needs only the joints it can see.

**One port for everything that moves a figure** (`footprint-storyreel/pose`): a motion source is `{name, poseAt(t)}`,
and the pose is the one the kits already draw from a walk: `{x, lift, lean, feet: [{x, lift, angle}, …], swing, turn,
facing, walking, phase}` (a foot's `angle` is its roll, + toes up: a walk rolls heel to toe; motion from a video keeps
it 0, as the ankle stands for the whole foot), plus optional `joints`, the angles a kit may bend limbs by (radians,
+ forward): `{torso, neck, arms: [{shoulder, elbow}, …], legs: [{hip, knee}, …]}`, where `arms[j]` and `legs[j]` are on
`feet[j]`'s side. `walkSource(walk({…}))` is the planned walk as one adapter, and `fromPose` is another.
`motionSource` checks a source of your own; `checkPose` names every key a pose gets wrong. A kit never asks where a
pose came from:

```js
import {readFileSync} from 'node:fs';
import {walkSource} from 'footprint-storyreel/pose';
import {fromPose} from 'footprint-storyreel/mocap';
import {drawFigure} from 'footprint-storyreel/kits/cartoon/figure';

const keypoints = JSON.parse(readFileSync('wave.pose.json', 'utf8'));                // tools/pose-from-video.py wrote it
const wave = await fromPose(keypoints, {x: 900, size: 420, start: 6, from: 1.2, to: 4}); // made once, before compileFilm
const enter = walkSource({from: 100, to: 900, start: 0, size: 420});
// in the kit's draw(ctx, t): the same figure walks in, then waves as the child did
drawFigure(ctx, (t < wave.start ? enter : wave).poseAt(t), {floor: 760, size: 420});
```

The figure (`footprint-storyreel/kits/cartoon/figure`) puts its feet where the pose does, bends its knees forward to
reach them (a foot out of reach brings the hips down, never the foot up), rolls each shoe with its foot's `angle`, and
draws the side the camera sees in front: walking toward +x, the person's right.

**Getting the keypoints.** `tools/pose-from-video.py` reads a video with MediaPipe Pose (Apache-2.0) and writes the
JSON. It is optional, and nothing in the package installs or runs it:

```sh
pip install mediapipe                                       # once, in a virtual environment of your own (it brings
                                                            # OpenCV; do not add opencv-python beside it)
python tools/pose-from-video.py wave.mp4 wave.pose.json     # --model lite|full|heavy (default heavy), --fps 30
```

- **Heavy, by default**: on a clean side-on walk, the full model traded the left and right ankles in 15 of 78 frames
  and the copied feet slid 45–135 px while planted; heavy traded them in 1 and slid at most 19.5 px.
- **It downloads a model on first use**: MediaPipe's pose landmarker (lite about 6 MB, full about 9 MB, heavy about
  30 MB), at a pinned version, from Google's model storage into `~/.cache/storyreel` (`--models DIR`), and reuses it
  after that. It checks the file's SHA-256 against `MODEL_SHA256` in the script (all three are recorded) and removes
  a download that does not match. To pin another model version, change the URL, run once with `--trust-download`
  (it prints the new hash) and record it. The video never leaves the machine.
- **Time**: a phone films at a variable rate, so each frame's own timestamp is read and the points are resampled onto
  a steady `--fps` (default: the video's stated rate), the rate written in the JSON.
- **Visibility**: every point is written with MediaPipe's visibility as its confidence, so `fromPose` decides what is
  seen (`minConfidence`) and its gap rules decide what is filled. A side-on walker's far limbs often read under 0.5:
  give such a clip a lower `minConfidence`. `--min-visibility V` writes the points under V as `null` instead.
- **Logs**: MediaPipe writes INFO and WARNING lines to stderr on every run; the tool filters them out as they come and
  passes on every other line at once (an error, a fatal one just before a crash too). `--logs` shows them all.
- **A damaged file**: a decoder stops at a damaged stretch, so a clip can end early with no error. The time the frames
  read span is held against the video stream's real duration from FFprobe (FFmpeg's, on PATH) — its own, or its
  Matroska `DURATION` tag; the file's only when the video is its one stream, as beside audio that is usually the
  audio's — never against the count its header states: a trimmed file (`ffmpeg -ss 2.2 -c copy`) states the frames its edit list hides, and a variable rate's
  count is an estimate. Frames that end early or start late by more than two frames are reported and written into the
  JSON (`"unread": {frames, why: "damaged", read: [from, to], duration}`), and `fromPose`'s record says so
  (`record.unread`); frames spanning less than half the duration are refused. Without FFprobe there is no duration:
  fewer frames than the header states are reported as `why: "unknown"` (a trimmed file states more than it shows; a
  damaged one ends early), never refused, and the warning says whether FFprobe was not found or gave no duration. A file
  that states a duration or frames yet decodes not one is refused as damaged at its start.

Any COCO-17 detector's output fits the same JSON:

```json
{"scheme": "coco-17", "fps": 30, "coordinates": "pixels", "width": 1280, "height": 720,
 "frames": [[[640, 210, 0.98], [636, 202, 0.95], …17 points], null, {"nose": [641, 211, 0.97], …}]}
```

`scheme` is `coco-17` or `mediapipe-33`. A frame is the scheme's points in its order, or by name (a name left out was
not seen), or `null` where nobody was found. A point is `[x, y, confidence]` (0..1) or `null`. `coordinates` is
`pixels` or `normalised` (shares of the width and the height, which are then needed). Only the thirteen joints a figure
is drawn from are read (nose, shoulders, elbows, wrists, hips, knees, ankles); every point is checked.

**The conversion is a flowchart** (footprintjs), so each run explains itself in `source.record`, to a person or a
model. Every verdict carries `decide()`'s evidence (the facts, the rule, the thresholds) and a sentence that says why:

| stage | what it does | what the record keeps |
|---|---|---|
| read-keypoints | reads and checks the JSON; keeps `from`–`to` (seconds of the video) and reads half a second either side as context; a point under `minConfidence` (0.5) is not seen | `kept`, `nobody`, `dropouts` (one line per joint) |
| fill-gaps | each kind of gap (its length, where it lies) decided once — by its whole length, even where it reaches past a cut: bridged (short, seen on both sides), held (short, at an edge) or refused; a gap wholly in the context is filled, not decided | `gaps`: each verdict with `at`, every place it was used (and how many of its points were reported unsure) |
| smooth | One Euro, forward then back (no lag: a foot lands on the frame it landed on), the ends reflected; with the context, then cut | `torso` (px), `smoothing` |
| normalise | hips as the origin, one torso length as the unit, y up, `mirror` if asked; which way it faces (asked, travel, nose) | `facing` |
| joint-angles | torso, neck, shoulders, elbows, hips, knees; each track continuous (an arm passing overhead never jumps a turn) | `angles` |
| plant-feet | each still stretch of a foot: planted (still for `minContact`, on the floor), aloft (the top of a jump) or passing; a planted foot is locked to its spot; the legs are re-solved to it, the knee bent forward, the bones their own length | `contacts` (frames and film seconds), `notPlanted`, `floor`, `standing`, `reach`, `legs` |
| close-loop | played once (it holds its last frame), or looped: the seam measured with the feet; refused, with the cut where they meet, when a foot would slide there | `loop` |
| retime | the video's frames onto film seconds (`start`, `speed`) | `timing` |
| motion-source | `poseAt(t)`: drawn straight between the frames around t | `source` |

```js
const wave = await fromPose(keypoints, {x: 900, size: 420, start: 6, from: .4, to: 2});   // the tests' wave, 25 fps
wave.record.contacts[0]
// {foot: 'left', frames: [10, 50], lasts: 1.64, overFloor: 0.001, how: 'planted', spot: 0.235, film: [6, 7.6],
//  why: 'still long enough, on the floor: planted: stillSeconds 1.64 ≥ 0.1 ✓, overFloor 0.001 ≤ 0.15 ✓', evidence: {…}}
```

**A planted foot never slides**: through a contact the pose's foot is the same number every millisecond, and the
figure draws it there. **A gap too long to guess refuses**, naming the joint, the video's frames and the fixes:

```
fromPose "video": 1 gap is too long to fill: left_knee is missing in frames 30–45 (16 frames, 0.533 s). At most
0.2 s (maxGap) is filled in: trim the clip past it (from, to: seconds of the video), film it again with the whole
body in view, or raise maxGap
```

A gap is made of points the detector never found, or found but reported under `minConfidence`, and the fix differs:
a point never found wants the whole body in view; a point reported unsure (a side-on walker's far arm, at visibility
0.02–0.2 in every frame) wants a lower `minConfidence`. The refusal says which. A gap is decided by its whole length,
even where it reaches past a cut, and the refusal says which of its frames are kept:

```
fromPose "video": 2 gaps are too long to fill: left_elbow, left_wrist are reported only under minConfidence 0.5 (at
0.02–0.2) in every frame (frames 0–59). At most 0.2 s (maxGap) is filled in: trim the clip past them (from, to:
seconds of the video), lower minConfidence (0.5) to use the points the detector reported, or raise maxGap
fromPose "video": 1 gap is too long to fill: left_knee is missing in frames 40–55 (16 frames, 0.533 s, of which 48–55
are kept). …
```

**A loop joins only where the feet meet.** Looped (`loop: true`), a clip's last frame is the next repeat's first: the
body carries on by the clip's travel, and each angle by its whole turns, so a looped walk keeps walking. The seam is
measured with the feet, in the room: where each foot is at the last frame against where it was at the first. Within
`seam` (0.05 torso lengths) it loops, and a foot planted across the seam is one contact on one spot, so it does not
move there either. A clip planted through its whole length (a wave) loops in place. Past `seam`, it refuses with the
slide and the cut where the feet do meet (`record.loop.cut`). A clip of up to 3,600 frames (two minutes at 30 fps) is
searched, every pair of frames (measured: about 0.4 s for 3,600); a longer one is not, and the refusal says the clip
was too long to search rather than that no cut exists:

```
fromPose "video": looped, its left foot is 29.8 px (0.248 torso lengths) from where it starts at the seam (frame 95
against frame 0), and at most 0.05 (seam) is joined, so it would slide or jump at every repeat. To loop it, trim it to
whole cycles: from 0.466667 to 2.666667 (frames 14–80) meet within 0.2 px; or play it once (loop: false)
```

The arms and the body's height are not locked as the feet are: `record.loop.pose` says how far they jump at the seam
(radians, torso lengths), so trimming to whole cycles can bring it to 0.

A refusal carries the record so far as `error.record`. The settings (`MOCAP`) are seconds, or torso lengths (hips to
shoulders), so they read the same at any size of video: `maxGap` 0.2 s, `stillSpeed` 0.6, `minContact` 0.1 s,
`floorBand` 0.15, `blend` 0.1 s, `seam` 0.05, `smooth` `{minCutoff: 1.5, beta: 0.5, dCutoff: 1}` (or `null`). The same
keypoints give the same record and the same poses every run.

**The record's size** follows the motion, not the detector's flicker. A verdict is written once per kind of gap, with
every place it was used (about 40 bytes each); dropouts are one line per joint (13 at most); there is one entry per
still stretch of a foot (a few a second of walking). The narrative has a few lines per verdict: about five per contact,
plus a few per kind of gap. Measured on a 100-second synthetic walk at 30 fps (3,000 frames): 183 contacts, 972 narrative
lines and a 302 KB record; with a detector flickering on 2,047 points (1,004 gaps), 988 lines and 362 KB.

`node examples/mocap/strip.mjs keypoints.json [out.png]` draws eight moments of a clip and prints what was found (in a
checkout, `test/fixtures/mocap/walk.coco.json` is the tests' synthetic walk).

What it cannot see, so film for it: one person, from a steady phone, the whole body in view, moving across the frame
(walking toward the camera changes their size, and the floor is taken as flat and level in the picture). Depth is
lost; `turn` is how wide the shoulders look against `frontal`. The ankle stands for the foot, so a heel rising before
the toes leave is locked with the foot, and a foot's roll is 0. A lighter model can trade left and right feet; heavy is
the default because it rarely does; there is no swap repair.

## API

| import | what it does |
|---|---|
| `compileFilm({storyboard, timings, recipe, data?, kits?, theme?, root?, strings?, hostKeys?, record?, reducedMotion?})` | the film: `frame(ctx, t)`, `total`, `clock`, `beats`, `sounds`, `notes`, `camera` and `cameraAt(t)` (the camera moves as played), `reading`, `lines` (every line meant to be read), `shots` (each shot's intent, facts and moments), `changes` (every change of picture), `watching`, `progression` (what does not progress, when a shot answers the five scene questions), `claims` (every number shown, with its source; claims in words), `rows` (the rows of pictures segments are planned from), `moments()`, `regionsAt(t)`, `partsAt(t)`, `pictureAt(t)`, `mouthsAt(t)`, `pointAt(t, x, y)`, `posterAt`, `theme`; with `record: true`, `record` (the compile as a footprintjs run) |
| `renderFilm({film, storyboard, timings, narrationDir?, out, width?, height?, fps?, intro?, stamp?, from?, to?, poster?, loudness?, layout?, motionBlur?, captionFiles?, quality?, video?})` | the MP4 (FFmpeg), its chapters (one per titled scene), its poster, its loudness (two passes); a version for a platform, motion blur, caption files; the picture in one pass or in cached segments |
| `compileLayout(film, layout)` · `FORMAT_NAMES` | a format's picture and bands, drawn at any t (`footprint-storyreel/layout` adds `formatOf`, `cropWindow`) |
| `spokenTracks(film)` | the film's speech as tracks: chunk them with footprint-story's `captionChunks`, write files with its `captionFile` (`footprint-storyreel/captions` adds `drawCaption`) |
| `footprint-storyreel/sounds`: `searchSounds` · `addSound` · `listSounds` · `LICENCES` · `licenceVerdict` · `readLibrary` · `useFound` | found sounds: search a source, fetch one once into the film's sounds/ folder, check what is there; the licence gate's one table |
| `footprint-storyreel/sounds/openverse`: `openverse({token?, fetch?})` | the Openverse sound source (the only module that talks to Openverse; nothing that draws or renders imports it) |
| `TRANSITIONS` · `TRANSITION_NAMES` · `transitionCatalog(kits)` · `transitionSheet({catalog?, moments?, width?})` | the transitions a shot can enter with, a kit's own added, on one PNG (`footprint-storyreel/transitions` adds `readEntrance`, `ghostPainter`) |
| `CAMERA_MOVES` · `CAMERA_MOVE_NAMES` | the camera moves a recipe's `camera` names (`footprint-storyreel/camera` adds `readCameraMove`, `coverZoom`, `covered`, `viewOf`, `aimAt`, `speedRamp`, `handheldAt`, `layersAt`, `REST`, `MAX_ZOOM`) |
| `makeFilm({storyboard, recipe, timings \| narrationDir, pacing?, strings?, out, render?, claims?, release?})` | compile + render as a footprintjs pipeline, with `making-of.json` (a segmented render: one subflow per segment; the claims verdict, `check-claims`; `release: true` refuses an open claim) |
| `approveFilm({record, by, note?})` · `checkApproval(approval, inputs)` | the approval lock: approve a watched render from its making-of.json, and whether the film is still it (`makeFilm({…, approval})` refuses otherwise) |
| `checkVideo({file, film?, captions?, voiced?, joins?, intro?, expect?, checks?, probe?})` · `FINISHED_CHECK_NAMES` | checks on the finished file: lengths, blank runs, flash frames, hand-overs and joins, the voice, captions (`footprint-storyreel/finished` adds `ffmpegProbe`, `FINISHED_CHECKS`, `FINISHED`) |
| `footprint-storyreel/breakdown` → `breakdown(videoFile, {out?, beatMap?, beatOptions?, thresholds?, ffmpeg?, probe?, hints?})` · `breakdownText(spec)` · `BREAKDOWN` · `remakePlan(spec, {thresholds?})` · `remakePlanText(plan)` · `REMAKE` · `SCENE_KINDS` | a reference film as a spec to match: cuts, fades and dissolves, shots, pacing, motion, lettering (a heuristic), cuts on the beat (`beatMap(video, {ffmpeg})`: the reader reads the video's sound itself; `storyreel breakdown --beats`), judged by `safeBeats`; every verdict with its evidence |
| `previewChanges(makeFilmOptions, {render?, handles?, clip?})` | what an edit changed before the full render: the changed pieces as ranges and why (`text`); `render: true` draws only those into the cache and writes a review clip ([The chat edit loop](#the-chat-edit-loop)) |
| `segmentedVideo({store, recipe?, code?, kitsCode?, chunkSeconds?, force?, samples?, parallel?})` · `wholeVideo()` · `folderStore(dir, {cap})` · `ffmpegJoin()` · `planSegments(film, {fps})` · `planPieces(film, {fps, chunkSeconds})` · `segmentKey(…)` · `pictureLine(report)` · `codeFingerprint(paths)` · `codeCover(fingerprint)` | re-render only what changed: every render's picture in cached pieces, joined (the default; `renderFilm({…, segments, whole, video})`) |
| `footprint-storyreel/release` → `makeRelease({targets, post, out, …})` · `loadTarget` · `checkAdapter` · `planProblems` · `targetLoudness` · `TARGET_NAMES` | the post for each platform: the video in its shape, captions, thumbnail, the text to paste, checked against the platform's limits and audience; its app's UI kept clear, its loudness goal |
| `footprint-storyreel/zones` → `readZones` · `readUi` · `zoneRects` · `fitBlock` · `clearSpan` · `uiFindings` · `uiReport` · `COVERED` | where a platform's app draws over the video, as data: the bands fitted clear of it, and what is still under it |
| `footprint-storyreel/doctor` → `doctor({ffmpeg?, ffprobe?, render?, themes?, run?})` · `doctorText` · `parseList` · `requireDoctor` · `NEEDS` | what this machine's FFmpeg, ffprobe and fonts have of what a render needs: available, missing or unknown (`storyreel doctor`) |
| `readCast(cast)` · `castText(text, cast)` · `withCast(value, cast)` | the cast: `{{role}}` in any text becomes the role's name; kits read the rest from `context.cast` |
| `evenTimings(storyboard)` · `paceTimings(storyboard, timings, pacing)` · `applyPacing(…)` | word times without a voice; pacing for a silent or a voiced cut |
| `directionTimings(scene, {tail?})` · `withDirections(storyboard, timings)` · `sceneText(scene)` · `spokenText(scene)` · `unsaidNumbers(storyboard)` | a silent scene's timing; a voice's timings completed with the silent scenes; a scene's text as spoken (number slots in words); digits without a slot |
| `said(narration)` · `momentsOf` · `linesOf` · `sceneScript(scene)` · `momentOf(phrase)` | one script: what is said (the marks out), its moments (`{name}`) and its speakers' lines (`{@who}`); `footprint-storyreel/script` |
| `makeClock(storyboard, timings)` | phrases and moments → seconds; `moments(scene)`, `speaking(t)`, `turns()`, `gaze(t, who)` |
| `footprint-storyreel/shots` → `readIntent` · `readContinuity` · `checkContinuity` · `tooMuchTooFast` · `distinctMoments` · `WATCHING` | the shot plan's checks, on their own |
| `footprint-storyreel/progression` → `QUESTIONS` · `QUESTION_ASKS` · `ANSWER_MAX` · `readQuestions` · `checkProgression` · `progressionMode` · `progressionRefusal` · `contentWords` · `sharedWords` | the five scene questions (exists, changed, why, opens, remains) and the check that the story moves one world on |
| `footprint-storyreel/rubric` → `readRubric` · `rubricSheet` · `rubricText` · `readScores` · `scoresRecord` · `recordScores` · `rubricShort` · `rubricRefusal` · `LOOKS` · `SEEN_INPUTS` | a scored self-review: a rubric as data, each point's stills and evidence laid out, the scores recorded in the making-of, an approval that waits for them |
| `footprint-storyreel/review` → `reviewPart(film, {part?, layout?, checks?, …})` · `REVIEW_DEFAULTS` · `REVIEW_CHECKS` · `findingsText` · `verdictsText` · `wordsAt` | a part reviewed by reading it: findings with times, and its verdict checks (each passed, failed or not run) with their `decide()` evidence |
| `footprint-storyreel/slideshow` → `slideshowOf(film, {from?, to?, every?, rule?})` · `shotMotion` · `shotInsides` · `moved` · `SLIDESHOW` · `SLIDESHOW_VERDICT` | no slideshow: how much each shot moves in its middle, and whether most of the running time is dead (held still more than 3 s) |
| `footprint-storyreel/geometry` → `geometryOf(film, {from?, to?, rule?})` · `auditParts` · `readParts` · `crosses` · `breakText` · `GEOMETRY` · `GEOMETRY_VERDICT` | a kit's drawn parts audited: mounted ends stay on, pairs kept apart never cross, a planted end stays where it was planted |
| `footprint-storyreel/claims` → `numbersIn` · `numberValue` · `numberLocale` · `CODE_READING` · `readFacts` · `sourceKind` · `exampleScenes` · `labelSpans` · `findClaims` · `drawnLines` · `DRAWN` · `HOLD` · `drawnClaims` · `lingeringExamples` · `claimsCount` · `unsourcedClaims` · `claimText` · `CLAIMS_VERDICT` · `EVIDENCE` · `findStatements` · `readAllowOpen` · `evidenceOf` · `unallowedOpen` · `openText` · `openRefusal` | every number on screen with its source: a fact the storyboard names, or an example scene (`film.claims`; the review adds what the picture draws); how each claim is known (its evidence class), claims in words, and the open claims a release refuses |
| `footprint-storyreel/decorative` → `decorative` · `code` · `isDecorative` · `isCode` · `DECORATIVE` · `CODE` | text a kit draws but the film does not say (line numbers, badges): read by every review check but the claims check |
| `footprint-storyreel/ease` → `EASES` · `easeNamed(name, where?)` · `bezier(x1, y1, x2, y2)` · `overshoots(name)` · `inOut` | the one ease table (`linear in out inOut back walk jump spring bounce outCubic outQuint outExpo outBack inOutCubic standard emphasized`), and four-number curves as CSS writes them |
| `footprint-storyreel/moves` → `moveAt(move, t, {start, seconds?, feel?, reduced?})` · `stagger(items, gap)` · `movesBy({feel, use, kind})` · `readMove` · `applyMove` · `MOVES` | motion asked for by name: 30 moves as data, by feel and use, with the practitioners' timing rules |
| `footprint-storyreel/principles` → `anticipate` · `squash` · `envelope` · `burst` · `arc` · `BURSTS` | anticipation, volume-keeping squash and stretch, one-shot events that add, paths that curve like a hand |
| `footprint-storyreel/kit-motion` → `planMoves(entries, {pieces, frame?, clock?, floor?, boxes?, where?, kit?, path?})` · `momentsOf(plan)` · `MOVE_DOS` · `KIT_FRAME` | motion by intent for a kit that draws its own pieces: the isometric kit's planner, poses in the kit's px, findings for `storyreel check`, the run for `log --why --motion` |
| `footprint-storyreel/acting` → `moodAt(keys, t)` · `idleAt(t, {seed})` · `follows(f, delay?)` · `mouthAt(clock, t, who)` · `fingersAt(keys, t, options?)` · `reactionAt(clock, t, who, options?)` · `ACTING` · `FINGERS` · `FINGER_NAMES` · `COUNTING_ORDERS` · `REACTING` | a mood change acted (anticipation, a take, a cross-fade), an idle layer that never moves in step, a mouth that moves with its owner's words, fingers counted on a beat, listeners who nod, lean in and brighten |
| `footprint-storyreel/director` → `direct({storyboard, timings?, guesses?, names?, director?, lang?, rules?, moods?, rest?, groups?})` · `readRules({lang, rules, tables})` · `matchLine(line, table)` · `readDirector(spec)` · `NEUTRAL_RULES` · `FRAMING` | the automatic director: framing keys and moods proposed from the script, each with its rule; the recipe's `"director": "on"` lands them where a kit takes them (explicit keys win) |
| `footprint-storyreel/beats` → `beatMap(file, {bpm?, drop?, range?})` · `beatMapOf(samples, 22050)` · `safeBeats(map)` · `likelyTempi(map)` · `beatMapText(map)` · `peakOf(file)` · `peakOfSamples` · `BEATS` | a song's tempo, beats, bars and drop, with the alternatives and how sure (its record: every verdict with its evidence); the beats an unsure map may be cut on, and the tempi to settle it with (`storyreel beats <song>`); a sound's peak; a bad option throws with `code: 'BEAT_OPTIONS'` |
| `footprint-storyreel/music` → `fitToMusic({storyboard, timings, beats, snap?, dropOn?, recipe?, kits?})` · `fitVoice(runDir, before, after)` · `MUSIC` | scene starts onto the beat (each scene's length changed by at most a tolerance, never past its words, keys or the next entrance's lead; off unless `snap` is given); the song started so its drop lands on a key moment (`makeFilm({…, music})` runs both) |
| `footprint-storyreel/pose` → `motionSource({name, poseAt})` · `walkSource(walk)` · `checkPose(pose)` · `POSE_KEYS` · `TORSO_SHARE` | the motion-source port: one pose shape for everything that moves a figure; the planned walk as one adapter |
| `footprint-storyreel/mocap` → `fromPose(keypoints, {x, size, …})` · `MOCAP` · `SCHEMES` · `RIG_JOINTS` | motion copied from a video's 2D keypoints (COCO-17, MediaPipe-33), as a motion source with its record |
| `footprint-storyreel/stage` → `compileStage(spec, {adapters, at?, clock?})` · `stageDrawings({name, places, people, props, badge?})` · `demoDrawings` · `DEMO` · `readAdapters` · `ACTIONS` · `TRAVELS` · `BADGES` · `STAGE` | a scene as data: a place, a cast, props and actions from a small fixed vocabulary, timed and checked by the library, drawn by a kit's adapters; its continuity ledger and facts reach `film.shots` and the record |
| `footprint-storyreel/kits/cartoon/figure` → `drawFigure(ctx, pose, {floor, size})` · `figureAt` · `FIGURE_COLORS` | a cartoon figure any motion source moves; planted feet stay put |
| `contactSheet(film, {moments?, columns?, width?})` | a PNG of stills |
| `frameHashes(film, {count?, width?, times?, each?})` · `changedFrames(pinned, now)` | pixel pins (`each(t, ctx)` sees every frame drawn) |
| `whiteboardKit` · `cartoonKit` · `loadTheme('paper' \| 'storybook')` | the built-in looks |
| `footprint-storyreel/studio` → `startStudio({load, watch, port})` | the preview studio |

TypeScript types ship with the package: the main entry, `/studio`, and the documented subpaths (`/clock`, `/pacing`, `/script`, `/ease`, `/moves`, `/principles`, `/acting`, `/director`, `/finished`, `/listening`, `/release`, `/pins`, `/sheet`, `/render`, `/segments`, `/approval`, `/pipeline`, `/film`, `/strings`, `/theme`, `/reading`, `/shots`, `/progression`, `/review`, `/rubric`, `/slideshow`, `/geometry`, `/claims`, `/decorative`, `/regions`, `/captions`, `/layout`, `/zones`, `/doctor`, `/transitions`, `/breakdown`, `/sounds`, `/sounds/openverse`, `/camera`, `/beats`, `/music`, `/kits/whiteboard`, `/kits/cartoon`, `/kits/paper/steps-track`, `/pose`, `/mocap`, `/kits/cartoon/figure`, `/stage`). The drawing internals a kit author may reuse (`/pen`, `/ground`, `/sound`, `/notes`, `/kits/paper`, `/kits/paper/code`, `/kits/whiteboard/board`) are plain JavaScript without types.


## Laws

1. **Data only.** A recipe names shapes, phrases and numbers; an unknown key refuses. Nothing in a recipe runs.
2. **Phrases, not seconds.** Pictures follow the voice — a beat names a phrase, or a moment written in the narration; change the voice and the film follows. Seconds appear only where the storyboard declares a silent scene, as each direction's length.
3. **Pure function of time.** `frame(ctx, t)` draws any moment in any order, the same way every time.
4. **Every frame restores the canvas**: no leaked transform, alpha, compositing, shadow, filter or clip (the test fills the whole frame after each one and reads its corners).
5. **One focal point at a time**: speech is a bubble, data is a pill, the old stage leaves before the new one arrives, one camera: its moves take turns with the focus, the pushes and the spotlights.
6. **Long enough to read.** A line meant to be read stays up about 0.3 s a word.
7. **Said in words, shown in digits.** A number the voice reads is a say slot; a word the voice did not say is caught by listening back, not by alignment.
8. **Notes change the camera, never the beats.** Every note says what was asked; one the film cannot honour refuses.
9. **Say what made it.** The making-of record lists every phrase → drawing, every note, every tool, and the compile stage by stage.
10. **Pinned pixels.** An approved film stays the approved film until a change is meant.
11. **Draw again only what changed.** A segment is reused only when its key — the entries, lines, words, notes, inputs, settings and code that draw it — is unchanged and a spot check of its frames, painted as the video shows them, agrees; the sound is mixed whole every time.

## Not in this package

StoryReel is for teaching and story films. **Screenshots shown as evidence are in scope**: a real
screen or a real result, shown so the viewer sees the actual thing a lesson is about, is the honesty law
at work, not marketing. **Marketing polish is not**: launch videos, brand campaigns and polished product
shots are left out on purpose; a launch-video tool such as
[`/brag`](https://github.com/latent-spaces/brag) (a Claude Code skill, MIT) fits better. What comes
next here — recipe kinds, a library explainer generated from a repository, a teaser cut of a film — is
in [BACKLOG.md](BACKLOG.md).

## What it uses

| library | licence | for |
|---|---|---|
| footprintjs | MIT | the pipeline and its making-of record |
| @napi-rs/canvas | MIT | drawing |
| perfect-freehand | MIT | marker strokes |
| roughjs | MIT | sketched shapes |
| shiki | MIT | code tokens |
| footprint-story | MIT | the spoken text and the captions |
| Caveat (font, bundled) | SIL OFL 1.1 | handwriting |
| twitter-text 3.1.0 (ported, bundled) | Apache-2.0 | X's count of a post |
| twemoji-parser 11.0.2 (its emoji list, bundled) | MIT | the emoji X counts as 2 |
| FFmpeg (separate program, on PATH) | LGPL/GPL | encoding and mixing |
| MediaPipe Pose (optional, `tools/pose-from-video.py`; not installed) | Apache-2.0 | keypoints from a video |

Node 22+. Licence: MIT AND Apache-2.0 — StoryReel's own code is MIT; the X counter is ported from twitter-text,
Apache-2.0 (`src/targets/x-count/LICENSE-twitter-text`); the bundled Caveat font is SIL OFL 1.1 (`fonts/caveat/OFL.txt`).
First user: the AgentFootprint video course.
