/**
 * A kit that flies its own camera (camera: 'kit'): a map twice the sheet's width, three stops on it, a hero riding from
 * the first to the last, and a close on the middle one. The world is the kit's room [0, 0, 3200, 900]; the planner's home
 * zooms out under 1 to hold it, and the close goes in to the planner's most. The kit applies the plan's view itself
 * (now.view) before it draws; `wrongView: true` in its spec draws under another (40 px off), which the drawn check's view
 * cross-check finds. Its names are short and set in a font that leaves room beneath each stop at any plausible glyph width
 * (the test plans it with every text measured up to 1.3 × wider: test/fixtures/widen.mjs). For test/choreography-kit-camera.test.mjs (case table C17, C18, C19).
 */
import {owned} from 'footprint-storyreel/drawn';

const Y = 450, R = 80, ROOM = [0, 0, 3200, 900];
export const STOPS = Object.freeze([{id: 'a', x: 300}, {id: 'b', x: 1600}, {id: 'c', x: 2900}]);

export const mapKit = {name: 'map', story: {context: true, marks: true,
  choreography: spec => ({camera: 'kit', room: spec.room ?? ROOM,
    things: Object.fromEntries(STOPS.map(s => [s.id, {role: 'stop', box: [s.x - R, Y - R, s.x + R, Y + R], ports: {in: [s.x - R, Y], out: [s.x + R, Y]}}]).concat(spec.outside ? [['far', {role: 'device', box: [3300, 100, 3400, 200]}]] : [])),
    pieces: {hero: {role: 'hero', size: [360, 216]}}, text: {label: '600 48px sans-serif'}}),
  compile(spec, {choreography}) {
    const {plan} = choreography, off = spec.wrongView ? 40 : 0;
    return {hang: 1, draw(ctx, t, spot, now) {
      const v = now.view;
      ctx.save(); ctx.transform(v.z, 0, 0, v.z, v.tx + off, v.ty);   // the plan's view, applied by the kit: frame = world × z + [tx, ty]
      owned(ctx, {id: 'ground', role: 'ground'}, () => { ctx.fillStyle = '#eef0e6'; ctx.fillRect(...ROOM.slice(0, 2), ROOM[2] - ROOM[0], ROOM[3] - ROOM[1]); });
      for (const r of plan.routes) owned(ctx, {id: r.id, role: 'route'}, () => { ctx.strokeStyle = '#33404d'; ctx.lineWidth = r.width; ctx.beginPath(); r.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); });
      for (const r of plan.routes) for (const [k, [x, y]] of [[0, r.points[0]], [1, r.points.at(-1)]]) owned(ctx, {id: `${r.id}.plug-${k}`, owner: r.id, role: 'part'}, () => { ctx.fillStyle = '#111'; ctx.fillRect(x - 10, y - 10, 20, 20); });
      for (const s of STOPS) owned(ctx, {id: s.id, role: 'stop'}, () => { ctx.fillStyle = '#2d5c9a'; ctx.beginPath(); ctx.arc(s.x, Y, R, 0, 2 * Math.PI); ctx.fill(); });
      for (const l of now.labels) if (l.alpha > 0) owned(ctx, {id: l.id, role: l.role}, () => { ctx.globalAlpha = l.alpha; ctx.fillStyle = '#1d2733'; ctx.font = l.ink.font; ctx.fillText(l.text, ...l.ink.origin); });
      for (const p of now.pieces) if (p.alpha > 0) owned(ctx, {id: p.id, role: p.role}, () => { ctx.globalAlpha = p.alpha; ctx.fillStyle = '#c8553d'; ctx.fillRect(p.box[0], p.box[1], p.box[2] - p.box[0], p.box[3] - p.box[1]); });
      ctx.restore();
    }};
  }}};
