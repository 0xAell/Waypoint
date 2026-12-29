import assert from 'node:assert/strict';

export const layouts = [
  [1450, 900],
  [1050, 680],
  [768, 1024],
  [680, 550],
  [599, 510],
  [390, 844],
  [360, 640],
  [320, 568],
  [844, 390],
  [656, 310],
  [568, 320],
  [480, 300],
];
async function card(page) {
  const initial = page.viewportSize();
  let n = 0;
  for (const tab of ['keyboard', 'gamepad', 'feel']) {
    await page.locator('[data-panel="' + tab + '"]').click();
    for (const [width, height] of layouts) {
      await page.setViewportSize({ width, height });
      const { errors, count } = await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(requestAnimationFrame);
        const d = document.querySelector('.bindings-card'),
          page = d.querySelector('.bindings-sheet');
        const list = [...d.querySelectorAll('button:not(:disabled)')];
        const errors = [];
        for (const el of list) {
          el.scrollIntoView({ block: 'nearest' });
          const b = el.getBoundingClientRect();
          const hit = document.elementFromPoint(b.x + b.width * 0.5, b.y + b.height * 0.5)?.closest('button');
          if (
            hit !== el ||
            b.left < -0.1 ||
            b.right > innerWidth + 0.1 ||
            b.top < -0.1 ||
            b.bottom > innerHeight + 0.1 ||
            el.scrollWidth > el.clientWidth + 1
          ) {
            errors.push([el.textContent.slice(0, 30), hit?.textContent?.slice(0, 16), b.x, b.y, b.width, b.height]);
          }
        }
        if (d.scrollHeight > d.clientHeight + 1 || page.scrollWidth > page.clientWidth + 1)
          errors.push(['Overflow', d.scrollHeight, d.clientHeight, page.scrollWidth, page.clientWidth]);
        return { errors, count: list.length };
      });
      assert.deepEqual(errors, [], tab + ' at ' + width + '×' + height + ' ' + JSON.stringify(errors.slice(0, 5)));
      n += count;
    }
  }
  await page.setViewportSize(initial);
  console.log('Field guide · ' + n + ' reachable actions on ' + layouts.length + ' screens');
}

