// Vite copies public/ as-is, even files ignored by Git. A local listening
// edition uses HTML and numbered JavaScript files for offline playback.
// Validate the directory itself before publishing its contents.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const load = async (file) => JSON.parse(await readFile(new URL(file, import.meta.url), 'utf8'));
const scores = await load('../../src/waypoint/score.json');
const voices = await load('public-audio.json');
const { tracks } = await load('../../src/waypoint/performances.json');
const list = await load('../../src/album/list.json');
assert.equal(list.length, 89);
assert.equal(tracks.length, list.length);
assert.equal(new Set(tracks.map(t => t.checksum)).size, tracks.length);
const records = tracks.map(({ id, number, checksum, recorded, length, captions }) => {
  assert(list.some(t => t.id === id && t.number === number), 'Unlisted record');
  assert(recorded && /^[0-9a-f]{64}$/.test(checksum) && Number.isSafeInteger(number) && number > 0 && number < 1000);
  assert(captions?.number === number && captions?.id === id && captions.cues.length);
  assert(['timed','approximate'].includes(captions.timing) && length > 0 && captions.cues.at(-1).end <= length + 0.5);
  return ['pressings/' + String(number).padStart(3, '0') + '.mp3', checksum];
});
assert.equal(new Map(records).size, tracks.length);
const audio = new Map([
  ...records,
  ...scores.map(({ name, sha256 }) => ['orchestra/' + name + '.mp3', sha256]),
  ...Object.entries(voices).map(([name, hash]) => ['sound/' + name, hash]),
]);
const movie = /^(?:through|cab|watch|film|calendar-road)\/(?:film\.mp4|index\.html|en\.vtt)$/;
const cinema = new Set([
  'watch/programme.js',
  'film/cinema.js',
  'after-dark/index.html',
  'after-dark/study.js',
  'after-dark/lamps.mp4',
  'one-walk.mp4',
]);
const delivery =
  /^(?:Records|recordings|captions|night-library|Waypoint Private|Play\.html|Guide\.html|Home(?:\.review)?\.html|Cinema\.html|Programme\.pdf)$/i;
const privateExtensions =
  /\.(?:m4a|aiff?|wav|flac|ogg|aac|opus|mkv|mov|mp4|mp3|webm|srt|lrc|vtt|json|html?|jsx?|mjs|zip|tar|gz)$/i;

export async function checkMedia(root) {
  const seen = new Set();
  async function walk(folder) {
    for (const entry of await readdir(join(root, folder), { withFileTypes: true })) {
      const file = folder + entry.name;
      assert(!entry.isSymbolicLink(), 'Move symbolic links out of public/');
      assert(!delivery.test(entry.name), 'A local listening edition must stay outside public/');
      if (entry.isDirectory()) {
        await walk(file + '/');
        continue;
      }
      if (!privateExtensions.test(file)) continue;
      if (movie.test(file) || cinema.has(file)) continue;
      assert(audio.has(file), 'Unreviewed media or data in public/. Keep local files outside this directory.');
      const hash = createHash('sha256');
      for await (const chunk of createReadStream(join(root, file))) hash.update(chunk);
      assert.equal(
        hash.digest('hex'),
        audio.get(file),
        'Sound changed. Review ' + file + ' before updating its checksum.',
      );
      seen.add(file);
    }
  }
  await walk('');
  assert.equal(seen.size, audio.size, 'Missing a recording, sound or score');
  return seen.size;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const count = await checkMedia(resolve(import.meta.dirname, '../../public'));
  console.log('Verified', count, 'public sound files and checked the cinema file list.');
}
