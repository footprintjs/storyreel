// Programs StoryReel starts (src/spawned.mjs): one that is not there is a refusal, and stopping it stops nothing else.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readdirSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawned, startError, stopProgram} from '../src/spawned.mjs';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));

test('a program that is not there says so, and stopping it at once does not stop who started it', {skip: process.platform === 'win32' ? 'a signal to a group is not a thing there' : false}, async () => {
  // in a group of its own: what this guards against ends every process of the group, this test's runner with it
  const said = `import {spawned, stopProgram} from ${JSON.stringify(new URL('../src/spawned.mjs', import.meta.url).href)};
const {child, finished} = spawned('/nowhere/blender', []); const stopped = [stopProgram(child, 'SIGTERM'), stopProgram(child)];
finished.catch(e => setTimeout(() => console.log(e.code, stopped.join()), 50));`;
  const child = spawn(process.execPath, ['--input-type=module', '-e', said], {detached: true, stdio: ['ignore', 'pipe', 'inherit']});
  let text = ''; child.stdout.on('data', b => { text += b; });
  const [code, signal] = await new Promise(done => child.once('close', (...end) => done(end)));
  assert.deepEqual([code, signal, text.trim()], [0, null, 'ENOENT false,false']);
  assert.equal(startError('/nowhere/blender', {code: 'ENOENT'}), 'there is no blender at /nowhere/blender');
});

test('a program that runs is stopped, and every one is stopped this way', async () => {
  const {child, finished} = spawned(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], {stdio: 'ignore'});
  assert.equal(stopProgram(child), true); assert.equal(await finished, null); assert.equal(child.signalCode, 'SIGKILL');
  const own = readdirSync(SRC, {recursive: true}).filter(f => f.endsWith('.mjs') && f !== 'spawned.mjs').filter(f => readFileSync(path.join(SRC, f), 'utf8').replaceAll('process.kill(', '').includes('.kill('));
  assert.deepEqual(own, [], 'use stopProgram(child): a child\'s own kill can reach this process');
});
