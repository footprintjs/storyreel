/**
 * A robot, as parts and dials (footprint-story/model3d): a box body with a screen for a face, on limbs that swing. The
 * planner gives its face and its limbs their numbers; robot3d.mjs and room3d/make.mjs both cast it.
 */
import {faceScreen, robotLimbs} from 'footprint-story/model3d';

const paints = {shell: {colour: '#e8dcc6', metal: 0.2}, orange: {colour: '#e2733a'}, dark: {colour: '#1b2330'}, eyes: {colour: '#7fe0ff', glow: 3}};
const limbs = robotLimbs({
  arms: {at: [0.42, 1.12, 0], long: [0.3, 0.28], thick: [0.13, 0.11]}, legs: {at: [0.17, 0.5, 0], long: [0.24, 0.22], thick: [0.1, 0.12], foot: [0.2, 0.08, 0.04], size: [0.22, 0.13, 0.34]},
  paints: {shell: 'shell', trim: 'orange', joint: 'dark', inset: 'dark'}});
export const robot = {paints, body: limbs.body, parts: [
  {box: [0.7, 0.62, 0.42], at: [0, 0.82, 0], round: 0.08, paint: 'shell'}, {box: [0.3, 0.12, 0.02], at: [0, 0.86, 0.215], round: 0.01, paint: 'orange'},
  {name: 'head', parts: [{box: [0.86, 0.56, 0.5], at: [0, 1.5, 0], round: 0.12, paint: 'shell'}, faceScreen({at: [0, 1.5, 0.25], size: [0.66, 0.36], eye: [0.1, 0.14], rim: 'orange', screen: 'dark', paint: 'eyes'}),
    {bar: [[0, 1.76, 0], [0, 1.94, 0]], thick: 0.03, paint: 'dark'}, {ball: 0.05, at: [0, 1.97, 0], paint: 'eyes'}]},
  ...limbs.parts]};
