/**
 * A scene's lights, worked out from its look: the ones it lists, or a set by name placed round its people and sized to
 * them. A set is a starting choice, ours: a key light, a softer one from the other side, and one behind that draws the edge.
 */
const at = (x, y, z) => [x, y, z];

/** Each set, in heights of the tallest person: places round the middle of the cast, sizes, and power per height squared. */
export const LIGHT_SETS = Object.freeze({
  studio: {sky: '#20262f', lights: [
    {kind: 'panel', at: at(-2.4, 3, 2.8), size: 1.6, power: 170, colour: '#fff1e0'}, {kind: 'panel', at: at(3, 1.7, 2.4), size: 2, power: 50, colour: '#cfe2ff'}, {kind: 'panel', at: at(0.8, 2.9, -3), size: 1.4, power: 110, colour: '#e6efff'}]},
  day: {sky: '#a9cbe8', lights: [{kind: 'sun', at: at(-3, 5, 3), size: 0, power: 3.2, colour: '#fff4e2'}]},
  evening: {sky: '#131a2c', lights: [
    {kind: 'panel', at: at(-3, 1.8, 2.2), size: 1.4, power: 130, colour: '#ffb877'}, {kind: 'panel', at: at(3, 2.4, 1.2), size: 2.2, power: 40, colour: '#7fa8ff'}, {kind: 'panel', at: at(0.4, 2.6, -3), size: 1.6, power: 80, colour: '#9db9ff'}]},
});

/** The lights and the sky of a planned scene. Throws, naming the sets, when its look names one there is not. */
export function lightsOf(plan) {
  const {light, lights, sky} = plan.look;
  if (lights) return {lights, sky: sky ?? LIGHT_SETS.studio.sky};
  if (!Object.hasOwn(LIGHT_SETS, light)) throw new Error(`renderScene3d: look.light "${light}" is not one of ${Object.keys(LIGHT_SETS).join(', ')}: name one of them, or list the scene's own in look.lights`);
  const set = LIGHT_SETS[light], round = plan.cast.length ? plan.cast : plan.props, tall = Math.max(...round.map(x => x.height ?? Math.max(...(x.size ?? [1, 1, 1]))));
  const middle = [0, 1, 2].map(i => round.reduce((sum, x) => sum + x.at[i], 0) / round.length), to = [middle[0], middle[1] + tall / 2, middle[2]];
  return {sky: sky ?? set.sky, lights: set.lights.map(l => ({...l, cone: 45, shadow: true, at: l.at.map((v, i) => middle[i] + v * tall), to, size: l.size * tall, power: l.kind === 'sun' ? l.power : l.power * tall * tall}))};
}
