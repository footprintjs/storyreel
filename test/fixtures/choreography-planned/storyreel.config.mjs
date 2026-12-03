// A project for the planned choreography example (test/choreography-example.test.mjs): examples/choreography as a
// project — the recipe writes intent (story.choreography), footprint-story plans it, the kit draws the plan.
// --fault <name>: one deliberate fault (examples/choreography/kit.mjs · FAULTS); --short: the go on too short a phrase
// (the plan warns); --hand: a camera focus key of the author's own over a planned close.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {evenTimings} from '../../../src/index.mjs';
import {stopsKit} from '../../../examples/choreography/kit.mjs';

const example = fileURLToPath(new URL('../../../examples/choreography/', import.meta.url));
const read = (file) => JSON.parse(readFileSync(example + file, 'utf8'));

export default {
  film: (flags) => {
    const recipe = read('recipe.json');
    if (flags.fault) recipe.story.fault = flags.fault;
    if (flags.short) recipe.story.choreography.beats[1].at = ['trip', 'route'];
    const storyboard = read('storyboard.json');
    return {storyboard, recipe, kits: [stopsKit], root: example, out: flags.out ?? 'out', timings: evenTimings(storyboard, {tail: 1.2})};
  },
};
