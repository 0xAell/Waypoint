import { checkPrint } from './prints.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { lendingLibrary } from './library.mjs';
import { lostProperty } from './porter.mjs';
import { lateShift } from './backrooms.mjs';
import { ledger } from './ledger.mjs';
import { tickets } from './tickets.mjs';
import { wildlife } from './wildlife.mjs';
import { hatbox } from './hatbox.mjs';
import { gazette } from './gazette.mjs';
import { halfFare } from './half-fare.mjs';
import { photography } from './photography.mjs';
import { listening } from './listening.mjs';
import { quietPage } from './quiet.mjs';

const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, strictPort: true, open: false, hmr: false, watch: null },
});
let browser;

async function prepare(page, url) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.waypoint);
  await page.evaluate(() => {
    window.j = waypoint.journey;
    window.r = waypoint.run;
    window.act = (code) => j.act(code);
    window.until = (phase) => {
      r(40, () => j.phase === phase);
      if (phase !== j.phase) throw Error('Could not reach ' + phase + ' from ' + j.phase);
    };
    if (waypoint.game.tour) {
      waypoint.game.tour.remove();
      waypoint.game.tour = undefined;
    }
    j.enter();
    if (j.phase === 'intro') act('skip');
    r(0.2);
  });
}

async function motion(page) {
  const joints = await page.evaluate(async () => {
    const { pressMotion, delivery, handledAt, strikeAt } = await import('/src/inside/letterpress.ts');
    let closest = 5,
      maxStretch = 0,
      early = 0,
      clips = 0;
    for (let i = 0; i <= 720; i++) {
      const { x, y, pin, feed } = pressMotion((Math.PI * i) / 360);
      maxStretch = Math.max(maxStretch, Math.abs(0.377 - Math.hypot(x, y - pin)));
      closest = Math.min(closest, pin - 0.0995 - 1.0626);
      if (feed > 0 && pin < 1.202) early++;
    }
    for (let i = 0; i < handledAt * 120; i++) {
      const { angle, slide, tilt } = delivery(i / 120);
      const { pin, feed } = pressMotion(angle);
      // Check both side rails and the central connecting rod, including
      // during the part of the stroke where the sheet is on its way up.
      for (let b = 0; b <= 48; b++) {
        const v = (0.371 * b) / 48;
        const y = 1.06 + v * Math.cos(tilt) + 0.0026;
        const z = 0.073 + 0.184 + feed + slide + v * Math.sin(tilt);
        if (z < 0.269 && y >= pin - 0.0995) clips++;
        if (z < 0.462 && y > pin - 0.044 && z > 0.382) clips++;
      }
    }
    return { maxStretch, closest, early, clips, contact: Math.abs(delivery(strikeAt).angle) };
  });
  assert.ok(
    joints.maxStretch < 1e-8 && joints.closest > 0 && joints.closest < 0.001 && joints.contact < 1e-9,
    JSON.stringify(joints),
  );
  assert.equal(joints.early + joints.clips, 0, JSON.stringify(joints));
  console.log(
    'Delivery linkage · 721 angles · 120 Hz sheet sweep · minimum clearance ' +
      (joints.closest * 1000).toFixed(1) +
      ' mm',
  );
}

export const layouts = [
  [1440, 900],
  [1280, 720],
  [1024, 768],
  [768, 1024],
  [720, 530],
  [600, 540],
  [390, 844],
  [360, 640],
  [320, 568],
  [844, 390],
  [620, 320],
  [568, 320],
  [480, 300],
];
export async function checkButtons(page, selector, sizes = layouts) {
  const old = page.viewportSize();
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const missed = await page.evaluate(async (root) => {
      await document.fonts.ready;
      await new Promise(requestAnimationFrame);
      const pane = document.querySelector(root);
      if (!pane) throw Error('Missing ' + root);
      const nodes = [...pane.querySelectorAll('button:not(:disabled)')].filter((e) => e.offsetWidth > 0);
      if (!nodes.length) throw Error('No actions ' + root);
      const a = [];
      for (const el of nodes) {
        const box = el.getBoundingClientRect();
        const hit = document
          .elementFromPoint(box.left + 0.5 * box.width, box.top + 0.5 * box.height)
          ?.closest('button');
        if (
          hit !== el ||
          box.left < -0.5 ||
          box.right > innerWidth + 0.5 ||
          box.top < -0.5 ||
          box.bottom > innerHeight + 0.5
        )
          a.push([
            el.dataset.do ?? el.dataset.position,
            hit?.dataset.do,
            Math.round(box.left),
            Math.round(box.top),
            Math.round(box.width),
            Math.round(box.height),
          ]);
      }
      return a;
    }, selector);
    assert.deepEqual(missed, [], selector + ' at ' + width + '×' + height + ' hid an action ' + JSON.stringify(missed));
  }
  await page.setViewportSize(old);
}

