/**
 * stops — a small kit that marks everything it draws (footprint-storyreel/drawn · owned), for the choreography check: a
 * hero travels along a route from one stop to the next, each stop with its badge, the route with a plug at each end, a
 * name under each stop. The recipe picks one deliberate fault (`fault`) so each of the ten critics can be shown failing
 * on a film that is otherwise clean — test/drawn-check.test.mjs pins one finding per fault.
 *
 * WHY each piece is wrapped and the kit says `marks: true`: the review cannot see a kit's drawing on its own; owned(…)
 * names each piece (id, owner, role), and `marks: true` asks the review's choreography check to read them. The world's
 * `choreography` hands the critics what the drawing cannot say: the route's way and ports, the key words, the home view.
 */
import {owned} from 'footprint-storyreel/drawn';

/** The faults the recipe may ask for, each aimed at one critic. */
export const FAULTS = Object.freeze({
  'badge-early': 'quiet-stage', 'label-over-stop': 'labels-clear', 'rest-on-stop': 'rest-beside', 'no-plug': 'route-shape', 'plugs-black': 'owner-alpha',
  stray: 'stray-after-hide', 'stop-off-frame': 'home-frame', 'small-hero': 'hero-size', 'short-keyword': 'keyword-hold', 'long-hold': 'rests',
});
const Y = 470, R = 46;
/** Two #rrggbb colours mixed, u of the way from a to b. */
const mix = (a, b, u) => `#${[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - u) + parseInt(b.slice(i, i + 2), 16) * u).toString(16).padStart(2, '0')).join('')}`;

