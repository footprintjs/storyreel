// footprint-storyreel/kits/scene3d — a 3D scene as a world of a film: written as data, timed by the voice, drawn by a renderer.
import type {Act3d, CastMember, Prop3d, Scene3dIntent, Shot3d} from 'footprint-story/scene3d';
import type {Model3d} from 'footprint-story/model3d';
import type {Beat, ContextKit, KitContext, StoryWorld} from '../index.js';
import type {Pictures3d, Quality3d, Renderer3d} from './render3d.js';

/** When something happens in the scene: a phrase the voice says while it is on screen, or seconds after the scene starts. */
export type Moment3d = Beat | number;
type Timed<T> = T extends unknown ? Omit<T, 'at' | 'seconds'> & {
  readonly at: Moment3d;
  readonly seconds?: number;
  /** When it is done, in place of `seconds`. */
  readonly until?: Moment3d } : never;
/** A view of the scene (footprint-story's `Shot3d`), timed by the voice. The first shot's `at` may be left out: it is there from the start. */
export type SceneShot = Omit<Timed<Shot3d>, 'at'> & {readonly at?: Moment3d};
/** What someone or something does (footprint-story's `Act3d`), timed by the voice. */
export type SceneAct = Timed<Act3d>;
/**
 * A 3D world's spec (beside `kit: 'scene3d'`): footprint-story's scene without what the film already says — how long it is,
 * its frame, its frames a second and its words — and without its models, which the kit is given.
 */
export interface Scene3dSpec {
  kit?: 'scene3d';
  cast?: readonly CastMember[];
  props?: readonly Prop3d[];
  look?: Scene3dIntent['look'];
  shots: readonly SceneShot[];
  acts?: readonly SceneAct[];
}
export interface Scene3dKitOptions {
  /** What things look like, by the name a thing calls its `model` (footprint-story/model3d). */
  models?: Readonly<Record<string, Model3d>>;
  /** What their screens and posters show, by the name a paint calls its `picture`: PNG files, or their bytes. Read as a film is compiled. */
  pictures?: Pictures3d;
  /** What draws the pictures: `blenderRenderer(…)`, or `sketchRenderer()` (the default: flat faces, for a draft). */
  renderer?: Renderer3d;
  /** `'good'` when left out. */
  quality?: Quality3d;
  /** Pixels across a picture, even; left out, as fine as the render shows it. */
  width?: number;
  /** The folder its pictures are kept in, when several videos share them; left out, the video's own. */
  dir?: string;
  onProgress?(progress: {done: number; of: number}): void;
}
/** The kit: pass it in `kits`; a world stage or the story names it (`kit: 'scene3d'`). */
export function scene3dKit(options?: Scene3dKitOptions): ContextKit;
/** The world itself, for a kit of your own that wraps this one: its models, a renderer and a quality are given. */
export function compileScene3d(spec: Scene3dSpec, context: KitContext, options: Required<Pick<Scene3dKitOptions, 'models' | 'renderer' | 'quality'>> & Pick<Scene3dKitOptions, 'pictures' | 'width' | 'dir' | 'onProgress'>): StoryWorld;
