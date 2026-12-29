import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { shift } from './through-harness.mjs';
const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (out) await mkdir(out, { recursive: true });
await shift(
  async (page) => {
    const press = (key) =>
      page
        .locator('[data-city="' + key + '"]:visible')
        .first()
        .click({ timeout: 9000 });
    const shot = async (name) =>
      out ? page.screenshot({ path: out + '/' + name + '.jpg', quality: 89, type: 'jpeg' }) : null;
    await page.evaluate(() => waypoint.city.choose());
    await press('tickets');
    const toggle = page.locator('[data-city=requests]');
    const desktop = page.viewportSize();
    for (const [width, height] of [
      [desktop.width, desktop.height],
      [390, 844],
      [320, 568],
      [800, 375],
    ]) {
      await page.setViewportSize({ width, height });
      await toggle.scrollIntoViewIfNeeded();
      const dims = await toggle.evaluate((q) => {
        const r = q.getBoundingClientRect(),
          box = q.closest('.ms-tickets');
        return [r.left, r.right, r.top, r.bottom, q.clientWidth - q.scrollWidth, box.clientWidth - box.scrollWidth];
      });
      console.log(width, height, dims);
      assert.ok(
        dims[0] >= 0 &&
          dims[1] <= width &&
          dims[2] >= -1 &&
          dims[3] <= height + 1 &&
          dims[4] >= -2 &&
          dims[5] >= -2,
      );
      await shot('tickets-' + width);
    }
    await page.setViewportSize(desktop);
    await press('requests');
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
    const disabled = await page.evaluate(() => {
      const c = waypoint.city;
      const saved = JSON.parse(localStorage.getItem('waypoint-driver-v1'));
      c.start(0, 1, 37, undefined, false, 'chance', false);
      const result = [saved.requests, c.requests, !!c.night.request];
      c.choose();
      return result;
    });
    assert.deepEqual(disabled, [false, false, false]);
    await press('tickets');
    await press('requests');
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
    const reserved = await page.evaluate(() => {
      const c = waypoint.city;
      const eligible = (...args) => {
        c.start(...args);
        return !!c.night.request;
      };
      const a = [
        eligible(0, 1, 37, undefined, false, 'local', false),
        eligible(0, 1, 37, undefined, true, 'chance', false),
        eligible(0, 1, 37, undefined, false, 'chance', true),
        eligible(0, 1, 37, undefined, false, 'chance', false),
      ];
      const d = c.duty;
      c.act('bags');
      waypoint.run(0.7);
      if (!d.relief.operating) throw Error('Silas did not take over');
      window.trip = [d, d.coach, d.voyage, d.line, c.view, d.relief.position];
      return [...a, c.night.request?.call];
    });
    assert.deepEqual(reserved, [false, false, false, true, 1]);
    const take = await page.evaluate(() => {
      const c = waypoint.city,
        d = c.duty;
      for (let i = 0; i < 260 && !c.night.active && c.live; i++) waypoint.run(0.75);
      const [duty, riders, voyage, line, view, position] = window.trip;
      waypoint.draw();
      return [
        c.live,
        duty === d,
        riders === d.coach,
        voyage === d.voyage,
        line === d.line,
        view === c.view,
        position === d.relief.position,
        d.relief.operating,
        d.status,
        d.index,
        d.calls.at(-1)?.meter?.board,
        c.night.active,
        !!c.night.request,
        d.time,
        d.s,
      ];
    });
    console.log('At the kerb', take);
    assert.deepEqual(take.slice(0, 10), [true, true, true, true, true, true, true, true, 'loading', 1]);
    assert.ok(take[10] >= 1 && take[11] && !take[12]);
    await shot('arrival');
    const start = Date.now();
    while (Date.now() - start < 32000) {
      if (
        await page.evaluate(() => {
          waypoint.run(0.2);
          return waypoint.city.night.frame?.number === 101;
        })
      )
        break;
      await page.waitForTimeout(80);
    }
    const result = await page.evaluate(() => {
      const c = waypoint.city;
      waypoint.draw();
      return [
        c.night.frame?.number,
        c.night.conductor.queue.mode,
        c.duty.relief.operating,
        c.duty.circulate,
        c.view === window.trip[4],
      ];
    });
    console.log('On the radio', result);
    assert.deepEqual(result, [101, 'once', true, false, true]);
    await shot('playing');
  },
  {},
  process.env.WAYPOINT_DIST === '1',
);
