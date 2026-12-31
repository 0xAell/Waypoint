import assert from 'node:assert/strict';
import { shift, clearStep } from './through-harness.mjs';

// The early stop cord and the keyboard both ask the same driver. At
// steady speed the landing on the right should lead into the garden,
// without compromising braking or sailing past the next booked call.
await shift(
  async page => {
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    const windows = await page.evaluate(async () => {
      const { nextCurb } = await import('/src/manhattan/layby.ts');
      const { entry, point } = await import(
        '/src/album/worlds/post/grounds.ts'
      );
      const d = waypoint.city.duty,
        r = d.route;
      const samples = [];
      for (let j = 0; j <= 40; j++) {
        if (j === 0) waypoint.run(4.6);
        else waypoint.run(0.125);
        const plan = nextCurb(d);
        const garden = point(entry, 0);
        const step = plan === undefined ? Infinity : r.at(plan).z + 4.19;
        samples.push(Math.abs(step - garden.z));
      }
      waypoint.draw();
      return samples;
    });
    await page.keyboard.press('q');
    const stop = await page.evaluate(() => {
      const d = waypoint.city.duty,
        b = d.bus,
        w = d.foot.walk;
      let seconds = 0,
        worst = 0,
        unsafe = false;
      while (!w.active && seconds < 16) {
        waypoint.run(1 / 60);
        seconds += 1 / 60;
        worst = Math.max(worst, Math.abs(b.gLong));
        if (
          d.model.stepwells.front > 0.002 &&
          (Math.abs(b.v) > 0.02 || !b.locked)
        )
          unsafe = true;
      }
      waypoint.draw();
      return { seconds, worst, unsafe, where: d.status, stop: d.index };
    });
    await clearStep(page, 'street');
    await page.evaluate(() => waypoint.run(0.41));
    await page.keyboard.down('w');
    const entrance = await page.evaluate(() => {
      const d = waypoint.city.duty,
        w = d.foot.walk;
      waypoint.run(11.76);
      waypoint.draw();
      return { place: w.place, x: w.x, z: w.z };
    });
    await page.keyboard.up('w');
    console.log({
      samples: windows.length,
      error: Math.max(...windows),
      stop,
      entrance,
    });
    assert.ok(
      windows.every(e => e < 0.4),
      'The front steps should line up with the swept path over the request window',
    );
    assert.ok(
      !stop.unsafe &&
        stop.worst < 3.37 &&
        stop.seconds < 15 &&
        stop.where === 'curb' &&
        stop.stop === 1,
    );
    assert.equal(entrance.place, 'Night Office');
  },
  { viewport: { width: 960, height: 640 } },
  false,
  false,
);
