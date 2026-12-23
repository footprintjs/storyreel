/** Frames as one silent video, in order: FFmpeg reads them from a list. Used by robot3d.mjs and fox3d.mjs. */
import {spawnSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import path from 'node:path';

export function videoOf(frames, {fps, out, name}) {
  const list = path.join(out, `${name}-frames.txt`), video = path.join(out, `${name}.mp4`);
  writeFileSync(list, frames.map(f => `file '${f.replaceAll("'", "'\\''")}'\nduration ${1 / fps}\n`).join(''));
  const {status, stderr} = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-r', String(fps), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', video], {encoding: 'utf8'});
  if (status !== 0) throw new Error(`ffmpeg could not write ${video}: ${stderr ?? 'is it installed?'}`);
  return video;
}
