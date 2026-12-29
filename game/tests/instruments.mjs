import assert from 'node:assert/strict';

// Keep this last in a disposable page. Story progression is exercised
// independently by story.mjs starting with a new, unmodified journal.
export async function instruments(page) {
  const rows = [];
  const ids = [0, 1, 3, 4, 6, 7, 8, 9];
  await page.addStyleTag({ content: '.story *{animation:none!important;transition:none!important}' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    j.pass.reset();
    j.enter();
    j.act('skip');
    window.instrument = (i, reduced = false) => {
      j.settings.reduced = reduced;
      j.world.focus = j.npc = i;
      j.play();
      waypoint.run(0.283);
      window.q = j.workshop;
      if (!q.tray) throw Error('No workbench for ' + i);
    };
  });
  // Reposition the same controls after rotating the device. Exercise
  // the complete UI with help open, including the long instructions.
  for (const i of ids) {
    await page.evaluate((i) => {
      instrument(i, i === 6);
      q.hint();
    }, i);
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [390, 844],
      [1366, 768],
    ]) {
      await page.setViewportSize({ width, height });
      const result = await page.evaluate(async () => {
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const tray = q.tray;
        tray.frame(innerWidth, innerHeight);
        const rect = tray.surface.getBoundingClientRect();
        const c = tray.camera;
        c.updateMatrixWorld();
        tray.stage.updateMatrixWorld(true);
        const v = new waypoint.THREE.Vector3();
        const project = (x, y) => v.set(x, y, 0).applyMatrix4(tray.stage.matrixWorld).project(c);
        const top = project(-340, 162).clone(),
          bottom = project(340, -162);
        const drift = Math.max(
          Math.abs(rect.top - ((1 - top.y) * innerHeight) / 2),
          Math.abs(rect.bottom - ((1 - bottom.y) * innerHeight) / 2),
          Math.abs(rect.left - ((1 + top.x) * innerWidth) / 2),
          Math.abs(rect.right - ((1 + bottom.x) * innerWidth) / 2),
        );
        const flags = [];
        if (drift > 1 || rect.width < 290 || rect.height < 132)
          flags.push(['placement', drift, rect.width, rect.height]);
        for (const key of q.node.querySelectorAll('button')) {
          const r = key.getBoundingClientRect(),
            x = r.left + r.width / 2,
            y = r.top + r.height / 2;
          if (
            r.left < 0 ||
            r.top < 0 ||
            r.bottom > innerHeight ||
            r.right > innerWidth ||
            !key.contains(document.elementFromPoint(x, y))
          )
            flags.push([key.className, key.dataset.pad, r.left, r.top, r.width, r.height]);
          if (key.dataset.pad && (!key.getAttribute('aria-label') || r.height < 28 || r.width < 28))
            flags.push(['size', key.dataset.pad]);
        }
        const device = q.node.querySelector('.device');
        if (device.scrollHeight - device.clientHeight > 1 || device.scrollWidth - device.clientWidth > 1)
          flags.push(['overflow', device.scrollWidth, device.scrollHeight]);
        return { flags, drift };
      });
      rows.push({ i, width, ...result });
    }
  }
  assert.deepEqual(
    rows.filter((row) => row.flags.length),
    [],
  );
  const step = (n) => page.evaluate((t) => waypoint.run(t), n);
  const start = (i) =>
    page.evaluate((i) => {
      instrument(i);
      waypoint.draw();
    }, i);
  const pad = (i) => page.locator('.instrument [data-pad="' + i + '"]');
  const tap = async (i, touch = false) => {
    const r = await pad(i).boundingBox();
    const x = r.x + r.width * 0.5,
      y = r.y + r.height * 0.5;
    if (touch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  };
  await start(0);
  await tap(0);
  assert.equal(await page.evaluate(() => q.entered.length), 0);
  await step(3.02);
  await tap(0, true);
  await tap(1);
  await page.keyboard.press('3');
  assert.deepEqual(await page.evaluate(() => q.entered), [0, 1, 2]);
  await step(1.31);
  await step(3.9);
  for (const i of [2, 1, 2, 0]) await tap(i);
  const markers = await page.evaluate(() => {
    const values = [0, 0, 0];
    waypoint.run(1.14);
    const indices = [];
    for (let i = 0; i < 200; i++) {
      waypoint.run(1 / 60);
      if (q.marked < 0) continue;
      const step = Math.floor((q.t - q.playAt) / 0.735);
      values[step]++;
      indices[step] = q.marked;
    }
    return { values, indices };
  });
  assert.deepEqual(markers.indices, [0, 0, 2]);
  const [short, second, long] = markers.values;
  assert.ok(short > 10 && Math.abs(short - second) <= 1 && long > 2 * short);
  await start(1);
  await tap(5);
  assert.equal(await page.evaluate(() => q.joints[5]), 12);
  await page.keyboard.press('h');
  assert.equal(await page.locator('.inset-key.hint').getAttribute('data-pad'), '5');
  await pad(5).focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => q.joints[5]), 9);
  await page.keyboard.press('r');
  assert.equal(await page.evaluate(() => q.joints[5]), 6);
  await start(3);
  await page.evaluate(async () => {
    const { inBand } = await import('/src/story/machines.ts');
    waypoint.run(5, () => inBand(q.t, 0));
  });
  await tap(0);
  assert.equal(await page.evaluate(() => q.count), 1);
  await start(4);
  await tap(0, true);
  const previous = await page.evaluate(() => q.lamps);
  await pad(1).focus();
  await page.keyboard.press('Space');
  assert.equal(await page.evaluate(() => q.lamps), previous ^ 23);
  await start(6);
  await step(0.76);
  await tap(3);
  assert.equal(await page.evaluate(() => q.count), 0);
  await tap(0);
  assert.equal(await page.evaluate(() => q.count), 1);
  await start(7);
  await tap(4, true);
  assert.equal(await page.evaluate(() => q.light[4]), 0);
  await start(8);
  const r = await page.locator('.instrument').boundingBox();
  await page.mouse.move(r.x + 0.18 * r.width, r.y + 0.751 * r.height);
  await page.mouse.down();
  await page.mouse.move(r.x + 0.31 * r.width, r.y + 0.38 * r.height, { steps: 3 });
  const target = await page.evaluate(() => q.ball.target);
  assert.ok(Math.abs(target.x - 210.8) < 2 && Math.abs(target.z - 123.12) < 2, 'Sorting tray hit mapping');
  await page.mouse.up();
  await step(0.27);
  assert.ok(await page.evaluate(() => q.ball.x > 78 && q.ball.z < 247));
  await start(9);
  await page.keyboard.press('3');
  await tap(1, true);
  await tap(2);
  assert.deepEqual(await page.evaluate(() => q.entered), [0, 1, 2]);
  await step(1.2);
  assert.equal(await page.evaluate(() => j.workshop === undefined), true);
  console.log(
    'Eight instruments ·',
    rows.length,
    'layouts ·',
    Math.max(...rows.map((row) => row.drift)).toFixed(3) +
      ' px maximum error · mouse, touch, focus, keyboard, rhythm and release',
  );
}
