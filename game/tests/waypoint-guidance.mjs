// A first-time player who follows the three keyboard instructions should
// make the first two calls, including a live red signal, without the HUD.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(
  async page => {
    const go = t =>
      page.evaluate(t => {
        waypoint.run(t);
        waypoint.draw();
      }, t);
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    await go(0.62);
    await page.keyboard.press('b');
    await go(9.24);
    const status = () =>
      page.evaluate(() => {
        const c = waypoint.city,
          d = c.duty,
          r = c.street.console;
        return {
          index: d.index,
          phase: d.status,
          s: d.s,
          speed: d.bus.v,
          sealed: d.model.stepwells.sealed,
          crashes: d.crashes,
          tows: d.tows,
          red: d.red,
          missed: d.missed,
          role: d.relief.position,
          busy: r.busy,
          keys: r.rack.keys.map(k => k.key),
          pedal: c.training,
          wheel: c.steering,
        };
      });
    const drive = async index => {
      await page.keyboard.down('w');
      const run = await page.evaluate(index => {
        const d = waypoint.city.duty;
        let peak = 0;
        waypoint.run(135, () => {
          peak = Math.max(peak, d.bus.v);
          return d.index !== index || d.crashes || d.tows || d.red || (d.bus.v < 0.045 && d.gap.can);
        });
        waypoint.draw();
        return { peak, can: d.gap.can, offset: d.route.delta(d.s, d.stop.s) };
      }, index);
      await page.keyboard.up('w');
      await go(0.22);
      const arrived = await status();
      console.log({ run, arrived });
      assert.equal(arrived.index, index, 'Sweep through a stop');
      assert.equal(arrived.role, 'wheel');
      assert.equal(arrived.red + arrived.crashes + arrived.tows + arrived.missed, 0);
      assert(run.can && Math.abs(run.offset) < 0.83 && run.peak > 5 && run.peak < 12.2);
      assert(Math.abs(arrived.speed) < 0.12);
    };
    const point = async key =>
      page.evaluate(key => {
        const c = waypoint.city,
          cam = c.street.camera;
        const p =
          key === 'door'
            ? c.night.saloon.cabinets.buttons.pads
                .find(p => p.kind === 'door')
                .head.getWorldPosition(new waypoint.THREE.Vector3())
            : c.street.console.point(key);
        p.project(cam);
        return [((p.x + 1) * innerWidth) / 2, ((1 - p.y) * innerHeight) / 2];
      }, key);
    const click = async key => {
      await page.mouse.click(...(await point(key)));
      await go(0.72);
    };
    await drive(1);
    await click('lights');
    const panel = await status();
    assert(panel.busy && panel.pedal && panel.wheel);
    assert(panel.keys.includes('assist') && panel.keys.includes('course'));
    for (const [name, key] of [
      ['pedal', 'course'],
      ['wheel', 'assist'],
    ]) {
      await click(key);
      assert.equal((await status())[name], false);
      await click(key);
      assert.equal((await status())[name], true);
    }
    await page.mouse.click(54, 284);
    await go(0.53);
    assert(!(await status()).busy);
    await click('door');
    await page.evaluate(() => {
      const d = waypoint.city.duty;
      waypoint.run(35, () => d.parked);
      waypoint.draw();
    });
    const atStop = await status();
    assert.equal(atStop.phase, 'loading');
    assert(!atStop.sealed && atStop.speed === 0);
    await click('door');
    await go(2.17);
    const ready = await status();
    console.log({ atStop, ready });
    assert(ready.index === 2 && ready.sealed);
    await drive(2);
  },
  { viewport: { width: 1280, height: 800 } },
  false,
  false,
);
