export {renderFilm, wholeVideo} from '../index.js';
export type {VideoStrategy} from '../index.js';
/** The motionBlur option, checked: null, or {subframes 2–16, shutter 0.1–1}. */
export function readMotionBlur(v: unknown): {subframes: number; shutter: number} | null;
/** The film's chapters on its own clock: a titled scene starts one, an untitled one goes on with it; with no titles at all, every scene is one by its id. */
export function sceneChapters(scenes: {id: string; title?: string}[], offsets: number[]): [number, string][];
/** The encodes a render can make: 'standard' (quick) and 'high' (for posting). */
export const QUALITIES: readonly ('standard' | 'draft' | 'high')[];
/** A render's defaults: the frame size without a layout, frames a second, and a part's handles (seconds either side of its scenes). */
export const RENDER_DEFAULTS: Readonly<{width: number; height: number; fps: number; handles: number}>;
/** Where a part's own scenes lie on the film clock, exactly (unrounded, held to the film): no handles. */
export function partScenes(film: import('../index.js').Film, part: {scenes: string[]; handles?: number} | {scene: string; handles?: number}): {from: number; to: number};
/** A part with its handles → the render's from/to on the film clock (rounded to the millisecond). */
export function partWindow(film: import('../index.js').Film, part: {scenes: string[]; handles?: number} | {scene: string; handles?: number}): {from: number; to: number};
/** The scenes and beats in a stretch of the film, on its own clock: text to read instead of frames. */
export interface TimelineRow {t: number; kind: 'scene' | 'beat'; scene: string | null; phrase?: string | null; entry?: string | null}
export function partTimeline(film: import('../index.js').Film, window?: {from?: number; to?: number}): TimelineRow[];
/** The same rows with each time on the film clock, exactly (what the review tools name a moment by). */
export function filmTimeline(film: import('../index.js').Film, window?: {from?: number; to?: number}): TimelineRow[];
/** The rows as lines; `time` says each row's time (default: its seconds to the hundredth). */
export function timelineText(rows: TimelineRow[], options?: {time?: (row: TimelineRow) => string}): string;
/** The end of a render, finished or failed: its working files are removed, unless they are in a `work` folder the caller named (renderFilm and makeFilm call it themselves). */
export function closeRender(job: {work?: string; keepWork?: boolean} | null | undefined): void;
/** The captionFiles option, checked: the kinds to write. */
export function readCaptionFiles(v: unknown): ('vtt' | 'srt')[];

/** The moments one frame's motion blur averages: `subframes` spread over `shutter` of the frame, always strictly inside it. */
export function blurMoments(t: number, blur: {subframes: number; shutter: number}, fps: number): number[];
/** The loudness a render is set to when it names none: integrated −16 LUFS, true peak −1.5 dBTP (a release target may name its platform's). */
export const DEFAULT_LOUDNESS: Readonly<{I: -16; TP: -1.5}>;
/**
 * The pictures a job's worlds need, made before it draws (a 3D scene's, say): null for a film with none. renderFilm and
 * makeFilm call it themselves; a script that prepares a job of its own (prepareRender) calls it before `encodeFrames`,
 * which refuses until then. They are the job's own: `job.film` shows them, and no other render of the film does. `dryRun`
 * only says which are missing.
 */
export function makePictures(job: {film: import('../index.js').Film}, options?: {dryRun?: boolean; signal?: AbortSignal; onProgress?(progress: {done: number; of: number}): void}): Promise<{path: string; kit: string; pictures: number; drawn: number; kept: number; missing?: number; [said: string]: unknown}[] | null>;
