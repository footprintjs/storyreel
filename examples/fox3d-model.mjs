/**
 * A fox, as shapes in centimetres (footprint-story/model3d): balls and bars melted into one skin with fur on it, a tail and
 * ears that swing, and a scarf that hangs and blows. Its eyes and nose are beside the skin, so no fur grows on them. Take it
 * apart for an animal of your own: other sizes, other paints, other ears.
 */
import {softLimbs} from 'footprint-story/model3d';

/** One for each side: 1 is its left, -1 its right. */
const both = make => [make(1, 'left'), make(-1, 'right')].flat();

const paints = {
  rust: {colour: '#c8571b', rough: 0.8, fur: {long: 3}}, cream: {colour: '#f8ecd8', rough: 0.8, fur: {long: 3, lie: 0.4}}, sock: {colour: '#3a2420', rough: 0.8, fur: {long: 1.1}}, inner: {colour: '#e9b9a0', soft: 0.5, fur: {long: 1.2, full: 0.3}},
  dark: {colour: '#1a1110', rough: 0.25}, eye: {colour: '#2a1408', rough: 0.05}, glint: {colour: '#ffffff', glow: 3}, wool: {colour: '#1f7a8c', rough: 0.95, fuzz: 0.7},
};
const limbs = softLimbs({
  arms: {at: [8, 34.5, 0], long: [13, 8], thick: [6.4, 5.6], hand: 6.4}, legs: {at: [5, 15.5, 0], long: [7, 6], thick: [8.4, 6.4], foot: [5.4, 3, 0], size: [7.6, 5.6, 11], toes: 10},
  paints: {limb: 'rust', hand: 'sock', foot: 'sock'}});

const body = [{ball: [11.5, 13, 10], at: [0, 23, 0], paint: 'rust'}, {ball: [8.4, 10.6, 6], at: [0, 22, 5], paint: 'cream'}, {ball: [8.5, 7, 7.6], at: [0, 33, 0], paint: 'rust'}, {ball: [6, 6, 4.6], at: [0, 33.5, 4.4], paint: 'cream'}];
const ear = (s, side) => ({name: `ear ${side}`, at: [s * 8.6, 18.6, 0], turn: [-6, 0, -s * 16], loose: {swings: 5, calm: 0.35, sags: 0}, parts: [
  {ball: [5, 5.4, 2.6], at: [0, 1.6, 0], paint: 'rust'}, {ball: [3.2, 6.4, 1.9], at: [0, 5.4, 0], paint: 'rust'}, {ball: [1.8, 4, 1.4], at: [0, 9.6, 0], paint: 'sock'}, {ball: [2.6, 5, 1.2], at: [0, 4, 1.9], paint: 'inner'}]});
const face = [
  {ball: [14.6, 12.4, 12.6], at: [0, 10, 1], paint: 'rust'}, ...both(s => ({ball: [6.4, 5.4, 5.2], at: [s * 7.2, 5.6, 7.6], paint: 'cream'})), {ball: [4.6, 3.6, 5.8], at: [0, 5.6, 12.4], paint: 'cream'},
  {ball: [3.2, 2.2, 4.2], at: [0, 8.4, 11.6], paint: 'rust'}, ...both(s => ({ball: [2.2, 1.6, 1.6], at: [s * 5.4, 15.4, 11], paint: 'cream'})), ...both(ear)];
/** The tail, a piece on a piece: each comes a little later than the one before it, so it bends as it swings. */
const tail = [
  {at: [0, 17, -10], turn: [-62, 0, 0], balls: [[[3.6, 5, 3.6], [0, 3, 0], 'rust']]}, {at: [0, 6, 0], turn: [18, 0, 0], balls: [[[5.4, 6.4, 5.4], [0, 3, 0], 'rust']]},
  {at: [0, 7, 0], turn: [20, 0, 0], balls: [[[6.4, 7, 6.4], [0, 3, 0], 'rust']]}, {at: [0, 7, 0], turn: [18, 0, 0], balls: [[[5.4, 7, 5.4], [0, 2.6, 0], 'cream'], [[2.6, 5, 2.6], [0, 7.4, 0], 'cream']]},
].reduceRight((next, {balls, ...piece}, i) => ({name: `tail ${i + 1}`, ...piece, loose: {swings: 1.6, calm: 0.25, sags: 0.02}, parts: [...balls.map(([ball, at, paint]) => ({ball, at, paint})), ...(next ? [next] : [])]}), null);

export const fox = {
  unit: 0.01, paints, body: {...limbs.body, neck: [0, 37, 0]},
  parts: [
    {skin: [...body, {name: 'head', parts: face}, tail, ...limbs.parts]},
    {name: 'head', parts: [{ball: [1.9, 1.35, 1.3], at: [0, 7.4, 17.9], paint: 'dark'}, ...both(s => [{ball: [2.3, 2.9, 1.6], at: [s * 5.6, 11.2, 11.9], turn: [-6, s * 22, 0], paint: 'eye'}, {ball: 0.55, at: [s * 5.6 - 0.7, 12.4, 13.35], paint: 'glint'}])]},
    // the scarf: a ring round the neck, and its end, a cloth held along the top
    {turned: [[7.4, -1.9], [9.6, -2.1], [11, -1.1], [11.2, 0.3], [10.2, 1.7], [8.2, 2.1], [6.8, 1.2]], at: [0, 35.6, 0.6], turn: [7, 0, 0], paint: 'wool'},
    {cloth: [5.6, 19], held: 'top', at: [4.4, 25.6, 12], turn: [-4, 16, 0], paint: 'wool', thick: 0.5, airy: 0.6, limp: 0.35},
  ],
};
