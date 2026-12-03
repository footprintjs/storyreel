# The checks: what each one reads, and what to do

A frame is a pure function of time, so StoryReel checks a film by reading it, before anything renders: where every
word lands, whether the picture moves, whether a drawn foot slides, whether a number has a source. Each check names
the moment, the scene and the recipe entry, so the fix is a lookup, not a hunt. There are four layers:

1. **The compile refuses** what cannot be right: a phrase not in the storyboard, an unknown key, a camera move that
   would uncover the frame, a guess with no pause. The message names the fix; compiled with `record: true`, the refusal
   carries `error.record`.
2. **The compile lists** what is weak, without refusing: `film.reading` (lines up too briefly to read),
   `film.watching` (more than 4 moments in 2 s<!-- WATCHING.burst.most WATCHING.burst.seconds -->), `film.reads`, `film.listening` (too many sounds on cuts).
   `"reading": "refuse"`, `"watching": "refuse"`, `"listening": "refuse"` in the recipe make each one a refusal.
3. **The review** reads the picture as text and gives findings and three verdicts: `npx storyreel review`, or
   `footprint-storyreel/review` · `reviewPart` in code.
4. **The finished file** is checked after a render: `makeFilm({…, check: 'report'})` writes `finished` into
   `making-of.json` (its length, blank runs, flash frames, joins; the voice and lip sync in a voiced render;
   captions); `check: 'refuse'` turns a problem into a refusal.

## The review's findings

