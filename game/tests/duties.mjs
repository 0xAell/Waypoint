import assert from 'node:assert/strict';
import { layouts } from './mapping.mjs';

export async function duties(page) {
  const door = page.locator('.open-duties');
  assert.equal(await door.count(), 0, 'Let the first shift introduce itself');
  await page.evaluate(() => {
    const p = g.profile;
    for (let i = 1; i <= 15; i++) p.finish(i, 115 + i, 2 + (i % 4), ['count', 'horseman', 'hermit'], i % 11);
    g.selected = p.unlocked;
    g.showTitle();
  });
  assert.equal(await door.count(), 1, 'Missing the return driver’s duty book');
  const dims = page.viewportSize();
  await door.click();
  const cover = page.locator('.duty-book[open]');
  const rows = cover.locator('[data-run]');
  const at = (k) => cover.locator('[data-duty="' + k + '"]');
  assert.equal(await rows.count(), 10);
  assert.equal(await at('next').isDisabled(), true);
  await at('previous').click();
  await at('history').click();
  assert.equal(await cover.locator('[data-best]').count(), 12);
  assert.match(await cover.locator('[data-best="8"]').innerText(), /\$123/);
  await cover.locator('[data-best="8"]').click();
  assert.equal(await at('start').innerText(), 'Drive night 8');
  assert.equal(await page.evaluate(() => g.selected), 16);
  await page.keyboard.press('Escape');
  await cover.waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => document.activeElement.className), 'open-duties');
  await door.click();
  const input = page.locator('.duty-jump input');
  const valid = await page.evaluate(() => [g.profile.unlocked, g.selected, JSON.stringify(g.profile.snapshot())]);
  await at('history').click();
  for (const value of ['17', '1.5', '-1', '0', 'a', '']) {
    await input.fill(value);
    assert.equal(await at('go').isDisabled(), true, 'Night ' + value);
  }
  await input.fill('1');
  await input.press('Enter');
  assert.equal(await at('previous').isDisabled(), true);
  assert.equal(await at('start').innerText(), 'Drive night 1');
  await rows.nth(4).click();
  assert.match(await cover.locator('.duty-advice').innerText(), /Castle Hill/);
  const download = page.waitForEvent('download');
  await at('print').click();
  const slip = await download;
  assert.equal(slip.suggestedFilename(), 'Waypoint - Night 1.jpg');
  const jpeg = await slip.path();
  const { readFile } = await import('node:fs/promises');
  const file = await readFile(jpeg);
  assert.deepEqual([file.readUInt16BE(14), file.readUInt16BE(16)], [300, 300]);
  const size = await page.evaluate(async (b) => {
    const image = new Image();
    image.src = 'data:image/jpeg;base64,' + b;
    await image.decode();
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.drawImage(image, 0, 0);
    const inks = [];
    for (let i = 0; i < 10; i++) {
      ctx.drawImage(image, 106, 326 + i * 108, 52, 52, 0, 0, 52, 52);
      const pixels = ctx.getImageData(0, 0, 52, 52).data,
        colors = new Set();
      for (let j = 0; j < pixels.length; j += 4)
        colors.add((pixels[j] >> 4) * 256 + (pixels[j + 1] >> 4) * 16 + (pixels[j + 2] >> 4));
      inks.push(colors.size);
    }
    return [image.width, image.height, inks];
  }, file.toString('base64'));
  assert.deepEqual(size.slice(0, 2), [2400, 1800]);
  assert.ok(Math.min(...size[2]) > 38, 'Missing passenger portraits ' + size[2]);
  const mismatch = await page.evaluate(async () => {
    const { bookings } = await import('/src/passengers/roster.ts');
    const { STOPS } = await import('/src/world/route.ts');
    const sign = document.querySelector('.duty-book');
    for (let n = 1; n <= 16; n++) {
      const schedule = bookings(n);
      for (const [index, item] of schedule.entries()) {
        const b = sign.querySelectorAll('[data-run]')[index];
        b.click();
        const s = sign.querySelector('.duty-advice').textContent;
        if (
          b.dataset.run !== item.def.id ||
          !s.includes(STOPS[item.leg].name) ||
          !s.includes(STOPS[item.to % 11].name) ||
          !s.includes(item.def.ruleTitle)
        )
          return [n, index, s];
        const run = b.querySelectorAll('.run-on');
        if (run.length !== item.to - item.leg || Number(run[0].dataset.from) !== item.leg)
          return [n, index, run.length];
        const overlaps = schedule.filter((t) => t.leg < item.leg && t.to > item.leg);
        const aboard = [...sign.querySelectorAll('[data-aboard]')].map((b) => b.dataset.run);
        if (aboard.join() != overlaps.map((r) => r.def.id).join())
          return [n, index, aboard, overlaps.map((r) => r.def.id)];
      }
      sign.querySelector('[data-duty="next"]').click();
    }
    return [];
  });
  assert.deepEqual(mismatch, []);
  await rows.nth(8).click();
  let total = 0;
  for (const view of ['roster', 'history']) {
    if (view === 'history') await at('history').click();
    for (const [width, height] of [...layouts, [320, 480], [1078, 500], [834, 460], [603, 380], [400, 680]]) {
      await page.setViewportSize({ width, height });
      const { issues, count } = await cover.evaluate(async (d) => {
        await document.fonts.ready;
        await new Promise(requestAnimationFrame);
        const issues = [];
        const buttons = [...d.querySelectorAll('button:not(:disabled),input')].filter((el) => el.offsetWidth);
        for (const el of buttons) {
          el.scrollIntoView({ block: 'nearest', behavior: 'instant' });
          const r = el.getBoundingClientRect();
          const name = el.dataset.run || el.dataset.duty || el.dataset.best || el.tagName;
          if (r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5)
            issues.push(name + ' off screen');
          if (el.scrollWidth > el.clientWidth + 1) issues.push(name + ' clipped');
          if (document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('button,input') !== el)
            issues.push(name + ' blocked');
        }
        for (const selector of ['.duty-advice', '.duty-jump', '.duty-graph']) {
          const b = d.querySelector(selector);
          if (b && b.clientWidth && b.scrollWidth > b.clientWidth + 1) issues.push(selector + ' cut short');
        }
        return { issues, count: buttons.length };
      });
      assert.deepEqual(issues, [], view + ' ' + width + 'x' + height + ' ' + issues.join());
      total += count;
    }
  }
  assert.deepEqual(
    await page.evaluate(() => [g.profile.unlocked, g.selected, JSON.stringify(g.profile.snapshot())]),
    valid,
  );
  await page.setViewportSize(dims);
  await cover.locator('[data-best="13"]').click();
  await at('start').click();
  assert.deepEqual(
    await page.evaluate(() => [
      g.mode,
      g.night,
      g.selected,
      g.profile.unlocked,
      document.querySelectorAll('.duty-book[open]').length,
    ]),
    ['drive', 13, 13, 16, 0],
  );
  const max = await page.evaluate(() => {
    g.profile.unlocked = 99999;
    g.selected = g.profile.unlocked;
    g.showTitle();
    document.querySelector('.open-duties').click();
    return document.querySelector('.duty-book [data-duty="start"]').textContent;
  });
  assert.equal(max, 'Drive night 99999');
  await page.keyboard.press('Escape');
  console.log('Duty book · 160 bookings, exact overlap chart, print, replay, jump guards and ' + total + ' controls');
}
