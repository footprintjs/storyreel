/**
 * stops — a small kit drawn from a plan: a hero travels a route from one stop to the next, each stop with its badge,
 * the route with a plug at each end, a name under each stop. The recipe writes the intent (story.choreography: who goes
 * where on which phrase, which name shows when) and footprint-story plans it; this kit says only what it draws still
 * (`choreography` beside compile: the stops, their badges and ports, the hero's size, the font of a name) and draws
 * what the plan hands its draw at t. It works out no time and no place of its own.
 *
 * WHY each piece is wrapped and the kit says `marks: true`: the review reads what a kit draws only through owned(…), and
 * each mark is named by the plan's own id ("hero", "a", "a→b", "name-b"), so the critics read the plan's routes and key
 * words against the marks of the same names, with no mapping. The recipe may pick one deliberate fault (`fault`): the
 * kit then draws against the plan, or declares a layout the plan must warn about — so each critic, and the plan's own
 * check, can be shown finding it (test/choreography-example.test.mjs pins one finding per fault).
 */
import {owned} from 'footprint-storyreel/drawn';

/** The faults the recipe may ask for, each aimed at one critic (or, where the plan prevents it, at the plan's own check). */
export const FAULTS = Object.freeze({
  'badge-early': 'quiet-stage', 'label-over-stop': 'labels-clear', 'rest-on-stop': 'rest-beside', 'no-plug': 'route-shape', 'plugs-black': 'owner-alpha',
  stray: 'stray-after-hide', 'stop-off-frame': 'camera', 'small-hero': 'hero-size', 'short-keyword': 'keyword-hold', 'long-hold': 'rests',
});
const Y = 470, R = 60;
/** Two #rrggbb colours mixed, u of the way from a to b. */
const mix = (a, b, u) => `#${[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - u) + parseInt(b.slice(i, i + 2), 16) * u).toString(16).padStart(2, '0')).join('')}`;
const clamp01 = v => Math.max(0, Math.min(1, v));

/** Where the stops stand on the sheet (the one layout the kit owns), as the plan reads them: world px, the sheet's own. */
function layoutOf(fault) {
  const stops = [{id: 'a', x: 300}, {id: 'b', x: fault === 'stop-off-frame' ? 1520 : 1300}];
  const things = {};
  for (const s of stops) {
    things[s.id] = {role: 'stop', box: [s.x - R, Y - R, s.x + R, Y + R], ports: s.id === 'a' ? {out: [s.x + R, Y]} : {in: [s.x - R, Y]}};
    things[`badge-${s.id}`] = {role: 'badge', owner: s.id, box: [s.x + 34, Y - 66, s.x + 66, Y - 34]};
  }
  const w = fault === 'small-hero' ? 100 : 150;
  return {stops, things, pieces: {hero: {role: 'hero', size: [w, w * .6]}}, text: {label: '600 28px sans-serif', keyword: '800 30px sans-serif'}};
}

