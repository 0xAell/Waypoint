// Finish the edited, captioned film separately from the silent walk.
// Run from game/, with local pressings and a complete calendar-reel shoot.
import assert from 'node:assert/strict';
import { readFile, writeFile, open, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { cut } from './calendar-camera.mjs';

assert(process.argv[2], 'Please specify the directory containing the full shoot');
const out = resolve(process.argv[2]);
const dir = join(out, 'frames');
const photograph = i => 'f' + String(i).padStart(4, '0') + '.jpg';
const textFile = join(out, 'subtitles.srt');
const film = join(out, 'Waypoint-Calendar-Road.mp4');
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const shot = i => cut.findLast(s => s[0] <= i / 60 + 0.0001);
const song = (await json('src/waypoint/performances.json')).tracks.find(t => t.number === 117);
assert.equal(song.id, 'v-poslednikh-chislakh-dekabrya');
assert.equal(song.captions.timing, 'timed');
assert.equal(song.length, cut.at(-1)[0]);
const audio = join('public', 'pressings', song.number + '.mp3');
assert.equal(
  createHash('sha256')
    .update(await readFile(audio))
    .digest('hex'),
  song.checksum,
);
const expected = Math.ceil(song.length * 60);
const files = (await readdir(dir)).filter(f => /^f\d+\.jpg$/.test(f)).sort();
assert.deepEqual(
  files,
  Array.from({ length: expected }, (_, i) => photograph(i)),
  'Incomplete 60 Hz take',
);
const tags = new Set();
let maxDrift = 0;
for (const roll of ['paper', 'line', 'park', 'hall']) {
  for (const [i, row] of await json(join(out, roll + '.json'))) {
    assert(Number.isInteger(i) && i >= 0 && i < expected && !tags.has(i), 'Unexpected frame ' + i);
    assert.equal(row.number, song.number);
    assert.equal(shot(i)[1], roll);
    assert.equal(shot(i)[2], row.shot);
    maxDrift = Math.max(maxDrift, Math.abs(row.at - i / 60));
    tags.add(i);
  }
}
assert(maxDrift < 0.095, 'Action out of sync');
const marker = Buffer.alloc(2);
for (let i = 0; i < expected; i++) {
  assert(tags.has(i) || shot(i)[1] === 'sleeve', 'Missing mark on frame ' + i);
  const f = await open(join(dir, photograph(i)), 'r');
  try {
    const { size } = await f.stat();
    assert(size > 4, 'Short frame ' + i);
    for (const [offset, value] of [
      [0, 0xffd8],
      [size - 2, 0xffd9],
    ]) {
      assert.equal((await f.read(marker, 0, 2, offset)).bytesRead, 2);
      assert.equal(marker.readUInt16BE(), value, 'Invalid JPEG frame ' + i);
    }
  } finally {
    await f.close();
  }
}
const time = s => {
  const ms = Math.round(s * 1000);
  return (
    [Math.floor(ms / 3600000), Math.floor(ms / 60000) % 60, Math.floor(ms / 1000) % 60]
      .map(n => String(n).padStart(2, '0'))
      .join(':') +
    ',' +
    String(ms % 1000).padStart(3, '0')
  );
};
const { cues } = song.captions;
const subtitles = cues.map(({ start, end, text }, i) => {
  assert(start >= 0 && end > start && end <= song.length && text.trim());
  assert(!i || start >= cues[i - 1].end - 0.0001, 'Caption overlap');
  return `${i + 1}\n${time(start)} --> ${time(end)}\n${text.trim()}\n`;
});
await writeFile(textFile, subtitles.join('\n'));
console.log(
  'Verified',
  expected,
  'frames,',
  tags.size,
  'timing marks,',
  cues.length,
  'cues. Max clock difference',
  maxDrift.toFixed(5),
  's',
);
if (!process.argv.includes('--check')) {
  const scale = 'scale=iw:ih:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709';
  execFileSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-v',
      'error',
      '-xerror',
      '-nostdin',
      '-n',
      '-threads',
      '3',
      '-framerate',
      '60',
      '-i',
      join(dir, 'f%04d.jpg'),
      '-i',
      audio,
      '-i',
      textFile,
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-map',
      '2:s:0',
      '-map_metadata',
      '-1',
      '-vf',
      scale + ',format=yuv420p,fade=t=in:st=0:d=0.46,fade=t=out:st=137.9:d=0.53',
      '-c:v',
      'libx264',
      '-threads',
      '5',
      '-preset',
      'medium',
      '-crf',
      '16.6',
      '-maxrate',
      '12500k',
      '-bufsize',
      '17700k',
      '-g',
      '120',
      '-colorspace',
      'bt709',
      '-color_trc',
      'bt709',
      '-color_primaries',
      'bt709',
      '-c:a',
      'aac',
      '-b:a',
      '224k',
      '-af',
      'volume=' + song.trim,
      '-c:s',
      'mov_text',
      '-metadata:s:s:0',
      'language=eng',
      '-disposition:s:0',
      '0',
      '-metadata',
      'title=Waypoint · Calendar Road',
      '-metadata',
      'artist=билборды',
      '-metadata:s:a:0',
      'handler_name=билборды · в последних числах декабря',
      // Whole ticks for 44.1 kHz audio, 60 Hz picture and millisecond text.
      '-movie_timescale',
      '441000',
      '-movflags',
      '+faststart',
      film,
    ],
    { stdio: 'inherit' },
  );
  console.log('Saved', film);
}
