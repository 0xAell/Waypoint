import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const act = (s) =>
    p
      .locator('[data-city="' + s + '"]:visible')
      .first()
      .click({ timeout: 2200 });
  const key = (s) => p.keyboard.press(s);
  await p.evaluate(() => {
    const { city: c, run, draw } = waypoint;
    c.start(0, 0, 7, undefined, false, 'local');
    const d = c.duty,
      w = d.foot.walk;
    Object.assign(window, { d, c, w, run, draw });
    run(0.12);
    draw();
  });
  await key('z');
  assert.equal(await p.evaluate(() => c.page), 'guide');
  const search = p.locator('.og-find input');
  await search.click();
  await p.keyboard.type('Guggenheim');
  assert.equal(await search.inputValue(), 'Guggenheim');
  assert.equal(await p.evaluate(() => c.page), 'guide', 'Keys typed into search leaked into simulation');
  const still = await p.evaluate(() => {
    const t = d.roadTime;
    run(5);
    return d.roadTime === t && !d.bus.v;
  });
  assert.ok(still);
  assert.equal(await p.locator('.og-list button').count(), 1);
  assert.ok((await p.locator('.og-title').innerText()).includes('Guggenheim'));
  await key('Enter');
  await act('pin');
  assert.equal(await p.evaluate(() => d.book.pin.id), 283);
  assert.equal(await p.evaluate(() => c.page), 'driving');
  await p.evaluate(() => {
    c.act('exit');
    run(58, () => w.active);
    run(0.15);
    draw();
  });
  assert.ok(await p.evaluate(() => w.active && d.book.hint().includes('Guggenheim')));
  await act('timetable');
  assert.equal(await p.evaluate(() => c.page), 'guide');
  await act('filter-landmarks');
  await act('place-421');
  assert.ok((await p.locator('.og-title').innerText()).includes('The Met'));
  await act('closer');
  await act('farther');
  await act('show-me');
  await act('fit-walk');
  await act('pin');
  assert.equal(await p.evaluate(() => d.book.pin.id), 421);
  await key('z');
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [640, 339],
    [812, 375],
    [1024, 695],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width, height });
    await p.evaluate(() => new Promise((y) => requestAnimationFrame(() => requestAnimationFrame(y))));
    const valid = await p.evaluate(() => {
      const rect = (e) => document.querySelector(e).getBoundingClientRect();
      const canvas = rect('.og-streets');
      const surface = document.querySelector('.og-streets');
      const w = surface.width,
        h = surface.height;
      const d = surface.getContext('2d').getImageData(0, 0, w, h).data;
      const colors = new Set();
      for (let i = 0; i < d.length; i += 337 * 4) colors.add(d[i] + 256 * d[i + 1]);
      const panel = document.querySelector('.ms-panel');
      const buttons = ['[data-city=pin]', '[data-city=closer]', '.og-sheet [data-city=resume]', '.og-list button'];
      return [
        panel.scrollWidth - panel.clientWidth,
        Math.floor(canvas.width),
        Math.floor(canvas.height),
        colors.size,
        buttons.every(
          (e) => rect(e).bottom <= innerHeight + 1 && rect(e).right <= innerWidth + 0.5 && rect(e).height > 18,
        ),
      ];
    });
    assert.ok(
      valid[0] < 3 && valid[1] >= 185 && valid[2] >= 112 && valid[3] > 25 && valid[4],
      '' + [width, height, valid],
    );
  }
  await act('clear-pin');
  assert.ok(!(await p.evaluate(() => d.book.pin)));
  await key('Escape');
  assert.equal(await p.evaluate(() => c.page), 'driving');
  console.log(
    'Search isolated, pin followed on street, working keyboard, touch dimensions and travel map at six sizes',
  );
});
