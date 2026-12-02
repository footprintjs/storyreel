/**
 * Where the focus is: the camera's point and zoom, where on the frame it sits, the named thing's box as the focus eases
 * to it, how focused (0 wide … 1); the current key's thing — its name ("wide" too) and its box at the key, not eased —
 * and the seconds since that key (on, thing and since are null before the first key).
 */
export interface FocusView {cx: number; cy: number; z: number; sx: number; sy: number; box: [number, number, number, number]; w: number; on: string | string[] | null; thing: [number, number, number, number] | null; since: number | null}
/** A focus strategy: shows the picture (paint) for a view. */
export interface FocusStrategy {name?: string; moves?: boolean; show(ctx: any, view: FocusView, paint: (ctx: any) => void, theme: unknown): void}
/** An emphasis strategy: draws the current words. */
export interface EmphasisStrategy {name?: string; draw(ctx: any, t: number, word: {t: number; text: string; next: number; until: number}, theme: unknown, view: FocusView | null): void}
export const FOCUS: Readonly<Record<'camera' | 'spotlight' | 'dim' | 'circle' | 'none', FocusStrategy>>;
/** The circle's marker loop: drawn in `draw` seconds from its key, `margin` px clear of the thing, `width` px thick. */
export const LOOP: Readonly<{draw: number; margin: number; width: number}>;
export const EMPHASIS: Readonly<Record<'pop' | 'label' | 'keyword' | 'corner' | 'none', EmphasisStrategy>>;
/** How much of its contrast the rest keeps under each veil when a focus states no share. */
export const FOCUS_SHARE: Readonly<{dim: number; spotlight: number}>;
/** The shares a focus may state. */
export const SHARE_RANGE: Readonly<{least: number; most: number}>;
/** A keyword's numbers: its size as a share of the frame's height (and the least), its gap and reach from its subject, a letter's width (em), where it may sit, how long it grows and fades. */
export const KEYWORD: Readonly<{share: number; least: number; gap: number; reach: number; em: number; safe: readonly [number, number, number, number]; grow: number; leave: number}>;
/** A pulse's rise and fall, its ring's margin and width. */
export const PULSE: Readonly<{attack: number; decay: number; margin: number; width: number; rings: number; most: number}>;
/** The least share that keeps `ink` readable (4.5:1, or `need`) on `ground` under a veil (the ground's colour unless given); null when full strength does not reach it. */
export function readableShare(colours: {ink: string; ground: string; veil?: string; need?: number}): number | null;
/** Where a keyword stands beside its subject's box (frame px): its box, size, side and whether it found room. */
export function keywordPlace(text: string, subject: readonly [number, number, number, number], options?: {safe?: readonly [number, number, number, number]}): {box: [number, number, number, number]; size: number; side: 'above' | 'right' | 'below' | 'left'; fits: boolean};
/** A small label: ink ground, paper letters, at (x, y) — or set against a right edge (`right`) — scaled by k; returns its width. */
export function chip(ctx: any, text: string, alpha: number, theme: unknown, options?: {x?: number; y?: number; k?: number; right?: number | null}): number;
