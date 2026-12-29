// Run after npm run build. Never opens the configured user's browser.
import { chromium, webkit } from 'playwright';
import { preview } from 'vite';
import { quietPage } from './quiet.mjs';
import { oneMoreStop } from './one-more-stop.mjs';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
const engine = process.argv[2] || 'chromium';
const driver = { chromium, webkit }[engine];
assert(driver);
const pictures = process.env.WAYPOINT_STILLS;
const remote = process.argv.includes('--pages');
const server = remote
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 0, strictPort: true, open: false } });
const url = remote ? 'https://0xaell.github.io/Waypoint/' : server.resolvedUrls.local[0];
let browser;
try {
  browser = await driver.launch({
    executablePath: process.env.WAYPOINT_TEST_BROWSER || undefined,
    ...(engine === 'chromium' ? { args: ['--mute-audio'], channel: 'chromium' } : {}),
  });
  const programmes = [
    { site: 'film/' },
    {
      site: 'watch/',
      seek: 68.6,
      word: 47.8,
      n: 19,
      length: 102,
      chapter: 'Half Fare',
      description: 'Professor Tock',
      ticket: '#aisle',
      still: 'model',
      poster: 'poster',
    },
    {
      site: 'through/',
      seek: 66.1,
      word: 35.6,
      n: 23,
      length: 88,
      chapter: 'The calf',
      description: 'the Sand Inn',
      ticket: '#13M',
      still: 'calf',
      poster: 'through',
    },
    {
      site: 'cab/',
      seek: 13,
      word: 4.25,
      n: 10,
      length: 27,
      chapter: 'Boarding',
      description: 'East 79th Street',
      ticket: '#wheel',
      still: 'boarding',
      poster: 'cab',
    },
  ];
  for (const { site, seek, word, n, length, chapter, description, ticket, still, poster } of programmes) {
    const linksToScene = site === 'through/';
    if (process.argv.includes('--premiere') && site !== 'film/') continue;
    // A previous clip may still be buffering on navigation. Measure each first visit in a fresh page.
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    const errors = [],
      traffic = [];
    page.setDefaultTimeout(25000);
    page.on('request', (r) => traffic.push(r.url()));
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 180)));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push([r.url(), r.status()]);
    });
    await page.addInitScript(quietPage);
    await page.addInitScript(() => {
      const start = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        this.defaultMuted = this.muted = true;
        this.volume = 0;
        return start.apply(this, arguments);
      };
    });
    const shot = async (name) => {
      if (!pictures) return;
      mkdirSync(pictures, { recursive: true });
      await page.screenshot({ path: pictures + '/' + engine + '-' + name + '.jpg', quality: 89, fullPage: true });
    };
    await page.goto(url + site, { waitUntil: 'load' });
    await page.locator(site === 'film/' ? '.ticket' : '#showtimes').waitFor();
    const feature = await page.evaluate(async () => {
      await document.fonts.ready;
      window.v = document.querySelector('video');
      v.muted = true;
      v.volume = 0;
      return [v.paused, v.preload, v.canPlayType('video/mp4; codecs="avc1.64001F,mp4a.40.2"'), v.textTracks.length];
    });
    assert.ok(feature[0] && feature[1] === 'none');
    console.log(engine, browser.version(), feature);
    assert.equal(traffic.filter((u) => u.includes('film.mp4')).length, 0, 'Unexpected video before interaction');
    if (site === 'film/') {
      await oneMoreStop(page, url, feature, shot);
      assert.deepEqual(errors, []);
      assert.ok(
        traffic.every(
          (u) => u.startsWith(url) || u.startsWith('data:') || u.startsWith('blob:' + new URL(url).origin + '/'),
        ),
      );
      await page.close();
      console.log(
        site,
        'Nine layouts, seven play links',
        feature[2] ? 'with seeks, captions and replay' : 'without a native decoder',
      );
      continue;
    }
    for (const [width, height] of [
      [1440, 960],
      [768, 1024],
      [390, 844],
      [320, 568],
      [740, 360],
      [1200, 800],
    ]) {
      await page.setViewportSize({ width, height });
      const layout = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button,a.board'), (n) => n.getBoundingClientRect());
        return {
          overflow: document.documentElement.scrollWidth - innerWidth,
          cut: buttons.some((r) => r.width < 44 || r.height < 42 || r.x < 0 || r.right > innerWidth),
        };
      });
      assert.equal(layout.overflow, 0, 'Horizontal overflow ' + width);
      assert.ok(!layout.cut, 'Target cropped at ' + width);
      if ([1440, 390, 320, 740].includes(width)) await shot(poster + width);
    }
    await page.locator('summary').click();
    assert.ok((await page.innerText('article')).includes(description));
    await page.locator('summary').click();
    if (feature[2]) {
      const slow = page.locator('#slow');
      if (site === 'cab/') {
        await slow.click();
        assert.equal(await slow.getAttribute('aria-pressed'), 'true');
      }
      await page.locator('[data-time="' + seek + '"]').click();
      await page.waitForFunction(
        (t) => v.error || (!v.paused && v.readyState >= 2 && v.currentTime > t + 0.05),
        seek,
      );
      assert.equal(await page.evaluate(() => v.error?.message || null), null);
      assert.ok(
        await page.evaluate(
          ([duration, t]) =>
            Math.abs(v.duration - duration) < 1 && v.currentTime < t + 5.7 && v.muted && v.videoWidth === 1280,
          [length, seek],
        ),
      );
      if (site === 'cab/') {
        assert.equal(await page.evaluate(() => v.playbackRate), 0.5);
        await slow.click();
        assert.equal(await page.evaluate(() => v.playbackRate), 1);
        assert.equal(await slow.getAttribute('aria-pressed'), 'false');
      }
      const cc = page.locator('#cc');
      if ((await cc.getAttribute('aria-pressed')) === 'true') await cc.click();
      await page.waitForFunction(() => v.textTracks[0]?.mode !== 'showing');
      await cc.click();
      await page.waitForFunction(
        (n) => v.textTracks[0]?.mode === 'showing' && v.textTracks[0].cues?.length === n,
        n,
      );
      if (linksToScene) assert.equal(await page.locator('#connection').getAttribute('href'), '../#13M/tide');
      await page.locator('[data-time="' + word + '"]').click();
      await page.waitForFunction(
        (t) =>
          !v.seeking && v.currentTime > t + 0.23 && v.currentTime < t + 5 && v.textTracks[0].activeCues?.length,
        word,
      );
      await page.evaluate(() => v.pause());
      await shot(still);
      if (linksToScene) assert.equal(await page.locator('#connection').getAttribute('href'), '../#13M/whales');
      assert.equal(await page.innerText('[aria-current="step"]').then((s) => s.split('\n').pop()), chapter);
      await page.evaluate(() => {
        v.currentTime = v.duration - 0.64;
        return v.play();
      });
      await page.waitForFunction(() => v.ended);
      await page.locator('#play').click();
      await page.waitForFunction(() => !v.paused && v.currentTime < 1.75);
      await page.evaluate(() => v.pause());
      console.log('First seek, track, chapter, playback and restart passed');
    } else console.log('No native H.264 here, checked fallback page and transcript only');
    const links = await page.locator('a.board').getAttribute('href');
    assert.equal(new URL(links, page.url()).href, url + ticket);
    assert.deepEqual(errors, []);
    const offsite = traffic.filter((u) => !u.startsWith(url));
    // WebKit reports local blob URLs for its internal media controls.
    assert.ok(offsite.every((u) => u.startsWith('data:') || u.startsWith('blob:' + new URL(url).origin + '/')));
    await page.close();
    console.log(site, 'Six screens, no automatic movie download or offsite requests');
  }
} finally {
  await browser?.close();
  await server?.close();
}
