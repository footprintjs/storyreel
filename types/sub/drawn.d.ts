/** The roles a mark may have: footprint-story/choreography's closed list. */
export const DRAWN_ROLES: readonly ('hero' | 'piece' | 'stop' | 'badge' | 'device' | 'route' | 'part' | 'label' | 'keyword' | 'legend' | 'ground')[];
export type DrawnRole = typeof DRAWN_ROLES[number];
/** A mark: a name for a piece, its owner (a part names it; null or left out for a piece of its own), and its role. */
export interface MarkSpec { id: string; owner?: string | null; role: DrawnRole }
/**
 * Draw a named piece: everything `fn` draws on `ctx` is the mark `id` in the drawn record, in its role. `fn` draws inside
 * one save()/restore() — what it sets ends with it, a save it leaves open is closed, also when it throws. A mark opened
 * inside another belongs to it unless it names its owner. Refused before drawing, in words: an id or owner that is no
 * name (1 to 128 letters, none hidden), a role off DRAWN_ROLES, an unknown field, a getter. Returns what `fn` returns.
 */
export function owned<T>(ctx: object, spec: MarkSpec, fn: (ctx: any) => T): T;
/** The largest side a layer may have, and the most pixels it may hold. */
export const LAYER_MOST: 8192;
export const LAYER_MOST_AREA: 16777216;
/**
 * An offscreen canvas that records: what is drawn on it within the frame keeps its names, real boxes and alpha when it
 * is stamped with drawImage (the stamp's alpha multiplied in). A plain canvas stamped instead is one opaque mark.
 */
export function layer(ctx: object, w: number, h: number): any;
/** A mark spec read as owned reads it: frozen {id, owner, role}, or a refusal in words. */
export function readMark(spec: unknown): Readonly<{id: string; owner: string | null; role: DrawnRole}>;
/** One mark of a frame, in the shape footprint-story/choreography · readDrawn reads. */
export interface DrawnMark {
  id: string | null; owner: string | null; role: DrawnRole | null;
  /** Its painted extent [x0, y0, x1, y1] in frame px of the 1600 × 900 frame. */
  box: [number, number, number, number];
  /** globalAlpha × its style's alpha × every layer it was stamped through, 0 to 1. */
  alpha: number;
  kind: 'path' | 'text' | 'image' | 'opaque';
  /** A digest of what was drawn under it in its own coordinates: a pure move keeps it, a change of colour, text or drawing changes it. */
  sig: string;
  note?: string;
}
/** One frame of the drawn record. */
export interface DrawnFrame { t: number; view: {z: number; tx: number; ty: number}; marks: DrawnMark[] }
/** One frame of a film's drawn record at t (painted once, every call recorded). Refused in words when the frame cannot be recorded whole. */
export function drawnAt(film: {frame(ctx: any, t: number): void; total: number}, t: number): DrawnFrame;
/**
 * What a world's drawing cannot say, for the review's choreography check (a world's `choreography`, in a kit that says
 * `marks: true`): footprint-story's plan (movers, reactions, groups, plannedRests, routes in world px, keywords, moments,
 * film, safe) and named framings ({home: {z, tx, ty}}). Two worlds' plans are joined.
 */
export interface WorldChoreography { plan?: Record<string, unknown>; framings?: Record<string, {z: number; tx: number; ty: number}> }
/** film.choreography: every world drawn by a marking kit, by recipe path — its `choreography` (or null) and whether it draws an overlay on the frame (not read: the check says so). */
export type FilmChoreography = readonly {readonly name: string; readonly kit: string; readonly given: WorldChoreography | null; readonly overlay: boolean; /** a planned world's: see sub/choreography.d.ts */ readonly planned?: import('./choreography.js').WorldPlanned}[];
