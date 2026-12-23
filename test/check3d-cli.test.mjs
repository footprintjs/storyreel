// storyreel check3d (src/check3d-cli.mjs): a 3D scene's module checked from the command line, with no project. What the sheet shows is
// test/check-sheet.test.mjs's; here, how the command is read, where a scene comes from, and what it says and exits with.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, realpathSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {readArgs} from '../src/check3d-cli.mjs';
import {pngSize} from '../src/render3d/store.mjs';
import {tempDir} from './tmp.mjs';

const {createCanvas} = createRequire(import.meta.url)('@napi-rs/canvas');
const cli = fileURLToPath(new URL('../src/cli.mjs', import.meta.url)), fixture = pathToFileURL(fileURLToPath(new URL('./fixtures/table3d.mjs', import.meta.url))).href;
const check3d = (cwd, ...args) => spawnSync(process.execPath, [cli, 'check3d', ...args], {cwd, encoding: 'utf8'});
/** A folder with the module `name` in it, and the command run there. */
function folderWith(t, code, name = 'desk.mjs') { const dir = realpathSync(tempDir('check3d', t)); writeFileSync(path.join(dir, name), code); return dir; }

test('the command line is read whole, and what it does not take is said', () => {
  assert.deepEqual(readArgs(['a.mjs']), {file: 'a.mjs', json: false, blender: false, given: {}});
  assert.deepEqual(readArgs(['--json', 'a.mjs', '--out', 'x', '--blender', '--width', '800', '--metres', '.01', '--quality', 'good']), {file: 'a.mjs', json: true, blender: true, given: {out: 'x', width: 800, metres: 0.01, quality: 'good'}});
  for (const [args, says] of [[[], /name the module that gives the scene/], [['a.mjs', 'b.mjs'], /it checks one scene: "a.mjs" or "b.mjs"/], [['a.mjs', '--loud'], /"--loud" is not understood/], [['a.mjs', '--constructor', 'x'], /not understood/], [['a.mjs', '--out'], /--out needs a folder$/],
    [['a.mjs', '--out', '--json'], /--out needs a folder$/], [['a.mjs', '--width', 'wide'], /--width needs a number of pixels, not "wide"/], [['a.mjs', '--metres', '0'], /--metres needs a number, such as 0.01 .*, not "0"/], [['a.mjs', '--metres', '-1'], /--metres needs/]]) assert.match(readArgs(args).problem, says);
});

test('a scene with a floating cup: the list, where the sheet is and how it was made; the same as data; and exit 0, for it was checked', t => {
  const dir = folderWith(t, `import {tableScene} from ${JSON.stringify(fixture)};\nexport const scene = tableScene(0.02);\n`), said = check3d(dir, 'desk.mjs'), file = path.join(dir, 'out', 'desk.check.png');
  assert.equal(said.status, 0, said.stderr);
  assert.equal(said.stdout, `1 thing looks wrong — looked at 5 moments, at most 0.5 s apart\n  1. "cup" floats 2 cm above "table"\n     → lower it 2 cm: its foot at 0.75 high\n${file}\nhow it was made: storyreel log --folder out\n`);
  assert.equal(pngSize(file)[0], 1600);
  const data = JSON.parse(check3d(dir, 'desk.mjs', '--json', '--out', 'other', '--width', '800', '--metres', '10').stdout);
  assert.deepEqual([data.sheet, data.findings.map(f => [f.critic, f.thing, f.message]), data.every, pngSize(data.sheet)[0]], [path.join(dir, 'other', 'desk.check.png'), [['floats', 'cup', '"cup" floats 20 cm above "table"']], 0.5, 800]);
  const log = spawnSync(process.execPath, [cli, 'log', '--folder', 'out'], {cwd: dir, encoding: 'utf8'}); assert.match(log.stdout, /check-scene · 1 thing looks wrong/);
});

test('the scene may be the default, or a function; its pictures are files beside it', t => {
  const dir = folderWith(t, `const print = {paints: {print: {picture: 'art', glow: 1}}, parts: [{sheet: [1, 1], at: [0, 1, 0], paint: 'print'}]};
export default async () => ({seconds: 1, frame: [160, 90], models: {print}, props: [{name: 'poster', model: 'print'}], shots: [{at: 0, on: 'poster', size: 0.8}]});
export const pictures = {art: 'art.png'};\n`, 'poster.mjs');
  writeFileSync(path.join(dir, 'art.png'), createCanvas(8, 8).toBuffer('image/png'));
  const elsewhere = tempDir('check3d', t), {status, stderr} = check3d(elsewhere, path.join(dir, 'poster.mjs'));
  assert.equal(status, 0, stderr); assert.ok(existsSync(path.join(elsewhere, 'out', 'poster.check.png')));
});

