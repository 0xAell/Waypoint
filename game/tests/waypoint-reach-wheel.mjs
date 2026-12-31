// Walk up to March and choose the driver's seat from the wheel itself.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(
  async page => {
    await page.locator('.wp-play').click();
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    const run = dt =>
      page.evaluate(t => {
        waypoint.run(t);
        waypoint.draw();
      }, dt);
    await run(0.63);
    await page.keyboard.down('s');
    await run(0.69);
    await page.keyboard.up('s');
    const reach = await page.evaluate(async () => {
      const { city: c, THREE: T } = waypoint;
      const d = c.duty,
        cam = c.street.camera,
        wheel = d.model.wheel;
      const { helm } = await import('/src/bus/stalks.ts');
      waypoint.run(0.41);
      d.foot.atRear(0.053, -3.874, 0.911, -0.369, 2.047, 70);
      waypoint.run(0.13);
      waypoint.draw();
      const buttons = c.night.saloon.cabinets.buttons;
      const point = (p, node = wheel) => {
        const t = new T.Vector3(...p).applyMatrix4(node.matrixWorld).project(cam);
        const x = ((t.x + 1) * innerWidth) / 2,
          y = ((1 - t.y) * innerHeight) / 2;
        return { x, y, hit: buttons.hit(d, cam, x, y) === 'wheel' };
      };
      const rim = Array.from({ length: 24 }, (_, i) => {
        const a = (i * Math.PI) / 12;
        return point([helm.radius * Math.cos(a), helm.radius * Math.sin(a), 0]);
      });
      return {
        rim,
        song: c.night.frame?.number,
        centre: point([0, 0, 0.031]),
        beyond: point([helm.radius + 0.133, 0, 0]),
        cap: point([0, 0.122, 0], d.model.body.getObjectByName('Silas · portrait')),
      };
    });
    console.log('Rim', reach.rim.filter(p => p.hit).length, 'of', reach.rim.length);
    assert(reach.centre.hit && reach.cap.hit, 'Both driver and horn pad');
    assert(!reach.beyond.hit, 'No press beside the wheel');
    for (const p of reach.rim) assert(p.hit, 'Every visible spoke and grip should give control');
    const { x, y } = reach.rim[0];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 23, y + 6, { steps: 4 });
    await page.mouse.up();
    await run(0.14);
    assert(
      !(await page.evaluate(() => waypoint.city.night.returnWalk.active)),
      'A look drag leaves March at the wheel',
    );
    // The drag moved the projection. Take hold where the grip now is.
    const at = await page.evaluate(() => {
      const { city: c, THREE: T } = waypoint,
        wheel = c.duty.model.wheel;
      const t = new T.Vector3(0.23, 0, 0).applyMatrix4(wheel.matrixWorld).project(c.street.camera);
      return [((t.x + 1) * innerWidth) / 2, ((1 - t.y) * innerHeight) / 2];
    });
    await page.mouse.click(...at);
    await run(0.14);
    assert(
      await page.evaluate(() => waypoint.city.night.returnWalk.active),
      'The right grip starts the handover',
    );
    const end = await page.evaluate(() => {
      const g = waypoint,
        c = g.city,
        d = c.duty;
      const song = c.night.frame?.number;
      let before = d.bus.steer,
        step = 0,
        jump = 0, turn = 0;
      const camera = c.street.camera;
      const eye = camera.position.clone();
      const beforeAngle = camera.quaternion.clone();
      for (let i = 0; i < 360 && d.relief.operating; i++) {
        g.run(1 / 60);
        step = Math.max(step, Math.abs(before - d.bus.steer));
        g.draw();
        jump = Math.max(jump, eye.distanceTo(camera.position));
        turn = Math.max(turn, beforeAngle.angleTo(camera.quaternion));
        eye.copy(camera.position);
        beforeAngle.copy(camera.quaternion);
        before = d.bus.steer;
      }
      g.draw();
      return { song, step, jump, turn, role: d.relief.position, same: c.night.frame?.number === song };
    });
    console.log(end);
    assert.equal(end.role, 'wheel');
    assert.equal(end.song, reach.song);
    assert(end.same);
    assert(end.step < 0.061, 'No steering reset');
    assert(end.jump > .004 && end.jump < .075, 'Walk in without a cut');
    assert(end.turn > .005 && end.turn < .065, 'Turn to the road without snapping');
  },
  {},
  false,
  false,
);