The review's first line lists the checks that ran, by id (`review (hook, stale, still, slideshow, geometry,
claims)`); a check runs only when the part has what it reads (no caption band, no caption check).

Every finding names the recipe entry it is about and one change, on its own line: `0:02.3–0:11.8 board · words over a
drawing: "over the figure" over "figure" (story.items[0]) · at story.items[1] · fix: move it 138 up, clear of "figure"
(story.items[0]): set x, y to (300, 422)`. `at` is the entry as you wrote it (`stages[2].world.items[0]`,
`pacing.holds`, `storyboard.scenes[1]`), and `fix` says the change in its own units — a new `x`, `y`, a beat keyed on
`["scene", "a phrase"]` said there, a hold to add. Make that change; look at a frame only to confirm.

| id | finding | what it means | the usual fix |
|---|---|---|---|
| `under-captions` | under the captions | words drawn where the caption band shows | move them up, or `focus.safe` / a crop |
| `words-overlap` | words over words | two words overlap | move one, or let the first leave first |
| `cut-off` | cut off at the edge | a word runs off the frame (a camera move can push it off) | move it in, or end the move sooner |
| `hook` | no hook | nothing moves in the first 3 s<!-- REVIEW_DEFAULTS.hook --> of the film | start something moving at once |
| `text-density` | too much to read | more than 35 words<!-- REVIEW_DEFAULTS.maxWords --> on screen at once: draws joined into words as a reader sees them (a word drawn in coloured pieces is one; "=" or "(" is none), captions included, code drawn in `code()` left out; the finding quotes the words it counted | fewer words, or in turns |
| `silences` | no breath | a spoken part of 30 s<!-- REVIEW_DEFAULTS.breath --> or more with under two real silences (0.8 s<!-- REVIEW_DEFAULTS.minSilence -->, no sound) | a pacing hold before the peak |
| `stale` | nothing new | no scene, no beat, no new word for 5 s<!-- REVIEW_DEFAULTS.newEvery --> (the picture may still move) | a beat: a phrase the kit or the recipe acts on |
| `still` | nothing changes | the picture is frozen for 5 s<!-- REVIEW_DEFAULTS.stillFor --> or more | something alive in the shot (a cloud, a blink) |
| `loop` | the loop jumps | `--loop true`: the part's end does not come round to its start | trim it to whole cycles |
| `frozen-voice` | a freeze over the voice | a camera `freeze` holds a drawing the voice names, or a mouth while its speaker talks | move the freeze off the line |
| `differs` | does not say how it differs | a scene's `differs` is not on screen long enough to read, and not said whole, in this part; or something covers its label | keep its phrase in the part, hold the scene longer, or move what covers the label |
| `example-lingers` | example data over real numbers | an example scene's line, and its label, stay up into a real scene | erase that line before the scene |
| `slideshow` | held still | a shot holds still for more than 3 s<!-- SLIDESHOW.hold --> at a time (the verdict below) | motion inside the shot |
| `geometry` | the drawing breaks | a drawn part comes off, crosses or slides (the verdict below) | fix the kit's drawing |
| `pure` | drawn differently twice | a moment drawn again, after later ones, gives another picture (the verdict below) | draw from `t` alone: seeded randomness, no clock, nothing kept between frames |
| `contrast` | too faint to read | a word read at its best stands under 4.5:1 against what is behind it (3:1 when large; the verdict below) | darken or lighten the word, or a band behind it |
| `claims` | no source | a number on screen has no source (the verdict below) | a fact, or an example scene |
| `words-over-drawing` | words over a drawing | 30 % or more of a word lies on a drawing the whiteboard or the paper marks as ink (a word wholly inside a box, a ring or a bubble is its label) | move the words clear: the fix gives the item's new `x`, `y` |
| `drawing-off-frame` | a drawing off the frame | a quarter or more of a drawing lies outside its world's sheet (or the frame, on the page) | move it in (its box's corner, every point shifted by the same), or shrink it |
| `motion` | a move that reads wrong | footprint-story's critics (`jerk`, `arc`, `spacing`, `contact`, `volume`, `stretch`, and for a roll, a slide or a tumble `roll-slip` and `spin`; a spin too fast to read is a `note`) or the kit's `reel:contact` (a block through another) and `reel:covers` (a block resting over another's name) find fault with an isometric world's move or a kit's own piece moved by `planMoves` (its `boxes` read by `contact`), or `pace` with a whiteboard drawing drawn faster than a hand draws (its fix names the `dur` it needs), at the critic's level: a `warn` is a fix, a `note` is advice ("a note on a move"), a critic the entry accepts is advice ("a move accepted as written") | what its fix says, written in that `motion` entry (`model: {name: 'min-jerk', bend: 0.06}`), or, when it is meant, `"accept": ["arc"]` |
| `director` | left out by the director | the recipe's `director` left out a key (`film.director.dropped`), at the moment it would have landed: a key the author asked for (a line's close-up, a key moment `key: true`, a line's mood) lost to the voice's timing (too soon after the key before, the camera still flying to it), or any key with no time to fly in and back before a change of picture, is a fix, its why and fix giving the seconds; the director's own keys (a scene's wide key, an insert, a person, back to medium) lost to the timing, or held back by its grammar (the close-up budget, a new picture's establishing shot, a better key in its place), or with nothing there to frame or act, are advice ("held back by the director") | what its fix says: give the line the seconds it names (a pause in the voice), or the director's setting it names (`"director": {"gap": 1}`) |
| `world` | its world warns | a world's kit says something of the world it built (`film.kitNotes`), at the first moment the world is on screen, named by its entry (`story.wires[2]`): an isometric map's wire hidden behind a block, lying on another, doubling back or drawn straight for want of a way, a name that does not fit its top or its floor's edge, a face whose paper grain was thinned (`grain-thinned`); a whiteboard's strokes past its budget. A kit's `warn` is a fix; its `info` is advice ("its world notes") | what its fix says, in that entry (move a block, a port, a wider spacing) |
| `emphasis` | one thing speaks | the recipe asks for two things at once, or a word has no room (`film.emphasisNotes`), at its moment, named by its entry: a focus key held (`until`) past the next key's start (two focuses at once), a second `pulse` on a phrase another key already pulses on, a `keyword` with no room within 120 px of its subject clear of the caption band. A `warn` is a fix | what its fix says: end the key by the next one's phrase (or leave `until` out), take one `pulse` off, a shorter keyword or land it when its subject stands clear |
| `choreography` | what the kit draws warns | a kit that says `marks: true` drew something footprint-story's choreography critics fault, in its marked drawing (`owned`), sampled 15 times a second: `quiet-stage` (something else changes while a hero or piece travels, until 0.15 s after it settles), `labels-clear` (a label's plate over a device, the hero, a stop or another label), `rest-beside` (a resting piece hides 10 % or more of its stop or badge), `route-shape` (more than one bend, a detour, a thin stroke, a missing plug, under a device), `owner-alpha` (a part more opaque than its owner), `stray-after-hide` (a part left after its owner hides), `home-frame` (a stop outside the safe area under `home`), `hero-size` (under 170 px wide at 1080p), `keyword-hold` (a key word shown shorter than the reading law), `rests` (a still stretch: none in the first 6 s, unplanned at most 0.5 s). Never an error (drawn checks warn): each starts `warn` and the verdict line counts them (`clean — no errors · 2 warnings on what the kit draws`); what the record could not see (a plain canvas stamped, a filter, an `overlay` drawn on the frame, a zoom inside `owned`) is a `choreography-note` naming the pieces; a kit that marks nothing is `not run`. Over a planned world, three more: `planned` (a piece or label the plan shows that the kit never draws, or draws while the plan has it gone) `view` (a declared thing drawn more than 1.5 px from where the frame's view puts its declared box: the kit draws under another view than the plan's) and `drawn` (a planned piece or label drawn away from its planned box, or at an alpha of its own), each only while the planned world is on screen | what its fix says: start the change after the settle (or declare it a reaction in the world's `choreography.plan`), draw the part inside its owner's mark, move the label or rest the piece the side it names |
| `choreography-plan` | the plan warns | the recipe plans its story (`story.choreography`) and the planner, or the plan's camera, could not do something as asked, at its entry in the intent and its moment: a phrase too short for its move (`schedule`), a label with no clear place (`callout`), a route with no one-bend way (`route`), a view that pushes in and lets go before it arrives or leaves a label outside the safe area (`frame`), the plan's own critics (`check (labels-clear)`, `check (hero-size)`), the plan's closes standing back for a camera key of your own, a sheet-mode view that shows the frame past the sheet's edge (`camera`). Never an error (a plan's findings warn): each starts `warn`, counted on its own (`· 1 warning on the plan`); a still stretch the plan leaves, or a kit that does not mark its drawing, is a `choreography-plan-note` | what its fix says: a longer phrase, a stop nearer, a shorter label, the camera key out (or the close beat), `camera: "kit"` with a room |

"Nothing changes", "nothing new", the slideshow's "held still", "a note on a move", "a move accepted as written",
"held back by the director", "its world notes", "what the kit draws warns" and "the plan warns" are advice: a held title can be right, a critic's note is the author's
to weigh — then say why you keep it — a director holding a close-up back is doing as its settings say, and a world's
note (a wire crossing three others) is a fact to weigh. "A move that reads wrong" (a
critic's warning: a body through the floor, a straight slide) is a fix. Every other finding names something to fix: most are facts about the drawing (where a word
landed, when), while `silences` is about the voice's pauses, `claims` about sources and `hook` about the opening.

## The three verdicts

Each says `passed`, `failed` or `not run`, with why, decided with footprintjs's `decide()` (the evidence is in
`review.record`). **`not run` has checked nothing**: never report it as passed.

### No slideshow

The shots must move inside themselves. Each shot is read in its middle (transitions cut out) as small grey frames;
a still stretch longer than 3 s<!-- SLIDESHOW.hold --> is **dead**. It fails when more than half the shots' running time is dead, or more
than 85% is still at all (a deck of slides swapped every 3 s). A kit cannot exempt itself. Fix: motion inside the
shot (a move, a drift, an idle), not more cuts. `footprint-storyreel/slideshow` · `slideshowOf(film)` measures it alone,
with the thresholds as data (`footprint-storyreel/slideshow` · `SLIDESHOW`; `slideshowOf(film, {rule: {...SLIDESHOW, hold: 4}})`):

| threshold | value | what it is |
|---|---|---|
| `width` | 160 | frames are read this many pixels wide |
| `level` | 4 | grey levels a cell must change by to count as changed |
| `area` | 0.0002 | share of the cells that must change for a step to move |
| `hold` | 3 | seconds still before a stretch is dead |
| `most` | 0.5 | share of the running time dead that fails the film |
| `cover` | 0.0025 | a shot whose changes touch less of the frame than this never moves |
| `still` | 0.85 | share of the running time still at all that fails the film |

### Drawn parts hold together

Runs only when a kit gives its `parts(t)`: `{segments: {name: {a: [x, y], b: [x, y], width?, mount?, ends?, contact?}},
regions?: {name: [x0, y0, x1, y1]}, apart?: [[name, name]]}`, in the kit's own coordinates, from the same numbers it
draws with. A segment's root `a` must stay on its `mount`: touching the mounted segment (both widths counted), or
inside the mounted region's box, within 2 px<!-- GEOMETRY.reach --> (a break says how far off it is: `"sail 1" comes off "hub" (16 px …)`); a pair in `apart`
must never cross; an end named by `contact` (`'a'`, `'b'`, `true` for both, `false` in the air) must not slide more
than 1 px<!-- GEOMETRY.slide --> while it rests. Read `contact` from the pose: a walk's foot rests while its `lift` is 0. The main path's
`farm.mjs` gives legs this way ([SKILL.md](SKILL.md)); `footprint-storyreel/geometry` · `geometryOf(film)` runs it alone.

### Every number has a source

Every number on screen (a line, a caption, a word a kit draws, a card's row, code) must match a **fact** the
storyboard names, or sit in a scene marked as **example data**. A storyboard with no `facts` gets `not run` as soon
as a number shows outside an example scene.

```js run
import assert from 'node:assert/strict';
import {compileFilm, evenTimings} from 'footprint-storyreel';
import {reviewPart} from 'footprint-storyreel/review';

