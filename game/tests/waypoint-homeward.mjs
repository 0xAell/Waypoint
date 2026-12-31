// Stand beside a parked coach, looking out at the street. Whether the
// player looks back first or presses Enter straight away, approach the
// actual door facing the sill instead of stepping backwards into the bus.
import assert from 'node:assert/strict';
import { shift, clearStep } from './through-harness.mjs';

await shift(
  async page => {
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    await page.evaluate(() => {
      waypoint.run(10);
      waypoint.draw();
    });
    const outside = async () => {
      await page.keyboard.press('q');
      await page.evaluate(() => {
        const g = waypoint,
          f = g.city.duty.foot;
        g.run(110, () => f.walk.active);
        g.draw();
      });
      await clearStep(page, 'street');
    };
    const travel = async () => {
      await page.keyboard.press('e');
      const result = await page.evaluate(() => {
        const g = waypoint,
          c = g.city,
          d = c.duty,
          f = d.foot,
          cam = c.street.camera;
        const facing = new g.THREE.Vector3(),
          inv = d.model.body.matrixWorld.clone().invert();
        const pos = cam.position.clone().applyMatrix4(inv),
          q = cam.quaternion.clone();
        const dir = () => cam.getWorldDirection(facing).transformDirection(inv);
        const start = dir().x;
        let angle = 0,
          strides = 0,
          crossing,
          stepsSeen = false,
          speed = 0;
        const eye = cam.position.clone();
        for (; strides < 186 && f.crossingStep; strides++) {
          g.run(1 / 60);
          g.draw();
          if (document.querySelector('.night-rail[data-on-steps]')) stepsSeen = true;
          speed = Math.max(speed, eye.distanceTo(cam.position) * 60);
          eye.copy(cam.position);
          pos.copy(eye).applyMatrix4(inv);
          angle = Math.max(angle, q.angleTo(cam.quaternion));
          q.copy(cam.quaternion);
          if (pos.x < 1.56 && !crossing)
            crossing = {
              inwards: -dir().x,
              down: -dir().y,
              locked: d.bus.locked,
              open: d.model.stepwells.front,
            };
        }
        g.run(0.072);
        g.draw();
        const cleared = !!document.querySelector('.night-rail[data-role=foot]:not([data-on-steps])');
        return { start, steps: strides, stepsSeen, cleared, angle, crossing, speed, done: !f.crossingStep };
      });
      console.log(result);
      return result;
    };
    await outside();
    const back = await travel();
    assert(back.start > 0.9);
    assert(back.crossing?.inwards > 0.83, 'Turn to face the opening before passing the frame');
    await outside();
    await page.keyboard.press('r');
    const facing = await page.evaluate(() => {
      const g = waypoint,
        d = g.city.duty;
      const location = [d.foot.walk.x, d.foot.walk.z];
      g.run(1.76);
      g.draw();
      return { location, after: [d.foot.walk.x, d.foot.walk.z], outside: d.foot.walk.active };
    });
    assert(facing.outside);
    assert.deepEqual(facing.location, facing.after, 'Look back from the same pavement stone');
    const straight = await travel();
    assert(straight.start < -0.93, 'R finds the bus when it is right behind you too');
    assert(straight.steps + 16 < back.steps, 'Do not turn again when already looking at the opening');
    for (const pass of [back, straight]) {
      assert(pass.stepsSeen && pass.cleared, 'Announce arrival only after clearing the steps');
      assert(pass.done && pass.steps >= 61 && pass.steps <= 174);
      assert(pass.angle < 0.068 && pass.speed < 2.72);
      assert(pass.crossing?.inwards > 0.83 && pass.crossing?.down > 0.065);
      assert(pass.crossing.locked && pass.crossing.open > 0.99);
    }
  },
  { viewport: { width: 733, height: 491 } },
  false,
  false,
);
