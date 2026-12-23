/** The sheet itself: pictures already drawn, laid out in rows with their words beneath, as one PNG. */
import {createRequire} from 'node:module';
import {wrapWords} from 'footprint-story/layout';
import {ACROSS} from './views.mjs';
import {secs, verdictOf} from './words.mjs';

const {createCanvas, loadImage} = createRequire(import.meta.url)('@napi-rs/canvas');
const PAD = 16, LINE = 19, HEAD = 34, SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const INK = Object.freeze({ground: '#20232a', plain: '#eceef1', dim: '#a9afb9', warn: '#ffb84a', error: '#ff7a6b', note: '#8fc7ff'});
const FONT = Object.freeze({title: `600 21px ${SANS}`, head: `600 16px ${SANS}`, text: `14px ${SANS}`, strong: `600 14px ${SANS}`});

/** How wide a picture on a sheet of `width` is, even as a renderer needs it. */
export const tileOf = width => Math.max(16, Math.floor((width - PAD * (ACROSS + 1)) / ACROSS / 2) * 2);

const wrap = (c, text, width) => wrapWords(text.split(/\s+/).filter(Boolean), width, line => c.measureText(line).width);

/** Moments that show the same picture as the one before them told as one, from when to when. */
function stillsOf(cells) {
  const out = [];
  for (const cell of cells) { const last = out.at(-1); if (last && last.file === cell.file) last.until = cell.t; else out.push({...cell}); }
  return out;
}

/** The words under a picture: [{text, ink, font}]. */
function captionOf(cell, findings) {
  if (cell.kind === 'side') return [{text: cell.side, ink: INK.plain, font: FONT.strong}];
  if (cell.kind === 'moment') return [{text: cell.until === undefined ? secs(cell.t) : `${secs(cell.t)} – ${secs(cell.until)}, the same`, ink: INK.dim, font: FONT.text}];
  const f = findings[cell.n - 1];
  return [{text: `${cell.n}. ${f.message}`, ink: INK[f.level], font: FONT.strong}, ...(f.fix ? [{text: f.fix, ink: INK.dim, font: FONT.text}] : []), ...(f.more.length ? [{text: `and ${f.more.length} more like it`, ink: INK.dim, font: FONT.text}] : [])];
}

/** Corners round the middle of a close picture, where the fault is. */
function corners(c, x, y, w, h) {
  const r = h * 0.3, long = r * 0.35, [mx, my] = [x + w / 2, y + h / 2];
  c.strokeStyle = INK.warn; c.lineWidth = 2; c.beginPath();
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.moveTo(mx + sx * r, my + sy * (r - long)); c.lineTo(mx + sx * r, my + sy * r); c.lineTo(mx + sx * (r - long), my + sy * r); }
  c.stroke();
}

/**
 * The sheet as a PNG. `cells` are the views in order, each with the `file` of its picture; `size` is a picture's [w, h]; `findings`
 * the whole list, of which those with no picture of their own are written at the foot. `width` is the sheet's.
 */
export async function sheetOf({title, cells, findings, report, size: [w, h], width}) {
  const ruler = createCanvas(8, 8).getContext('2d'), of = kind => cells.filter(x => x.kind === kind), side = of('side'), pictured = new Set(of('fault').map(x => x.n));
  const groups = [
    [side.length ? `From four sides, at ${secs(side[0].t)}, cut open in front` : '', side], ['Through the film’s own camera', stillsOf(of('moment'))], ['Up close, where to look', of('fault')],
  ].filter(([, list]) => list.length);
  // measured first, for a canvas has its height from the start
  const rows = [];
  let y = PAD + 30;
  for (const [head, list] of groups) {
    rows.push({head, y}); y += HEAD;
    for (let i = 0; i < list.length; i += ACROSS) {
      const row = list.slice(i, i + ACROSS).map(cell => ({cell, lines: captionOf(cell, findings).flatMap(({text, ink, font}) => { ruler.font = font; return wrap(ruler, text, w).map(line => ({line, ink, font})); })}));
      rows.push({row, y}); y += h + 8 + Math.max(...row.map(x => x.lines.length)) * LINE + PAD;
    }
  }
  ruler.font = FONT.text;
  const rest = findings.flatMap((f, i) => pictured.has(i + 1) ? [] : wrap(ruler, `${i + 1}. ${f.message}${f.fix ? ` → ${f.fix}` : ''}`, width - PAD * 2).map((line, k) => ({line: k ? `    ${line}` : line, ink: INK[f.level]})));
  if (rest.length) { rows.push({head: 'And in words', y}, {rest, y: y + HEAD}); y += HEAD + rest.length * LINE + PAD; }
  const canvas = createCanvas(width, Math.ceil(y)), c = canvas.getContext('2d'), write = (text, x, at, ink, font) => { c.fillStyle = ink; c.font = font; c.fillText(text, x, at); };
  c.fillStyle = INK.ground; c.fillRect(0, 0, width, canvas.height); c.textBaseline = 'top';
  write(title, PAD, PAD, INK.plain, FONT.title);
  const after = PAD + c.measureText(title).width + 14;
  write(verdictOf(findings, report), after, PAD + 5, findings.some(f => f.level !== 'note') ? INK.warn : INK.dim, FONT.text);
  for (const {head, row, rest: words, y: top} of rows) {
    if (head) { write(head, PAD, top + 8, INK.plain, FONT.head); continue; }
    if (words) { words.forEach(({line, ink}, i) => write(line, PAD, top + i * LINE, ink, FONT.text)); continue; }
    for (const [i, {cell, lines}] of row.entries()) {
      const x = PAD + i * (w + PAD);
      c.drawImage(await loadImage(cell.file), x, top, w, h);
      if (cell.kind === 'fault') corners(c, x, top, w, h);
      lines.forEach(({line, ink, font}, k) => write(line, x, top + h + 8 + k * LINE, ink, font));
    }
  }
  return canvas.encode('png');
}
