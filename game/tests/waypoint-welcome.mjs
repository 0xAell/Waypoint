import assert from 'node:assert/strict';
import { shift, clearStep } from './through-harness.mjs';

// Ask just as the coach has pulled away, while the opening landscape is
// still arriving. The same braking rules should line up with the address.
await shift(
  async page => {
    const go = t =>
      page.evaluate(t => {
        waypoint.run(t);
        waypoint.draw();
      }, t);
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    await go(3.5);
    await page.keyboard.press('q');
    await page.evaluate(() => {
      waypoint.run(45, () => waypoint.city.duty.foot.walk.active);
      waypoint.draw();
    });
    await clearStep(page, 'street');
    await go(1.93);
    const state = () =>
      page.evaluate(async () => {
        const { coords, entry } = await import(
          '/src/album/worlds/post/grounds.ts'
        );
        const d = waypoint.city.duty,
          w = d.foot.walk,
          p = coords(w);
        return {
          along: p.u - entry,
          depth: p.d,
          place: w.place,
          red: d.red,
          tows: d.tows,
          crashes: d.crashes,
          rough: d.rough,
        };
      });
    const landed = await state();
    console.log({ landed });
    assert(landed.depth > 0.2 && landed.depth < 2);
    assert(
      Math.abs(landed.along) < 0.32,
      'The coach stopped away from the lit door',
    );
    assert(
      !(landed.red || landed.tows || landed.crashes || landed.rough),
    );
  },
  { viewport: { width: 1066, height: 631 } },
  false,
  false,
);
