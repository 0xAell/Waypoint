import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async (p) => {
  const frame = await p.evaluate(() => {
    const { city: c, input, draw, run } = waypoint;
    c.start(0, 0, 91);
    const d = c.duty,
      f = d.foot,
      ctx = () => d.coach.company.context;
    const key = (action) => input.onAction(action);
    run(0.1);
    const wheel = ctx().y ?? null;
    key('bags');
    const controls = input.controls.bind(input);
    f.angle = 0;
    input.controls = () => ({ steer: -1, throttle: 0, brake: 0, reverse: 0 });
    run(0.88);
    input.controls = controls;
    const aisle = { x: ctx().x, y: ctx().y, z: ctx().z };
    f.standing = 0.61;
    run(0.7);
    key('doors');
    run(0.78);
    const seated = ctx().y ?? null;
    key('exit');
    run(60, () => f.walk.active);
    run(2.6, () => !f.crossingStep);
    if (f.crossingStep) throw Error('Still on the step');
    draw();
    const eye = d.model.body.worldToLocal(c.street.camera.position.clone());
    const { x, y, z, quiet, position } = ctx();
    return { wheel, aisle, seated, eye: eye.toArray(), street: { x, y, z, quiet, position } };
  });
  assert.ok(frame.aisle.x < 0.205, 'Looking into the occupant of the right front seat at ' + frame.aisle.x);
  assert.ok(Math.abs(frame.wheel - 1.843) < 0.001);
  assert.ok(Math.abs(frame.aisle.y - 2.047) < 0.017);
  assert.ok(Math.abs(frame.seated - 1.657) < 0.01);
  assert.equal(frame.street.position, 'street');
  assert.equal(frame.street.quiet, false);
  for (const [i, k] of ['x', 'y', 'z'].entries())
    assert.ok(Math.abs(frame.street[k] - frame.eye[i]) < 0.03, 'Local street gaze on ' + k);
  console.log('Aisle clearance and eyes at the wheel, walking, seated and just outside', frame);
});
