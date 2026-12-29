// Render only from this game's art, rehearsed frames, actor reels and
// location effects. Nothing leaves the machine and no samples play here.
// node scripts/through-cut.mjs captures/movie4
// node scripts/through-cut.mjs captures/press4 --proof   (cards & sound only)
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, linkSync, mkdtempSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { wordmark } from '../src/waypoint/lettering.ts';
import { quietPage } from '../tests/quiet.mjs';
import { voices } from '../src/manhattan/voices.ts';
import { clips } from '../src/company/recordings.ts';
import { speech } from '../src/company/script.ts';

const fps = 30;
const root = fileURLToPath(new URL('../', import.meta.url));
const input = resolve(process.argv[2] || '.');
const proof = process.argv.includes('--proof');
const takes = JSON.parse(readFileSync(join(input, 'itinerary.json'), 'utf8'));
const out = mkdtempSync(join(input, 'cut-'));
const put = (name, s) => writeFileSync(join(out, name), s);
console.log(out);
// Camera, in point, exposed frames
const programme = [
  ['curb', 6, 75],
  ['fare', 6, 58],
  ['dash', 9, 90],
  ['rotunda', 8, 78],
  ['bend', 34, 60],
  ['works', 9, 63],
  ['tap', 20, 60],
  ['west', 6, 58],
  ['rain', 5, 103],
  ['handover', 0, 112],
  ['regulars', 0, 100],
  ['stop', 0, 83],
  ['enter', 0, 74],
  ['lamps', 8, 61],
  ['calf', 6, 99],
  ['spray', 26, 68],
  ['pod', 11, 105],
  ['case', 0, 82],
  ['tools', 10, 111],
  ['1936', 2, 138],
  ['vesper', 4, 91],
  ['lake', 0, 101],
  ['orison', 0, 115],
  ['leak', 0, 73],
  ['deck', 8, 73],
  ['afloat', 6, 112],
  ['canopy', 4, 111],
  ['farewell', 2, 100],
  ['night', 11, 80],
  ['noir', 0, 106],
];
const frames = [];
let offset = 0;
for (const [name, start, n] of programme) {
  const source = takes.find((t) => t.name === name);
  assert(source && start + n <= source.count, 'Take is missing or short: ' + name);
  frames.push([name, offset, n]);
  if (!proof)
    for (let i = 0; i < n; i++)
      linkSync(
        join(input, name + '-' + String(i + start).padStart(4, '0') + '.jpg'),
        join(out, String(offset + i).padStart(4, '0') + '.jpg'),
      );
  offset += n;
}
put('itinerary.json', JSON.stringify(frames, null, 2) + '\n');
const duration = offset / fps;
const cues = Object.fromEntries(frames.map(([name, f]) => [name, f / fps]));
console.log(offset, 'frames,', duration, 'seconds at', fps);
const bus = [],
  captions = [];
