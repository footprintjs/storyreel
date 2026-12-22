/**
 * A film's pictures made before a render draws it (film/pictures.mjs: a world drawn by another program, a 3D scene say):
 * at exactly the moments the render will show, as wide as it shows them, kept in the folder the video goes to. A render
 * without such a world is untouched: `makePictures` gives null and does nothing.
 *
 *   const made = await makePictures(job)                  every picture there, or the reason it is not, thrown
 *   const seen = await makePictures(job, {dryRun: true})  what is there and what is missing; nothing drawn
 */
import {editFrame} from './edit.mjs';

/** Every moment of the film a render shows, in film seconds: each frame's, the poster's, the one an intro hands over to, and those a rewind plays again. */
export function momentsShown({film, fps, frames, start, poster = null, withIntro = false, edit = null}) {
  const seen = new Set();
  if (edit) for (let f = 0; f < edit.frames; f++) { const s = editFrame(edit, f); for (const side of [s, s.under, s.over]) if (side?.t !== undefined) seen.add(side.t); }
  else for (let f = 0; f < frames; f++) seen.add(start + f / fps);
  if (poster !== null) seen.add(poster);
  if (withIntro) seen.add(0);
  const shown = [...seen];
  for (const r of film.replays ?? []) if (shown.some(t => t >= r.at && t <= r.until)) for (let f = Math.floor(r.from * fps); f <= Math.ceil(r.to * fps); f++) seen.add(Math.max(0, Math.min(film.total, f / fps)));
  return [...seen].sort((a, b) => a - b);
}

/** How many pixels across a picture that fills the film's frame is in this render: the output's, or a crop's, whose window shows part of it larger. */
export function widthShown({width, layout = null, framed = null, framedCuts = null}) {
  const layouts = [framed, ...(framedCuts ?? [])].filter(Boolean);
  return 2 * Math.ceil((layout && layouts.length ? Math.max(...layouts.map(l => l.pixelsAcross)) : width) / 2 - 1e-6);
}

/**
 * Make every picture the job (render.mjs · prepareRender) will show; null for a film with none. `job.pictures` then says
 * what was made, world by world, and the job may draw (its encodeFrames refuses before that).
 */
export async function makePictures(job, {dryRun = false, signal, onProgress} = {}) {
  const {worldPictures} = job.film;
  if (!worldPictures) return null;
  const made = await worldPictures.make({dir: job.dir, width: widthShown(job), fps: job.fps, times: momentsShown(job), dryRun, ...(signal ? {signal} : {}), ...(onProgress ? {onProgress} : {})});
  if (!dryRun) job.pictures = made;
  return made;
}

/** Refuse a job that would draw a world before its pictures are made: a strategy or script of your own that prepares a job itself. */
export function requirePictures(job) {
  if (job.film.worldPictures && !job.pictures) throw new Error(`${job.film.worldPictures.worlds.map(w => w.path).join(', ')}: its pictures are not made yet: use await makePictures(job) after prepareRender(…), before a frame is drawn`);
}
