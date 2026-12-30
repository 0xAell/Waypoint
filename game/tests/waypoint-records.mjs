// Exercise exactly the browser path used by a selected recording. No sound
// device, third-party service or owner-only file is required.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium, webkit, firefox } from 'playwright';
import { quietPage } from './quiet.mjs';
import { openingTrack } from '../src/waypoint/welcome.ts';
import { rehearse } from './waypoint-continuity.mjs';
const [engine = 'chromium', ...options] = process.argv.slice(2);
assert(options.every(option => option === '--continuous'));
assert(['chromium','webkit','firefox'].includes(engine));
const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false, strictPort: false, watch: null },
  logLevel: 'error'
});
await server.listen();
let browser;
try {
  browser = await ({chromium, webkit, firefox})[engine].launch({
    executablePath: process.env.WAYPOINT_TEST_BROWSER || undefined,
    headless: true, args: engine === 'chromium' ? ['--mute-audio', '--disable-background-networking'] : []
  });
  const page = await browser.newPage();
  const errors = [], requested = new Set();
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => {
    if (r.url().includes('/pressings/')) requested.add(new URL(r.url()).pathname);
  });
  page.on('console', e => { if (e.type() === 'info') console.log(e.text()); });
  await page.addInitScript(quietPage);
  await page.route('**/record-lab', route => route.fulfill({ contentType:'text/html', body:'<!doctype html><title>Record test</title>' }));
  await page.goto(server.resolvedUrls.local[0] + 'record-lab');
  const report = options.includes('--continuous')
    ? await page.evaluate(rehearse, openingTrack)
    : await page.evaluate(checkRecordings);
  assert.deepEqual(errors, []);
  assert.equal(requested.size, 89);
  assert.equal(report.cues, 3784);
  if (options.includes('--continuous')) {
    assert.equal(report.songs, 89);
    assert.equal(report.interludes, 88);
    assert.equal(report.stamps, 89);
    assert.equal(Math.round(report.seconds), 17390);
  } else {
    assert.equal(report.recordings, 89);
    assert.equal(report.timed, 82);
    assert.equal(report.approximate, 7);
    assert.equal(report.mixed, 89);
    assert.ok(report.quietestPeak > .005 && report.loudestPeak < 1);
  }
  console.log(engine, JSON.stringify(report));
} finally {
  await browser?.close();
  await server.close();
}

async function checkRecordings() {
  const {Library} = await import('/src/album/library.ts');
  const {cuePair,RecordPlayer} = await import('/src/album/clock.ts');
  const {Faders,makeReturns,factoryMix,normaliseRide} = await import('/src/core/preferences.ts');
  const records = (await import('/src/waypoint/performances.json?raw')).default;
  const songs = (await import('/src/album/list.json')).default;
  const library = new Library(songs, records);
  const box = new OfflineAudioContext(2, 1, 44100);
  const result = { recordings:0, timed:0, approximate:0, cues:0, seconds:0, maxError:0,
    mixed:0, quietestPeak:1, loudestPeak:0 };
  if (library.count !== 89 || library.available.length !== songs.length) throw Error('Missing recordings');
  for (const {number:n, id} of songs) {
    const expected = library.length(n);
    const {buffer, cap, energy, trim, warning} = await library.cut(n, box);
    if (library.reading(n) || !buffer || warning || cap?.id !== id || !cap.cues.length || !energy?.length ||
        !(trim > 0 && trim <= 1)) throw Error('Pairing failed for ' + n);
    let peak = 0, peakAt = 0, total = 0;
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < channel.length; i += 149) {
      if (Math.abs(channel[i]) > peak) {
        peak = Math.abs(channel[i]);
        peakAt = i / buffer.sampleRate;
      }
      total += channel[i] ** 2;
    }
    if (!(peak > .01 && total > 1)) throw Error('Silent record ' + n);
    // Decoded data alone cannot catch a muted bus or a missing connection.
    // Route a one-second section through the actual faders and output guard.
    // These samples exist only inside the in-memory rendering context.
    const out = new OfflineAudioContext(2, 44100, 44100);
    const mix = makeReturns(out, false);
    const faders = new Faders(out, mix.street, factoryMix(), mix.turntable);
    faders.balance(normaliseRide(), true);
    const player = new RecordPlayer({context:out, output:faders.record, focus:on=>faders.recording(on)});
    const from = Math.max(0, Math.min(peakAt - .5, buffer.duration - 1));
    player.load(buffer, buffer.duration, from, true, trim);
    const rendered = await out.startRendering();
    let level = 0;
    for (let k=0; k<rendered.numberOfChannels; k++) {
      for (const v of rendered.getChannelData(k)) level = Math.max(level,Math.abs(v));
    }
    if (!(level > .005 && level < 1)) throw Error('Invalid output level for ' + n);
    result.mixed++;
    result.quietestPeak = Math.min(result.quietestPeak,level);
    result.loudestPeak = Math.max(result.loudestPeak,level);
    for (const cue of cap.cues) {
      const [found] = cuePair(cap.cues, (cue.start + cue.end) / 2);
      if (found !== cue || cue.end > buffer.duration + .5) throw Error('Bad cue for ' + n);
    }
    result[cap.timing]++;
    result.recordings++;
    result.seconds += buffer.duration;
    result.maxError = Math.max(result.maxError, Math.abs(buffer.duration - expected));
    result.cues += cap.cues.length;
    if (result.recordings % 10 === 0) console.info('Decoded ' + result.recordings + ' full tracks');
  }
  return result;
}
