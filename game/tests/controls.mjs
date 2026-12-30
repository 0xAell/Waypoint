import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { quietPage } from './quiet.mjs';
import { gamepad, livePad } from './gamepad.mjs';
import { keyboard } from './mapping.mjs';
import { encore } from './encore.mjs';
import { post } from './post.mjs';
import { outing } from './outing.mjs';
import { dials } from './dials.mjs';
import { passengers } from './passengers.mjs';
import { handbook } from './handbook.mjs';
import { preferences } from './preferences.mjs';
import { duties } from './duties.mjs';
import { copies, noStorage, restart } from './office.mjs';

const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, strictPort: true, open: false, hmr: false, watch: null },
});
let browser;
const errors = [];
async function visit(scope, work, setup) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 760 }, hasTouch: true });
  try {
    await context.addInitScript(quietPage);
    await context.addInitScript(() => {
      try {
        if (localStorage.getItem('waypoint-profile-v1') === null)
          localStorage.setItem(
            'waypoint-profile-v1',
            JSON.stringify({ settings: { muted: true, announce: false, radio: false, touch: false } }),
          );
      } catch {}
    });
    if (setup) await context.addInitScript(setup);
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(scope + ' · ' + error.stack?.slice(0, 450)));
    page.on('response', (res) => {
      if (res.status() >= 400) errors.push(scope + ' · ' + res.status() + ' ' + res.url().slice(0, 120));
    });
    page.setDefaultTimeout(70000);
    const enter = async () => {
      await page.goto(server.resolvedUrls.local[0] + '?manual&depot', { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => !!window.waypoint || !!document.querySelector('#problem:not([hidden])'));
      await page.evaluate(() => {
        if (!window.waypoint) throw Error(document.querySelector('#problem')?.textContent || 'No game');
        window.j = waypoint.journey;
        window.g = waypoint.game;
        window.r = waypoint.run;
        window.act = (code) => j.act(code);
        window.landing = (n = 0) => {
          if (g.tour) {
            g.tour.remove();
            g.tour = undefined;
          }
          if (j.active) act('title');
          j.pass.reset();
          j.enter();
          act('skip');
          for (let i = 0; i < n; i++) {
            for (let k = i * 3; k < i * 3 + 3; k++) j.pass.complete(k);
            j.pass.arrive(3);
          }
          window.r(0.05);
        };
      });
    };
    await enter();
    await work(page, enter);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

try {
  await server.listen();
  browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--enable-gpu', '--use-angle=metal'] });
  const scenario = (flag) => process.argv.length <= 2 || process.argv.includes('--' + flag);
  if (scenario('pad')) await visit('Controller', gamepad);
  if (scenario('livepad')) await visit('Frame polling', livePad);
  if (scenario('encore')) await visit('Final service', encore);
  if (scenario('post')) await visit('The post office', post);
  if (scenario('walk')) await visit('Out and about', outing);
  if (scenario('dials')) await visit('Driving instruments', dials);
  if (scenario('passengers')) await visit('Night service', passengers);
  if (scenario('guide')) await visit('Driver guide', handbook);
  if (scenario('options')) await visit('Personal preferences', preferences);
  if (scenario('keyboard')) await visit('Key settings', keyboard);
  if (scenario('duties')) await visit('Duty book', duties);
  if (scenario('restart')) await visit('Restart', restart);
  if (scenario('saves')) await visit('Saved games', copies);
  if (scenario('guest'))
    await visit('No storage', noStorage, () => {
      for (const key of ['indexedDB', 'localStorage']) {
        Object.defineProperty(window, key, {
          configurable: true,
          get() {
            throw new DOMException('Disabled', 'SecurityError');
          },
        });
      }
    });
} finally {
  await browser?.close();
  await server.close();
}
