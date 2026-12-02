/** A point in the kit's own px. */
export type KitPoint = readonly [number, number];
/** The `do` words a drawn piece takes: footprint-story's, as the isometric kit's blocks take them. */
export type KitMoveDo = 'fall' | 'throw' | 'hang' | 'settle' | 'reach' | 'roll' | 'slide' | 'tumble';
/** A recipe's motion entry for a kit that draws its own pieces: what happens, in footprint-story's words; places in the kit's px. */
export interface KitMoveEntry {
  piece: string; do: KitMoveDo;
  /** When it begins: an anchor ["scene", "phrase", seconds after?] or seconds on the film's clock; left out, the film's start. */
  at?: readonly [string, string] | readonly [string, string, number] | {scene: string; phrase: string} | number;
  /** Where its point ends (throw, settle, reach, tumble; a roll or a slide takes to or speed). */
  to?: KitPoint;
  /** A hang's pin. */
  from?: KitPoint;
  /** The line a fall lands on (else the kit's floor); a bouncing throw's floor. */
  floor?: number;
  /** A slide's or a roll's start speed, px a second, its sign the way (+ right), in place of to. */
  speed?: number;
  wrap?: readonly ({wrapper: 'anticipate' | 'follow-through' | 'hold' | 'overshoot'} & Record<string, unknown>)[];
  model?: string | ({name: string} & Record<string, number | string | boolean>);
  /** Critics whose findings this move keeps as meant: shown as accepted, never as a fault. */
  accept?: readonly string[];
}
/** A piece: where its point starts, and its radius and shape when it rolls, tumbles, or touches the floor or a box. */
export type KitPiece = KitPoint | {at: KitPoint; radius?: number; shape?: 'ball' | 'disc' | 'ring' | 'box'};
export interface PlanMovesOptions {
  pieces?: Readonly<Record<string, KitPiece>>;
  /** The frame the kit plans and draws on: [1600, 900] unless given. */
  frame?: KitPoint;
  /** The kit's clock: reads anchors. */
  clock?: {at(anchor: unknown): number} | null;
  /** The kit's floor line (a y): a fall's, unless it writes its own. */
  floor?: number | null;
  /** The solid things in the kit's picture, which footprint-story's contact critic reads. */
  boxes?: readonly {x: number; y: number; w: number; h: number}[];
  /** The kit's stage, for refusals (its context's `where`); the kit's name; the recipe key the moves are under ('motion'). */
  where?: string; kit?: string; path?: string;
}
/** Where a piece is drawn: its point, the body's turn (a roll's or tumble's, kept after), a bounce's squash (area kept), a hang's rope (pin first). */
export interface KitPose {readonly x: number; readonly y: number; readonly angle?: number; readonly squash?: {readonly sx: number; readonly sy: number}; readonly rope?: readonly KitPoint[]}
/** What a critic found, on its entry's path and the seconds its move runs, with the fix; `accepted` when the entry accepts that critic. */
export interface KitMoveFinding {readonly path: string; readonly from: number; readonly to: number; readonly critic: string; readonly level: 'warn' | 'note' | 'accepted'; readonly what: string; readonly fix: string}
export interface KitMovePlan {
  readonly path: string; readonly piece: string; readonly do: KitMoveDo; readonly start: number; readonly seconds: number;
  readonly end: {readonly x: number; readonly y: number}; readonly model: string; readonly reason: string;
  /** The move's pose at film time t, held at its start before and at its end after. */
  at(t: number): KitPose;
}
export interface KitMoveRecord {readonly path: string; readonly piece: string; readonly do: KitMoveDo; readonly at: number; readonly seconds: number; readonly model: string; readonly by: 'usual' | 'named'; readonly reason: string; readonly wrappers: readonly string[]; readonly accepted?: readonly string[]}
export interface KitMoves {
  readonly plans: readonly KitMovePlan[];
  /** Where a piece is at film time t: its starting point until its first move, then its moves, then where the last ended. */
  poseAt(piece: string, t: number): KitPose | null;
  readonly findings: readonly KitMoveFinding[];
  readonly record: readonly KitMoveRecord[];
  readonly summary: readonly {readonly piece: string; readonly do: KitMoveDo; readonly model: string; readonly at: number; readonly seconds: number}[];
  readonly intents: readonly unknown[];
  readonly planned: unknown;
  readonly run: ((options?: {sink?: unknown; recorders?: readonly unknown[]}) => Promise<{snapshot: unknown; differs: string | null}>) | null;
  /** Spread into the kit's compiled world: its moves then reach storyreel check and log --why --motion. Empty with no motion. */
  readonly world: {readonly motionRun?: KitMoves['run']; readonly motionFindings?: readonly KitMoveFinding[]; readonly motionIntents?: readonly unknown[]};
}
/** The moves a kit's own pieces make, each planned by footprint-story's intent decider (the isometric kit's planner). */
export function planMoves(list: readonly KitMoveEntry[] | undefined, options?: PlanMovesOptions): KitMoves;
/** The moments footprint-story checks a move at (its start, its end and 30 a second between). */
export function momentsOf(plan: {start: number; seconds: number}): number[];
export const KIT_FRAME: readonly [1600, 900];
export const MOST_MOVES: number;
export const MOVE_DOS: Readonly<Record<KitMoveDo, Readonly<Record<string, boolean | string>>>>;
export const MOVE_KEYS: readonly string[];
export const MOVE_CRITICS: readonly string[];
export const PIECE_KEYS: readonly string[];
export const PIECE_SHAPES: readonly ('ball' | 'disc' | 'ring' | 'box')[];
/** A ground shadow's numbers: its darkness on the floor, width, spread at height, flatness, the height (in radii) at which it is half as near, its soft edge. */
export const SHADOW: Readonly<{alpha: number; wide: number; spread: number; flat: number; fade: number; soft: number}>;
/** A soft ground shadow under a piece, from its pose: centred under it on the floor, darkest and tightest when it rests, lighter and narrower as it rises. */
export function shadowOf(pose: KitPose, options: {floor: number; radius: number}): {readonly x: number; readonly y: number; readonly rx: number; readonly ry: number; readonly alpha: number; readonly height: number};
/** The shadow drawn: a flat ellipse in `colour` (#rrggbb), fading out at its edge. */
export function drawShadow(ctx: any, shadow: ReturnType<typeof shadowOf>, colour?: string): void;
