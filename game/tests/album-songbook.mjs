import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { mount } from './album-soundstage.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const path = process.env.WAYPOINT_ALBUM_EVIDENCE;
const sizes = (process.env.WAYPOINT_SIZES ?? '1440x900 1366x768 940x650 812x375 636x318 390x844 320x555 320x350')
  .split(' ')
  .map((s) => s.split('x').map(Number));
if (path) await mkdir(path, { recursive: true });
await shift(
  async (page, url) => {
    await mount(page);
    await page.goto(url + '&layout=1#songs/119', { waitUntil: 'domcontentloaded' });
    const button = (k) => page.locator('[data-night="' + k + '"]');
    const active = () => page.evaluate(() => document.activeElement?.getAttribute('data-night'));
    const book = page.locator('.nr-book');
    const rows = book.locator('[data-night=verse]');
    const run = async (sec = 0.2) =>
      page.evaluate((t) => {
        waypoint.run(t);
        waypoint.draw();
      }, sec);
    await page.locator('dialog.night-shelf[open]').waitFor();
    await button('seat').click();
    await page.evaluate(async () => {
      const p = waypoint.city.night.conductor;
      await p.ready;
      waypoint.run(30);
      p.seek(32);
      p.pause();
      waypoint.run(0.3);
      waypoint.draw();
    });
    await button('scope').click();
    assert.equal(await button('book').count(), 1);
    await button('book').click();
    assert(await book.isVisible());
    assert(!(await button('levels').isVisible()));
    const count = await page.evaluate(() => waypoint.city.night.library.cap(119).cues.length);
    assert.equal(await rows.count(), count);
    const check = async () =>
      page.evaluate(() => {
        const p = waypoint.city.night.conductor;
        const here = document.querySelector('.nr-book [aria-current="time"]');
        return {
          correct: (here?.querySelector('.nb-words')?.textContent ?? null) === (p.frame?.cue?.text ?? null),
          seat: waypoint.city.night.saloon.seated,
          current: here?.dataset.line,
          paused: p.paused,
        };
      });
    assert((await check()).correct);
    const failures = [];
    for (const label of ['standard', 'large']) {
      if (label === 'large') await button('type').click();
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        await page.evaluate(
          () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))),
        );
        const issues = await page.evaluate(() => {
          waypoint.run(0.1);
          waypoint.draw();
          const bad = [];
          const selectors = [
            '.nr-book',
            '.nr-listen',
            '.nb-page',
            '.nr-book button:not([data-line])',
            '.nr-strip',
            '.nr-view',
            '.ms-utility',
            '.ms-utility button',
            '.nr-strip button',
            '.nr-view button',
          ];
          for (const el of document.querySelectorAll(selectors.join(','))) {
            const r = el.getBoundingClientRect();
            if (!r.width || !r.height || !el.checkVisibility()) continue;
            if (r.x < -0.5 || r.y < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5)
              bad.push((el.dataset.night || el.className) + ' offscreen');
            if (
              el.matches('button:enabled') &&
              getComputedStyle(el).pointerEvents !== 'none' &&
              !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
            )
              bad.push((el.dataset.night || el.className) + ' covered');
          }
          const panel = document.querySelector('.nb-page'),
            box = panel.getBoundingClientRect();
          if (box.height < 63 || panel.scrollWidth > panel.clientWidth + 1)
            bad.push('Text column ' + [box.width, box.height, panel.scrollWidth]);
          const line = document.querySelector('.nr-book [aria-current="time"]');
          if (!line) bad.push('missing current entry');
          else {
            const rect = line.getBoundingClientRect();
            if (rect.top >= box.bottom || rect.bottom <= box.top) bad.push('missing active line');
            if (
              Math.min(box.height, rect.height) - Math.min(rect.bottom, box.bottom) + Math.max(rect.top, box.top) >
              2
            )
              bad.push('line clipped');
          }
          return bad;
        });
        if (issues.length) failures.push([label, width, height, issues]);
        if (path && (sizes.length < 22 || [320, 390, 812, 1024, 1440].includes(width)))
          await page.screenshot({ path: resolve(path, label + '-' + width + 'x' + height + '.png') });
      }
    }
    if (path) await writeFile(resolve(path, 'issues.json'), JSON.stringify(failures));
    assert.deepEqual(failures.slice(0, 6), []);
    console.log(sizes.length * 2, 'reading layouts checked');
    await page.setViewportSize({ width: 1180, height: 756 });
    // The recording stays paused and a jump does not earn a stamp.
    await rows.nth(10).click();
    await run();
    const here = await check();
    assert(here.seat && here.correct && here.paused && here.current === '10', JSON.stringify(here));
    assert.equal(await page.evaluate(() => waypoint.city.night.library.log.finished(119)), false);
    await rows.nth(10).focus();
    await page.keyboard.press('ArrowDown');
    assert(await rows.nth(11).evaluate((el) => el === document.activeElement));
    await page.keyboard.press('Enter');
    await run();
    assert.equal((await check()).current, '11');
    await page.keyboard.press('End');
    assert(await rows.last().evaluate((el) => el === document.activeElement));
    await page.keyboard.press('Home');
    assert(await rows.first().evaluate((el) => el === document.activeElement));
    await page.keyboard.press('Escape');
    assert.equal(await active(), 'book');
    await page.keyboard.press('Enter');
    assert(await book.isVisible());
    await page.locator('.nb-page').hover();
    await page.mouse.wheel(0, 200);
    await page.waitForFunction(
      () => document.querySelector('[data-night=sync]').getAttribute('aria-pressed') === 'false',
    );
    await rows.last().focus();
    await button('sync').click();
    assert(
      await rows.nth(11).evaluate((el) => {
        const x = el.getBoundingClientRect(),
          b = el.closest('.nb-page').getBoundingClientRect();
        return x.top >= b.top - 0.5 && x.bottom <= b.bottom + 0.5;
      }),
      'Find line should return to the playing line after browsing with keys',
    );
    assert.equal(await button('sync').getAttribute('aria-pressed'), 'true');
    await button('sing').click();
    await run(4.6);
    assert(!(await check()).paused && (await check()).correct);
    await button('sing').click();
    await run();
    await button('bookDone').click();
    await button('earlier').click();
    await run();
    await button('book').click();
    await rows.nth(4).click();
    await run();
    assert.equal((await check()).current, '4');
    await button('wheel').click();
    await run(3);
    assert(!(await book.isVisible()));
    await button('scope').click();
    assert(!(await button('book').isVisible()));
    await button('scope').click();
    await button('switch').click();
    await run(9);
    await button('scope').click();
    await button('book').click();
    assert(await book.isVisible());
    await page.evaluate(() => {
      const p = waypoint.city.night.conductor;
      p.seek(p.frame.duration - 0.36);
      p.play();
      waypoint.run(0.8);
    });
    assert(
      !(await book.isVisible()) && !(await page.locator('.nr-listen').isVisible()),
      'Return to a clear window after the final notes',
    );
    console.log('Clock, scrolling, keyboard, offset, pause, stamp, last note and driver handoff passed');
  },
  {},
  true,
);
