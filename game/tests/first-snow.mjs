import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (page) => {
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('.ms-skies button').count(), 4, 'No winter timetable');
  await page.locator('[data-city=sky-3]').click();
  const first = await page.evaluate(() => {
    const { city: c, draw, run } = waypoint;
    c.start(1, c.sky, 9, undefined, false, 'local');
    const d = c.duty,
      D = d.district;
    run(2);
    draw();
    const flurry = D.scene.getObjectByName('Hudson flurries');
    const frozen = {
      ice: d.bus.ice,
      snow: flurry?.visible,
      winter: D.winter,
      temp: d.gear.airC,
      wet: d.bus.wetness,
      auto: d.model.windshield.glass.visible,
      clock: d.start / 3600,
      light: D.light,
    };
    c.act('bags');
    run(202, () => c.saved);
    const saved = JSON.parse(localStorage.getItem('waypoint-relief-v1') || 'null');
    if (!saved) throw new Error('No checkpoint on snow route ' + d.index + ' ' + d.status);
    c.start(1, 3, 9, saved);
    run(0.03);
    draw();
    const resumed = { sky: c.duty.sky, ice: c.duty.bus.ice, index: c.duty.index };
    c.settings.reduced = true;
    run(0.05);
    draw();
    const quiet = flurry.visible;
    c.settings.reduced = false;
    c.start(1, 0, 9);
    run(0.1);
    draw();
    return {
      frozen,
      resumed,
      quiet,
      swap: [flurry.visible, c.duty.bus.ice, D.winter, c.duty.model.windshield.glass.visible],
    };
  });
  console.log('Shift in snow, returning to dry road', first);
  const { frozen: v, resumed: q } = first;
  assert(
    v.ice > 0.3 &&
      v.winter &&
      v.temp < 0 &&
      v.snow &&
      v.clock >= 8 &&
      v.clock < 9 &&
      v.wet > 0.6 &&
      v.auto &&
      v.light === 0,
  );
  assert(q.ice > 0.3 && q.sky === 3 && q.index === 1);
  assert(!first.quiet);
  assert.deepEqual(first.swap, [false, 0, false, false]);
});
