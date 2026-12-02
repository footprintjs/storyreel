// A project for the drawing kit's motion tests (test/kit-motion.test.mjs): the kit-moves example as a project — a card
// a kit draws itself drops, slides with a wind-up and a follow-through, and bumps into a wall, each move decided by
// footprint-story through kit-motion · planMoves.
// --through: one more move, the card thrown over the wall too low, so it passes through it: footprint-story's contact
// critic, read against the kit's boxes, is a finding the check's reply names with the entry and the fix. --accept: the
// same move, its entry accepting the contact critic, so the check reads clean. --still: no motion, so nothing is planned.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {cardsKit} from '../../../examples/kit-moves/kit.mjs';

const example = fileURLToPath(new URL('../../../examples/kit-moves/', import.meta.url));
const read = (file) => JSON.parse(readFileSync(example + file, 'utf8'));
export const THROUGH = Object.freeze({piece: 'card', do: 'throw', to: [1450, 560], at: ['desk', 'timed by hand']});

export default {
  film: (flags) => {
    const recipe = read('recipe.json');
    if (flags.through) recipe.story.motion.push({...THROUGH});
    if (flags.accept) recipe.story.motion.push({...THROUGH, accept: ['contact']});
    if (flags.still) delete recipe.story.motion;
    return {storyboard: read('storyboard.json'), recipe, kits: [cardsKit], root: example, out: flags.out ?? 'out'};
  },
};
