// Copied into the temporary consumer by CI. Check the actual installed graph before reading its record.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, realpathSync} from 'node:fs';

const read = file => JSON.parse(readFileSync(file, 'utf8'));
const {packages} = read('package-lock.json');
const [engine, reader] = process.argv.slice(2);
const versions = {'footprint-story': '0.56.1', footprintjs: engine, foottrace: reader};
// Every pair the workflow installs, and no other.
assert.ok(['14.11.0 3.3.1', '15.0.0 3.3.1', '16.0.0 4.6.2', '17.0.0 4.6.3'].includes(`${engine} ${reader}`));
assert.deepEqual(read('owners.json').map(p => p.location).sort(), Object.keys(versions).map(name => 'node_modules/' + name));
for (const [name, version] of Object.entries(versions)) {
  const root = 'node_modules/' + name;
  const pkg = read(root + '/package.json');
  assert.equal(realpathSync(root), process.cwd() + '/' + root);
  assert.equal(pkg.name, name);
  assert.equal(pkg.version, version);
  assert.equal(packages[root].version, version);
  const sri = execFileSync('npm', ['view', name + '@' + version, 'dist.integrity'], {encoding: 'utf8'}).trim();
  assert.match(sri, /^sha512-[A-Za-z0-9+/]{86}==$/);
  assert.equal(packages[root].integrity, sri);
  console.log(name, version, sri);
}

// Compile the published example and trace a line back through a saved snapshot.
const {compileFilm, evenTimings} = await import('footprint-storyreel');
const {keysReadFromExecutionTree, sliceForKey, sliceToJSON} = await import('foottrace');
const root = process.cwd() + '/node_modules/footprint-storyreel/examples/hello/';
const storyboard = read(root + 'storyboard.json');
const film = await compileFilm({storyboard, timings: evenTimings(storyboard, {tail: 4}),
  recipe: read(root + 'recipe.json'), root, kits: [], record: true});
const snapshot = JSON.parse(JSON.stringify(film.record.snapshot));
const reads = keysReadFromExecutionTree(snapshot.executionTree);
const slice = key => sliceForKey(snapshot.commitLog, key, reads);
const line = slice('when.' + film.beats[0].path);
assert.equal(line.missing, undefined);
const stages = Object.keys(sliceToJSON(line).nodes);
assert.ok(stages.some(key => key.startsWith('resolve-lines#')));
assert.ok(stages.some(key => key.startsWith('read-inputs#')));
assert.equal(slice('no-such-line').missing, 'never-written');
