// Assemble only local captures. This never downloads assets or plays audio.
// node scripts/cut.mjs captures/proof-... --mix
// node scripts/cut.mjs captures/frames-...
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const folder = resolve(process.argv[2] ?? '.');
const store = join(folder, 'fx');
const library = fileURLToPath(new URL('../public/sound/', import.meta.url));
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const rooms = read(join(folder, 'cuts.json'));
const { lines, birdCues } = read(join(store, 'speech.json'));
const fps = 30;
const last = rooms.at(-1);
const length = (last[1] + last[2]) / fps;
const cue = Object.fromEntries(rooms.map(([name, , , at]) => [name, at]));
const bus = [],
  captions = [];

function run(program, argv) {
  const reply = spawnSync(program, argv, { stdio: 'inherit' });
  if (reply.error) throw reply.error;
  if (reply.status !== 0) throw Error(program + ' exited ' + String(reply.status));
}

function sound(file, at, start, len, db = 0, fadeIn = 0.008, fadeOut = 0.035, pan = 0) {
  assert.ok([at, start, len, db].every(Number.isFinite) && at >= 0 && len > fadeOut + fadeIn, 'Bad edit in ' + file);
  bus.push({ file, at, start, len, db, fadeIn, fadeOut, pan });
}

// Mix in sample space, so each retake starts on a known sample even when
// an audio decoder has its own time base or the reel contains encoder delay.
function bounce() {
  const hz = 48000;
  const sample = (s) => Math.round(s * hz);
  const out = new Float32Array(2 * sample(length));
  const reel = [...new Set(bus.map((b) => b.file))];
  for (const file of reel) {
    const raw = file.endsWith('.s16') ? ['-f', 's16le', '-ar', '24000', '-ac', '1'] : [];
    const read = spawnSync(
      'ffmpeg',
      ['-v', 'error', '-nostdin', ...raw, '-i', file, '-ar', '48000', '-ac', '2', '-f', 'f32le', 'pipe:1'],
      { maxBuffer: 96 * 1024 * 1024 },
    );
    assert.equal(read.status, 0, read.stderr?.toString() || file);
    const pcm = new Float32Array(read.stdout.buffer, read.stdout.byteOffset, read.stdout.byteLength / 4);
    for (const { file: id, at, start, len, db, fadeIn, fadeOut, pan } of bus) {
      if (file !== id) continue;
      const gain = 10 ** (db / 20),
        l = gain * Math.min(1, 1 - pan),
        r = gain * Math.min(1, 1 + pan);
      const from = sample(start),
        to = sample(at),
        frames = sample(len);
      const attack = sample(fadeIn),
        decay = sample(fadeOut);
      assert.ok(from + frames <= pcm.length / 2 + 250, file + ' truncated at ' + start);
      let peak = 0;
      for (let j = 0; j < frames && j + from < pcm.length / 2 && j + to < out.length / 2; j++) {
        const p = 2 * (from + j),
          q = 2 * (to + j);
        const stage = Math.min(1, j / attack, (frames - j - 1) / decay);
        const envelope = stage === 1 ? 1 : stage * stage * (3 - 2 * stage);
        out[q] += pcm[p] * l * envelope;
        out[q + 1] += pcm[p + 1] * r * envelope;
        peak = Math.max(peak, Math.abs(pcm[p]));
      }
      assert.ok(peak > 0.0004, 'Silent cue ' + id + ' at ' + at);
    }
  }
  return Buffer.from(out.buffer);
}

const recording = (id) => join(library, id + '.mp3');
function wrap(s) {
  if (s.length <= 44) return s;
  const places = [...s.matchAll(/ /g)].map((i) => i.index);
  const score = (i) => Math.abs(s.length / 2 - i) - (/[?.!,]/.test(s[i - 1]) ? 4 : 0);
  const n = places.sort((a, b) => score(a) - score(b))[0];
  return s.slice(0, n) + '\n' + s.slice(n + 1);
}
function subtitle(at, span, words) {
  captions.push([at, at + span, wrap(words)]);
}
function say(scene, id, key, offset = 0, adjust = 0) {
  const at = cue[scene] + offset;
  const [words, start, span] = lines[id][key];
  sound(recording(id), at, start, span, adjust, 0.006, 0.017);
  const who =
    { professor: 'Professor Tock', moss: 'Mrs Moss', linnet: 'Miss Linnet', nina: 'Nina', finch: 'Mr Finch' }[id] ??
    'Nell';
  subtitle(at, span, who + ' — ' + words);
}
function fx(scene, name, offset = 0, db = 0, pan = 0) {
  sound(join(store, name + '.s16'), cue[scene] + offset, 0, 2, db, 0.001, 0.15, pan);
}
function idle(scene, offset, span, db) {
  sound(join(store, 'engine.s16'), cue[scene] + offset, 0, span, db, 0.24, 1.1);
}
function call(scene, key, offset, pan) {
  const [start, span] = birdCues[key];
  sound(recording('nest'), cue[scene] + offset, start, span, -5, 0.005, 0.024, pan);
}

