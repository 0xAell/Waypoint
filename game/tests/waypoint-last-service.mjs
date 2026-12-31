// One optional long run of the actual record player. This deliberately
// avoids drawing millions of WebGL frames. The camera and street suites
// cover those independently. No speakers, network audio, or stored profile.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { quietPage } from './quiet.mjs';
import { openingTrack } from '../src/waypoint/welcome.ts';

const args = process.argv.slice(2);
assert(args.every(k => k === '--full'));
const full = args.includes('--full');
const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, open: false, watch: null, hmr: false, ws: false },
});
let browser;
try {
  await server.listen();
  const base = server.resolvedUrls.local[0];
  browser = await chromium.launch({
    headless: true,
    args: ['--mute-audio', '--disable-gpu', '--disable-background-networking'],
  });
  const page = await browser.newPage({ serviceWorkers: 'block' });
  const visited = new Set(),
    errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'info') console.log(new Date().toISOString(), m.text());
  });
  await page.addInitScript(quietPage, 'master');
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.origin !== new URL(base).origin) {
      errors.push('Unexpected request outside the local player');
      return route.abort();
    }
    if (u.pathname === '/last-service')
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><button>Play</button>' });
    if (u.pathname.includes('/pressings/')) visited.add(u.pathname);
    return route.continue();
  });
  await page.goto(base + 'last-service');
  await page.evaluate(() => {
    document.querySelector('button').onclick = () => {
      const c = (window.deckClock = new AudioContext({ sinkId: { type: 'none' } }));
      c.resume();
    };
  });
  await page.getByRole('button').click();
  const result = await page.evaluate(listen, { first: openingTrack, full });
  console.log('Local Web Audio totals', JSON.stringify(result));
  assert.deepEqual(errors, []);
  assert.equal(visited.size, full ? 89 : 1);
  assert.ok(result.lowestPeak > 0.001 && result.highestPeak < 1, 'Check the master gain');
  if (full) {
    assert.equal(result.completed, 89);
    assert.equal(result.changes, 88);
    assert.equal(result.stamps, 89);
    assert.equal(result.listed, 3784);
    assert.equal(Math.round(result.duration), 17390);
  }
} finally {
  await browser?.close();
  await server.close();
}

async function listen({ first, full }) {
  const { Conductor } = await import('/src/album/director.ts');
  const { Library } = await import('/src/album/library.ts');
  const { runningOrder } = await import('/src/album/sequence.ts');
  const { worldFor } = await import('/src/album/worlds/index.ts');
  const { Faders, makeReturns, factoryMix, normaliseRide } = await import('/src/core/preferences.ts');
  const manifest = (await import('/src/waypoint/performances.json?raw')).default;
  const catalogue = (await import('/src/album/list.json')).default;
  const context = window.deckClock;
  if (context.sinkId?.type !== 'none') throw Error('A silent Web Audio sink is required');
  const library = new Library(catalogue, manifest);
  const mix = makeReturns(context, false),
    faders = new Faders(context, mix.street, factoryMix(), mix.turntable);
  faders.balance(normaliseRide(), true);
  const player = new Conductor(
    library,
    { context, output: faders.record, focus: on => faders.recording(on) },
    worldFor,
  );
  const start = runningOrder.indexOf(first);
  const order = [...runningOrder.slice(start), ...runningOrder.slice(0, start)];
  const report = {
    completed: 0,
    changes: 0,
    stamps: 0,
    observed: 0,
    listed: 0,
    duration: 0,
    lowestPeak: 1,
    highestPeak: 0,
    wallSeconds: 0,
    maxGap: 0,
  };
  const began = performance.now();
  let last = began;
  const tick = async () => {
    await new Promise(resolve => setTimeout(resolve, 16));
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    const t = (now - began) / 1000;
    if (t > (full ? 7 * 3600 : 90)) throw Error('Live service exceeded its time allowance');
    if (player.warning || player.outputStalled || context.state !== 'running')
      throw Error(player.warning || 'No running clock');
    report.maxGap = Math.max(report.maxGap, dt);
    player.update(Math.min(0.1, dt), true);
    report.wallSeconds = t;
  };
  try {
    player.select(first, 'all');
    for (const n of order) {
      await player.ready;
      await tick();
      const f = player.frame,
        cues = player.text?.cues;
      if (f?.number !== n || !f.destination || !cues?.length) throw Error('Failed to start ' + n);
      let t = 0,
        peak = 0,
        frames = 0;
      const seen = new Set();
      const opened = performance.now();
      const count = report.completed + 1;
      console.info('Start', count, n, f.duration.toFixed(3));
      while (player.frame) {
        const frame = player.frame;
        if (frame.preview || frame.paused || frame.number !== n || frame.time < t)
          throw Error('Transport error at ' + n);
        if ((performance.now() - opened) / 1000 > f.duration + 75) throw Error('Slow playback at ' + n);
        if (frame.cue && !seen.has(frame.cue.start)) {
          if (!cues.some(c => c.start === frame.cue.start && c.text === frame.cue.text))
            throw Error('Wrong caption on ' + n);
          seen.add(frame.cue.start);
        }
        if (frames++ % 4 === 0) peak = Math.max(peak, window.waypointPeak());
        t = frame.time;
        if (!full && t >= 18) break;
        await tick();
      }
      const complete = !player.frame;
      if (complete) report.completed++;
      report.duration += complete ? f.duration : t;
      report.observed += seen.size;
      report.listed += cues.length;
      report.lowestPeak = Math.min(report.lowestPeak, peak);
      report.highestPeak = Math.max(report.highestPeak, peak);
      report.stamps = library.log.complete.length;
      console.info(
        complete ? 'Finish' : 'Sample',
        count,
        JSON.stringify({
          n,
          seconds: t,
          peak,
          observed: seen.size,
          listed: cues.length,
          frames,
          stamps: report.stamps,
          maxGap: report.maxGap,
        }),
      );
      if (!full || count === order.length) break;
      const off = performance.now();
      while (player.current === n) {
        await tick();
        if (performance.now() - off > 65000) throw Error('Did not change after ' + n);
      }
      if (player.current !== order[count]) throw Error('Out of order after ' + n);
      report.changes++;
    }
    return report;
  } finally {
    player.dispose();
    await context.close();
  }
}