const recipe = {story: {kit: 'whiteboard', items: [
  {at: ['stall', 'Mia sold'], dur: 1, write: 'Sold 12 cups', x: 800, y: 300, size: 64, align: 'center'}]}};
const scene = {id: 'stall', narration: 'Mia sold lemonade at her stall all morning, one cup at a time.'};
const verdictOf = async storyboard => {
  const film = await compileFilm({storyboard, recipe, timings: evenTimings(storyboard)});
  return (await reviewPart(film)).verdicts.find(v => v.check === 'claims');
};
assert.equal((await verdictOf({scenes: [scene]})).verdict, 'not run');                                     // no facts
const failed = await verdictOf({facts: [{value: 13, source: 'https://example.org/ledger'}], scenes: [scene]});
assert.equal(failed.verdict, 'failed');                                                                    // 12 has no source
assert.deepEqual(failed.measured.unsourcedNumbers.map(n => [n.number, n.scene, n.path]), [['12', 'stall', 'story.items[0]']]);
assert.equal((await verdictOf({facts: [{value: 12, text: '12 cups', source: 'https://example.org/ledger'}], scenes: [scene]})).verdict, 'passed');
assert.equal((await verdictOf({facts: [], scenes: [{...scene, example: true}]})).verdict, 'passed');        // example data
```

- **A fact** is `{value, text?, source}`. `value` is the number as shown (`16.67`, `-5`, `1000000` for
  "1,000,000"; as written when it is not one value: `"3:15"`). `text` is the words it must be shown with ("12 cups",
  so 12 sheep is not sourced by it). `source` is a URL (notes may follow it after a space: `"https://x.org/t table 2"`),
  a file inside the film's root (`run.json#steps[2]`), or words, which pass as **unverified**. `facts` is the list, or a JSON file inside the root.
