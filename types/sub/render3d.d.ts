// footprint-storyreel/render3d — a 3D scene (footprint-story/scene3d) drawn as pictures, and only the frames that need it.
import type {FlowChart} from 'footprintjs';
import type {BuiltScene3d, DrawnScene3d, Place3dFinding, Scene3dFinding, Scene3dIntent, Scene3dPlan} from 'footprint-story/scene3d';

/** From quickest to best: a renderer decides what each means for it. */
export type Quality3d = 'draft' | 'good' | 'best';
export const QUALITIES: readonly Quality3d[];

type Vector = readonly [number, number, number];
export interface SceneLight { readonly kind: string; readonly at: readonly number[]; readonly to?: readonly number[] | null; readonly size: number; readonly power: number; readonly colour: string; readonly cone?: number; /** `false`: it throws none. */ readonly shadow?: boolean }
/** What a renderer is given once: every shape and how it is painted, the lights, and how many metres a unit is drawn as. */
export interface RenderScene {
  /** A paint with a `picture` (true) is a sheet's: which one it shows is told frame by frame (`pictured`), and its own colour shows where the picture is clear. */
  readonly paints: Readonly<Record<string, Omit<BuiltScene3d['paints'][string], 'picture'> & {readonly picture?: true}>>;
  readonly objects: BuiltScene3d['objects']; readonly lights: readonly SceneLight[]; readonly sky: string; readonly bright: number; readonly metres: number;
  /** Every picture the scene shows, by its key: a frame's `pictured` says which. */
  readonly pictures: Readonly<Record<string, ScenePicture>>;
}
/** A picture a sheet shows: a PNG, 8-bit RGB or RGBA. `key` is its name by what it holds; `read()` gives its pixels, four bytes each. */
export interface ScenePicture { readonly key: string; readonly width: number; readonly height: number; readonly bytes: Uint8Array; read(): {readonly width: number; readonly height: number; readonly data: Uint8Array | Uint8ClampedArray} }
/** What sheets show, by the names their models call them: a PNG's path, or its bytes. */
export type Pictures3d = Readonly<Record<string, string | Uint8Array>>;
/** What a renderer is given for each frame: its name, the camera, where everything is, the holes in things, and the picture on each sheet, by its key in `scene.pictures`. */
export type RenderFrame = Omit<DrawnScene3d, 't'> & {readonly key: string; /** Cut open: nothing nearer to the eye than this, straight ahead and in the scene's units, is seen, though it still throws its shadow. Left out, nothing is cut. */ readonly near?: number};
export interface RenderJob {
  readonly scene: RenderScene;
  readonly frames: readonly RenderFrame[];
  /** A folder of the renderer's own, gone when it is done. */
  readonly dir: string;
  readonly size: readonly [number, number];
  readonly quality: Quality3d;
  /** Stop when this does: the caller asked, or a frame could not be kept. */
  readonly signal: AbortSignal;
  /** Say a frame is there, as a whole PNG of `size` somewhere in `dir`: from then on the file is not the renderer's. Never throws. */
  landed(key: string, file: string): void;
}
/** `fingerprint` changes whenever the same job could give other pixels: another version, other code, other fonts. */
export type FoundRenderer = {found: true; version: string; fingerprint: string} | {found: false; why: string; fix: string};
/** What draws. `name` is a short lowercase word; `trouble` is why some frames are missing, or null. */
export interface Renderer3d { readonly name: string; find(how?: {readonly signal?: AbortSignal}): Promise<FoundRenderer> | FoundRenderer; draw(job: RenderJob): Promise<{trouble: string | null}> }

