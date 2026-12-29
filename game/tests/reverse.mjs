import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (page) => {
  await page.evaluate(() => {
    const { city: c, run, draw } = waypoint;
    c.start(0, 0, 7, undefined, true);
    const d = c.duty;
    Object.assign(window, { c, d, b: d.bus, eye: d.clearance, run, draw });
  });
  assert.equal(await page.evaluate(() => !!eye), true, 'Reversing camera lacks clearance survey');
  const result = await page.evaluate(() => {
    const ok = (a, s) => {
      if (!a) throw Error(s);
    };
    c.act('starter');
    run(2);
    c.act('brakeTest');
    run(2);
    c.act('doors');
    run(35, () => d.parked);
    c.act('doors');
    run(4);
    c.act('selectR');
    run(0.2);
    draw();
    ok(eye.reversing && d.gear.range === 'R' && d.setBrake, 'Select R before releasing park');
    const ref = document.querySelector('.ms-clearance');
    ok(
      ref && !ref.hidden && ref.querySelector('path')?.getAttribute('d')?.includes('L'),
      'No projected limits in rear camera',
    );
    const near = d.bus.toWorld(0.35, 0, 8.28);
    const target = d.district.col.post(near.x, near.z, 0.19, 'metal');
    run(0.15);
    draw();
    ok(eye.distance >= 2.1 && eye.distance < 2.7, 'Rear wall ' + eye.distance);
    target.disabled = true;
    run(0.2);
    draw();
    ok(eye.distance > 3, 'Gone object still blocking');
    const angle = eye.curve(7, 0.6),
      reflected = eye.curve(7, -0.6),
      straight = eye.curve(7, 0);
    ok(
      Math.abs(straight.x) < 1e-6 && Math.abs(angle.x + reflected.x) < 1e-4 && angle.x < -1.4,
      'Reversing arc not symmetric',
    );
    const human = { ...b.toWorld(0.21, 0, 6.99), dir: 0, progress: 0.6, curb: 0 };
    const original = eye.crossers;
    eye.crossers = () => [human];
    c.act('slow');
    waypoint.input.stick.forward = 1;
    run(3);
    ok(b.v === 0 && eye.person && eye.hold, 'Backed into crossing');
    const wait = eye.distance;
    eye.crossers = original;
    run(1.5);
    ok(b.v === 0 && eye.hold, 'Uncommanded acceleration after a pedestrian came through');
    waypoint.input.clear();
    run(0.5);
    waypoint.input.stick.forward = 0.66;
    run(1);
    ok(!eye.hold && b.v < -0.18, 'No reverse after deliberate release');
    waypoint.input.stick.hold = true;
    run(1);
    waypoint.input.clear();
    c.act('slow');
    c.act('selectD');
    run(0.3);
    draw();
    ok(!eye.reversing && ref.hidden, 'Guides stayed on cab mirror');
    return { distance: wait, arc: angle.x };
  });
  console.log('Selected R, curb arc, live obstacles and pedestrian brake reset', result);
});