async function printer(page, url) {
  const first = await page.evaluate(() => {
    act('book');
    act('printer');
    until('talk');
    const heard = [];
    for (let k = 0; k < 4; k++) {
      heard.push(j.cue);
      act('next');
    }
    r(0.21);
    return [
      heard,
      j.pass.press.visited,
      j.pass.notes.size,
      !!document.querySelector('.print-counter [data-do=book-tickets]'),
      j.world.residents.at(-1).body.lips.active,
    ];
  });
  assert.deepEqual(first, [['hello', 'shop', 'drawing', 'ask'], true, 0, true, false]);
  await page.locator('.print-counter [data-do="book-tickets"]').click();
  await page.locator('.press-invite button').click();
  await page.evaluate(() => {
    until('talk');
    act('walk');
    for (let i = 0; i < 9; i++) j.pass.notes.add(i);
    j.pass.save();
    act('printer');
    until('talk');
    act('next');
    act('next');
  });
  const tile = (i) => page.locator('.chase [data-position="' + i + '"]');
  await page.waitForSelector('.chase button:enabled');
  await checkButtons(page, '.typeset');
  const order = () => page.evaluate(() => j.pass.press.order);
  const start = await order();
  assert.equal(new Set(start).size, 9);
  await tile(0).dragTo(tile(1), { steps: 9 });
  const firstMove = await order();
  assert.deepEqual(firstMove.slice(0, 2), [start[1], start[0]]);
  await page.locator('[data-do="proof-undo"]').click();
  assert.deepEqual(await order(), start);
  await tile(2).tap();
  await tile(3).tap();
  assert.deepEqual((await order()).slice(2, 4), [start[3], start[2]]);
  await page.keyboard.press('z');
  assert.deepEqual(await order(), start);
  await page.keyboard.press('1');
  await page.keyboard.press('2');
  assert.deepEqual(await order(), firstMove);
  // An interrupted attempt survives a real page load. A bad permutation
  // offered by an external save always goes back to nine distinct faces.
  await prepare(page, url);
  assert.deepEqual(await order(), firstMove);
  const corrupted = await page.evaluate(async () => {
    const { PrintRecord } = await import('/src/story/pieces.ts');
    return new PrintRecord({ visited: true, turned: true, order: Array(9).fill(0) }, true).order;
  });
  assert.deepEqual(corrupted, start);
  await page.evaluate(() => {
    act('printer');
    until('typeset');
  });
  await page.waitForSelector('.chase button:enabled');
  for (let i = 0; i < 8; i++) {
    if (await page.evaluate(() => j.pass.press.ready)) break;
    await page.keyboard.press('h');
    const pair = await page.locator('.chase .match').evaluateAll((nodes) => nodes.map((e) => e.dataset.position));
    assert.equal(pair.length, 2);
    const count = await page.evaluate(() => j.pass.press.placed);
    for (const k of pair) await tile(k).click();
    assert.ok((await page.evaluate(() => j.pass.press.placed)) > count);
  }
  await checkButtons(page, '.typeset');
  await page.locator('[data-do="print-now"]').click();
  const moments = await page.evaluate(() => {
    const shot = [j.phase];
    r(0.9);
    shot.push(j.world.view);
    waypoint.draw();
    r(1.67);
    waypoint.draw();
    const rd = j.world.letterpress.root;
    shot.push(!!rd.getObjectByProperty('visible', true), j.pass.press.printed);
    until('talk');
    for (let k = 0; k < 3; k++) {
      shot.push(j.cue);
      act('next');
    }
    return [...shot, j.phase, j.pass.served.size];
  });
  assert.deepEqual(moments, ['pull', 'printing', true, true, 'dad', 'portrait', 'rider', 'impression', 0]);
  await checkButtons(page, '.mounted');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-do="save-proof"]').click()]);
  assert.equal(download.suggestedFilename(), 'Waypoint - The school run.jpg');
  assert.equal(await download.failure(), null);
  await checkPrint(download);
  await download.delete();
  // A replay should never take the print off the wall.
  await page.locator('[data-do="again-proof"]').click();
  await page.keyboard.press('1');
  await page.keyboard.press('3');
  await page.keyboard.press('Escape');
  assert.deepEqual(await order(), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(await page.evaluate(() => j.phase), 'walk');
  // Reprinting from the journal has no active speaker. Finishing the
  // replay must not aim a conversation at an undefined character.
  const reprint = await page.evaluate(() => {
    j.world.focus = -1;
    act('book');
    act('impression');
    act('again-proof');
    const proof = j.proof;
    for (let i = 0; !proof.state.ready && i < 8; i++) {
      const [a, b] = proof.state.suggest(-1);
      proof.key('Digit' + (1 + a));
      proof.key('Digit' + (1 + b));
    }
    act('print-now');
    until('impression');
    r(0.2);
    waypoint.draw();
    return [j.pass.press.printed, j.world.view, j.phase];
  });
  assert.deepEqual(reprint, [true, 'walk', 'impression']);
  console.log(
    'Nina · 9 tickets · mouse, touch and keyboard · resume, hint, undo, pull, save and replay · ' +
      layouts.length +
      ' sizes',
  );
}