export interface RenderScene3dOptions {
  /** The folder its frames are kept in, and its run for `storyreel log`. */
  out: string;
  renderer: Renderer3d;
  /** What its screens and posters show, by the names the models call them (`{picture: 'poster'}`): PNG files, or their bytes. Each at most 8192 pixels a side. */
  pictures?: Pictures3d;
  /** Pixels across, even (the scene's own frame when left out); the height follows. */
  width?: number;
  /** Frames a second (the scene's own when left out). */
  fps?: number;
  /** Only these moments, in the scene's seconds, in place of every frame: a few to look at, or a film's own. One before 0 or past the end is the scene waiting there. Not beside `fps`. */
  times?: readonly number[];
  quality?: Quality3d;
  /** Frame files of another drawing into the same folder (its `frames`), never dropped to make room. */
  keep?: readonly string[];
  /** Draw nothing: `frames` say where each would be, `missing` how many are not there. Not in the log. */
  dryRun?: boolean;
  signal?: AbortSignal;
  onProgress?(progress: {done: number; of: number}): void;
}
export interface RenderedScene3d {
  /** The file for each frame (or each of `times`), in order. Two moments that look the same share one. */
  frames: string[]; fps: number; size: [number, number];
  /** Pictures drawn now, and those that were there already. */
  drawn: number; kept: number;
  /** Pictures that are not there: 0 unless it was a dry run. */
  missing: number;
  /** What drew them. */
  renderer: {name: string; version: string};
  plan: Scene3dPlan; findings: Scene3dPlan['findings'];
  /** What the run did, step by step. */
  record: Record<string, unknown>[];
  /** Why the run is not in the log, or null. */
  unsaved: string | null;
}
/** Draw a scene. Rejects when it cannot be read, when there is nothing to draw with, or when the renderer cannot go on: what it did draw is kept. */
export function renderScene3d(scene: Scene3dIntent, options: RenderScene3dOptions): Promise<RenderedScene3d>;
/** Flat faces on a canvas, in this process: nothing to install. For judging a scene before it is drawn. */
export function sketchRenderer(): Renderer3d;
/** Blender 4.2 or newer. `blender`: its path, when it is not on the PATH or in its usual place. `processes`: how many draw at once (1). `bloom`: how much bright things spill light, 0–1 (0.15). */
export function blenderRenderer(options?: {blender?: string; processes?: number; fonts?: {plain?: string; mono?: string}; bloom?: number}): Renderer3d;
/** The light sets a scene's `look.light` names, in heights of its tallest person. */
export const LIGHT_SETS: Readonly<Record<'studio' | 'day' | 'evening', {readonly sky: string; readonly lights: readonly {readonly kind: string; readonly at: Vector; readonly size: number; readonly power: number; readonly colour: string}[]}>>;

export interface CheckSheet3dOptions {
  /** The folder the sheet is written in, `<name>.check.png`, with its pictures and its run for `storyreel log`. */
  out: string;
  /** Its title, and its file's name ("scene"). */
  name?: string;
  /** How many metres a unit of the scene is, for the lengths it tells: 1, or 0.01 for one written in centimetres. */
  metres?: number;
  /** What draws it: the sketch when left out. */
  renderer?: Renderer3d;
  /** The sheet's width in pixels, even, 640 at the least (1600): four pictures across. */
  width?: number;
  /** `draft` when left out. */
  quality?: Quality3d;
  pictures?: Pictures3d;
  signal?: AbortSignal;
  onProgress?(progress: {done: number; of: number}): void;
}
/** One thing found: where something is (footprint-story's `checkScene3d`), or what the camera sees (the planner's own). `more` has the words of others like it. */
export type Sheet3dFinding = (Omit<Place3dFinding, 'more'> | (Scene3dFinding & {readonly view?: undefined})) & {readonly more: readonly string[]};
export interface CheckSheet3d {
  /** The sheet, a PNG. */
  file: string;
  /** The verdict and the numbered list, in words. */
  text: string;
  /** The same list as data, the worst first: the numbers on the sheet are its places, from 1. */
  findings: readonly Sheet3dFinding[];
  /** The moments looked at, in the scene's seconds, and the longest stretch between two of them. */
  looked: readonly number[]; every: number;
  /** Its pictures drawn now, and those that were there already. */
  drawn: number; kept: number;
  renderer: {name: string; version: string};
  plan: Scene3dPlan;
  record: Record<string, unknown>[];
  unsaved: string | null;
}
/** Is everything in a scene where it should be, before it is drawn: one picture of it from four sides, at eight moments and close to the first eight faults, and what is wrong in words. Resolves whatever it finds; rejects as `renderScene3d` does. */
export function checkSheet3d(scene: Scene3dIntent, options: CheckSheet3dOptions): Promise<CheckSheet3d>;
/** The chart of one sheet, for reading; checkSheet3d runs it. */
export function sheetChart(run: object): FlowChart;
/** The chart of one drawing, for reading (`describeChart(renderChart({}))`); renderScene3d runs it. */
export function renderChart(run: object): FlowChart;
