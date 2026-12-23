// A table and a cup in a room, for the check sheet's tests: the cup stands `up` metres over the table's top, which is at 0.75.
const table = {paints: {wood: '#8a5a33'}, parts: [{box: [1.2, 0.05, 0.7], at: [0, 0.725, 0], paint: 'wood'}, ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({box: [0.05, 0.7, 0.05], at: [x * 0.55, 0.35, z * 0.3], paint: 'wood'}))]};
const cup = {paints: {clay: '#ff2020'}, parts: [{turned: [[0, 0], [0.04, 0], [0.04, 0.1], [0, 0.1]], paint: 'clay'}]};
/** Four walls as one model, blue: from outside, each stands before the table. */
const walls = {paints: {blue: '#2030ff'}, parts: [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([x, z]) => ({box: x ? [0.1, 2.4, 4.2] : [4.2, 2.4, 0.1], at: [x * 2.1, 1.2, z * 2.1], paint: 'blue'}))};

export const tableScene = (up = 0, more = {}) => ({seconds: 2, fps: 10, frame: [160, 90], models: {table, cup, walls},
  props: [{name: 'floor', at: [0, -0.1, 0], size: [6, 0.1, 6]}, {name: 'table', model: 'table'}, {name: 'cup', model: 'cup', at: [0, 0.75 + up, 0]}],
  shots: [{at: 0, on: ['table', 'cup'], from: {azimuth: 20, elevation: 15}, size: 0.6}], ...more});
export const inRoom = scene => ({...scene, props: [...scene.props, {name: 'walls', model: 'walls'}]});
