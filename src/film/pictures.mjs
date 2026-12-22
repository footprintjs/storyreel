/**
 * Stage 29 of the compile: the worlds that are pictures made before a render draws (a world's `pictures`: a 3D scene
 * another program draws, say) — which they are, when each is on screen, and the one way they are made. A frame is one
 * synchronous paint and such a picture takes seconds, so a render makes them first (worldpictures.mjs) and then paints as
 * ever. Its own stage because it needs the row of shots and the recalls, and only a film with such a world has any of it.
 *
 * What was made belongs to the job it was made for, not to the film: a film may be drawn by several jobs at once, at
 * other moments and sizes. So `make` hands it back (`shows`), and whoever draws or keys gives it (worldpictures.mjs ·
 * jobFilm does, for a render's job); with none given, a world draws itself.
 *
 * A world's `pictures` is {from, make(job), key(spans, made)}:
 *   from — a hash of what the pictures are made from, whatever draws them and at any size: an approval locks it.
 *   make({dir, width, fps, times, keep, dryRun, signal, onProgress}) → {files, made, ...said}: its picture at each of
 *     `times` (film seconds) made or found, kept in `dir`; `files` are every file it shows, `made` is whatever it wants
 *     back when it draws, `said` is for the record. `keep` are files the film's other worlds show, never dropped. With
 *     `dryRun` nothing is drawn: `missing` says how many are not there.
 *   key(spans, made) → plain data naming what it shows in [[from, to], …] (film seconds): a kept piece's key holds it.
 * Its `draw(ctx, t, spot, made)` is given the same `made`; undefined where no render draws. It keeps nothing itself.
 *
 * Reads: push, boardEnd, TURN, shots, stages, storyWorld, storyPathName, pictureClock, frame, recallTimes, drawRecalls.
 * Writes: worldPictures ({worlds, make(job), key(paths, spans, shows), frame(ctx, t, options, shows)}, or null when no
 * world has any); as a frame is drawn, shows.
 */
export function picturesStage(state) {
  const {push, boardEnd, TURN, shots, stages, storyWorld, storyPathName, pictureClock, frame, recallTimes, drawRecalls} = state;
  // Each world with pictures: where the recipe names it, and the stretch of the film it is drawn in, its entrance and the next one's included.
  const until = j => (shots[j + 1] ? shots[j + 1].start - shots[j + 1].enter.lead + shots[j + 1].enter.seconds : Infinity);
  const placed = push ? [{world: storyWorld, path: storyPathName, from: 0, to: boardEnd + TURN, last: boardEnd}]
    : shots.flatMap((shot, j) => (shot.world ? [{world: shot.world, path: j === 0 ? storyPathName : `stages[${stages.findIndex(st => st.world === shot.world)}]`, from: j === 0 ? 0 : shot.start - shot.enter.lead, to: until(j), last: Infinity}] : []));
  const worlds = placed.filter(({world}) => world.instance.pictures);
  if (!worlds.length) { state.worldPictures = null; return; }

  /**
   * The moments of `times` a world is drawn at: in its stretch, on the picture's own clock. A blurred frame is painted up to
   * `beside` its moment too, so one that only so reaches the world is shown the end of the stretch it is nearest to. As a
   * freeze ends the picture's clock jumps: what such a frame paints more than a frame from its own moment is asked for as well.
   */
  const momentsOf = ({from, to, last}, times, beside, fps) => {
    const at = t => Math.min(Math.max(pictureClock(t), beside ? from : -Infinity), beside ? to : Infinity, last), far = t => (beside ? [t - beside, t + beside] : []).map(at).filter(x => Math.abs(x - at(t)) * fps > 1);
    return [...new Set(times.filter(t => pictureClock(t + beside) >= from - 1e-6 && pictureClock(t - beside) <= to + 1e-6).flatMap(t => [at(t), ...far(t)]))].sort((a, b) => a - b);
  };

  /** Paint with what was made for one job. A paint is synchronous, so another job's never comes between. */
  const showing = (shows, paint) => { const before = state.shows; state.shows = shows; try { return paint(); } finally { state.shows = before; } };

  state.worldPictures = Object.freeze({
    worlds: Object.freeze(worlds.map(({path, world}) => Object.freeze({path, kit: world.kit, from: world.instance.pictures.from}))),
    /**
     * Every world's pictures at `times` (film seconds; the recalls' are added; each painted up to `beside` it), one world after another: a renderer uses
     * the whole machine. Gives {said: what each says, by its path, shows: what frame and key are given back}. The recall
     * images were drawn when the film was built, before there were pictures: they are drawn again, for this job.
     */
    async make({times, beside = 0, dryRun = false, ...job}) {
      const wanted = [...times, ...recallTimes], asked = worlds.map(w => ({...w, times: momentsOf(w, wanted, beside, job.fps)})).filter(w => w.times.length), files = new Map(), said = [];
      const shows = {worlds: new Map(), recalls: {}, dry: dryRun};
      // With several worlds, what each shows is named first: making one's pictures never drops another's kept ones.
      if (!dryRun && asked.length > 1) for (const w of asked) files.set(w.path, (await w.world.instance.pictures.make({...job, times: w.times, keep: [], dryRun: true})).files);
      for (const w of asked) {
        const {files: own, made, ...rest} = await w.world.instance.pictures.make({...job, times: w.times, keep: [...files].flatMap(([path, list]) => (path === w.path ? [] : list)), dryRun});
        files.set(w.path, own); shows.worlds.set(w.world, made); said.push({path: w.path, kit: w.world.kit, ...rest});
      }
      showing(shows, () => drawRecalls(shows.recalls));
      return {said, shows};
    },
    /** The film at t (picture.mjs · frame) with what was made for a job. */
    frame: (ctx, t, options, shows) => showing(shows, () => frame(ctx, t, options)),
    /** What the worlds among `paths` show in `spans` (film seconds), for a piece's key; undefined when none of them has pictures. */
    key(paths, spans, shows = null) {
      const shown = worlds.filter(w => paths.includes(w.path)).map(w => [w.path, w.world.instance.pictures.key(spans.map(([a, b]) => [Math.min(a, w.last), Math.min(b, w.last)]), shows?.worlds.get(w.world))]);
      return shown.length ? shown : undefined;
    },
  });
}