- **An example scene** (`"example": true`, or the label in the film's language: `"example": "Beispieldaten"`)
  shows an "Example data" label while its lines are up; its numbers need no source.
- **The film's language** reads its numbers: `compileFilm({…, lang: 'de'})` reads "2,5 kg" as 2.5. Without `lang`, a
  number languages read apart ("1,000", "2,5") is ambiguous and needs a fact written the same way.
- **Digits of any script** are read as their values, with or without a language: Arabic-Indic "١٢٣", Devanagari
  "१२३" and full-width "０１２" are 123, 123 and 12. Full-width "，" and "．" are a group separator and a decimal point
  (`ja` "１，０００円" is 1000, "３．５kg" 3.5). A number that mixes scripts ("١2٣") is ambiguous. A fact written in
  native digits sources the same value.

```js run
import assert from 'node:assert/strict';
import {compileFilm, evenTimings} from 'footprint-storyreel';
import {numberValue, unsourcedClaims} from 'footprint-storyreel/claims';

assert.deepEqual(['١٢٣', '१२३', '０１２'].map(n => numberValue(n)), [123, 123, 12]);   // any script's digits
assert.deepEqual([numberValue('１，０００', {lang: 'ja'}), numberValue('３．５', {lang: 'ja'})], [1000, 3.5]);   // full-width separators
assert.equal(numberValue('١2٣'), '١2٣');                        // scripts mixed: ambiguous, kept as written
// A fact in Arabic-Indic digits sources the 12 a whiteboard writes.
const storyboard = {facts: [{value: '١٢', source: 'https://example.org/ledger'}], scenes: [{id: 'stall', narration: 'Mia sold lemonade at her stall.'}]};
const recipe = {story: {kit: 'whiteboard', items: [{at: ['stall', 'Mia sold'], dur: 1, write: 'Sold 12 cups', x: 800, y: 300, size: 64}]}};
const film = await compileFilm({storyboard, recipe, timings: evenTimings(storyboard)});
assert.equal(unsourcedClaims(film.claims).length, 0);
```
- **Words that claim nothing**, a kit's line numbers or a step counter, are drawn inside
  `footprint-storyreel/decorative` · `decorative` (`decorative(ctx, () => ctx.fillText('3', x, y))`); code is drawn
  inside `code(ctx, …)`, so its numbers are read as code ("." decimal, "_" joins digits) and still need a source.
- `makeFilm({…, claims: 'refuse'})` refuses a number with no source before anything is drawn (it reads declared
  lines only; the review also reads what the picture draws).

## The review in code

`reviewPart(film, {part?, every?, layout?, loop?, checks?})` returns `{text, findings, verdicts, verdictText,
timeline, record, …}`. `part: {scenes: ['farm'], handles: 1.5}` reviews some scenes with 1.5 s either side;
`layout` (a format, with `captions: true`) adds the caption checks; `every` is how often it reads the picture (0.25 s<!-- REVIEW_DEFAULTS.every -->
by default; smaller is finer and slower, and the claims check always reads at least every 0.25 s<!-- HOLD.step -->); `loop: true`
checks the seam of a part made to loop. A check of your own is `{label, why, when(scope), find(review)}` in `checks`.
The command line reviews with the defaults (`npx storyreel review --scene farm`); see the `storyreel-review` skill
([its SKILL.md](../storyreel-review/SKILL.md)).
