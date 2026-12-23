/** What the fox does, as data (footprint-story/scene3d): who is there, what they do and when, and where the camera is. fox3d.mjs makes it a film, and `storyreel check3d` checks it. */
import {fox} from './fox3d-model.mjs';

const ground = {paints: {snow: {colour: '#dfe9f2', rough: 0.9, soft: 0.2}}, parts: [{turned: [[0, 0], [6, 0], [6.4, -0.1], [6.4, -0.3], [0, -0.3]], paint: 'snow', sides: 96}]};

export const scene = {
  seconds: 7, frame: [1280, 720], models: {fox, ground},
  cast: [{name: 'pip', model: 'fox', height: 1, at: [-0.5, 0, 0]}], props: [{name: 'ground', model: 'ground'}],
  acts: [
    {who: 'pip', at: 0.2, look: 'camera'}, {who: 'pip', at: 0.5, gesture: 'wave'}, {who: 'pip', at: 0.5, mood: 'happy'},
    {who: 'pip', at: 2.1, to: [0.55, 0, 0.1], by: 'walk'}, {who: 'pip', at: 4.9, to: [0.4, 0, 0.2], by: 'hop'}, {who: 'pip', at: 5.6, look: 'camera'},
  ],
  shots: [{at: 0, on: 'pip', from: {azimuth: -12, elevation: 7}, size: 0.6, focus: 'pip.face', blur: 0.35, follow: true}],
  look: {sky: '#a9cbe0', bright: 0.25, wind: [1.3, 0, 0.4], lights: [
    {kind: 'panel', at: [-2.4, 3, 2.8], to: [0, 0.5, 0], size: 1.6, power: 230, colour: '#fff1e0'}, {kind: 'panel', at: [3, 1.7, 2.4], to: [0, 0.5, 0], size: 2, power: 90, colour: '#dcebff'}, {kind: 'panel', at: [0.8, 2.6, -2.6], to: [0, 0.6, 0], size: 1.4, power: 170, colour: '#fff6ea'}]},
};
