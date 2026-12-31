import { shift, clearStep } from './through-harness.mjs';

export async function winter(check, viewport = { width: 1134, height: 734 }, options = {}) {
  await shift(
    async page => {
      const go = t =>
        page.evaluate(t => {
          waypoint.run(t);
          waypoint.draw();
        }, t);
      await page.locator('.wp-play').click();
      await page.evaluate(() => waypoint.city.night.conductor.ready);
      await go(10);
      await page.keyboard.press('q');
      await page.evaluate(() => {
        waypoint.run(120, () => waypoint.city.duty.foot.walk.active);
        waypoint.draw();
      });
      await clearStep(page, 'street');
      await go(1.85);
      await check(page, go);
    },
    { viewport, ...options },
    false,
    false,
  );
}
