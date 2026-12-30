// Take the window-seat link from the project page through the shipping build.
// Observe normal UI, the local travel record and the sound graph. Keep the clock real.
import { chromium, webkit } from 'playwright';
import { preview } from 'vite';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { quietPage } from './quiet.mjs';

const host = 'https://0xaell.github.io/Waypoint/';
const link = '#ride/82.68.119';
const stops = [82, 68, 119];
const json = async (file) => JSON.parse(await readFile(file, 'utf8'));
const [places, records] = await Promise.all([json('src/waypoint/routes.json'), json('src/waypoint/performances.json')]);
const subtitles = Object.fromEntries(records.tracks.map(t => [t.number, t.captions.cues.map(c => c.text)]));
const ride = stops.map((n) => places.find((p) => p.number === n));
const [engine = 'chromium', location = 'preview', ...args] = process.argv.slice(2);
assert(['preview', 'pages', 'offline'].includes(location) && ['chromium', 'webkit'].includes(engine));
assert(args.every((a) => a === '--full'));
const full = args.includes('--full');
const proof = process.env.WAYPOINT_PROOFS;
if (proof) await mkdir(proof, { recursive: true });
const server =
  location === 'preview' ? await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }) : null;
const url =
  location === 'offline'
    ? pathToFileURL(resolve('offline/Waypoint.html')).href
    : server
      ? server.resolvedUrls.local[0]
      : host;
const browser = await { chromium, webkit }[engine].launch({
  headless: true,
  executablePath: process.env.WAYPOINT_TEST_BROWSER || undefined,
  args:
    engine === 'chromium'
      ? [
          '--mute-audio',
          '--disable-background-networking',
          ...(process.platform === 'darwin'
            ? ['--enable-gpu', '--use-angle=metal']
            : ['--enable-unsafe-swiftshader']),
        ]
      : [],
});
const errors = [];
const page = await browser.newPage({ offline: location === 'offline', viewport: { width: 1280, height: 760 } });
const shot = async (name) => {
  console.log(name,await page.locator('.nr-info small').allTextContents(),await page.locator('.night-rail').getAttribute('data-role',{timeout:1200}).catch(()=>'-'));
  if (proof)
    await page.screenshot({ path: resolve(proof, `${engine}-${location}-${name}.jpg`), type: 'jpeg', quality: 92 });
};
const control = (k) => page.locator(`[data-night="${k}"]:visible`).first();
const angle = async (name) => {
  await page.mouse.move(360,230);
  if (!await control(name).count()) await control('look').click();
  await control(name).click();
};
const position = (role) => page.locator(`.night-rail[data-role="${role}"]`).waitFor();
const expectTime = (r, t) =>
  page.waitForFunction(
    ({ place, t }) => {
      const parts = document.querySelector('.nr-info small')?.textContent.split(' / ')[0].split(':');
      return (
        document.querySelector('.nr-info b')?.textContent === place &&
        parts?.length === 2 &&
        +parts[0] * 60 + Number(parts[1]) >= t
      );
    },
    { place: r.place, t },
    { timeout: Math.max(59000, (r.seconds + 50) * 1000) },
  );
const log = () => page.evaluate(() => JSON.parse(localStorage.getItem('waypoint-night-album-1') || '{}'));
try {
  page.setDefaultTimeout(55000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push([new URL(r.url()).pathname.slice(0, 100), r.status()]);
  });
  page.on('crash', () => errors.push('Renderer crashed'));
  await page.addInitScript(quietPage);
  await page.addInitScript(() => {
    const events = (window.seatProof = { takes: [], lost: 0 });
    addEventListener('webglcontextlost', () => events.lost++, true);
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const b = this.buffer;
      const result = start.apply(this, args);
      if (b && b.duration >= 60 && !(this.context instanceof OfflineAudioContext)) {
        const x = b.getChannelData(0);
        let peak = 0;
        for (let i = 0; i < x.length; i += 401) peak = Math.max(peak, Math.abs(x[i]));
        events.takes.push([b.duration, peak]);
      }
      return result;
    };
  });
  await page.goto(url + link, { waitUntil: 'domcontentloaded' });
  const mix = page.locator('.night-mix[open]');
  await mix.waitFor();
  const order = await mix
    .locator('[data-list] [data-song]')
    .evaluateAll((items) => items.map((e) => Number(e.dataset.song)));
  assert.deepEqual(order, stops);
  assert.equal(await page.evaluate(() => !!window.waypoint), false);
  await shot('itinerary');
  await mix.locator('[data-mix=seat]:visible').first().click();
  for (const [i, r] of ride.entries()) {
    // A visit belongs to a visible world. Let the 7.2s approach finish before seeking away.
    await expectTime(r, 8);
    await position('seat');
    console.log('Arrived', r.place, await page.locator('.nr-info small').textContent());
    if (i === 0) {
      await angle('screen');
      await expectTime(r, 13);
      await shot('reading');
      await angle('window');
      await expectTime(r, 17);
      await page.waitForFunction(
        (rows) => rows.some((s) => s === document.querySelector('.nr-copy')?.textContent),
        subtitles[r.number],
      );
      await shot('window');
      await page.mouse.move(435,315);
      await control('wheel').click();
      await position('drive');
      await expectTime(r, 22);
      await page.waitForFunction(
        (rows) => rows.some((s) => s === document.querySelector('.nr-copy')?.textContent),
        subtitles[r.number],
      );
      await shot('driver');
      await control('switch').click();
      await position('seat');
      await angle('auto');
    }
    if (i === 2) await shot('marsh');
    if (full) {
      // The displayed seconds round down. Wait for an actual full-listen
      // stamp, rather than depending on rendering a single final second.
      await page.waitForFunction(n => {
        const state = JSON.parse(localStorage.getItem('waypoint-night-album-1') || '{}');
        return state.complete?.includes(n);
      },r.number,{timeout: (r.seconds + 60) * 1000});
    } else {
      if (!(await page.locator('.nr-extra input').first().isVisible())) await control('scope').click();
      await page
        .locator('.nr-extra input')
        .first()
        .evaluate((el) => {
          el.value = String(+el.max - 0.55);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        });
    }
    if (i + 1 < ride.length) {
      await page.waitForFunction(() => document.querySelector('.nr-info b')?.textContent.startsWith('Next'));
      if (i === 0) await shot('between');
    } else {
      await page.waitForFunction(
        (place) =>
          document.querySelector('.nr-info b')?.textContent !== place ||
          !document.querySelector('.night-rail')?.getClientRects().length,
        r.place,
      );
    }
  }
  const { takes, lost } = await page.evaluate(() => window.seatProof);
  const journal = await log();
  console.log(
    'Travel record',
    journal.visits,
    journal.complete,
    'Music',
    takes.map(([n]) => Math.round(n * 10) / 10),
  );
  for (const r of ride) {
    assert.ok(journal.visits?.includes(r.number), 'Visited ' + r.place);
    assert.equal(journal.complete?.includes(r.number), full, 'Earn playback stamps only for full rides');
    assert(
      takes.some(([n, peak]) => Math.abs(n - r.seconds) < 0.15 && peak > 0.01),
      'Full recording for ' + r.place,
    );
  }
  assert.equal(lost, 0);
  assert.deepEqual(errors, []);
  console.log(
    engine,
    location,
    'read at the window, drove, returned to the seat, played 3 destinations with 2 Manhattan intervals',
  );
} catch (e) {
  console.error('At fault', errors, await page.locator('.nr-info').allTextContents(), await log());
  await shot('error');
  throw e;
} finally {
  await browser.close();
  await server?.close();
}
