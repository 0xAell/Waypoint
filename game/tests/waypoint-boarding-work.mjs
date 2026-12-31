import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

// Count pieces, not milliseconds. A fast desktop can hide the cost of
// building a second town while the first record and bus are being drawn.
await shift(async page => {
  await page.evaluate(() => {
    const { journey, manual } = waypoint;
    const build = journey.scenery.build.bind(journey.scenery);
    window.pieces = [];
    journey.scenery.build = () => {
      const step = build();
      window.pieces.push(step);
      return step;
    };
    window.waitForPaint = async count => {
      while (count-- > 0) await new Promise(resolve => requestAnimationFrame(resolve));
    };
    manual(false);
    return waitForPaint(16);
  });
  const atStop = await page.evaluate(() => window.pieces.length);
  await page.locator('.wp-play').click();
  await page.waitForFunction(() => !!waypoint.city.night.conductor);
  await page.evaluate(async () => {
    await waypoint.city.night.conductor.ready;
    await waitForPaint(18);
    waypoint.manual(true);
  });
  const onRoad = await page.evaluate(() => window.pieces.length);
  assert.deepEqual([atStop,onRoad],[0,0], 'Only the chosen route should build on the platform and the first drive');
  await page.keyboard.press('y');
  await page.evaluate(() => { waypoint.run(26, () => !!waypoint.journey.arcade); waypoint.draw(); });
  assert.equal(await page.evaluate(() => window.pieces.length),0,'No parallel town while walking');
  await page.locator('[data-do="arc-menu"]:visible').click();
  await page.locator('[data-do="market"]:visible').click();
  await page.evaluate(() => { waypoint.run(.2); waypoint.draw(); });
  assert.equal(await page.evaluate(() => waypoint.journey.scenery.ready && waypoint.journey.phase), 'walk');
  console.log('The public ride leaves the illustrated town unbuilt until requested. Storybook opens from the aisle.');
}, {}, false, false);
