/**
 * What of a planned scene is where on the frame, for whoever frames, reads or checks a film without looking at it: each
 * thing's box, the words on the models while they can be read, and what the planner found.
 */
import {boxOf} from 'footprint-story/shot';
import {poseAt, sceneAt} from 'footprint-story/scene3d';
import {facesOf} from '../../render3d/sketch/faces.mjs';

const FRAME = [1600, 900], FACE = '.face';
/** Letters shorter than this (on the 900-high frame), or seen from further round than this share of their width, are texture, not words to read. */
const READ_HEIGHT = 24, READ_WIDTH = 0.4;
/** How often the letters are looked at (s), and how wide one is, as a share of its size. */
const LOOK = 0.25, WIDE = 0.6;

/** Where each thing is at `t` (the scene's clock), furthest first, as a film's regions: a name frames it; `<name>.face` frames a face. */
export function regionsOf(plan, t) {
  const {camera, props} = poseAt(plan, t), where = new Map([...plan.cast.map((c, i) => [c.name, `cast[${i}]`]), ...plan.props.map((p, i) => [p.name, `props[${i}]`])]);
  return sceneAt(plan, plan.moves, t, null).things.filter(thing => !(props[thing.name]?.scale < 0.02))
    .map(thing => ({thing, box: boxOf(thing, camera, FRAME)}))
    .filter(({box}) => box.state === 'seen' && box.x1 > 0 && box.y1 > 0 && box.x0 < FRAME[0] && box.y0 < FRAME[1])
    .sort((a, b) => b.box.depth - a.box.depth)
    .map(({thing: {name}, box: {x0, y0, x1, y1}}) => ({box: [x0, y0, x1, y1], path: where.get(name) ?? where.get(name.slice(0, -FACE.length)), label: name, name}));
}

/** The words on the models while they are large enough, turned enough and wholly on the frame: [{text, path, from, to}] on the scene's clock. Whether something stands before them is not known. */
export function textsOf(built, scene, seconds, drawnAt) {
  const lettered = scene.objects.filter(o => o.solids.some(s => s.kind === 'letters'));
  if (!lettered.length) return [];
  const only = lettered.map(o => ({...scene, objects: [{...o, solids: o.solids.filter(s => s.kind === 'letters')}]}));
  const paths = new Map([...built.plan.cast.map((c, i) => [c.name, `cast[${i}]`]), ...built.plan.props.map((p, i) => [p.name, `props[${i}]`])]), open = new Map(), out = [];
  const readable = f => {
    const high = Math.hypot(...f.down), wide = Math.hypot(...f.across), w = f.text.length * WIDE * wide, left = f.align === 'middle' ? w / 2 : f.align === 'right' ? w : 0;
    const ends = [-left, w - left].map(k => [f.at[0] + f.across[0] / wide * k, f.at[1] + f.across[1] / wide * k]);
    return high >= READ_HEIGHT && wide >= READ_WIDTH * high && f.across[0] * f.down[1] - f.across[1] * f.down[0] > 0 && f.show > 0.5 && ends.every(([x, y]) => x >= 0 && y >= high / 2 && x <= FRAME[0] && y <= FRAME[1] - high / 2);
  };
  for (let k = 0; k * LOOK <= seconds + 1e-6; k++) {
    const t = Math.min(seconds, k * LOOK), frame = drawnAt(t), now = new Set();
    for (const one of only) for (const f of facesOf(one, frame, FRAME)) if (f.text.trim() && readable(f)) {
      const {thing} = one.objects[0], id = `${thing}\n${f.text}`;
      now.add(id);
      if (!open.has(id)) { const line = {text: f.text, path: paths.get(thing), from: t, to: seconds}; open.set(id, line); out.push(line); }
    }
    for (const [id, line] of open) if (!now.has(id)) { line.to = t; open.delete(id); }
  }
  return out.filter(l => l.to > l.from);
}

/** What the planner found, as a kit's notes: each on its entry, at its moment in the film, with its fix. */
export function notesOf(plan, {from}, where) {
  const path = f => (f.shot !== undefined ? `shots[${f.shot}]` : (i => (i >= 0 ? `cast[${i}]` : `props[${Math.max(0, plan.props.findIndex(p => p.name === f.on))}]`))(plan.cast.findIndex(c => c.name === f.on || `${c.name}${FACE}` === f.on)));
  return Object.freeze(plan.findings.map(f => Object.freeze({level: f.level === 'note' ? 'info' : 'warn', path: path(f), message: `${where}: ${f.message} (${(from + f.at).toFixed(2)} s in the film) — ${f.fix}`, fix: f.fix})));
}
