// Place only dummy fixtures in a fresh directory. These failures must occur
// before the missing-score check at the end of a successful directory walk.
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { checkMedia } from '../scripts/waypoint/public-media.mjs';

assert.ok((await checkMedia(resolve('public'))) > 0);
const scratch = await mkdtemp(join(tmpdir(), 'waypoint-public-test-'));
try {
  const samples = [
    ['Album/Records/001.js', /listening edition/],
    ['Album/Play.html', /listening edition/],
    ['album/guide.HTML', /listening edition/],
    ['album/003.js', /Unreviewed/],
    ['album/003.m4a', /Unreviewed/],
    ['watch/recording.mp4', /Unreviewed/],
    ['calendar-road/alternative.mp4', /Unreviewed/],
    ['calendar-road/local.vtt', /Unreviewed/],
    ['after-dark/recording.mp4', /Unreviewed/],
    ['after-dark/sidecar.json', /Unreviewed/],
    ['sound/pip.mp3', /Sound changed/],
    ['orchestra/extra.mp3', /Unreviewed/],
    ['album/English.srt', /Unreviewed/],
    ['pressings/001.mp3', /Sound changed/],
    ['pressings/999.mp3', /Unreviewed/],
    ['pressings/index.js', /Unreviewed/],
  ];
  for (const [file, reason] of samples) {
    const root = await mkdtemp(join(scratch, 'press-'));
    const target = join(root, file);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, basename(target));
    await assert.rejects(checkMedia(root), reason);
  }
  await assert.rejects(checkMedia(await mkdtemp(join(scratch, 'empty-'))), /Missing/);
  console.log('Public media checks passed with the current files,', samples.length, 'invalid files and one empty directory.');
} finally {
  await rm(scratch, { recursive: true, force: true });
}
