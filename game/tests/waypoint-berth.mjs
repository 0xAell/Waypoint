// A new driver at a real stop, with only the engraved controls in sight.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(
  async page => {
    const step = t =>
      page.evaluate(t => {
        waypoint.run(t);
        waypoint.draw();
      }, t);
    await step(0.04);
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    await step(0.62);
    await page.keyboard.press('b');
    await step(9.24);
    const read = () =>
      page.evaluate(() => {
        const { city: c, THREE: T } = waypoint,
          d = c.duty;
        const box = c.street.console.box;
        const glass = d.model.station.getObjectByName('Run box · display');
        const p = glass.localToWorld(new T.Vector3(0, -0.021, 0)).project(c.street.camera);
        const near = c.night.saloon.cabinets.buttons.pads.find(k => k.kind === 'door');
        const ring = near.head.getObjectByName('Door key surround');
        return {
          xy: [(p.x + 1) * innerWidth * 0.5, (1 - p.y) * innerHeight * 0.5],
          high: box.first,
          low: box.second,
          lit: !!ring?.visible,
          relief: d.relief.position,
          step: d.status,
          queued: d.queued,
          index: d.index,
          sealed: d.model.stepwells.sealed,
          at: d.gap.can,
          over: d.rough + d.crashes + d.missed + d.red + d.tows,
          busy: c.street.console.busy,
          skirt: d.model.gesture.holding(near),
        };
      });
    const drive = async () => {
      await page.keyboard.down('w');
      const arrived = await page.evaluate(() => {
        const g = waypoint,
          d = g.city.duty;
        g.run(114, () => d.status === 'approach' && Math.abs(d.bus.v) < 0.07 && d.gap.can);
        g.draw();
        return d.gap.can;
      });
      await page.keyboard.up('w');
      assert(arrived);
      await step(0.24);
    };
    const tap = async box => {
      const [x, y] = box.xy;
      assert(x > 0 && y > 0 && x < page.viewportSize().width && y < page.viewportSize().height);
      await page.touchscreen.tap(x, y);
      await step(0.14);
      return read();
    };
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [1366, 768],
    ]) {
      await page.setViewportSize({ width, height });
      await step(0.27);
      await drive();
      const stop = await read();
      assert.equal(stop.low, 'OPEN DOORS');
      assert(stop.lit && stop.at && stop.sealed);
      const loading = await tap(stop);
      assert.equal(loading.step, 'loading');
      assert(loading.skirt && !loading.lit && !loading.queued && !loading.busy);
      assert(['OPENING', 'BOARDING'].includes(loading.low));
      // The same area is just a sign when people are in the doorway.
      const waiting = await tap(loading);
      assert(!waiting.queued);
      await page.evaluate(() => {
        const g = waypoint,
          d = g.city.duty;
        g.run(60, () => d.parked && d.holdUntil === 0);
        g.run(0.28);
        g.draw();
      });
      const ready = await read();
      assert.equal(ready.low, 'CLOSE DOORS');
      assert(ready.lit && !ready.sealed);
      const depart = await tap(ready);
      assert.equal(depart.step, 'closing');
      assert.equal(depart.low, 'CLOSING');
      assert(!depart.lit);
      await tap(depart);
      await step(1.9);
      const away = await read();
      assert.equal(away.index, stop.index + 1);
      assert(away.sealed && !away.lit && !away.busy);
      assert.equal(away.relief, 'wheel');
      assert.equal(away.over, 0);
      console.log(width, height, stop.high, stop.low, loading.low, ready.low, depart.low, away.high);
    }
  },
  { hasTouch: true },
  false,
  false,
);