function sound(file, time, start, len, db, pan = 0, enter = 0.055, exit = 0.1, rate = 1) {
  assert(
    time >= 0 && time < duration && len > 0 && Math.abs(pan) < 1 && enter + exit < len,
    'Bad audio region ' + file,
  );
  bus.push({ file, time, start, len, db, pan, enter, exit, rate });
}
function cue(start, len, text) {
  assert(start >= 0 && len > 0 && start + len <= duration + 0.01, text);
  captions.push([start, start + len, text]);
}
function say(key, at, pan = 0) {
  const who = clips[key];
  if (who) {
    const text = speech.find((s) => s.key === key).text;
    sound(who.voice, at, who.offset, who.length, 1.7, pan, 0.012, 0.032);
    cue(at, who.length, who.voice[0].toUpperCase() + who.voice.slice(1) + ': ' + text);
  } else {
    const [from, len, text, env] = voices[key];
    sound(env ? 'march' : 'board', at, from, len, env ? 1.6 : 0.8, pan, 0.012, 0.032);
    cue(at, len, (env ? 'March' : 'PA') + ': ' + text);
  }
}
// Leave the city audible between passengers. Bridge cuts over room tone
// with a short overlap. Every clip ends inside its original recording.
function bed(file, time, end, source, span, db, pan = 0, rate = 1) {
  let t = time;
  while (t < end - 0.17) {
    const len = Math.min(span / rate, end - t),
      fade = Math.min(0.64, len * 0.39);
    sound(file, t, source, len, db, pan, fade, fade, rate);
    if (end - t - len < 0.06) break;
    t += len - fade;
  }
}
bed('avenue', 0, 18.4, 0.43, 15, -13, 0.16);
bed('diesel', 0, 4.7, 0.88, 9.65, -11, -0.25, 0.79);
sound('pneumatic', 0.06, 0.081, 1.49, 1, 0.16, 0.015, 0.08, 1.61);
sound('pneumatic', 3.06, 4.026, 1.64, 0, 0.25, 0.023, 0.09, 1.715);
cue(0.18, 2.82, '[Bus doors hiss open. Engine idling.]');
bed('governor', 3.72, 8.2, 1.34, 9.51, -10, -0.26, 1.17);
bed('diesel', 4.25, 22.3, 0.83, 9.65, -15, -0.26);
say('d89', 5.7);
sound('overtake', 9.88, 2.04, 5.8, -10, -0.49);
cue(12.08, 2.94, '[Traffic passes the work crew.]');
bed('governor', 12.7, 17.6, 0.72, 10.38, -14, -0.36, 1.31);
bed('precipitation', 14.98, 22.59, 0.63, 15.98, -3, 0.09);
cue(15.88, 1.83, '[Rain drums on the roof.]');
say('kitrain', 17.91, 0.26);
bed('avenue', 21.21, 31, 0.51, 14.8, -19, -0.17);
bed('diesel', 21.37, 31.67, 0.7, 9.86, -16, -0.19, 0.93);
say('hands', 21.32, -0.18);
say('verahandover', 24.53, 0.24);
sound('pneumatic', 28.32, 0.081, 1.5, -6, 0.32, 0.035, 0.09, 1.61);
say('walk', 29.75, -0.23);
bed('avenue', 32.8, 36.93, 0.4, 14.09, -15, 0.22, 0.78);
bed('diesel', 33.45, 45.7, 0.91, 9.08, -16, -0.19, 0.94);
bed('singing', 33.49, 40.09, 0.49, 5.34, -6, -0.14, 0.91);
cue(33.53, 1.99, '[A long, low call from inside the coach.]');
say('whales', 35.79, -0.15);
sound('singing', 39.36, 6.2, 5.96, -3, 0.26, 0.67, 0.55, 1.06);
cue(40.65, 3.84, '[A second call answers from above.]');
sound('spindrift', 44.44, 0.2, 2.44, -0.2, -0.26, 0.04, 0.17);
say('junebreak', 44.98, 0.23);
sound('spindrift', 46.96, 3.15, 3.49, -4, 0.22, 0.09, 0.48);
say('break', 47.84, -0.13);
sound('spindrift', 49.4, 10.48, 1.41, -0.5, -0.17, 0.05, 0.1);
bed('avenue', 49.83, 56.75, 1, 14.8, -13, 0.24, 0.88);
bed('governor', 50.32, 56.36, 0.82, 9.47, -15, -0.17, 0.96);
say('past', 51.2, -0.19);
bed('diesel', 55.7, 66.93, 0.47, 9.69, -15, 0.19, 0.89);
sound('overtake', 55.72, 12.86, 6.61, -13, -0.46, 0.25, 0.32);
say('alpine', 58.29, -0.21);
bed('governor', 61.73, 66.39, 1.1, 9.1, -12, -0.36, 1.18);
say('frankspace', 62.54, 0.18);
bed('bowwave', 65.65, 75.49, 0.19, 14.51, -2, 0.23, 1.13);
say('inezflood', 66.26, 0.29);
sound('singing', 67.64, 14, 6.89, -9, -0.25, 0.81, 0.82, 0.93);
cue(69.03, 1.77, '[Water splashes against the doors.]');
say('tide', 71.12, -0.17);
bed('governor', 73.86, 79, 0.5, 9.61, -14, 0.08, 1.12);
bed('avenue', 76.85, duration, 0.61, 14.86, -15, 0.26);
say('future', 74.99, -0.13);
bed('diesel', 77.92, duration, 0.85, 9.91, -13, -0.19, 0.84);
say('back', 78.59, -0.17);
sound('overtake', 80.98, 2.047, 6.67, -9, 0.44, 0.6, 0.67, 0.88);
cue(82.41, 2, '[Tyres roll past on the night shift.]');
cue(84.96, 2.93, 'Waypoint · Through Service');
captions.sort((a, b) => a[0] - b[0]);
function stamp(t) {
  return new Date(Math.round(t * 1000)).toISOString().slice(11, 23);
}
function sub(vtt) {
  return (
    (vtt ? 'WEBVTT\n\n' : '') +
    captions
      .map(([start, end, text], i) => {
        if (i > 0) assert(captions[i - 1][1] <= start, 'Overlapping captions: ' + text);
        const t = stamp(start) + ' --> ' + stamp(end);
        return (
          i +
          1 +
          '\n' +
          (vtt ? t : t.replaceAll('.', ',')) +
          '\n' +
          text.replace(/^([^:]{2,10}: )(.{20,29}) (.{16,})$/, '$1$2\n$3') +
          '\n\n'
        );
      })
      .join('')
  );
}
put('en.vtt', sub(true).trimEnd() + '\n');
put('en.srt', sub(false));
put('mix.json', JSON.stringify(bus, null, 2) + '\n');
function ffmpeg(args) {
  const r = spawnSync(
    'ffmpeg',
    ['-nostdin', '-v', 'error', '-hide_banner', '-filter_threads', '3', '-filter_complex_threads', '3', ...args],
    { cwd: out, stdio: 'inherit' },
  );
  if (r.error) throw r.error;
  assert.equal(r.status, 0, 'FFmpeg failed');
}
const tracks = [],
  filters = [];
