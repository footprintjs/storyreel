/**
 * Someone waits for news, as data: Ana, a person by name (footprint-story/kits3d), and a table where each thing stands in words: the phone on the books, the mug
 * beside them. person3d.mjs makes it a film, and `storyreel check3d` checks it.
 */
import {person} from 'footprint-story/kits3d';

const wood = {colour: '#9a6b43', rough: 0.55}, leg = (x, z) => ({box: [0.05, 0.72, 0.05], at: [x, 0.36, z], paint: 'wood'});
const table = {paints: {wood}, parts: [{box: [1.3, 0.04, 0.6], round: 0.01, at: [0, 0.74, 0], paint: 'wood'}, leg(-0.58, -0.24), leg(0.58, -0.24), leg(-0.58, 0.24), leg(0.58, 0.24)]};
const book = colour => ({paints: {cover: {colour, rough: 0.6}, pages: {colour: '#f3ead6', rough: 0.9}},
  parts: [{box: [0.24, 0.004, 0.17], at: [0, 0.002, 0], paint: 'cover'}, {box: [0.232, 0.026, 0.162], at: [0.002, 0.017, 0], paint: 'pages'}, {box: [0.24, 0.004, 0.17], at: [0, 0.032, 0], paint: 'cover'}, {box: [0.004, 0.034, 0.17], at: [-0.118, 0.017, 0], paint: 'cover'}]});
const mug = {paints: {clay: {colour: '#e9e4da', rough: 0.35}, tea: {colour: '#6b3a1e', rough: 0.1}},
  parts: [{turned: [[0, 0], [0.036, 0], [0.04, 0.01], [0.04, 0.095], [0.035, 0.095], [0.035, 0.012], [0, 0.012]], paint: 'clay'}, {turned: [[0, 0.076], [0.0345, 0.076], [0.0345, 0.08], [0, 0.08]], paint: 'tea'},
    {pipe: [[0.038, 0.078, 0], [0.066, 0.07, 0], [0.066, 0.034, 0], [0.038, 0.026, 0]], thick: 0.009, paint: 'clay'}]};
/** The dial `news` brings a message up on its screen. */
const phone = {paints: {shell: {colour: '#20242c', rough: 0.3}, screen: {colour: '#0b0f16', rough: 0.1}, message: {colour: '#7fd8ff', glow: 1.2}}, dials: {news: 0},
  parts: [{box: [0.075, 0.009, 0.155], round: 0.004, at: [0, 0.0045, 0], paint: 'shell'}, {box: [0.068, 0.001, 0.145], at: [0, 0.0093, 0], paint: 'screen'},
    {box: [0.056, 0.001, 0.045], at: [0, 0.0103, -0.03], paint: 'message', show: 0, moves: [{by: 'news', show: 1}]}]};

export const scene = {
  seconds: 10, frame: [1280, 720], models: {ana: person({hair: 'bun', colours: {top: '#3f6f78'}}), table, blue: book('#34557f'), red: book('#a8423a'), mug, phone},
  cast: [{name: 'ana', model: 'ana', at: [-1.05, 0, 0.05], turn: 25}],
  props: [{name: 'floor', at: [-2, -0.02, 0], size: [16, 0.02, 7]}, {name: 'wall', at: [-2, 0, -2.2], size: [16, 4, 0.1]}, {name: 'table', model: 'table', at: [0, 0, 0]},
    {name: 'blue book', model: 'blue', at: {on: 'table', off: [0.2, 0.05]}, turn: 12}, {name: 'red book', model: 'red', at: {on: 'blue book'}, turn: -6},
    {name: 'phone', model: 'phone', at: {on: 'red book'}, turn: 20}, {name: 'mug', model: 'mug', at: {beside: 'blue book', side: 'left', gap: 0.06}}],
  acts: [
    {who: 'ana', at: 0.2, mood: 'bored', much: 0.6}, {who: 'phone', at: 2, set: {news: 1}, seconds: 0.2},
    {who: 'ana', at: 2.2, look: 'phone'}, {who: 'ana', at: 2.6, mood: 'hopeful'}, {who: 'phone', at: 5.2, set: {news: 0}, seconds: 0.4},
    {who: 'ana', at: 5.6, mood: 'sad'}, {who: 'ana', at: 8, look: 'camera'}, {who: 'ana', at: 8, mood: 'determined'},
  ],
  shots: [{at: 0, on: 'ana', size: 0.8, from: {azimuth: -12, elevation: 5}}, {at: 1.7, do: 'cut', on: 'phone', size: 0.5, from: {azimuth: 24, elevation: 34}},
    {at: 3, do: 'cut', on: 'ana.face', size: 0.62, from: {azimuth: 48, elevation: 2}, follow: true}, {at: 7.8, do: 'cut', on: 'ana', size: 0.8, from: {azimuth: 22, elevation: 4}}],
  look: {sky: '#dfe6ea'},
};
