/**
 * A film's pictures made before a render draws it (film/pictures.mjs: a world drawn by another program, a 3D scene say):
 * at exactly the moments the render will show, as wide as it shows them, kept in the folder the video goes to. A render
 * without such a world is untouched: `makePictures` gives null and does nothing.
 *
 *   const made = await makePictures(job)                  every picture there, or the reason it is not, thrown
 *   const seen = await makePictures(job, {dryRun: true})  what is there and what is missing; nothing drawn
 */
import {editFrame} from './edit.mjs';

/** Each job's film (jobFilm) → the compiled one it shows. */
const compiled = new WeakMap();

/**
 * A compiled film as one job shows it: every frame of it drawn with the pictures made for that job (makePictures), and
 * never another's — a film may be drawn by several jobs at once, each at its own moments and size. The compiled film
 * itself stays as it was: whatever draws it without a job sees its worlds draw themselves. A film with no such world is
 * given back as it is.
 */
export function jobFilm(film) {
  const own = compiled.get(film) ?? film, {worldPictures} = own;
  if (!worldPictures) return film;
  let shows = null;
  const view = Object.freeze({...own, frame: (ctx, t, options) => worldPictures.frame(ctx, t, options, shows), worldPictures: Object.freeze({
    worlds: worldPictures.worlds,
    /** Make them, and show them from now on. A look (dryRun) is shown only until they are made: it never takes their place. */
    async make(job) { const made = await worldPictures.make(job); if (!shows || shows.dry || !job.dryRun) shows = made.shows; return made.said; },
    key: (paths, spans) => worldPictures.key(paths, spans, shows),
  })});
  compiled.set(view, own);
  return view;
}

/** Every moment of the film a render shows, in film seconds: each frame's, the poster's, the one an intro hands over to, and those a rewind plays again. */
export function momentsShown({film, fps, frames, start, poster = null, withIntro = false, edit = null, blur = null}) {
  const seen = new Set(), beside = besideShown({blur, fps});
  if (edit) for (let f = 0; f < edit.frames; f++) { const s = editFrame(edit, f); for (const side of [s, s.under, s.over]) if (side?.t !== undefined) seen.add(side.t); }
  else for (let f = 0; f < frames; f++) seen.add(start + f / fps);
  if (poster !== null) seen.add(poster);
  if (withIntro) seen.add(0);
  const shown = [...seen];
  for (const r of film.replays ?? []) {
    if (!shown.some(t => t + beside >= r.at && t - beside <= r.until)) continue;
    // a blurred frame that only reaches into it, from before or after, shows no more of it than is played in that time at its ends
    const reach = shown.some(t => t >= r.at && t <= r.until) ? Infinity : 1 / fps + 2 * beside * (r.to - r.from) / (r.until - r.at);
    for (let f = Math.floor(r.from * fps); f <= Math.ceil(r.to * fps); f++) if (Math.min(f / fps - r.from, r.to - f / fps) <= reach) seen.add(Math.max(0, Math.min(film.total, f / fps)));
  }
  return [...seen].sort((a, b) => a - b);
}

/** How far beside a frame's own moment the job paints for it, in film seconds: half its shutter's time (paint.mjs · blurMoments). */
export const besideShown = ({blur = null, fps}) => (blur ? blur.shutter / 2 / fps : 0);

/** How many pixels across a picture that fills the film's frame is in this render: the output's, or a crop's, whose window shows part of it larger. */
export function widthShown({width, layout = null, framed = null, framedCuts = null}) {
  const layouts = [framed, ...(framedCuts ?? [])].filter(Boolean);
  return 2 * Math.ceil((layout && layouts.length ? Math.max(...layouts.map(l => l.pixelsAcross)) : width) / 2 - 1e-6);
}

/**
 * Make every picture the job (render.mjs · prepareRender) will show; null for a film with none. `job.pictures` then says
 * what was made, world by world, and the job may draw (its encodeFrames refuses before that). They are this job's own:
 * its film (`job.film`) shows them, and no other job's does.
 */
export async function makePictures(job, {dryRun = false, signal, onProgress} = {}) {
  const {worldPictures} = job.film;
  if (!worldPictures) return null;
  const made = await worldPictures.make({dir: job.dir, width: widthShown(job), fps: job.fps, times: momentsShown(job), beside: besideShown(job), dryRun, ...(signal ? {signal} : {}), ...(onProgress ? {onProgress} : {})});
  if (!dryRun) job.pictures = made;
  return made;
}

/** Refuse a job that would draw a world before its pictures are made: a strategy or script of your own that prepares a job itself. */
export function requirePictures(job) {
  if (job.film.worldPictures && !job.pictures) throw new Error(`${job.film.worldPictures.worlds.map(w => w.path).join(', ')}: its pictures are not made yet: use await makePictures(job) after prepareRender(…), before a frame is drawn`);
}
