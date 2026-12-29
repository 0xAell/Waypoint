import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async (p) => {
  await p.evaluate(() => {
    const { run, draw, city: c } = waypoint;
    const wheel = { index: 0, connected: true, axes: [0.045, -1, -1], buttons: [{ value: 0 }], mapping: '' };
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [wheel] });
    c.start(0, 0, 11, undefined, true, 'local');
    const d = c.duty;
    Object.assign(window, { wheel, c, d, run, draw, b: d.bus });
    c.act('starter');
    run(2);
    c.act('brakeTest');
    run(2);
    c.act('doors');
    run(33, () => d.parked);
    c.act('doors');
    run(3);
    c.act('selectD');
    c.act('slow');
    c.pause('controls');
  });
  const q = (key) => p.locator('[data-city="' + key + '"]:visible').first();
  const click = (key) => q(key).click({ timeout: 3000 });
  assert(await q('rig').isVisible(), 'Wheel setup unavailable in a parked shift');
  await click('rig');
  for (const [i, axes] of [
    [0, [0.045, -1, -1]],
    [1, [-0.95, -1, -1]],
    [2, [0.99, -1, -1]],
    [3, [0.045, 1, -1]],
    [4, [0.045, -1, 1]],
    [5, [0.045, -1, -1]],
  ]) {
    await p.evaluate((axes) => (wheel.axes = axes), axes);
    await p.setViewportSize(i % 2 ? { width: 354, height: 690 } : { width: 875, height: 392 });
    const overflow = await p.evaluate(() => document.querySelector('.ms-panel').scrollWidth - innerWidth);
    assert(overflow < 1, 'Wheel wizard overflow at ' + i);
    await click('rig-read');
  }
  assert(await q('rig-remove').isVisible());
  await click('controls');
  await p.evaluate(() => (wheel.axes[1] = 1));
  await click('resume');
  let status = await p.evaluate(() => {
    run(0.3);
    const gate = b.throttle;
    wheel.axes[1] = -1;
    run(0.3);
    wheel.axes[1] = 0.62;
    wheel.axes[0] = -0.45;
    run(0.87);
    const { throttle, steer } = b;
    wheel.axes[1] = -1;
    wheel.axes[0] = 0.045;
    wheel.axes[2] = 0.75;
    run(0.5);
    const stop = b.brake;
    run(1);
    if (d.setBrake || Math.abs(b.v) > 0.04) throw Error('Expected stationary coach off the parking brake');
    c.act('selectN');
    if (d.gear.range !== 'N') throw Error('Check of physical brake for neutral failed');
    c.act('selectD');
    if (d.gear.range !== 'D') throw Error('Physical pedal lost at selection');
    wheel.connected = false;
    run(0.3);
    return { gate, throttle, steer, stop, page: c.page };
  });
  console.log(status);
  assert.equal(status.gate, 0);
  assert(status.steer > 0.24 && status.throttle > 0.64 && status.stop > 0.72);
  assert.equal(status.page, 'rig');
  assert.match(await p.locator('.ms-panel').innerText(), /disconnect/i);
  await click('controls');
  await click('resume');
  await p.keyboard.down('w');
  assert(
    await p.evaluate(() => {
      run(0.72);
      return c.live && b.throttle > 0.3;
    }),
  );
});