// The first twenty-eight seconds on board are one walk from the street.
subtitle(0.24, 2.75, '[Air brakes hiss. The engine idles.]');
say('board', 'nell', 'welcome', 0.02);
say('aisle', 'nell', 'seats', 0.06);
say('scarf', 'nell', 'gate', 0.11);
say('bend', 'nell', 'town', 0.19);
say('market', 'nell', 'name', 0.96);
say('professor', 'professor', 'hello', 0.01);
say('cat', 'nell', 'reader', 0.05);
subtitle(cue.tea + 0.82, 1.04, '[Marmalade purrs.]');
say('moss', 'moss', 'knees', 0.03, 1.65);
say('finch', 'finch', 'minute', 0.02, 1.9);
say('linnet', 'linnet', 'hat', -0.03, 1.7);
subtitle(cue['early-birds'] + 0.18, 2.14, '[Three little birds answer two soft clicks.]');
say('prints', 'nina', 'wonder', 0.02, 1.72);
subtitle(cue.climb + 2.04, 2.84, '[Wheels clatter over the joints.]');
say('road', 'bags', 'start0', 0.12);
say('whales', 'sky', 'mount', 0.16);
say('dawn', 'dawn', 'start3', -0.06);
subtitle(cue.title + 0.05, 3.61, '[A ticket prints. Doors ease shut.]');

idle('depot', 0, 6.2, -5);
fx('depot', 'airbrake', 0.51, 2.5, -0.1);
fx('board', 'door', 0.33, -5, 0.23);
fx('board', 'coin', 2.92, -10, 0.21);
fx('board', 'ticket', 3.03, 2, 0.13);
fx('board', 'paper', 3.94, -1, 0.24);
fx('board', 'step', 2.52, -3, -0.18);
fx('board', 'step', 2.94, -5, 0.19);
fx('board', 'step', 3.35, -6, -0.18);
fx('aisle', 'paper', 2, -7, -0.3);
fx('scarf', 'clock', 4.58, -4, 0.2);
fx('market', 'flap', 2.12, -5, 0.3);
for (const [i, at] of [0.14, 0.61, 1.07, 1.49, 1.97].entries()) fx('walk', 'step', at, -4, i % 2 ? 0.17 : -0.17);
fx('professor', 'clock', 1.41, -5);
for (const [i, at] of [0.42, 1.06, 1.71].entries()) fx('workbench', 'wood', at, -0.8, (i - 1) * 0.27);
fx('cat', 'purr', 1.71, -4, 0.25);
fx('page', 'paper', 0.08, -3, -0.15);
fx('page', 'paper', 1.37, -3, 0.16);
fx('tea', 'china', 0.14, 2, 0.34);
fx('tea', 'purr', 0.71, 3, -0.27);
fx('moss', 'gear', 2.54, -4);
for (const [i, t] of [0.04, 0.53, 1.04, 1.54, 2].entries()) fx('half-fare', 'track', t, -4, 0.38 - i * 0.18);
fx('extra', 'journal', -0.15, -3);
fx('extra', 'wood', 0.44, -2);
fx('extra', 'stamp', 1.26, 0);
sound(recording('pip'), cue['early-birds'] - 0.11, 0, 1, -2, 0.001, 0.05, 0);
call('early-birds', 'peep', 0.33, -0.22);
call('early-birds', 'doublet', 0.61, 0.23);
call('early-birds', 'trill', 1.25, -0.15);
fx('prints', 'paper', 1.98, -3, 0.35);
for (let i = 0; i < 10; i++) fx('climb', 'track', i * 0.499, -1, i % 2 ? 0.15 : -0.08);
fx('climb', 'flap', 1.7, -2, -0.24);
fx('climb', 'stamp', 2.27, 0, -0.48);
fx('paper-round', 'flap', 1.43, -2, -0.2);
fx('paper-round', 'stamp', 1.99, 0, -0.44);
idle('pilot', -0.42, 6.56, -3.5);
fx('pilot', 'gear', 0.15, -2, 0.2);
fx('suitcase', 'roll', 0.12, -1, 0.3);
fx('suitcase', 'jump', 0.76, 1, -0.32);
fx('suitcase', 'land', 1.33, 1, -0.32);
fx('suitcase', 'roll', 2.2, -3, -0.29);
fx('whales', 'whale', 0.09, -5, -0.28);
fx('whales', 'shutter', 1.83, -2);
fx('fly', 'sail', 0.04, -2, 0.3);
fx('fly', 'flap', 1.55, -6, -0.23);
idle('dawn', -0.24, 4.12, -4);
fx('home', 'paper', 1.44, -1, -0.28);
fx('title', 'ticket', 0.4, 3);
fx('title', 'door', 2.78, 0, 0.14);