test('what cannot be checked is refused with what to do: 2 for the command line, 1 for the scene', t => {
  const dir = folderWith(t, 'export const film = 1;\n', 'none.mjs'); writeFileSync(path.join(dir, 'lost.mjs'), "export const scene = {seconds: 1, props: [{name: 'box', size: [1, 1, 1]}], shots: [{at: 0, on: 'nobody'}]};\n"); writeFileSync(path.join(dir, 'broken.mjs'), 'export const scene = {\n');
  for (const [args, status, says] of [[[], 2, /check3d: name the module/], [['none.mjs', '--loud'], 2, /not understood/], [['lost.mjs', '--width', '100'], 2, /pixels from 640 to 8192/], [['lost.mjs', '--out', ''], 2, /out must be the folder/], [['lost.mjs', '--quality', 'fine'], 2, /quality must be one of draft/],
    [['nowhere.mjs'], 1, /there is no file .*nowhere\.mjs: name the module that gives the scene/], [['none.mjs'], 1, /none\.mjs gives no scene: export it, as in {2}export const scene/], [['lost.mjs'], 1, /nobody/], [['broken.mjs'], 1, /check3d: broken\.mjs, or a file it brings in, cannot be read as a module: Unexpected end of input/]]) {
    const r = check3d(dir, ...args); assert.equal(r.status, status, `${args.join(' ')}: ${r.stderr}`); assert.match(r.stderr, says); assert.equal(r.stdout, '');
  }
  assert.equal(existsSync(path.join(dir, 'out', 'lost.check.png')), false);
});

test('a long list is whole when what reads it is slow, and a file\'s name that is no name for a sheet still gives one', {skip: process.platform === 'win32' && 'a shell of its own'}, t => {
  const dir = folderWith(t, `export const scene = {seconds: 1, frame: [160, 90], props: [{name: 'floor', at: [0, -0.1, 0], size: [40, 0.1, 40]}, ...Array.from({length: 63}, (_, i) => ({name: 'a crate with a name as long as names are, number ' + i, at: [(i % 8) * 0.4, 0, Math.floor(i / 8) * 0.4], size: [0.5, 0.5, 0.5]}))], shots: [{at: 0, on: 'floor', size: 'wide', from: {azimuth: 20, elevation: 40}}]};\n`, '_नि heap (1).mjs');
  const {stdout, stderr} = spawnSync('/bin/sh', ['-c', '"$0" "$1" check3d "_नि heap (1).mjs" --json | (sleep 1; cat)', process.execPath, cli], {cwd: dir, encoding: 'utf8', maxBuffer: 1e8});
  assert.ok(stdout.length > 65536, `${stdout.length} characters: enough to fill a pipe; ${stderr}`);
  const {findings, sheet} = JSON.parse(stdout); assert.ok(findings.length >= 60); assert.equal(path.basename(sheet), 'नि heap 1.check.png');
});

test('--blender draws with Blender, and says what to do where there is none', t => {
  const dir = folderWith(t, `import {tableScene} from ${JSON.stringify(fixture)};\nexport const scene = tableScene();\n`), empty = tempDir('check3d', t);
  const r = spawnSync(process.execPath, [cli, 'check3d', 'desk.mjs', '--blender'], {cwd: dir, encoding: 'utf8', env: {...process.env, STORYREEL_BLENDER: path.join(empty, 'blender')}});
  assert.equal(r.status, 1); assert.match(r.stderr, /checkSheet3d: .*[Bb]lender/);
});

test('its usage is on its own page and among the commands', () => {
  for (const args of [['check3d', '--help'], ['help', 'check3d']]) { const r = spawnSync(process.execPath, [cli, ...args], {encoding: 'utf8'}); assert.equal(r.status, 0); assert.match(r.stdout, /^storyreel check3d <scene\.mjs> .*\n.*a module whose `scene`/); }
  assert.match(spawnSync(process.execPath, [cli, 'help'], {encoding: 'utf8'}).stdout, /\nstoryreel check3d <scene\.mjs>/);
  assert.match(spawnSync(process.execPath, [cli, 'nothing', '--help'], {encoding: 'utf8'}).stderr, /remake, check3d, doctor/);
});
