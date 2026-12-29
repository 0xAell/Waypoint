import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p, url) => {
  const fingerprint = () =>
    p.evaluate(() => {
      const d = waypoint.city.duty;
      return [d.seed, d.sky, d.line.code, d.operation.detailed, d.voyage.choice, d.boardings, d.rest];
    });
  const click = (key) => p.locator('.ms-panel [data-city="' + key + '"]').click({ timeout: 2600 });
  const read = () => p.locator('.ms-panel').innerText();
  const advance = async () => {
    await p.evaluate(() => {
      const { city: c, run, draw } = waypoint;
      c.act('bags');
      run(225, () => c.duty.index === 2 && c.duty.parked);
      draw();
      c.pause();
    });
  };
  await p.evaluate(() => {
    const c = waypoint.city;
    c.steering = c.training = true;
    c.start(0, 1, 11, undefined, false, 'local');
  });
  const id = await fingerprint();
  await advance();
  await click('trace');
  assert.match(await read(), /Mr\. March/);
  const start = await p.locator('.tg-values').innerText();
  const dial = p.locator('.tg-screen input');
  await dial.focus();
  await p.keyboard.press('End');
  assert.notEqual(start, await p.locator('.tg-values').innerText());
  await click('leg-1');
  assert.match(await read(), /Jewish Museum/);
  await click('trace-back');
  await click('resume');
  const result = await p.evaluate(() => {
    const { city: c, run } = waypoint,
      d = c.duty;
    c.act('bags');
    while (d.active) {
      if (d.status === 'approach') {
        waypoint.input.stick.forward = 1;
        run(240, () => d.gap.can);
        waypoint.input.stick.forward = 0;
        if (!d.gap.can) throw Error('Cannot serve ' + d.index);
        c.act('doors');
      }
      run(70, () => d.parked && !d.holdUntil);
      c.act('doors');
      run(6, () => !d.active || d.status === 'approach');
      if (d.index + 1 < d.calls.length && d.active) throw Error('No departure');
    }
    return c.log[0];
  });
  assert.equal(result.detail.length, 12);
  await click('trace');
  assert.match(await read(), /Shared driving/);
  const sizes = [
    [1392, 815],
    [778, 396],
    [373, 700],
    [320, 641],
  ];
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height });
    await p.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(0)))),
    );
    const issues = await p.evaluate(() =>
      [
        ...document.querySelectorAll(
          '.tg-card, .tg-card section, .tg-card button, .tg-screen, .tg-values, .tg-main, .ms-panel',
        ),
      ]
        .filter((el) => el.scrollWidth > el.clientWidth + 2)
        .map((el) => [el.className, el.clientWidth, el.scrollWidth]),
    );
    assert.deepEqual(issues, [], width + ' horizontal clipping');
  }
  await p.setViewportSize({ width: 1212, height: 690 });
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.waypoint);
  await p.locator('.city-start').click();
  assert.doesNotMatch(await read(), /Best 100/);
  await click('history');
  assert.match(await read(), /Shared driving/);
  await click('record-0');
  await click('leg-3');
  assert.match(await read(), /With aids/);
  await p.keyboard.press('Escape');
  assert.match(await read(), /Duty records/);
  await click('record-0');
  await click('repeat');
  assert.deepEqual(await fingerprint(), id);
  assert(await p.evaluate(() => waypoint.city.live && waypoint.city.duty.index === 0));
  console.log('Readouts, mixed handover, saved trip, responsive panels and identical duty restart passed.');
});