export async function keyboard(page, reload) {
  const button = (s) => page.locator(s).first();
  const click = async (s) => button(s).click({ timeout: 6500 });
  const press = (key) => page.keyboard.press(key);
  const bind = async (key, name) => {
    await click('[data-bind="' + key + '"]');
    await press(name);
  };
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('waypoint-controls-v1')));
  await click('.hero-tools .controls-card');
  await card(page);
  await click('[data-tune="invert"]');
  await click('[data-tune="sensitivity"][data-step="1"]');
  await click('[data-tune="deadzone"][data-step="-1"]');
  await click('[data-panel="keyboard"]');
  await bind('W', 'z');
  await bind('D', 'x');
  await bind('Space', 'q');
  await bind('J', 'f');
  await bind('P', 'n');
  await bind('E', 'r');
  const keys = await state();
  assert.deepEqual([keys.invert, keys.sensitivity, keys.deadzone], [true, 110, 16]);
  assert.deepEqual(
    [keys.keys.KeyW, keys.keys.KeyZ, keys.keys.KeyX, keys.keys.KeyQ, keys.keys.KeyF, keys.keys.KeyR],
    ['KeyZ', 'KeyW', 'KeyD', 'Space', 'KeyJ', 'KeyE'],
  );
  assert.equal(await button('[data-bind="W"] kbd').textContent(), 'Z');
  await bind('A', 'ArrowUp');
  assert.match(await button('.bindings-status').textContent(), /letter/);
  await press('Escape');
  assert.equal(await page.locator('.bindings-card[open]').count(), 1);
  await click('[data-defaults]');
  await click('[data-keep]');
  await press('Escape');
  await page.waitForSelector('.bindings-card', { state: 'detached' });
  assert.deepEqual(await state(), keys);

  await reload();
  await page.evaluate(() => landing(0));
  assert.equal(await button('.learn [data-hint="WASD"]').textContent(), 'ZASX');
  const start = await page.evaluate(() => j.driver.z);
  await page.keyboard.down('w');
  await page.evaluate(() => r(0.5));
  await page.keyboard.up('w');
  assert.ok(Math.abs((await page.evaluate(() => j.driver.z)) - start) < 0.001);
  await page.keyboard.down('z');
  await page.evaluate(() => r(0.52));
  await page.keyboard.up('z');
  assert.ok((await page.evaluate(() => j.driver.z)) < start - 0.5);
  await page.keyboard.down('q');
  await page.evaluate(() => r(0.19));
  assert.ok(await page.evaluate(() => j.driver.y > 0.1 && waypoint.input.space));
  await page.keyboard.up('q');
  await page.keyboard.down('i');
  await page.keyboard.down('u');
  await page.evaluate(() => r(0.2));
  await page.keyboard.up('i');
  await page.keyboard.up('u');
  assert.ok(await page.evaluate(() => waypoint.input.lookX > 0.27 && waypoint.input.lookY > 0.16));
  await press('f');
  assert.equal(await page.evaluate(() => j.phase), 'book');
  await click('.book-inner [data-do="tab:3"]');
  await click('.book-inner [data-do="controls"]');
  await bind('M', 'y');
  assert.equal(await page.evaluate(() => g.profile.settings.muted), true);
  await press('Escape');
  await page.waitForSelector('.bindings-card', { state: 'detached' });
  assert.equal(await page.evaluate(() => document.activeElement.dataset.do), 'controls');
  await press('Escape');
  await press('n');
  assert.equal(await page.evaluate(() => j.paused), true);
  await press('n');
  assert.equal(await page.evaluate(() => j.paused), false);
  await page.evaluate(() => {
    act('title');
    g.start(1, true);
  });
  assert.equal(await button('.bag-round [data-hint="B"]').textContent(), 'B');
  assert.equal(await button('.course [data-hint="X"]').textContent(), 'D');
  await page.keyboard.down('z');
  await page.evaluate(() => r(0.88));
  await page.keyboard.up('z');
  assert.ok(await page.evaluate(() => g.bus.kmh > 2.5));
  await press('n');
  assert.equal(await page.evaluate(() => g.mode), 'paused');
  await click('.book [data-tab="3"]');
  await click('.book [data-controls]');
  await click('[data-defaults]');
  await click('[data-revert]');
  assert.deepEqual((await state()).keys, {});
  assert.equal((await state()).invert, true);
  await click('[data-panel="feel"]');
  await click('[data-defaults]');
  await click('[data-revert]');
  await click('.bindings-close');
  assert.equal((await state()).invert, false);
  assert.equal(await button('.course [data-hint="X"]').textContent(), 'X');
  await press('Escape');
  assert.equal(await page.evaluate(() => g.mode), 'drive');
  await page.evaluate(async () => {
    const { Bindings } = await import('/src/core/bindings.ts');
    localStorage.setItem(
      'waypoint-controls-v1',
      JSON.stringify({ version: 1, keys: { KeyA: 'KeyB', KeyB: 'KeyB' }, buttons: [3, 2, 3, 0], sensitivity: 0 }),
    );
    const b = new Bindings();
    if (b.key('KeyA') !== 'KeyA' || b.button(0) !== 0 || b.tuning.sensitivity !== 100)
      throw Error('Broken bindings were applied');
    const changed = b.assign('R', 'Backquote');
    if (changed !== '' || b.key('KeyR') !== '' || b.key('Backquote') !== 'KeyR') throw Error('Vacant key still fires');
    if (b.assign('R','KeyY')!=='Y'||b.key('Backquote')!=='KeyY') throw Error('Long Aisle cannot swap with Recover');
    localStorage.setItem('waypoint-controls-v1',JSON.stringify({version:1,keys:{KeyR:'KeyY',KeyW:'KeyS',KeyS:'KeyW'}}));
    const existing = new Bindings()
    if(existing.key('KeyY')!=='KeyR'||existing.key('KeyW')!=='KeyS'||existing.key('KeyR')!=='KeyY')
      throw Error('Through Service lost a saved binding');
  });
  console.log(
    'Remapping · swapped flight, movement, camera, interaction, journal, pause, Free drive. Persisted, reset, rejected bad input.',
  );
}