try {
  await server.listen();
  browser = await chromium.launch({
    headless: true,
    args: [
      '--mute-audio',
      ...(process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader']),
    ],
  });
  const page = await browser.newPage({ viewport: { width: 1240, height: 770 }, hasTouch: true });
  const errors = [];
  page.setDefaultTimeout(90000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.addInitScript(quietPage);
  await page.addInitScript(() =>
    localStorage.setItem(
      'waypoint-profile-v1',
      JSON.stringify({ settings: { muted: true, radio: false, announce: false } }),
    ),
  );
  const url = server.resolvedUrls.local[0] + '?manual';
  await prepare(page, url);
  const paperOnly = process.argv.includes('--paper');
  const tinOnly = process.argv.includes('--tin');
  const hats = process.argv.includes('--hat');
  const lens = process.argv.includes('--lens');
  const fares = process.argv.includes('--tickets');
  const porter = process.argv.includes('--porter');
  const windows = process.argv.includes('--windows');
  const reading = process.argv.includes('--library');
  const voices = process.argv.includes('--voices');
  const full =
    !voices &&
    !windows &&
    !reading &&
    !porter &&
    !fares &&
    !lens &&
    !hats &&
    !tinOnly &&
    !paperOnly &&
    !process.argv.includes('--photos') &&
    !process.argv.includes('--ledger');
  if (full) {
    await motion(page);
    await printer(page, url);
  }
  if (full || tinOnly) await halfFare(page, prepare, url, layouts);
  if (full || windows) await lateShift(page, checkButtons, prepare, url, layouts);
  if (full || reading) await lendingLibrary(page, checkButtons, prepare, url, layouts);
  if (full || porter) await lostProperty(page, checkButtons, prepare, url, layouts);
  if (full || fares) await tickets(page, checkButtons, prepare, url, layouts);
  if (full || lens) await wildlife(page, checkButtons, prepare, url, layouts);
  if (full || hats) await hatbox(page, checkButtons, prepare, url, layouts);
  if (full || paperOnly) await gazette(page, checkButtons, prepare, url, layouts);
  if (full || process.argv.includes('--photos')) await photography(page, checkButtons, prepare, url, layouts);
  if (full || process.argv.includes('--ledger')) await ledger(page, prepare, url, layouts);
  if (full || voices) await listening(page, prepare, url, layouts);
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
