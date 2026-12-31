// Ride a shared itinerary through the physical jukebox in the shipping build.
// Observe normal UI, the local travel record and the sound graph. Keep the clock real.
import { chromium, webkit } from 'playwright';
import { preview } from 'vite';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { quietPage } from './quiet.mjs';
import { openingTrack } from '../src/waypoint/welcome.ts';

const host = 'https://0xaell.github.io/Waypoint/';
const link = '#ride/82.68.119';
const stops = [82, 68, 119];
const json = async (file) => JSON.parse(await readFile(file, 'utf8'));
const [places, records] = await Promise.all([json('src/waypoint/routes.json'), json('src/waypoint/performances.json')]);
const subtitles = Object.fromEntries(records.tracks.map(t => [t.number, t.captions.cues.map(c => c.text)]));
const ride = stops.map((n) => places.find((p) => p.number === n));
const opening = places.find(p => p.number === openingTrack);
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
const operate = async (name, section) => {
  if (!await page.locator('.nr-drawer').isVisible()) await control('menu').click();
  if (section && !await control(name).count()) await control(section).click();
  await control(name).click();
};
const angle = (name) => operate(name, 'look');
const nearEnd = async () => {
  await operate('scope');
  const slider = page.getByRole('slider', { name: 'Recording position' });
  await slider.evaluate((el) => {
    el.value = String(+el.max - 0.55);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await control('menu').click();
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
const onlyPlay = async (fragment) => {
  await page.goto(url + fragment, { waitUntil: 'domcontentloaded' });
  await page.locator('#platform').waitFor({ state: 'detached', timeout: 90000 });
  await page.locator('.wp-play').waitFor();
  const visible = await page.locator('button:visible').allTextContents();
  assert.deepEqual(visible.map(s => s.trim()), ['Play'], 'One entry point for ' + fragment);
  assert.equal(await page.locator('dialog[open]').count(), 0);
  assert.equal(await page.evaluate(() => window.seatProof.takes.length), 0);
  console.log('Only Play at', fragment);
};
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
  await onlyPlay('#songs/119');
  // Force a new document so this exercises startup with a shared ride too.
  await page.goto('about:blank');
  await onlyPlay(link);
  assert.equal(await page.evaluate(() => !!window.waypoint), false);
  await page.locator('.wp-play').click();
  await position('seat');
  await expectTime(opening, 1);
  await shot('first-seat');
  for (const key of ['n', 'Shift+n']) await page.keyboard.press(key);
  assert.equal(await page.locator('dialog[open]').count(), 0);
  // On a slower machine the camera may already have reached the window.
  if (!await page.locator('.night-rail[data-foyer]').count()) await operate('turn');
  await page.locator('.night-rail[data-at-rear]').waitFor();
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const { width, height } = page.viewportSize();
  await page.mouse.click(width * .38, height * .57);
  const jukebox = page.locator('.bus-stereo[open]');
  await jukebox.waitFor({ timeout: 6500 });
  assert.equal(await jukebox.locator('[data-st=tune]').count(), 89);
  await shot('jukebox');
  await jukebox.locator('[data-st=more]').click();
  await jukebox.locator('[data-st=shelf]').click();
  const mix = page.locator('.night-mix[open]');
  await mix.waitFor({ timeout: 6500 });
  const order = await mix
    .locator('[data-list] [data-song]')
    .evaluateAll((items) => items.map((e) => Number(e.dataset.song)));
  assert.deepEqual(order, stops);
  const apply = mix.locator('[data-mix=apply]');
  assert(await apply.isEnabled(), 'An unedited shared trip must be ready to apply');
  await shot('itinerary');
  await apply.click();
  await position('seat');
  await page.evaluate(() => { location.hash = '#songs/119'; });
  await expectTime(opening, 3);
  assert.equal(await page.locator('dialog[open]').count(), 0);
  await nearEnd();
  await page.waitForFunction(() => document.querySelector('.nr-info b')?.textContent.startsWith('Next'));
  await shot('on-the-way');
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
      assert.equal(await page.locator('.nr-copy:visible').count(),0, 'Physical screens by default');
      await operate('lines','scope');
      await control('menu').click();
      await expectTime(r, 17);
      await page.waitForFunction(
        (rows) => rows.some((s) => s === document.querySelector('.nr-copy')?.textContent),
        subtitles[r.number],
      );
      await shot('window');
      await operate('wheel');
      await position('drive');
      await expectTime(r, 22);
      await page.waitForFunction(
        (rows) => rows.some((s) => s === document.querySelector('.nr-copy')?.textContent),
        subtitles[r.number],
      );
      await shot('driver');
      await operate('switch');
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
      await nearEnd();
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
  }
  for (const r of [opening, ...ride]) {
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
    'boarded with Play, queued three stops at the rear jukebox, read at the window, drove and returned to the seat',
  );
} catch (e) {
  const state = await log();
  console.error('At fault', errors, await page.locator('.nr-info').allTextContents(),
    await page.locator('dialog[open]').evaluateAll(items => items.map(i => i.className)),
    state.bookmark, state.order?.mode, state.order?.bag?.slice(0, 3));
  await shot('error');
  throw e;
} finally {
  await browser.close();
  await server?.close();
}
