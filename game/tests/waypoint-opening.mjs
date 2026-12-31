import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

// The welcoming glance is a real place in the aisle. The first deliberate
// input during the glide home owns that frame, including the current lens.
await shift(async page => {
  const interrupt = async (key, t, result) => {
    await page.evaluate(() => waypoint.draw());
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    await page.evaluate(seconds => {
      const g = waypoint, c = g.city, rear = c.night.saloon.cabinets.stereo, T = g.THREE;
      g.run(seconds);
      g.draw();
      if (!rear.showing || rear.ready) throw Error('Interrupt during the turn');
      window.eye = () => {
        const v = rear.departure(c.street.camera);
        return {
          at: new T.Vector3(v.x, v.y, v.z),
          q: new T.Quaternion().setFromEuler(new T.Euler(v.pitch, v.yaw, v.roll, 'YXZ')),
          fov: v.fov, yaw: v.yaw,
        };
      };
      window.previous = eye();
    }, t);
    await page.keyboard.down(key);
    const limits = await page.evaluate(() => {
      const g = waypoint, c = g.city, d = c.duty, f = d.foot;
      let step = 0, turn = 0, lens = 0, first;
      for (let i = 0; i < 19; i++) {
        g.run(1 / 30);
        g.draw();
        const p = eye();
        step = Math.max(step, previous.at.distanceTo(p.at));
        turn = Math.max(turn, previous.q.angleTo(p.q));
        lens = Math.max(lens, Math.abs(previous.fov - p.fov));
        if (!i) first = p.yaw - previous.yaw;
        window.previous = p;
      }
      const state = f.aisleGuide?.destination ?? (d.relief.exitRequested ? 'step' : f.sitting ? 'chair' : 'walking');
      return { state, first, step, turn, lens, tour: c.night.saloon.cabinets.stereo.showing };
    });
    await page.keyboard.up(key);
    console.log(key, t, limits);
    assert(limits.step < .115, 'Camera changed places on first input');
    assert(limits.turn < .105, 'Camera jumped to the reserved seat angle');
    assert(limits.lens < 3.35, 'Window zoom snapped');
    assert.equal(limits.tour, false, 'Avoid pulling the camera back through the aisle');
    assert.equal(limits.state, result);
    if (key === 'y') {
      const reached = await page.evaluate(() => {
        waypoint.run(6, () => !!waypoint.journey.arcade);
        return !!waypoint.journey.arcade;
      });
      assert(reached, 'Y finishes walking the actual aisle');
    }
    if (key === 'u') assert(Math.abs(limits.first - 2.23 / 30) < .012, 'Keep the first look input');
  };
  for (const [i, scene] of [
    ['b', 5.16, 'wheel'],
    ['q', 5.2, 'step'],
    ['s', 5.1, 'walking'],
    ['u', 4.86, 'walking'],
    ['a', 6.32, 'walking'],
    ['e', 5.63, 'walking'],
    ['w', 6.19, 'walking'],
    ['y', 6.58, 'rear'],
  ].entries()) {
    if (i) {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => !!window.waypoint);
    }
    await interrupt(...scene);
  }
}, { viewport: { width: 832, height: 537 } }, false, false);
