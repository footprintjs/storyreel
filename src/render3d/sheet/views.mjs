/**
 * What a check sheet shows of a scene, as views to draw: {kind, t, camera?, near?, …}. Three kinds, and why each:
 *
 *   side     who and what the scene is about from its front, right, back and left: a hand that is behind a chest from the front is not
 *            from the side. The view is cut open just before them, so a room's wall does not stand in the way.
 *   moment   the film's own camera at moments spread over the scene: what a viewer sees
 *   fault    close to each of the first eight things the check found, from where it can be seen
 */
import {frameOf} from 'footprint-story/shot';
import {sceneAt} from 'footprint-story/scene3d';

/** Pictures in a row, and how many moments and faults a sheet has at the most: what a person reads at a glance. */
export const ACROSS = 4, MOMENTS = 8, FAULTS = 8;
/** How high the sides are seen from, in degrees, how much of the picture they fill, of its height or, when it is tall, of its width, and how far before them the view is cut, in their own size. */
const HIGH = 10, FILLS = 0.7, CLEAR = 1.2;
const SIDES = Object.freeze({front: 0, right: 90, back: 180, left: -90});

/** Who the scene is about: its cast, and what its shots are on. */
function subjectsOf(plan) {
  const shot = plan.camera.flatMap(s => s.on.map(name => name.replace(/\.face$/, '')));
  return [...new Set([...plan.cast.map(c => c.name), ...shot])];
}

/** The ball that holds them all at t: {at, r}, or null when none of them is there. */
function ballAt(plan, names, t) {
  const things = sceneAt(plan, plan.moves, t, names).things.filter(x => names.includes(x.name)), reach = x => (x.size ? Math.hypot(...x.size) / 2 : x.r);
  if (!things.length) return null;
  const at = [0, 1, 2].map(i => (Math.min(...things.map(x => x.at[i] - reach(x))) + Math.max(...things.map(x => x.at[i] + reach(x)))) / 2);
  return {at, r: Math.max(...things.map(x => Math.hypot(...x.at.map((v, i) => v - at[i])) + reach(x)))};
}

/** The scene from its four sides, half way through it. */
export function sidesOf(plan) {
  const t = plan.seconds / 2, ball = ballAt(plan, subjectsOf(plan), t) ?? ballAt(plan, [...plan.cast, ...plan.props].map(x => x.name), t);
  if (!ball || !(ball.r > 0)) return [];
  const [w, h] = plan.frame, size = FILLS * Math.min(1, w / h);
  return Object.entries(SIDES).map(([side, azimuth]) => {
    const camera = frameOf({on: 'them', from: {azimuth, elevation: HIGH}, size, focus: 'all'}, {things: [{name: 'them', at: ball.at, r: ball.r}]});
    return {kind: 'side', side, t, camera, near: Math.max(camera.distance - ball.r * CLEAR, camera.distance * 0.05)};
  });
}

/** Moments spread evenly over the scene, its first and its last among them, through its own camera; fewer in a scene so short that two would be the same tenth of a second. */
export function momentsOf({seconds}) {
  const last = Math.max(1, Math.min(MOMENTS - 1, Math.floor(seconds * 10 + 1e-6)));
  return Array.from({length: last + 1}, (_, i) => ({kind: 'moment', t: Math.round(seconds * i / last * 1000) / 1000}));
}

/** The first of what was found that can be looked at, each from close by at the moment it was worst. `n` is its number in the whole list, which has others between them. */
export const faultsOf = findings => findings.flatMap((f, i) => (f.view ? [{kind: 'fault', n: i + 1, t: f.at, camera: f.view}] : [])).slice(0, FAULTS);