bus.forEach(({ file, time, start, len, db, pan, enter, exit, rate }, i) => {
  tracks.push('-threads', '1', '-i', join(root, 'public/sound', file + '.mp3'));
  const gains = [1 - pan, 1 + pan].map((g) => Math.sqrt(g).toFixed(5));
  filters.push(
    `[${i}:a]atrim=start=${start}:duration=${len * rate},asetpts=PTS-STARTPTS,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=mono,asetrate=${Math.round(48000 * rate)},aresample=48000,volume=${db}dB,pan=stereo|c0=${gains[0]}*c0|c1=${gains[1]}*c0,afade=t=in:d=${enter},afade=t=out:st=${len - exit}:d=${exit},adelay=${Math.round(time * 1000)}:all=1[a${i}]`,
  );
});
filters.push(
  bus.map((_, i) => '[a' + i + ']').join('') +
    `amix=inputs=${bus.length}:normalize=0,atrim=duration=${duration},highpass=f=37,volume=3.4dB,alimiter=limit=0.82:attack=5:release=84:level=false:latency=true,afade=t=out:st=${duration - 1.38}:d=1.38[m]`,
);
ffmpeg([
  ...tracks,
  '-filter_complex',
  filters.join(';'),
  '-map',
  '[m]',
  '-ar',
  '48000',
  '-c:a',
  'pcm_s24le',
  'mix.wav',
]);

