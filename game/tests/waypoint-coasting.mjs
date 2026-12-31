// Letting up on a digital pedal should not cancel an assisted brake.
// The coach must never add power without a request from the driver.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(
  async page => {
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    await page.evaluate(() => {
      waypoint.run(0.62);
      waypoint.draw();
    });
    await page.keyboard.press('b');
    await page.evaluate(() => {
      waypoint.run(9.24);
      waypoint.draw();
    });
    await page.keyboard.down('w');
    const approach = await page.evaluate(() => {
      const d = waypoint.city.duty;
      waypoint.run(115, () => d.route.delta(d.s, d.stop.s) < 28);
      const q = d.guidance;
      return { gap: q.remaining, speed: d.bus.v, target: q.safe };
    });
    await page.keyboard.up('w');
    const result = await page.evaluate(() => {
      const d = waypoint.city.duty;
      let added = 0,
        rapid = 0,
        speed = d.bus.v;
      for (let n = 0; n < 930; n++) {
        waypoint.run(1 / 60);
        added = Math.max(added, d.bus.v - speed);
        speed = d.bus.v;
        if (n > 34) rapid = Math.max(rapid, d.bus.throttle);
      }
      waypoint.draw();
      return {
        added,
        rapid,
        s: speed,
        offset: d.route.delta(d.s, d.stop.s),
        index: d.index,
        can: d.gap.can,
        missed: d.missed,
        rough: d.rough,
      };
    });
    console.log({ approach, result });
    assert(approach.speed > 5 && approach.gap > 27);
    assert.equal(result.index, 1);
    assert(!result.missed && !result.rough);
    assert(result.can && Math.abs(result.offset) < 0.72 && Math.abs(result.s) < 0.05);
    assert(result.added < 0.023 && result.rapid < 0.015);
  },
  { viewport: { width: 864, height: 522 } },
  false,
  false,
);
