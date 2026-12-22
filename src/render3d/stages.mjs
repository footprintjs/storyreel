/**
 * What each stage of drawing a 3D scene does (the chart, chart.mjs, is wiring only). Each reads the run's wiring (`run`:
 * what the caller gave, and where the stages leave the bulky things) and writes on the scope what it found, in numbers and
 * names: a run's record then says what was drawn, what was there already, and why it stopped.
 *
 * The poses never go on the scope: a frame's is hundreds of numbers and there are thousands of frames, and any of them is
 * worked out again from the plan and its moment.
 */
import {rmSync} from 'node:fs';
import {setImmediate as breath} from 'node:timers/promises';
import {decide} from 'footprintjs';
import {buildScene3d, drawScene3d} from 'footprint-story/scene3d';
import {frameKey, metresOf, setKey} from './keys.mjs';
import {lightsOf} from './lights.mjs';
import {foundFrom} from './port.mjs';

/** How many frames a renderer is handed at a time. WHY not all: a job is a file of every place in every frame, and a long scene's would not fit in memory. */
export const PASS_FRAMES = 240;

/** The planned scene as a renderer is given it: its shapes built once, its lights worked out. */
export const buildShapes = run => s => {
  const plan = structuredClone(s.$getValue('plan')), built = buildScene3d(plan, run.intent.models ?? {}), {lights, sky} = lightsOf(plan);
  run.plan = built.plan; run.built = built;
  run.scene = Object.freeze({paints: built.paints, objects: built.objects, lights, sky, bright: plan.look.bright, metres: metresOf(plan)});
  run.fps = run.asked.fps ?? plan.fps;
  const [w, h] = plan.frame, width = run.asked.width ?? w;
  run.size = [width, 2 * Math.max(1, Math.round(width * h / w / 2))];
  run.times = Array.from({length: Math.max(1, Math.round(plan.seconds * run.fps))}, (_, i) => i / run.fps);
  s.objects = built.objects.length; s.shots = plan.camera.length; s.findings = plan.findings.length; s.frames = run.times.length; s.size = run.size.join(' × '); s.framesPerSecond = run.fps; s.metresPerUnit = run.scene.metres;
};

/** Is the renderer here, and which one is it. */
export const findRenderer = run => async s => {
  const found = foundFrom(run.renderer.name, await s.$call(run.renderer.name, () => run.renderer.find()));
  run.found = found;
  s.renderer = run.renderer.name; s.found = found.found;
  if (found.found) { s.version = found.version; s.fingerprint = found.fingerprint; } else { s.why = found.why; s.fix = found.fix; }
};

export const FOUND_RULES = Object.freeze([{when: {found: {eq: true}}, then: 'found', label: 'the renderer is here'}]);
export const decideFound = () => s => decide(s, FOUND_RULES, {branch: 'missing', label: 'there is nothing to draw with'});
/** Nothing can be drawn: said with what to do about it. */
export const refuseMissing = () => ({why, fix}) => { throw new Error(`renderScene3d: ${why} — ${fix}`); };

/** Every frame named by what it shows, so the same picture is drawn once. A long scene has thousands: whoever waits has a turn every so often. */
export const nameFrames = run => async s => {
  const set = setKey(run.scene, {size: run.size, quality: run.quality, fingerprint: run.found.fingerprint});
  run.store = run.storeFor(run.size); run.first = new Map(); run.keys = []; run.drawn = new Set();
  for (const t of run.times) {
    const key = frameKey(set, drawScene3d(run.built, t));
    run.keys.push(key); if (!run.first.has(key)) run.first.set(key, t);
    if (run.keys.length % 50 === 0) await breath();
  }
  s.set = set; s.quality = run.quality; s.pictures = run.first.size; s.passes = 0; s.landed = 0; s.drew = 0;
};

/** What the store does not have yet. */
export const seeMissing = run => s => {
  run.missing = [...run.first.keys()].filter(key => !run.drawn.has(key) && !run.store.has(key));
  if (s.passes === 0) { run.kept = run.first.size - run.missing.length; s.kept = run.kept; run.progress(); }
  s.missing = run.missing.length;
  s.stuck = s.passes > 0 && s.landed === 0;
};

export const NEXT_RULES = Object.freeze([
  {when: {missing: {eq: 0}}, then: 'done', label: 'every frame is there'},
  {when: {stopped: {eq: true}}, then: 'stuck', label: 'it was asked to stop'},
  {when: {stuck: {eq: true}}, then: 'stuck', label: 'the last pass drew nothing, and another would do the same'},
]);
export const decideNext = run => s => { s.stopped = Boolean(run.signal?.aborted); return decide(s, NEXT_RULES, {branch: 'draw', label: 'some frames are not drawn yet'}); };

/** One pass: the next frames handed to the renderer, each taken into the store as it lands. */
export const drawPass = run => async s => {
  const keys = run.missing.slice(0, PASS_FRAMES), dir = run.store.workFolder(), wanted = new Set(keys);
  let landed = 0;
  const take = (key, file) => { if (!wanted.has(key) || run.drawn.has(key) || !run.store.take(key, file)) return; run.drawn.add(key); landed++; run.progress(); };
  try {
    const frames = keys.map(key => { const {t, ...drawn} = drawScene3d(run.built, run.first.get(key)); return {key, ...drawn}; });
    const {trouble} = await s.$call(run.renderer.name, () => run.renderer.draw({scene: run.scene, frames, dir, size: run.size, quality: run.quality, signal: run.signal, landed: take}));
    s.trouble = trouble ?? (landed < keys.length ? `${run.renderer.name} finished without ${keys.length - landed} of the frames it was given` : null);
  } catch (e) { s.trouble = String(e?.message ?? e); } finally { rmSync(dir, {recursive: true, force: true}); }
  s.passes += 1; s.landed = landed; s.drew += landed;
};

/** It cannot go on: how far it came, and why. What was drawn is kept, so the next run starts from there. */
export const refuseStuck = run => s => {
  const have = run.first.size - run.missing.length;
  throw new Error(`renderScene3d: ${s.stopped ? 'stopped' : `${run.renderer.name} could not draw the rest${s.trouble ? ` (${s.trouble})` : ''}`} — ${have} of ${run.first.size} pictures are drawn and kept, so running it again goes on from there`);
};

/** The frames in the film's order, each the file that shows its moment. */
export const collect = run => s => {
  run.frames = run.keys.map(key => run.store.file(key));
  s.dropped = run.store.prune(run.first.keys());
};
