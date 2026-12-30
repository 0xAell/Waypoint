import { chromium, webkit, firefox } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { quietPage } from './quiet.mjs';

// Test the release exactly as a downloaded local file, outside the dev bridge.
const host = 'https://0xaell.github.io/Waypoint/';
const pages = process.argv.includes('--pages');
const mobile = process.argv.includes('--mobile');
const mode = pages ? 'GitHub Pages' : 'offline';
const engine = process.argv[2] ?? 'chromium';
const driver = { chromium, firefox, webkit }[engine];
assert(driver, 'Expected chromium, webkit or firefox');
const browser = await driver.launch({
  headless: true,
  executablePath: process.env.WAYPOINT_TEST_BROWSER || undefined,
  args:
    engine === 'chromium'
      ? [
          '--mute-audio',
          ...(process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader']),
        ]
      : [],
  ...(engine === 'firefox' ? { firefoxUserPrefs: { 'media.volume_scale': '0.0' } } : {}),
});
try {
  const context = await browser.newContext({
    offline: !pages,
    ...(mobile
      ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1120, height: 700 } }),
  });
  const page = await context.newPage();
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on('pageerror', (e) => {
    console.error('page', e.message.slice(0, 200));
    errors.push(e.message);
  });
  page.on('console', (c) => {
    if (c.type() === 'error') console.warn(c.text().slice(0, 200));
  });
  console.log('Rehearsing', mode, mobile ? 'phone' : 'desktop', engine, browser.version());
  page.on('request', (r) => {
    if (/^https?:/.test(r.url()) && !(pages && r.url().startsWith(host))) errors.push(r.url().slice(0, 120));
  });
  await page.addInitScript(quietPage);
  await page.addInitScript(() => {
    window.takes = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (args.length === 3 && this.buffer) takes.push([args[1], args[2]]);
      return start.apply(this, args);
    };
  });
  if (pages)
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url().slice(0, 120));
    });
  await page.goto(
    pages
      ? host + '?depot' + (process.env.WAYPOINT_PAGES_ID ? '&v=' + encodeURIComponent(process.env.WAYPOINT_PAGES_ID) : '')
      : new URL('../offline/Waypoint.html?depot', import.meta.url).href,
    { waitUntil: 'domcontentloaded' },
  );
  await page.waitForFunction(() => !document.querySelector('#platform') || !document.querySelector('#problem').hidden);
  const engineIssue = await page.locator('#problem').innerText();
  assert.equal(engineIssue, '');
  console.log(
    'Title ready',
    await page.locator('script[src]').evaluateAll((list) => list.map((s) => s.src.slice(0, 98))),
  );
  await page.locator('#hud .story-start').click();
  await page.waitForFunction(() => takes.length > 0);
  assert.equal(await page.evaluate(() => !!window.waypoint), false);
  console.log('Opening reel reached the muted mixer');
  await page.locator('[data-do="skip"]').click();
  await page.locator('.mission [data-do="go:0"]').click();
  await page.waitForFunction(() => takes.length >= 2);
  assert.equal(await page.locator('.speak-box h2').textContent(), 'Professor Tock');
  await page.locator('.story-tools .sound').click();
  for (let i = 0; i < 2 && (await page.locator('.speak-box [data-do="next"]').count()); i++)
    await page.keyboard.press('e');
  await page.locator('.speak-box [data-do="try"]').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.story-tools .journal').click();
  const met = await page.evaluate(() => JSON.parse(localStorage.getItem('waypoint-story-v2')).met);
  assert.deepEqual(met, [0]);
  await page.locator('[data-do="tab:1"]').click();
  await page.locator('.listen-index').click();
  await page.locator('.record-line').filter({ hasText: 'I used to mend clocks' }).first().waitFor();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('.story-start').filter({ hasText: 'Continue story' }).click();
  await page.locator('.story[data-phase=walk]').waitFor();
  assert.equal(await page.evaluate(() => takes.length), 0);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#platform').waitFor({ state: 'detached' });
  console.log('Resumed a muted game after reload');
  await page.locator('#hud .locker').click();
  const act = (key) => page.locator('[data-save="' + key + '"]');
  await act('drawer-1').click();
  await page.locator('#copy-name').fill('Midnight parcels');
  await act('write').click();
  await act('drawer-1').filter({ hasText: 'Midnight parcels' }).waitFor();
  const [backup] = await Promise.all([page.waitForEvent('download'), act('export').click()]);
  assert(backup.suggestedFilename().endsWith('.json'));
  const buffer = await readFile(await backup.path());
  assert.deepEqual(JSON.parse(buffer).story.met, [0]);
  const [picker] = await Promise.all([page.waitForEvent('filechooser'), act('import').click()]);
  await picker.setFiles({ name: backup.suggestedFilename(), mimeType: 'application/json', buffer });
  await act('load').waitFor();
  // Exercise a public deployment or the standalone file through its actual UI.
  // No development bridge or simulation shortcuts are available here.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#platform').waitFor({ state: 'detached' });
  const city = (key) => page.locator('[data-city="' + key + '"]:visible').first();
  const panel = (name) => page.locator('[data-display="' + name + '"]');
  await page.locator('#hud .city-start').click();
  assert.equal(await page.locator('.ms-pick').count(), 3);
  await city('choose-1').click();
  await city('sky-1').click();
  await city('inspect').click();
  await page.locator('.ms-check').waitFor();
  assert.equal(await page.evaluate(() => !!window.waypoint), false);
  await city('exercise').click();
  await city('exercise').filter({ hasText: 'Next check' }).waitFor({ timeout: 30000 });
  await city('curtail').click();
  assert.equal(await panel('code').textContent(), '13P');
  await city('doors').click();
  await panel('doors').filter({ hasText: 'Close' }).waitFor({ timeout: 30000 });
  await city('camera').click();
  await city('pause').click();
  await city('controls').click();
  await page.locator('.ms-keys').waitFor();
  await city('timetable').click();
  await page.locator('.ms-panel .here').waitFor({ timeout: 12000 });
  await city('resume').click();
  await city('doors').waitFor();
  await page.keyboard.press('b');
  await panel('where').filter({ hasText: 'Mr. March at the wheel' }).waitFor();
  await page.keyboard.press('q');
  await panel('where').filter({ hasText: 'On foot' }).waitFor({ timeout: 60000 });
  await panel('use').filter({ hasText: 'Board bus' }).waitFor();
  await page.keyboard.press('z');
  await page.locator('.og-find input').fill('Guggenheim');
  await page.locator('.og-title').filter({ hasText: 'Guggenheim' }).waitFor();
  await city('resume').click();
  await city('doors').click({ timeout: 10000 });
  await panel('where').filter({ hasText: 'Mr. March' }).waitFor();
  await city('bags').click();
  await page.locator('.ms-road:not(.walk)').waitFor({ state: 'attached', timeout: 6000 });
  await city('doors').waitFor({ timeout: 6000 });
  await page.keyboard.press('Slash');
  await city('expose').waitFor({ timeout: 6000 });
  await page.keyboard.press('Slash');
  await city('pause').waitFor();
  console.log('Handed over, stepped out, searched the guide, boarded, drove and opened the camera');
  // Follow the same deep link as the README without a server round trip.
  await page.evaluate(() => {
    location.hash = 'ride/13M/local/request';
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await city('ride-right').click({ timeout: 40000 });
  await page.locator('.ms-road.window').waitFor({ state: 'attached', timeout: 10000 });
  await city('camera').click();
  await city('seat-controls').click({ timeout: 8000 });
  await panel('where').filter({ hasText: 'Passenger seat' }).waitFor();
  await city('bags').click();
  await city('doors').waitFor();
  assert.equal(await panel('code').textContent(), '13M');
  assert.equal(await page.evaluate(() => !!window.waypoint), false);
  console.log('Window ride from a public link → take the wheel');
  await page.evaluate(() => {
    location.hash = 'wheel';
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await city('learn-wheel').click({ timeout: 40000 });
  const drill = (stage) =>
    page.locator('.looking-wheel .ln-title[data-step="' + stage + '"]').waitFor({ timeout: 17000 });
  await drill(0);
  for (const [key, stage] of [
    ['a', 1],
    ['d', 3],
  ]) {
    await page.keyboard.down(key);
    try {
      await drill(stage);
    } finally {
      await page.keyboard.up(key);
    }
    await drill(stage + 1);
  }
  await city('forward').click();
  await city('desk').waitFor({ timeout: 8500 });
  assert.equal(await page.evaluate(() => !!window.waypoint), false);
  console.log('Public wheel drill → two quarter turns and centre → road');
  // An embedded reel must decode in the released game on a machine
  // with no connection, even if the rest of the drive stays muted.
  if (!pages) {
    const reels = await page.evaluate(async () => {
      const roles = ['june', 'leon', 'vera', 'inez', 'frank', 'kit', 'march', 'stops'];
      const ctx = new OfflineAudioContext(1, 1024, 24000);
      const lengths = [];
      for (const role of roles) {
        const chars = atob(document.getElementById('waypoint-mp3-' + role)?.textContent || '');
        const data = new Uint8Array(chars.length);
        for (let i = 0; i < chars.length; i++) data[i] = chars.charCodeAt(i);
        const file = await ctx.decodeAudioData(data.buffer);
        lengths.push(Math.round(file.duration));
      }
      return lengths;
    });
    assert(reels.slice(0, 6).every((x) => x > 50));
    assert(reels.slice(6).every((x) => x > 15));
    console.log('Passenger, relief driver and stop reels decode directly from the file', reels);
  }
  console.log('Manhattan · real UI · rain, pre-trip, 13P, boarding, camera, key reference, stop list, resume passed');
  assert.deepEqual(errors, []);
  console.log(
    mode,
    pages ? '· game origin only' : '· no HTTP requests',
    '· opening, neighbour, journal, replay shelf, mute, resume, export and import passed',
  );
} finally {
  await browser.close();
}
