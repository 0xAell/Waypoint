import assert from 'node:assert/strict';
import { winter } from './winter-platform.mjs';

await winter(async (page, go) => {
  // Place a visitor in front of the hearth, the window and the verandah.
  // Both clicks and E should use real world-space volumes in either view.
  const camera = async (x, z, tx, tz, pitch) => {
    await page.evaluate(
      async ({ x, z, tx, tz, pitch }) => {
        const { point, front, desk } = await import(
          '/src/album/worlds/post/grounds.ts'
        );
        const { city: c } = waypoint,
          w = c.duty.foot.walk;
        Object.assign(w.here, point(desk + x, front - z));
        w.rise = w.level();
        w.heading = Math.atan2(z - tz, tx - x);
        w.tilt = pitch;
        waypoint.run(0.71);
        waypoint.draw();
      },
      { x, z, tx, tz, pitch },
    );
  };
  const status = () =>
    page.evaluate(() => {
      const { city: c } = waypoint,
        d = c.duty,
        w = d.foot.walk;
      const items = d.voyage.performance.worlds.outing?.items;
      return {
        height: c.street.camera.position.y - w.rise,
        seated: w.seated,
        state: w.rest?.settled,
        ash: items?.drawer,
        ember: items?.ember,
        where: w.place,
      };
    });
  const click = async () => {
    const { width, height } = page.viewportSize();
    await page.mouse.click(width / 2, height / 2);
    await go(1.49);
  };
  await camera(-2.38, -3.01, -4.15, -4.9, -0.323);
  const cold = await status();
  await click();
  const warm = await status();
  console.log({ cold, warm });
  assert.ok(warm.ash > 0.95 && warm.ember > cold.ember);
  await page.keyboard.press('e');
  await go(1.49);
  assert.ok((await status()).ash < 0.03);
  for (const seat of [
    [-2.66, 1.84, -2.66, 0.54, -0.62],
    [3.12, -2.36, 4.35, -2.36, -0.623],
  ]) {
    await camera(...seat);
    await click();
    const sat = await status();
    console.log({ seat, sat });
    assert.ok(sat.seated && sat.state);
    assert.ok(sat.height > 1.05 && sat.height < 1.31);
    await page.keyboard.press('e');
    await go(0.82);
    const up = await status();
    assert.ok(!up.seated && up.height > 1.6);
  }
});
