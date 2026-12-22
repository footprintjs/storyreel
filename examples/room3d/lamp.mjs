/** A floor lamp with one dial, `on`: its bulb glows with it (footprint-story/model3d). */
export const lamp = {
  paints: {metal: {colour: '#39424e', metal: 0.7}, shade: {colour: '#e2733a'}, light: {colour: '#ffd27a', glow: 0, lit: {on: 8}}},
  dials: {on: 0},
  parts: [
    {turned: [[0, 0], [0.26, 0], [0.26, 0.04], [0, 0.04]], paint: 'metal'}, {bar: [[0, 0.03, 0], [0, 1.25, 0]], thick: 0.03, paint: 'metal'},
    {ball: 0.13, at: [0, 1.3, 0], paint: 'light'}, {turned: [[0.12, 0.26], [0.27, 0]], at: [0, 1.32, 0], paint: 'shade'},
  ],
};
