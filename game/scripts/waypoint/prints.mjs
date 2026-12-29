// Recover the frame at each marked cut of the original game film.
// The full 1080p master stays on the release. No audio or subtitles are read.
import { mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const source = process.argv[2];
if (!source) throw new Error('Pass the full HD copy of long-aisle.mp4 from the Waypoint release.');
const screen = new URL('../../src/waypoint/prints/', import.meta.url);
import { fileURLToPath } from 'node:url';
mkdirSync(screen, { recursive: true });
const digest = createHash('sha256')
  .update(readFileSync(resolve(source)))
  .digest('hex');
assert.equal(
  digest,
  'f51aa4b17db1f88d3928b96fad62789dab79477de3597ebe57b5c012aa5e0088',
  'Use the 1920×1080 film master from the release.',
);
for (const [second, stop] of [
  [23.9, 'market'],
  [85.6, 'whales'],
  [70.6, 'post'],
  [7.35, 'ticket'],
  [96.4, 'home'],
]) {
  const destination = fileURLToPath(new URL(stop + '.jpg', screen));
  execFileSync('ffmpeg', [
    '-nostdin',
    '-loglevel',
    'error',
    '-ss',
    String(second),
    '-threads',
    '1',
    '-filter_threads',
    '1',
    '-i',
    source,
    '-map',
    '0:v:0',
    '-an',
    '-sn',
    '-frames:v',
    '1',
    '-q:v',
    '3',
    '-threads',
    '1',
    '-y',
    destination,
  ]);
  console.log('Frame', Math.ceil(second * 30), stop);
}
