// A project for the planned choreography example (test/choreography-example.test.mjs): examples/choreography as a
// project — the recipe writes intent (story.choreography), footprint-story plans it, the kit draws the plan.
// --fault <name>: one deliberate fault (examples/choreography/kit.mjs · FAULTS); --short: the go on too short a phrase
// (the plan warns). Its names' sizes are fixed (../sizes.mjs), so what the check says is the same on every machine;
// --real-font measures them with this machine's font.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {evenTimings} from '../../../src/index.mjs';
import {stopsKit, withFault} from '../../../examples/choreography/kit.mjs';
import {sized, EXAMPLE_SIZES} from '../sizes.mjs';

const example = fileURLToPath(new URL('../../../examples/choreography/', import.meta.url));
const read = (file) => JSON.parse(readFileSync(example + file, 'utf8'));

export default {
  film: (flags) => {
    const recipe = withFault(read('recipe.json'), flags.fault ?? null);
    if (flags.short) recipe.story.choreography.beats[1].at = ['trip', 'route'];
    const storyboard = read('storyboard.json');
    return {storyboard, recipe, kits: [flags['real-font'] ? stopsKit : sized(stopsKit, EXAMPLE_SIZES)], root: example, out: flags.out ?? 'out', timings: evenTimings(storyboard, {tail: 1.2})};
  },
};
