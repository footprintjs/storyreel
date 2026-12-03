/**
 * One canvas's drawn record while a frame is recorded: its marks in the order drawn, each with its box, its alpha, its
 * kinds and the digest of what was drawn under it; and the views of the world sheets laid on it.
 *
 *   tape.open(spec, T)              a mark begins (owned(…)): later calls on this canvas are its own
 *   tape.call(call, T)              one draw call: {kind, box, alpha, said, points, note?} — into the open mark, or,
 *                                   on a canvas that records on its own (a layer, a world's sheet), into an unowned run
 *   tape.close()                    the mark ends
 *   tape.carry(from, place, under)  another canvas's record stamped here (drawImage): its marks keep their names, their
 *                                   boxes taken through `place`, their alpha times the stamp's
 *   tape.marks()                    the frame's marks: [{id, owner, role, box, alpha, kind, sig, note?}]
 *
 * WHY a tape per canvas, carried at drawImage: a kit draws on its world's sheet and StoryReel lays the sheet on the frame
 * under the camera — the same way the review follows words from canvas to canvas (review.mjs · wordsAt). A mark is what
 * was drawn under one name; a name drawn twice in a frame is one mark (its boxes joined, its digests joined), as the
 * record holds one mark a name (footprint-story/choreography · readDrawn).
 *
 * The digest (`sig`): each call's kind, style words and points, the points taken into the mark's own coordinates — the
 * transform in force when its owned(…) began undone, then measured from the mark's first point — and rounded to a
 * hundredth of a pixel. So a mark moved by a translate, or drawn with its coordinates shifted, keeps its digest; a
 * change of colour, text or inner drawing changes it. Its alpha is left out (the record compares alpha on its own).
 */
import {createHash} from 'node:crypto';
import {invert, compose, apply} from './pathlog.mjs';
import {CHOREOGRAPHY} from 'footprint-story/choreography';
import {union} from './extent.mjs';

/** The most marks one canvas's record holds in a frame (footprint-story's CHOREOGRAPHY.mostMarks, 4,096): past it they are counted. */
export const MOST_MARKS = CHOREOGRAPHY.mostMarks.value;
const r2 = v => Math.round(v * 100) / 100 + 0;   // + 0: no -0 in a digest
const hex = text => createHash('sha256').update(text).digest('hex').slice(0, 24);

/** A mark's words for one part (one owned(…) call, or one run of unowned calls): a running digest in its own coordinates. */
class Part {
  constructor(T) { this.inv = invert(T) ?? {a: 1, b: 0, c: 0, d: 1, e: 0, f: 0}; this.origin = null; this.hash = createHash('sha256'); this.calls = 0; }
  /** A call's words: its kind and style, its transform relative to the mark's, its points from the mark's first one. */
  take(call, T) {
    const R = compose(this.inv, T);
    const pts = (call.points ?? []).map(p => (p[0] === 'Z' ? 'Z' : (() => {
      const [x, y] = apply(this.inv, p[1], p[2]);
      if (!this.origin) this.origin = [x, y];
      return `${p[0]}${r2(x - this.origin[0])},${r2(y - this.origin[1])}`;
    })()));
    this.hash.update(`${call.kind}|${call.said}|${[R.a, R.b, R.c, R.d].map(r2).join(',')}|${pts.join(' ')}\n`);
    this.calls += 1;
  }
  done() { return this.hash.digest('hex').slice(0, 24); }
}

