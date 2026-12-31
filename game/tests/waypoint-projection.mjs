// The public short can be shared independently. Check the actual HTML, art,
// media, captions and game link on a local HTTP server with no sound output.
import { strict as assert } from 'node:assert';
import { readFile, mkdir, stat } from 'node:fs/promises';
import { chromium, webkit } from 'playwright';
import { createServer, preview } from 'vite';
import { quietPage } from './quiet.mjs';

const dir = 'public/calendar-road/';
const song = JSON.parse(await readFile('src/waypoint/performances.json', 'utf8')).tracks.find(
  t => t.number === 117,
);
const html = await readFile(dir + 'index.html', 'utf8');
assert(html.includes('Calendar Road'));
assert(html.includes('Waypoint-Calendar-Road.mp4'));
assert((await stat(dir + 'film.mp4')).size < 50 * 1024 * 1024, 'Keep the browser print under 50 MiB');
const out = process.env.WAYPOINT_PROOFS;
if (out) await mkdir(out, { recursive: true });
const release = process.argv.includes('--dist');
const engine = process.argv.includes('--webkit') ? webkit : chromium;
const local = { port: 0, host: '127.0.0.1', open: false };
const dev = release
  ? await preview({ logLevel: 'error', preview: local })
  : await createServer({
      logLevel: 'error',
      server: { ...local, hmr: false, ws: false, watch: null },
    });
let browser;
try {
  if ('listen' in dev) await dev.listen();
  const root = dev.resolvedUrls.local[0];
  for (const name of ['calendar-road', 'watch', 'through', 'film', 'after-dark', 'cab']) {
    const file = await readFile('public/' + name + '/index.html', 'utf8');
    const card = await fetch(root + name + '/?check=1');
    assert.equal(card.status, 200);
    assert.equal(await card.text(), file, name + ' link should open its own screening room');
  }
  browser = await engine.launch({
    headless: true,
    ...(engine === chromium
      ? { channel: 'chromium', args: ['--disable-gpu', '--mute-audio', '--disable-background-networking'] }
      : {}),
    executablePath: process.env.WAYPOINT_TEST_BROWSER || undefined,
  });
  const errors = [];
  const page = await browser.newPage();
  page.setDefaultTimeout(14000);
  await page.addInitScript(quietPage, null);
  await page.route('**/*', route => {
    // WebKit generates local blob URLs for its own media button glyphs.
    const url = new URL(route.request().url());
    if (url.origin === new URL(root).origin) return route.continue();
    errors.push('Non-local request');
    return route.abort();
  });
  const requests = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', req => requests.push(req.url()));
  page.on('response', res => {
    if (res.status() >= 400) errors.push(res.url() + ' ' + res.status());
  });
  await page.goto(root + 'calendar-road/', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.title(), 'Calendar Road · Waypoint');
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const film = page.locator('video');
  const button = page.getByRole('button', { name: 'Play Calendar Road', exact: true });
  assert.equal(await page.locator('header a[href="../"]').count(), 1);
  assert.equal(await page.locator('h1').textContent(), 'Calendar Road');
  assert.equal(await film.count(), 1);
  assert.equal(await film.getAttribute('preload'), 'none');
  assert.equal(await film.getAttribute('autoplay'), null);
  await film.evaluate(async v => {
    v.muted = true;
    v.volume = 0;
    const p = new Image();
    p.src = v.poster;
    await p.decode();
    if (p.naturalWidth < 1200) throw Error('Missing or tiny preview');
  });
  const sizes = [
    [1536, 960],
    [1366, 768],
    [1280, 720],
    [768, 1024],
    [390, 844],
    [320, 568],
    [844, 390],
    [568, 320],
  ];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const box = await film.boundingBox();
    assert(
      box && box.x >= 0 && box.x + box.width <= width + 0.1 && box.width > width * 0.54,
      JSON.stringify({ width, box }),
    );
    assert(Math.abs(box.width / box.height - 16 / 9) < 0.02);
    assert(
      box.y + box.height <= height + 1,
      'Whole film should be visible at ' + width + '×' + height + ' ' + JSON.stringify(box),
    );
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert(await button.isVisible());
    if (out)
      await page.screenshot({ path: out + '/' + width + '.jpg', type: 'jpeg', quality: 90, fullPage: true });
  }
  assert(!requests.some(x => x.includes('film.mp4')), 'Do not fetch the short before a choice');
  await page.setViewportSize({ width: 1280, height: 720 });
  await button.click({ timeout: 5000 });
  await page.waitForFunction(
    () => {
      const v = document.querySelector('video');
      return v.currentTime > 0.16 && !v.paused && v.textTracks[0].cues?.length === 32;
    },
    null,
    { timeout: 18500 },
  );
  const probe = await film.evaluate(v => {
    v.pause();
    return {
      width: v.videoWidth,
      height: v.videoHeight,
      seconds: v.duration,
      controls: v.controls,
      active: v.textTracks[0].mode,
      captions: Array.from(v.textTracks[0].cues, c => [c.startTime, c.endTime, c.text]),
    };
  });
  assert.equal(probe.width, 1280);
  assert.equal(probe.height, 720);
  assert(probe.controls);
  assert.equal(probe.active, 'showing');
  assert(!(await button.isVisible()));
  assert(Math.abs(probe.seconds - song.length) < 0.06);
  assert.equal(probe.captions.length, song.captions.cues.length);
  for (let i = 0; i < probe.captions.length; i++) {
    const [start, end, text] = probe.captions[i],
      expected = song.captions.cues[i];
    assert(Math.abs(start - expected.start) < 0.001);
    assert(Math.abs(end - expected.end) < 0.001);
    assert.equal(text, expected.text.trim());
  }
  for (const time of [54.7, 105.3, 7.5, 135.1]) {
    await film.evaluate((v, at) => (v.currentTime = at), time);
    await page.waitForFunction(
      at => {
        const v = document.querySelector('video');
        return !v.seeking && Math.abs(v.currentTime - at) < 0.05;
      },
      time,
      { timeout: 10000 },
    );
  }
  await film.evaluate(async v => {
    v.textTracks[0].mode = 'disabled';
    await v.play();
  });
  await page.waitForFunction(() => document.querySelector('video').currentTime > 135.4);
  assert.equal(await film.evaluate(v => v.textTracks[0].mode), 'disabled');
  assert.deepEqual(errors, []);
  console.log(
    engine.name(),
    release ? 'dist' : 'dev',
    'Six screening rooms · eight layouts, poster before playback, inline 1280×720, 32 exact English cues and four seeks passed.',
  );
} finally {
  await browser?.close();
  await dev.close();
}
