/**
 * The recipe's `story.choreography` (src/choreography/): the author writes intent, footprint-story plans it, the kit
 * draws what it is handed. The plan's own shapes are footprint-story's (footprint-story/choreography).
 */
import type {ChoreographyKit, ChoreographyMoment, ChoreographyPlanned} from 'footprint-story/choreography';

/** What a kit that takes a plan says it draws still (`choreography` beside compile), world px. */
export interface KitChoreography {
  things: ChoreographyKit['things'];
  pieces: ChoreographyKit['pieces'];
  /** The canvas font each label and key word is drawn in, and measured in ("600 28px sans-serif"). */
  text?: {label?: string; keyword?: string};
  /** The size, world px, of each text the kit draws its own way (a sign, words fitted to a box): not measured, and handed no `ink` — the kit draws it into the plan's box. */
  measured?: Readonly<Record<string, readonly [number, number]>>;
  /** 'sheet' (left out): the world is the 1600 × 900 sheet, StoryReel lays it under the plan's view. 'kit': the world is `room`, the kit applies now.view in its draw. */
  camera?: 'sheet' | 'kit';
  /** A kit camera's world, [x0, y0, x1, y1] in world px (within footprint-story's worldMost). */
  room?: readonly [number, number, number, number];
  /** Narrowed inside StoryReel's safe area [40, 40, 1560, 700] (frame px). */
  safe?: ChoreographyKit['safe'];
  routeWidth?: number;
}
/** A kit's declaration: an object, or a function of the world's spec. */
export type KitChoreographyDeclaration = KitChoreography | ((spec: any, context: {where: string; theme: unknown}) => KitChoreography);

/** The plan at t as a kit's draw gets it: footprint-story's sample, each label with where its ink goes. */
export interface ChoreographyNow extends Omit<ChoreographyMoment, 'labels'> {
  readonly labels: readonly (ChoreographyMoment['labels'][number] & {/** absent for a text whose size the kit hands (its `measured`) */ readonly ink?: {readonly font: string; readonly origin: readonly [number, number]}})[];
}
/** What a planned kit's compile gets as context.choreography. */
export interface ChoreographyHandle { readonly plan: ChoreographyPlanned; at(t: number): ChoreographyNow }

/** One finding of the planner or the plan's camera, as the film hands it out. */
export interface PlanFindingOut { readonly planner: string; readonly critic: string | null; readonly who: string | null; readonly level: 'warn' | 'note'; readonly message: string; readonly fix: string; readonly at?: number }
/** film.choreographyPlans: every world the recipe plans, by recipe path (present only when one is). `storyreel check` runs each. */
export type FilmChoreographyPlans = readonly {
  readonly name: string; readonly kit: string; readonly mode: 'sheet' | 'kit'; readonly plan: ChoreographyPlanned; readonly findings: readonly PlanFindingOut[];
  readonly paths: {readonly ids: ReadonlyMap<string, string>; readonly root: string; beat(i: number): string};
  run(options?: {sink?: unknown; recorders?: readonly unknown[]}): Promise<{snapshot: unknown; differs: string | null}>;
}[];
/** film.choreography[k].planned: what the drawn check compares the drawing with — the declared things' boxes, the plan at t. */
export interface WorldPlanned { readonly mode: 'sheet' | 'kit'; readonly things: Readonly<Record<string, readonly [number, number, number, number]>>; at(t: number): ChoreographyNow }