// Use the two original in-game cues and the harbour recording. Dip the
// score for speech, give the flying post a lift and come down at the depot.
sound(recording('water'), 0, 0, 38.4, -19, 0.5, 4.5);
sound(recording('atrium'), 0, 0, cue['paper-round'] + 2.4, -12.55, 1.23, 5.6);
const flight = cue['paper-round'] - 3.4;
const span = length - flight;
sound(recording('updraft'), flight, 91.29 - span, span, -10.75, 4.88, 2.75);
sound(recording('water'), cue.dawn, 12, length - cue.dawn, -18, 0.86, 1.3);
const audio = join(folder, 'mix.wav');
const scratch = join(folder, 'premix.f32');
writeFileSync(scratch, bounce());
writeFileSync(
  join(folder, 'stage.json'),
  JSON.stringify(
    bus.map(({ file, ...q }) => ({ file: file.split('/').pop(), ...q })),
    null,
    2,
  ),
);
run('ffmpeg', [
  '-nostdin',
  '-hide_banner',
  '-nostats',
  '-y',
  '-f',
  'f32le',
  '-ar',
  '48000',
  '-ac',
  '2',
  '-i',
  scratch,
  '-af',
  'loudnorm=I=-17:TP=-2:LRA=9:print_format=summary,aresample=48000',
  '-c:a',
  'pcm_s24le',
  audio,
]);
assert.ok(Math.abs(statSync(audio).size - length * 48000 * 6) < 1024, 'Incomplete final audio');
const time = (at) => new Date(Math.round(at * 1000)).toISOString().slice(11, -1);
const subs = join(folder, 'en.vtt');
const vtt = captions.map(([at, end, words], i) => {
  assert.ok(at >= 0 && end <= length && (i === 0 || captions[i - 1][1] <= at), 'Overlapping subtitles ' + words);
  return time(at) + ' --> ' + time(end) + '\n' + words;
});
writeFileSync(subs, 'WEBVTT\n\n' + vtt.join('\n\n') + '\n');
console.log(bus.length + ' cues · ' + vtt.length + ' captions · ' + length + ' s');
if (!process.argv.includes('--mix')) {
  for (let i = 0; i < last[1] + last[2]; i++) {
    assert.ok(existsSync(join(folder, String(i).padStart(4, '0') + '.jpg')), 'Missing frame ' + i);
  }
  for (const hd of [false, true]) {
    const resolution = hd ? '1920:1080' : '1280:720';
    run('ffmpeg', [
      '-nostdin',
      '-y',
      '-hide_banner',
      '-loglevel',
      'warning',
      '-framerate',
      String(fps),
      '-i',
      join(folder, '%04d.jpg'),
      '-i',
      audio,
      ...(hd ? ['-i', subs] : []),
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      // The web player uses WebVTT. A second track causes some clients
      // to disable English or display it twice when jumping between stops.
      ...(hd ? ['-map', '2:s:0'] : []),
      '-vf',
      `scale=${resolution}:flags=lanczos:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,fade=t=in:st=0:d=0.33,fade=t=out:st=${length - 0.71}:d=0.7`,
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-threads',
      '3',
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      hd ? '18' : '20',
      '-maxrate',
      hd ? '8200k' : '3180k',
      '-bufsize',
      hd ? '14600k' : '6040k',
      '-g',
      '60',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      ...(hd ? ['-c:s', 'mov_text', '-metadata:s:s:0', 'language=eng'] : []),
      '-metadata:s:a:0',
      'language=eng',
      '-metadata',
      'title=Waypoint · The Long Aisle',
      '-movflags',
      '+faststart',
      join(folder, hd ? 'film-hd.mp4' : 'film.mp4'),
    ]);
  }
}
