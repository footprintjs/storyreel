/**
 * Stage 28 of the compile: the pictures the film takes of itself — the poster (the recipe's chosen frame, which
 * renderFilm bakes in as frame 0) and the recall images (the film's own frames, reused in the recap so the viewer sees
 * what they saw). Its own stage because it is the first to draw the film, so it runs last among the builders: every
 * world was made ready, and every camera placed, before a recall is drawn.
 *
 * Reads: recipe, clock, frame, recalls.
 * Writes: posterAt, recalls (filled), recallTimes, drawRecalls().
 */
import {createCanvas} from '@napi-rs/canvas';

export function stillsStage(state) {
  const {recipe, clock, frame, recalls} = state;
  // A poster: the recipe's chosen frame (a phrase), for the thumbnail (renderFilm bakes it in as frame 0).
  const posterAt = recipe.poster === undefined ? null : clock.at(recipe.poster);

  // Recall images: the film's own frames, reused in the recap so the viewer sees what they saw. Every
  // world was made ready before the pushes were placed (its images decoded), so a recall keeps the loaded picture.
  const moments = Object.entries(recipe.recalls ?? {}).map(([name, ref]) => [name, clock.at(ref)]);
  // Drawn again, from nothing, once a world's pictures are made (pictures.mjs · make): `recalls` is asked for its images as a frame is drawn.
  const drawRecalls = () => {
    for (const [name] of moments) delete recalls[name];
    for (const [name, t] of moments) { const c = createCanvas(1600, 900); frame(c.getContext('2d'), t); recalls[name] = c; }
  };
  drawRecalls();
  Object.assign(state, {posterAt, recallTimes: moments.map(([, t]) => t), drawRecalls});
}
