// A change of gaze during a crossing once chose the opposite half-circle
// on the next frame. Pan through that exact orientation on both journeys.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(
  async page => {
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    await page.evaluate(() => {
      waypoint.run(10);
      waypoint.draw();
    });
    await page.keyboard.press('q');
    await page.evaluate(() => {
      const g = waypoint,
        f = g.city.duty.foot;
      g.run(110, () => f.walk.active);
      g.draw();
    });
    const travel = async entering =>
      page.evaluate(entering => {
        const g = waypoint,
          c = g.city,
          d = c.duty,
          f = d.foot,
          cam = c.street.camera;
        const eye = cam.position.clone(),
          rot = cam.quaternion.clone(),
          turn = new g.THREE.Vector3();
        const route = c.night.frame?.number;
        let arc = 0,
          pace = 0,
          steps = 0,
          distance = 0,
          panError = 0,
          drag = 0;
        let prev = 0;
        const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
        for (let i = 0; i < 200 && f.crossingStep; i++) {
          const pan = Math.abs(f.path) < 0.68 && drag < (entering ? 22 : 26);
          if (pan) {
            g.input.lookX += entering ? 0.024 : -0.051;
            drag++;
          }
          g.run(1 / 60);
          g.draw();
          steps++;
          const move = cam.position.distanceTo(eye);
          distance += move;
          pace = Math.max(pace, move * 60);
          arc = Math.max(arc, rot.angleTo(cam.quaternion));
          cam.getWorldDirection(turn);
          const yaw = Math.atan2(-turn.x, -turn.z);
          if (pan && drag > 1)
            panError = Math.max(panError, Math.abs(wrap(yaw - prev) - (entering ? 0.024 : -0.051)));
          prev = yaw;
          eye.copy(cam.position);
          rot.copy(cam.quaternion);
        }
        return {
          arc,
          pace,
          distance,
          panError,
          drag,
          steps,
          street: f.walk.active,
          same: route === c.night.frame?.number,
          guide: f.crossingStep,
        };
      }, entering);
    const down = await travel(false);
    await page.evaluate(() => {
      const g = waypoint,
        d = g.city.duty;
      // Turn away from the bus before requesting the step. The shortest
      // way round now crosses the wrap boundary during a gentle left pan.
      g.input.lookX = -2.309 + d.bus.yaw - d.foot.walk.yaw;
      g.run(0.123);
      g.draw();
    });
    await page.keyboard.press('e');
    const up = await travel(true);
    console.log({ down, up });
    assert(down.street && !up.street);
    for (const p of [up, down]) {
      assert(p.steps > 45 && p.steps < 163 && !p.guide && p.same);
      assert(p.arc < 0.086, 'Do not flip across the far side of the angle');
      assert(p.drag >= 20 && p.panError < 0.0025, 'Panning should take over the look');
      assert(p.distance > 2.5 && p.distance < 3.6);
      assert(p.pace < 2.72, 'Walk through the door at a brisk human stride');
    }
  },
  { viewport: { width: 722, height: 514 } },
  false,
  false,
);
