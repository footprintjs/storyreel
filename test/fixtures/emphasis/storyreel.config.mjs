// A project for the emphasis tests (test/emphasis.test.mjs): the emphasis example as a project — a focus that dims the
// rest on its phrase and lets go, a pulse, a keyword grown from the card, a ground shadow.
// --twice: the card's key held past the wall's key (two focuses at once). --pulses: a third key on the wall's phrase,
// glowing again (two glows on one phrase). --cramped: a keyword too long for any side of the card (no room). Each is a
// finding the check's reply names with the entry and the fix.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {cardsKit} from '../../../examples/kit-moves/kit.mjs';

const example = fileURLToPath(new URL('../../../examples/emphasis/', import.meta.url));
const read = (file) => JSON.parse(readFileSync(example + file, 'utf8'));

export default {
  film: (flags) => {
    const recipe = read('recipe.json');
    if (flags.twice) recipe.focus.keys[0].until = ['speaks', 'and the card waits'];
    if (flags.pulses) { delete recipe.focus.keys[1].until; recipe.focus.keys.push({at: ['speaks', 'Now the wall', 0.3], on: 'sign', pulse: true, until: ['speaks', 'Then the whole desk']}); }
    if (flags.cramped) recipe.emphasis.words[0].text = 'LANDS ON THE DESK, SQUASHES ONCE, AND THEN SETTLES DOWN';
    return {storyboard: read('storyboard.json'), recipe, kits: [cardsKit], root: example, out: flags.out ?? 'out'};
  },
};