export const stopsKit = {name: 'stops', story: {context: true, marks: true,
  // what the kit draws still, for the planner: plain data, world px (the sheet's)
  choreography: spec => { const {things, pieces, text} = layoutOf(spec.fault ?? null); return {things, pieces, text}; },
  compile(spec, {where, choreography}) {
    const fault = spec.fault ?? null;
    if (fault !== null && !(fault in FAULTS)) throw new Error(`${where}: stops fault is one of ${Object.keys(FAULTS).join(', ')} — not ${JSON.stringify(fault)}`);
    const {plan} = choreography, {stops} = layoutOf(fault), route = plan.routes[0];
    // the badge at "b" lights once its name is whole (the plan's time), warming over 2 s; early, for the fault
    const named = plan.callouts.find(c => c.id === 'name-b'), flight = plan.movers[0];
    const LIGHT = named ? named.whole : Infinity, EARLY = (flight.leaves + flight.arrives) / 2;
    const lit = (s, t) => (s.id !== 'b' ? 0 : fault === 'badge-early' ? (t >= EARLY ? 1 : 0) : clamp01((t - LIGHT) / 2));
    const routeAlpha = t => (fault === 'plugs-black' && t >= LIGHT ? .07 : fault === 'stray' && t >= LIGHT ? 0 : 1);
    // the long hold: the hero stops for 1.4 s half way (the plan never asked for it), then makes up the time
    const held = (box, t) => {
      if (fault !== 'long-hold' || !(t > flight.leaves && t < flight.arrives + 1.4)) return box;
      const way = route.points, x0 = way[0][0], x1 = way.at(-1)[0], u = clamp01((t < flight.leaves + .7 ? t - flight.leaves : t < flight.leaves + 2.1 ? .7 : t - flight.leaves - 1.4) / (flight.arrives - flight.leaves));
      const cx = x0 + (x1 - x0) * u, w = box[2] - box[0];
      return [cx - w / 2, box[1], cx + w / 2, box[3]];
    };
    return {hang: 1,
      draw(ctx, t, spot, now) {
        owned(ctx, {id: 'ground', role: 'ground'}, () => { ctx.fillStyle = '#f6f1e7'; ctx.fillRect(0, 0, 1600, 900); });
        owned(ctx, {id: route.id, role: 'route'}, () => {
          ctx.globalAlpha = routeAlpha(t); ctx.strokeStyle = '#33404d'; ctx.lineWidth = route.width; ctx.lineJoin = 'round';
          ctx.beginPath(); route.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
        });
        for (const [id, [x, y]] of [['plug-a', route.points[0]], ['plug-b', route.points.at(-1)]]) {
          if (fault === 'no-plug' && id === 'plug-b') continue;
          // a plug fades with its route — unless the fault draws it at its own alpha
          owned(ctx, {id, owner: route.id, role: 'part'}, () => { ctx.globalAlpha = fault === 'plugs-black' || fault === 'stray' ? .8 : routeAlpha(t); ctx.fillStyle = '#111'; ctx.fillRect(x - 7, y - 7, 14, 14); });
        }
        for (const s of stops) {
          owned(ctx, {id: s.id, role: 'stop'}, () => { ctx.fillStyle = '#2d5c9a'; ctx.beginPath(); ctx.arc(s.x, Y, R, 0, 2 * Math.PI); ctx.fill(); });
          owned(ctx, {id: `badge-${s.id}`, owner: s.id, role: 'badge'}, () => {
            ctx.fillStyle = mix('#55606b', '#a14d00', lit(s, t)); ctx.beginPath(); ctx.arc(s.x + 50, Y - 50, 16, 0, 2 * Math.PI); ctx.fill();
          });
        }
        for (const l of now.labels) {
          if (!(l.alpha > 0)) continue;
          if (fault === 'short-keyword' && l.role === 'keyword' && t >= plan.callouts.find(c => c.id === l.id).whole + .1) continue;   // cut short, against the plan
          const over = fault === 'label-over-stop' && l.id === 'name-b';
          owned(ctx, {id: l.id, role: l.role, ...(l.owner ? {owner: l.owner} : {})}, () => {
            ctx.globalAlpha = l.alpha; ctx.fillStyle = '#1d2733'; ctx.font = l.ink.font;
            ctx.fillText(l.text, ...(over ? [1300 - 40, Y + 10] : l.ink.origin));
          });
        }
        for (const p of now.pieces) {
          if (!(p.alpha > 0)) continue;
          const atStop = fault === 'rest-on-stop' && !p.travelling && t >= flight.arrives;
          const box = atStop ? [1300 - (p.box[2] - p.box[0]) / 2, Y - (p.box[3] - p.box[1]) / 2, 1300 + (p.box[2] - p.box[0]) / 2, Y + (p.box[3] - p.box[1]) / 2] : held(p.box, t);
          owned(ctx, {id: p.id, role: p.role}, () => { ctx.globalAlpha = p.alpha; ctx.fillStyle = '#c8553d'; ctx.beginPath(); ctx.roundRect(box[0], box[1], box[2] - box[0], box[3] - box[1], 14); ctx.fill(); });
        }
      },
    };
  }}};

/**
 * The recipe with one deliberate fault: the kit's own spec key (`fault`), and for a key word cut short, the key word the
 * plan places (on the hero, as the stop answers) — the kit then draws it for a moment only, against the plan.
 */
export function withFault(recipe, fault) {
  if (!fault) return recipe;
  const story = {...recipe.story, fault, choreography: {...recipe.story.choreography}};
  if (fault === 'short-keyword') story.choreography.beats = [...story.choreography.beats, {keyword: 'go', text: 'GO', on: 'hero', at: ['trip', 'it answers']}];
  return {...recipe, story};
}