// Letterpress for the last shot, in the same fonts as the operator's card.
const embed = (name) => readFileSync(join(root, name)).toString('base64');
const board = await chromium.launch({ args: ['--mute-audio'] });
try {
  const page = await board.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.addInitScript(quietPage);
  await page.setContent(`<!doctype html><html lang="en"><style>
 @font-face{font-family:Ticket;src:url(data:font/woff2;base64,${embed('node_modules/@fontsource/overpass-mono/files/overpass-mono-latin-700-normal.woff2')})}
 *{box-sizing:border-box}
 html{background:transparent;color:#fff1d2}
 body{position:absolute;inset:0;margin:0;background:linear-gradient(90deg,#180e1600 12%,#180e1620 38%,#180e16da 70%,#180e16e3);display:grid;align-items:center;justify-items:end}
 section{display:grid;gap:46px;margin-right:94px;width:665px;transform-origin:right center;transform:scale(.735);filter:drop-shadow(0 4px 10px #04141b99)}
 h1{margin:0;display:flex;width:100%}
 h1 svg{display:block;width:100%;height:auto}
 footer{font:normal 34px/1 Ticket;display:flex;align-items:center;justify-content:space-between;color:#ffd78c;text-align:center;letter-spacing:7px;white-space:nowrap}
 footer:before,footer:after{content:'';display:block;background:#ebb357;width:89px;height:5px}
 </style><body><section><h1>${wordmark('through')}</h1><footer>THROUGH SERVICE</footer></section></body></html>`);
  await page.evaluate(async () => {
    await document.fonts.ready;
    return true;
  });
  assert(
    await page.evaluate(
      () =>
        [...document.fonts].every((f) => f.status === 'loaded') && document.querySelector('h1').scrollWidth < 688,
    ),
  );
  await page.screenshot({ path: join(out, 'title.png'), omitBackground: true });
} finally {
  await board.close();
}
if (proof) {
  ffmpeg([
    '-i',
    join(input, 'noir-0053.jpg'),
    '-i',
    'title.png',
    '-filter_complex',
    '[0:v][1:v]overlay,scale=1120:-2',
    '-q:v',
    '2',
    '-frames:v',
    '1',
    'title.jpg',
  ]);
} else {
  // Convert Chromium's full-range JPEG to limited-range HD video explicitly.
  ffmpeg([
    '-framerate',
    '30',
    '-i',
    '%04d.jpg',
    '-framerate',
    '30',
    '-loop',
    '1',
    '-i',
    'title.png',
    '-i',
    'mix.wav',
    '-i',
    'en.srt',
    '-filter_complex',
    `[0:v]scale=1920:1080:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p[street];[1:v]format=rgba,fade=t=in:st=${cues.noir}:d=0.54:alpha=1[badge];[street][badge]overlay=shortest=1:enable='gte(t,${cues.noir})',fade=t=out:st=${duration - 0.47}:d=0.47[out]`,
    '-map',
    '[out]',
    '-map',
    '2:a',
    '-map',
    '3:s',
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-colorspace',
    'bt709',
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709',
    '-crf',
    '18.7',
    '-maxrate',
    '12000k',
    '-bufsize',
    '22000k',
    '-threads:v',
    '3',
    '-preset',
    'fast',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-ar',
    '48000',
    '-c:s',
    'mov_text',
    '-metadata:s:s:0',
    'language=eng',
    '-metadata',
    'title=Waypoint · Through Service',
    '-metadata',
    'artist=0xAell',
    '-movflags',
    '+faststart',
    '-t',
    String(duration),
    'through-service.mp4',
  ]);
  ffmpeg([
    '-i',
    'through-service.mp4',
    '-map',
    '0:v',
    '-map',
    '0:a',
    '-vf',
    'scale=1280:720:flags=lanczos',
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-threads:v',
    '3',
    '-crf',
    '21.5',
    '-maxrate',
    '3650k',
    '-bufsize',
    '6600k',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'copy',
    '-movflags',
    '+faststart',
    'film.mp4',
  ]);
}
console.log('Ready:', out);
