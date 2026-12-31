// Produce the smaller opening-night print from the same 60 Hz shoot.
// Usage after calendar-print.mjs: node scripts/waypoint/calendar-screen.mjs ../../calendar
import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { readFile, stat, writeFile, copyFile, mkdtemp } from 'node:fs/promises';
import { join, resolve } from 'node:path';

assert(process.argv[2], 'Supply the full Calendar Road shoot folder.');
const reel = resolve(process.argv[2]);
const master = join(reel, 'Waypoint-Calendar-Road.mp4');
const station = await mkdtemp(join(reel, 'projection-'));
const output = join(station, 'film.mp4');
const music = JSON.parse(await readFile('src/waypoint/performances.json', 'utf8')).tracks.find(
  t => t.number === 117,
);
const stamp = t => new Date(Math.round(t * 1000)).toISOString().slice(11, 23);
assert.equal(music.captions.timing, 'timed');
const lines = music.captions.cues.map(({ start, end, text }) => {
  const clean = text.trim().replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  return `${stamp(start)} --> ${stamp(end)}\n${clean}\n`;
});
assert.equal(lines.length, 32);
await writeFile(join(station, 'en.vtt'), 'WEBVTT\n\n' + lines.join('\n'));
await copyFile('docs/media/calendar-road.jpg', join(station, 'poster.jpg'));
console.log('Screen print', station);
const info = (file, args) =>
  JSON.parse(
    execFileSync('ffprobe', ['-v', 'error', '-of', 'json', '-show_entries', args, file], {
      encoding: 'utf8',
    }),
  );
const meta = info(master, 'stream=codec_name,nb_frames');
assert.equal(+meta.streams[0].nb_frames, 8307);
assert.equal(meta.streams[1].codec_name, 'aac');
const grade =
  'scale=1280:720:flags=lanczos+accurate_rnd:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709';
for (const pass of [1, 2]) {
  console.log('Pass', pass);
  execFileSync(
    'ffmpeg',
    [
      '-nostdin',
      '-v',
      'error',
      '-xerror',
      '-n',
      '-filter_threads',
      '1',
      '-threads',
      '1',
      '-framerate',
      '60',
      '-i',
      join(reel, 'frames', 'f%04d.jpg'),
      ...(pass === 1 ? ['-an'] : ['-i', master, '-map', '0:v:0', '-map', '1:a:0', '-c:a', 'copy']),
      '-map_metadata',
      '-1',
      '-vf',
      grade + ',format=yuv420p,fade=t=in:st=0:d=0.46,fade=t=out:st=137.9:d=0.53',
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-threads',
      '2',
      '-profile:v',
      'high',
      '-level:v',
      '4.1',
      '-g',
      '120',
      '-b:v',
      '2570k',
      '-maxrate',
      '4200k',
      '-bufsize',
      '8400k',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-pass',
      String(pass),
      '-passlogfile',
      join(station, 'print'),
      ...(pass === 1
        ? ['-f', 'null', '-']
        : ['-movflags', '+faststart', '-metadata', 'title=Waypoint · Calendar Road', output]),
    ],
    { stdio: ['ignore', 'ignore', 'inherit'] },
  );
}
const { size } = await stat(output);
assert(size < 50 * 1024 * 1024);
const {
  streams: [v, a],
} = info(output, 'stream=codec_name,width,height,avg_frame_rate,nb_frames,duration');
assert.equal(v.avg_frame_rate, '60/1');
assert.equal(v.nb_frames, meta.streams[0].nb_frames);
assert.equal(v.width, 1280);
assert.equal(v.height, 720);
assert.equal(a.codec_name, 'aac');
assert(Math.abs(+a.duration - music.length) < 0.04);
const hashSound = file =>
  execFileSync(
    'ffmpeg',
    ['-nostdin', '-v', 'error', '-xerror', '-i', file, '-map', '0:a:0', '-c:a', 'copy', '-f', 'hash', '-'],
    { encoding: 'utf8' },
  ).trim();
assert.equal(hashSound(output), hashSound(master));
console.log(
  'Ready for public/calendar-road/',
  size,
  'bytes, same audio as 1080p print, 8307 frames, 32 cues',
);