export const stopsKit = {name: 'stops', story: {context: true, marks: true, compile(spec, {clock, where}) {
  const fault = spec.fault ?? null;
  // When the hero leaves and arrives: phrases the recipe names (`leaves`, `arrives`), never seconds in the code. The stop
  // it reaches is named once it has settled (0.15 s, the choreography critics' settle gap) and lights after its name.
  const LEAVE = clock.at(spec.leaves), ARRIVE = clock.at(spec.arrives), NAME = ARRIVE + .15, LIGHT = NAME + .6, LIT = LIGHT + 2;
  if (!(ARRIVE > LEAVE)) throw new Error(`${where}: stops arrives (${ARRIVE.toFixed(2)} s) comes after leaves (${LEAVE.toFixed(2)} s) — name a later phrase in arrives`);
  if (fault !== null && !(fault in FAULTS)) throw new Error(`${where}: stops fault is one of ${Object.keys(FAULTS).join(', ')} — not ${JSON.stringify(fault)}`);
  const A = {id: 'a', x: 260}, B = {id: 'b', x: fault === 'stop-off-frame' ? 1530 : 1250};
  const out = [A.x + R, Y], into = [B.x - R, Y];
  const W = fault === 'small-hero' ? 100 : 150, H = W * .6;
  const startX = A.x + 150, endX = fault === 'rest-on-stop' ? B.x : B.x - R - W / 2 - 20;
  /** The hero's middle at t: linear along its way (it never stops in the opening), but for the long hold. */
  const heroX = t => {
    const u = Math.max(0, Math.min(1, (t - LEAVE) / (ARRIVE - LEAVE)));
    if (fault !== 'long-hold') return startX + (endX - startX) * u;
    const hold = [LEAVE + 1.25, LEAVE + 2.65], at = s => (s - LEAVE) / (ARRIVE - LEAVE - (hold[1] - hold[0]));   // the same way, with a stop
    const v = t < hold[0] ? at(t) : t < hold[1] ? at(hold[0]) : at(t - (hold[1] - hold[0]));
    return startX + (endX - startX) * Math.max(0, Math.min(1, v));
  };
  const routeAlpha = t => (fault === 'plugs-black' && t >= LIGHT ? .07 : fault === 'stray' && t >= LIGHT ? 0 : 1);
  /** How far stop B's badge has lit, 0 to 1: it warms from grey to amber once the hero has settled (early, for the fault). */
  const badgeLit = (stop, t) => (stop !== B ? 0 : fault === 'badge-early' ? (t >= LEAVE + 1.75 ? 1 : 0) : Math.max(0, Math.min(1, (t - LIGHT) / (LIT - LIGHT))));
  // the first name comes in as the film opens, before the hero leaves (so the record opens on neither a still screen nor a flight)
  const names = [{id: 'name-a', text: 'Stop A', at: [A.x - 70, Y + 120], from: 0, fade: .2}, {id: 'name-b', text: 'Stop B', at: fault === 'label-over-stop' ? [B.x - 40, Y + 12] : [B.x - 70, Y + 120], from: NAME, fade: .6}];

  function drawStop(ctx, s, t) {
    owned(ctx, {id: `stop-${s.id}`, role: 'stop'}, () => { ctx.fillStyle = '#2d5c9a'; ctx.beginPath(); ctx.arc(s.x, Y, R, 0, 2 * Math.PI); ctx.fill(); });
    owned(ctx, {id: `badge-${s.id}`, owner: `stop-${s.id}`, role: 'badge'}, () => {
      ctx.fillStyle = mix('#55606b', '#a14d00', badgeLit(s, t)); ctx.beginPath(); ctx.arc(s.x + 40, Y - 40, 16, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '700 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(s.id.toUpperCase(), s.x + 40, Y - 34);
    });
  }
  return {
    hang: 1,
    // what the drawing cannot say: the route's way and ports (world px), the key word, the home view
    choreography: {plan: {routes: [{id: 'route', from: 'a.out', to: 'b.in', points: [out, into], width: 6}], ...(fault === 'short-keyword' ? {keywords: [{id: 'go', text: 'GO', rides: 'hero'}]} : {})},
      framings: {home: {z: 1, tx: 0, ty: 0}}},
    draw(ctx, t) {
      owned(ctx, {id: 'ground', role: 'ground'}, () => { ctx.fillStyle = '#f6f1e7'; ctx.fillRect(0, 0, 1600, 900); });
      owned(ctx, {id: 'route', role: 'route'}, () => {
        ctx.globalAlpha = routeAlpha(t); ctx.strokeStyle = '#33404d'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(...out); ctx.lineTo(...into); ctx.stroke();
      });
      for (const [id, [x, y]] of [['plug-a', out], ['plug-b', into]]) {
        if (fault === 'no-plug' && id === 'plug-b') continue;
        // a plug fades with its route — unless the fault draws it at its own alpha (the bug the design was written for)
        owned(ctx, {id, owner: 'route', role: 'part'}, () => { ctx.globalAlpha = fault === 'plugs-black' || fault === 'stray' ? .8 : routeAlpha(t); ctx.fillStyle = '#111'; ctx.fillRect(x - 7, y - 7, 14, 14); });
      }
      drawStop(ctx, A, t); drawStop(ctx, B, t);
      for (const n of names) {
        if (t < n.from) continue;
        owned(ctx, {id: n.id, role: 'label'}, () => { ctx.globalAlpha = Math.min(1, (t - n.from) / n.fade); ctx.fillStyle = '#1d2733'; ctx.font = '600 34px sans-serif'; ctx.fillText(n.text, ...n.at); });
      }
      const x = heroX(t);
      owned(ctx, {id: 'hero', role: 'hero'}, () => { ctx.fillStyle = '#c8553d'; ctx.beginPath(); ctx.roundRect(x - W / 2, Y - 80 - H / 2, W, H, 14); ctx.fill(); });
      if (fault === 'short-keyword' && t >= LIGHT + .05 && t < LIGHT + .45) owned(ctx, {id: 'go', owner: 'hero', role: 'keyword'}, () => { ctx.fillStyle = '#1d2733'; ctx.font = '800 30px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('GO', x, Y - 150); });
    },
  };
}}};
