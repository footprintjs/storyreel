/**
 * A scene's pictures in a film: made by a renderer before the film is drawn (render3d), then shown, each at its moment.
 *
 * A render's frames are on its own grid, and the scene starts where its phrase is said, which is between two frames. The
 * scene's clock is put on the grid (at most half a frame off), so every frame shows a whole-numbered frame of the scene,
 * and a film whose earlier scenes grew shows the same pictures.
 */
import path from 'node:path';
import {createCanvas} from '@napi-rs/canvas';
import {hashOf} from '../../hash.mjs';
import {renderScene3d} from '../../render3d/index.mjs';
import {readPicture} from '../../render3d/png.mjs';

/** Moments a camera freeze or a speed ramp asks for fall between frames: told apart to this many parts of one. */
const PARTS = 4;
/** How far from its moment a picture may be shown, in frames: a motion blur asks beside a frame, and further a wrong picture would pass unseen. */
const NEAR = 2;
/** How many pictures are held ready: a frame may be painted twice (a transition, a spot check). */
const HELD = 2;

export function filmPictures({scene, shown, renderer, quality, width: own, dir: folder, onProgress, from}) {
  let made = null;
  const held = new Map(), local = (t, {offset, step}) => Math.round((t - offset) * step) / step;
  /** The picture at a film second: its file, or null when none was made, or a dry run found it missing. */
  const fileAt = t => {
    if (!made) return null;
    const at = local(t, made), {times, files} = made;
    let lo = 0, hi = times.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (times[mid] < at) lo = mid + 1; else hi = mid; }
    const nearest = lo > 0 && at - times[lo - 1] <= times[lo] - at ? lo - 1 : lo;
    if (Math.abs(times[nearest] - at) * made.fps <= NEAR + 1e-6) return files[nearest];
    if (made.dry) return null;
    throw new Error(`the 3D scene has no picture made for ${t.toFixed(3)} s of the film: use makePictures(job) with the job that is drawn`);
  };
  return {
    from,
    async make({dir, width, fps, times: asked, keep = [], dryRun = false, signal}) {
      const grid = {offset: Math.round(shown.from * fps) / fps, step: fps * PARTS, fps}, times = [...new Set(asked.map(t => local(t, grid)))].sort((a, b) => a - b);
      const across = own ?? width, done = await renderScene3d(scene, {out: folder ?? dir, renderer, width: across, times, quality, keep, dryRun, ...(signal ? {signal} : {}), ...(onProgress && !dryRun ? {onProgress} : {})});
      const files = [...new Set(done.frames)];
      made = {...grid, times, files: done.frames, dry: dryRun}; held.clear();
      return {files, renderer: done.renderer.name, version: done.renderer.version, quality, size: done.size, pictures: files.length, drawn: done.drawn, kept: done.kept, ...(dryRun ? {missing: done.missing} : {})};
    },
    /** What is shown in each span, by the names of its pictures: a name says all a picture shows. */
    key(spans) {
      if (!made) return [from, spans.map(([a, b]) => [a - shown.from, b - shown.from].map(t => Math.round(t * 1000)))];
      return hashOf(spans.map(([a, b]) => made.files.filter((_, i) => made.times[i] >= local(a, made) - 1e-9 && made.times[i] <= local(b, made) + 1e-9).map(file => path.basename(file, '.png'))));
    },
    /** The picture for a film second drawn over the whole 1600×900 sheet; false when there is none, and the caller draws the scene itself. */
    draw(ctx, t) {
      const file = fileAt(t);
      if (file === null) return false;
      if (!held.has(file)) {
        let picture;
        try { picture = readPicture(file); } catch (e) { if (made.dry) return false; throw e; }
        if (held.size >= HELD) held.delete(held.keys().next().value);
        const canvas = createCanvas(picture.width, picture.height), on = canvas.getContext('2d'), image = on.createImageData(picture.width, picture.height);
        image.data.set(picture.data); on.putImageData(image, 0, 0);
        held.set(file, canvas);
      }
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(held.get(file), 0, 0, 1600, 900); ctx.restore();
      return true;
    },
  };
}
