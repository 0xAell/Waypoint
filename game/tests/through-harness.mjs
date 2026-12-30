import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { quietPage } from './quiet.mjs';

// Never route the game graph or browser speech to the system output, even
// when exercising the real audio controls. Rendering uses the normal game.
export async function shift(check, options = {}, fixedBuild = false, depot = true) {
  const server = fixedBuild ? null : await createServer({
    server: { host: '127.0.0.1', port: 0, open: false, watch: null, hmr: false },
    logLevel: 'error',
  });
  let browser;
  try {
    await server?.listen();
    browser = await chromium.launch({
      headless: true,
      args: ['--mute-audio', '--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
    });
    const page = await browser.newPage({ viewport: { width: 1392, height: 815 }, ...options });
    await page.addInitScript(quietPage);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.stack));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    const site = server ? server.resolvedUrls.local[0] : await (await import('./album-negative.mjs')).negative(page);
    // Historical driving/story suites start at the full depot. The public
    // one-click suite enters the same service through Play instead.
    const url = site + (depot ? '?manual&depot' : '?manual');
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page
      .waitForFunction(() => window.waypoint)
      .catch((err) => {
        throw new Error(errors.join('\n') || err.message);
      });
    await check(page, url);
    assert.deepEqual(errors, [], 'Uncaught errors during the shift');
  } finally {
    await browser?.close();
    await server?.close();
  }
}
