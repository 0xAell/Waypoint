import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(
  async (page, url) => {
    // A stored preference wins on both desktop and touch. Simulate a
    // returning player who previously drove without a pedal coach.
    await page.evaluate(() =>
      localStorage.setItem('waypoint-driver-v1', JSON.stringify({ pedal: false, wheel: true })),
    );
    await page.goto(url);
    await page.waitForFunction(() => !!window.waypoint);
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    const step = t =>
      page.evaluate(t => {
        waypoint.run(t);
        waypoint.draw();
      }, t);
    const state = () =>
      page.evaluate(() => {
        const { city: c } = waypoint,
          p = c.street.console;
        const visible = name => {
          const e = document.querySelector('.ms-lean ' + name);
          return (
            e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
            e.getBoundingClientRect().height > 0
          );
        };
        return {
          bank: p.side,
          keys: visible('.ln-keys'),
          title: visible('.ln-title'),
          pedal: c.training,
          wheel: c.steering,
          parked: c.duty.bus.v < 0.1,
          exit: c.duty.relief.exitRequested,
        };
      });
    const tap = async (name, wait = 0.67) => {
      const at = await page.evaluate(name => {
        const c = waypoint.city;
        const p =
          name === 'exit'
            ? c.night.saloon.cabinets.buttons.pads
                .find(p => p.kind === 'alight')
                .head.getWorldPosition(new waypoint.THREE.Vector3())
            : c.street.console.point(name);
        p.project(c.street.camera);
        return [((1 + p.x) * innerWidth) / 2, ((1 - p.y) * innerHeight) / 2];
      }, name);
      assert(at[0] > 0 && at[0] < 390 && at[1] > 0 && at[1] < 844, JSON.stringify({ name, at }));
      await page.touchscreen.tap(...at);
      await step(wait);
    };
    await step(0.62);
    await page.keyboard.press('b');
    await step(9.24);
    assert.equal((await state()).pedal, false);
    // Restore assistance on the run. In the parked coach use the two
    // mechanical switches instead.
    await page.evaluate(() => waypoint.city.act('course'));
    await page.keyboard.down('w');
    await page.evaluate(() => {
      const d = waypoint.city.duty;
      waypoint.run(111, () => d.gap.can && d.bus.v < 0.09);
      waypoint.draw();
    });
    await page.keyboard.up('w');
    await step(0.37);
    await tap('lights');
    const raised = await state();
    console.log({ raised });
    assert(raised.bank === -1 && raised.parked);
    assert(!raised.keys && !raised.title, 'Read the engraved switches directly');
    await tap('course');
    assert(!(await state()).pedal);
    await tap('assist');
    assert(!(await state()).wheel);
    await page.touchscreen.tap(26, 64);
    await step(0.6);
    assert.equal((await state()).bank, 0, 'Look back at the road from a portrait screen');
    await tap('lights');
    await page.evaluate(() => document.querySelector('[data-night="hud"]').click());
    await step(0.18);
    const guide = await state();
    assert(guide.keys && guide.title, 'The optional guide is still available');
    await page.evaluate(() => document.querySelector('[data-night="hud"]').click());
    await step(0.22);
    await tap('exit', 0.13);
    const leaving = await state();
    console.log({ guide, leaving });
    await page.evaluate(() => {
      const d = waypoint.city.duty;
      waypoint.run(22, () => d.foot.walk.active);
      waypoint.draw();
    });
    assert(
      await page.evaluate(() => waypoint.city.duty.foot.walk.active),
      'The big red EXIT above the panel works at close range',
    );
  },
  { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
  false,
  false,
);