export class Tape {
  constructor({records = false} = {}) {
    this.records = records;   // a layer or a world's sheet: what is drawn outside any mark is an unowned mark
    this.entries = []; this.byId = new Map(); this.stack = []; this.run = null;
    this.views = []; this.overflow = 0; this.conflicts = [];
  }
  /** Whether a draw call here now is recorded: inside a mark, or on a canvas that records on its own. */
  get wanted() { return this.stack.length > 0 || this.records; }
  /** A whole canvas cleared: what was drawn is gone (marks still open keep going, from nothing). */
  clear() {
    const open = new Set(this.stack.map(s => s.entry));
    this.entries = this.entries.filter(e => open.has(e));
    for (const e of this.entries) Object.assign(e, {box: null, alpha: -1, kinds: new Set(), notes: new Set(), parts: []});
    this.byId = new Map(this.entries.filter(e => e.id !== null).map(e => [e.id, e]));
    this.run = null; this.views = [];
  }
  /** Marks wholly inside a cleared box are gone. */
  cleared(box) {
    const inside = e => e.box && !this.stack.some(s => s.entry === e) && e.box[0] >= box[0] && e.box[1] >= box[1] && e.box[2] <= box[2] && e.box[3] <= box[3];
    if (!this.entries.some(inside)) return;
    this.entries = this.entries.filter(e => !inside(e));
    this.byId = new Map(this.entries.filter(e => e.id !== null).map(e => [e.id, e]));
    if (this.run && !this.entries.includes(this.run.entry)) this.run = null;
  }
  /** A new entry, or null past MOST_MARKS (counted). */
  add(entry) {
    if (this.entries.length >= MOST_MARKS) { this.overflow += 1; return null; }
    this.entries.push(entry);
    if (entry.id !== null) this.byId.set(entry.id, entry);
    return entry;
  }
  /** The entry for a name, made or found; a name met again with another owner or role is a conflict, said by drawnAt. */
  named(id, owner, role) {
    const was = this.byId.get(id);
    if (was) {
      if (was.owner !== owner || was.role !== role) this.conflicts.push(`"${id}" is drawn twice in one frame, as ${said(was)} and as ${said({owner, role})} — one name, one owner and role`);
      return was;
    }
    return this.add({id, owner, role, box: null, alpha: -1, kinds: new Set(), notes: new Set(), parts: []});
  }
  open(spec, T) {
    const top = this.stack.at(-1)?.entry;
    // a mark opened inside another belongs to it, unless it names its owner itself
    const entry = this.named(spec.id, spec.owner ?? top?.id ?? null, spec.role);
    this.run = null;
    const frame = {entry, part: new Part(T)};
    this.stack.push(frame);
    return frame;
  }
  close(frame) {
    const at = this.stack.lastIndexOf(frame);
    if (at < 0) return;
    for (const f of this.stack.splice(at)) if (f.entry && f.part.calls) f.entry.parts.push(f.part.done());
    this.run = null;
  }
  /** The entry and part a call lands in now, or null. */
  target(T) {
    const top = this.stack.at(-1);
    if (top) return top.entry ? top : null;
    if (!this.records) return null;
    if (!this.run) { const entry = this.add({id: null, owner: null, role: null, box: null, alpha: -1, kinds: new Set(), notes: new Set(), parts: []}); if (!entry) return null; this.run = {entry, part: new Part(T)}; }
    return this.run;
  }
  /** One draw call: {kind, box (device px, or null: nothing painted), alpha, said, points, note?}. */
  call(call, T) {
    const at = this.target(T);
    if (!at) return;
    const e = at.entry;
    at.part.take(call, T);
    if (!call.box) return;   // a call the clip leaves nothing of is in the digest, never in the box, the alpha or the kind
    e.box = union(e.box, call.box);
    e.alpha = Math.max(e.alpha, call.alpha);
    e.kinds.add(call.kind);
    if (call.note) e.notes.add(call.note);
  }
  /**
   * Another canvas's record stamped here. `place(box)` → the box on this canvas (null: outside what the stamp shows), its
   * clip, shadow and filter already in it; `alpha` the stamp's; `map` source px → here (for the views); `notes` what the
   * stamp adds to each mark's note (a composite mode, a filter).
   */
  carry(from, {place, alpha, map, notes = []}) {
    const top = this.stack.at(-1);
    this.run = null;
    for (const e0 of from.finished()) {
      const box = e0.box && place(e0.box);
      if (!box) continue;
      const e = notes.length ? {...e0, notes: new Set([...e0.notes, ...notes])} : e0;
      const a = e.alpha * alpha;
      if (e.id === null && top?.entry) {   // unowned drawing stamped inside a mark is that mark's
        Object.assign(top.entry, {box: union(top.entry.box, box), alpha: Math.max(top.entry.alpha, a)});
        e.kinds.forEach(k => top.entry.kinds.add(k)); e.notes.forEach(n => top.entry.notes.add(n)); top.entry.parts.push(e.sig);
        continue;
      }
      const to = e.id === null ? this.add({id: null, owner: null, role: null, box: null, alpha: -1, kinds: new Set(), notes: new Set(), parts: []})
        : this.named(e.id, e.owner ?? top?.entry?.id ?? null, e.role);
      if (!to) continue;
      Object.assign(to, {box: union(to.box, box), alpha: Math.max(to.alpha, a)});
      e.kinds.forEach(k => to.kinds.add(k)); e.notes.forEach(n => to.notes.add(n)); to.parts.push(e.sig);
    }
    for (const v of from.views) this.views.push({M: compose(map, v.M), alpha: v.alpha * alpha});
    this.overflow += from.overflow;
    this.conflicts.push(...from.conflicts);
  }
  /** Each entry with its digest settled (an open run's part closed into it): [{…entry, sig}]. */
  finished() {
    if (this.run?.part.calls) { this.run.entry.parts.push(this.run.part.done()); this.run.part = new Part({a: 1, b: 0, c: 0, d: 1, e: 0, f: 0}); }
    return this.entries.map(e => ({...e, sig: e.parts.length === 1 ? e.parts[0] : hex(e.parts.join(','))}));
  }
  /** The frame's marks, in the shape footprint-story/choreography · readDrawn reads. Marks that painted nothing are left out. */
  marks() {
    return this.finished().filter(e => e.box && e.alpha >= 0).map(e => {
      const kind = e.kinds.has('opaque') ? 'opaque' : e.kinds.size === 1 ? [...e.kinds][0] : 'path';
      const note = [...e.notes].join('; ');
      return {id: e.id, owner: e.owner, role: e.role, box: e.box.map(r2), alpha: Math.min(1, Math.max(0, +e.alpha.toFixed(3))), kind, sig: e.sig, ...(note ? {note: note.length > 400 ? `${note.slice(0, 399)}…` : note} : {})};
    });
  }
}
const said = ({owner, role}) => `a ${role}${owner ? ` of "${owner}"` : ''}`;
