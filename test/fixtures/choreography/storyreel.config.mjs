// A project for the choreography check (test/drawn-check.test.mjs): the choreography example as a project — a kit that
// marks every piece it draws (footprint-storyreel/drawn · owned), a hero travelling along a route from one stop to the
// next. --fault <name>: one deliberate fault (examples/choreography/kit.mjs · FAULTS), so `storyreel check` words what
// its critic finds; --blank: a kit that says it marks but marks nothing, so the check says not run.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {evenTimings} from '../../../src/index.mjs';
import {stopsKit} from '../../../examples/choreography/kit.mjs';

const example = fileURLToPath(new URL('../../../examples/choreography/', import.meta.url));
const read = (file) => JSON.parse(readFileSync(example + file, 'utf8'));
const blankKit = {name: 'blank', story: {marks: true, compile: () => ({hang: 1, draw(ctx) { ctx.fillStyle = '#f6f1e7'; ctx.fillRect(0, 0, 1600, 900); }})}};

export default {
  film: (flags) => {
    const recipe = read('recipe.json');
    if (flags.fault) recipe.story.fault = flags.fault;
    if (flags.blank) recipe.story.kit = 'blank';
    const storyboard = read('storyboard.json');
    return {storyboard, recipe, kits: [stopsKit, blankKit], root: example, out: flags.out ?? 'out', timings: evenTimings(storyboard, {tail: 1.2})};
  },
};
