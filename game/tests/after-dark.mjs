// Exercise the production lighting comparison with a silent browser. The
// opening still and every chapter must remain useful before the film loads.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, webkit, firefox } from 'playwright';
import { preview } from 'vite';
import { quietPage } from './quiet.mjs';

const [engine = 'chromium', where = 'preview'] = process.argv.slice(2);
assert(['source', 'preview', 'pages'].includes(where));
const driver = { chromium, webkit, firefox }[engine];
assert(driver);
const proof = process.env.WAYPOINT_STILLS;
if (proof) await mkdir(proof, { recursive: true });
const server =
  where === 'pages'
    ? null
    : await preview({
        ...(where === 'source' ? { configFile: false, build: { outDir: 'public' } } : {}),
        preview: { host: '127.0.0.1', port: 0, strictPort: true, open: false },
      });
const origin = server ? server.resolvedUrls.local[0] : 'https://0xaell.github.io/Waypoint/';
let browser;
try {
  browser = await driver.launch({
    executablePath: process.env.WAYPOINT_TEST_BROWSER || undefined,
    ...(engine === 'chromium' ? { args: ['--mute-audio'], channel: 'chromium' } : {}),
  });
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await p.addInitScript(quietPage);
  p.setDefaultTimeout(where === 'pages' ? 50000 : 18000);
  const requests = [],
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('request', (r) => requests.push(r.url()));
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
  });
  const ready = async () => {
    await p.waitForFunction(() => {
      const c = document.querySelector('canvas');
      return (
        c &&
        c
          .getContext('2d')
          .getImageData(32, 50, 100, 60)
          .data.some((x, i) => i % 4 === 0 && x > 10)
      );
    });
    await p.evaluate(() => document.fonts.ready);
  };
  const shot = async (name) => {
    if (proof)
      await p.screenshot({
        path: proof + '/' + engine + '-' + name + '.jpg',
        type: 'jpeg',
        quality: 92,
        fullPage: true,
      });
  };
  const snap = async () =>
    p.evaluate(() => {
      const c = document.querySelector('canvas').getContext('2d');
      const data = c.getImageData(0, 0, 1280, 720).data;
      let l = 0,
        r = 0;
      for (let i = 0; i < data.length; i += 4) {
        if ((i >> 2) % 1280 < 640) l += data[i];
        else r += data[i];
      }
      return [l, r];
    });
  await p.goto(origin + 'after-dark/');
  await ready();
  await p.evaluate(() => (window.v = document.querySelector('video')));
  assert.deepEqual(await p.evaluate(() => [v.muted, v.volume, v.hasAttribute('src')]), [true, 0, false]);
  const views = ['avenue', 'wheel', 'aisle', 'turn', 'tail'];
  const sizes = [
    [1440, 900],
    [1680, 1050],
    [1100, 730],
    [906, 800],
    [820, 1180],
    [696, 708],
    [568, 320],
    [390, 844],
    [320, 568],
  ];
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height });
    const result = await p.evaluate(() => {
      const rect = document.querySelector('.still').getBoundingClientRect();
      const checks = [...document.querySelectorAll('aside button,.modes button,.drive,.controls button')];
      return {
        ok: document.documentElement.scrollWidth <= innerWidth + 1,
        overflow: checks.filter((n) => n.scrollWidth > n.clientWidth + 1).map((n) => n.innerText),
        aspect: Math.abs(rect.width - (rect.height * 16) / 9),
      };
    });
    assert(
      result.ok && result.overflow.length === 0 && result.aspect < 2,
      JSON.stringify({ engine, width, result }),
    );
    if ([1440, 906, 820, 390, 320].includes(width)) await shot(String(width));
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  const toggle = async (n) => p.locator('[data-split="' + n + '"]').click();
  // Repeated readback can move a 2D canvas from GPU to CPU. Let the
  // driver settle before comparing the exact left/right channel sums.
  for (const at of [0,100,50,0]) {
    await toggle(at);
    await snap();
  }
  const view = p.locator('aside button');
  for (let i = 0; i < 5; i++) {
    const id = views[i];
    const waiting = i > 0 ? p.waitForResponse((r) => r.url().endsWith('/' + id + '.jpg')) : null;
    await view.nth(i).click();
    if (i > 0) await waiting;
    await p.waitForFunction((id) => document.querySelector('[aria-current]')?.id === id, id);
    await p.evaluate(async (id) => {
      const img = new Image();
      img.src = id + '.jpg';
      await img.decode();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }, id);
    await toggle(100);
    const base = await snap();
    await toggle(0);
    const lit = await snap();
    await toggle(50);
    const pair = await snap();
    assert.deepEqual(pair, [base[0], lit[1]], id);
    assert(lit[1] + lit[0] - base[1] - base[0] > 100000, 'No lighting change in ' + id);
    if (i === 2 || i === 4) await shot(id);
  }
  assert(!requests.some((u) => u.includes('mp4')), 'film loaded before play');
  const divider = p.locator('.divider');
  await divider.focus();
  await p.keyboard.press('ArrowRight');
  assert.equal(await divider.inputValue(), '51');
  const rect = await divider.boundingBox();
  await p.mouse.move(rect.x + rect.width * 0.51, rect.y + rect.height * 0.55);
  await p.mouse.down();
  await p.mouse.move(rect.x + rect.width * 0.2, rect.y + rect.height * 0.55, { steps: 7 });
  await p.mouse.up();
  assert(Math.abs(Number(await divider.inputValue()) - 20) <= 1);
  await toggle(50);
  assert.equal(await p.locator('a.drive').getAttribute('href'), '../#13M/late');
  assert.equal(await p.locator('a.ride').getAttribute('href'), '../#ride/13M/late');
  await p.locator('.expand').click();
  assert(await p.evaluate(() => document.querySelector('aside').inert));
  await shot('large');
  await p.keyboard.press('Escape');
  assert(!(await p.evaluate(() => document.querySelector('aside').inert)));
  await p.locator('.speed').click();
  assert.equal(await p.evaluate(() => v.playbackRate), 0.5);
  const can = await p.evaluate(() => v.canPlayType('video/mp4; codecs="avc1.64002a"'));
  if (can) {
    await p.locator('.play').click();
    await p.waitForFunction(() => !v.paused && v.currentTime > 16.77 && v.readyState >= 2);
    await p.locator('.play').click();
    assert.deepEqual(
      await p.evaluate(() => [
        v.paused,
        v.volume,
        v.muted,
        Math.round(v.duration),
        v.videoWidth,
        v.videoHeight,
        v.playbackRate,
      ]),
      [true, 0, true, 20, 1280, 1440, 0.5],
    );
    await p.locator('.speed').click();
    await p.locator('#aisle').click();
    await p.locator('.play').click();
    await p.waitForFunction(() => !v.paused && v.currentTime > 10.65 && v.currentTime < 12);
    const seek = p.locator('.scrub');
    await seek.focus();
    await p.keyboard.press('Home');
    await p.waitForFunction(() => !v.paused && v.currentTime < 2);
    await p.locator('.play').click();
    assert(await p.evaluate(() => v.paused));
    await seek.focus();
    await p.keyboard.press('End');
    await p.waitForFunction(() => v.paused && v.currentTime > 19.95 && !v.seeking);
    await p.locator('.play').click();
    await p.waitForFunction(() => !v.paused && v.currentTime < 1.8 && v.currentTime > 0.08);
    await p.evaluate(() => {
      v.currentTime = 19.6;
    });
    await p.waitForFunction(() => v.ended);
    assert.equal(await p.locator('.play').getAttribute('aria-label'), 'Play');
    assert.equal(await p.locator('.clock').innerText(), '0:20');
    assert(!(await p.locator('.status').isVisible()));
  }
  assert(can || engine === 'firefox');
  await p.goto(origin + 'after-dark/?view=wheel');
  await ready();
  assert.equal(await p.locator('[aria-current]').getAttribute('id'), 'wheel');
  assert.equal(await p.locator('.scrub').inputValue(), '435');
  assert.deepEqual(errors, []);
  assert(requests.every((url) => url.startsWith(origin)));
  console.log(
    engine,
    where,
    sizes.length,
    'layouts, five paired stills, divider, keyboard, deep link,',
    can ? 'playback, speed, scrubbing, pause and repeat' : 'no H.264 decoder',
  );
} finally {
  await browser?.close();
  await server?.close();
}
