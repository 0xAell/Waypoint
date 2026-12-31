import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async (p) => {
  await p.evaluate(() => {
    const { city: c, input, run, draw } = waypoint;
    c.start(0, 0, 91);
    const d = c.duty,
      b = d.bus;
    Object.assign(window, {
      c,
      d,
      b,
      a: (key) => input.onAction(key),
      run,
      draw,
      input,
      land() {
        // A turn on the inner step takes longer than a straight descent.
        // Check the entire crossing and the first actionable tick.
        const duty = c.duty, foot = duty.foot;
        let count = 0;
        run(1 / 60);
        while (foot.crossingStep && count++ < 154) {
          window.ok(duty.bus.locked && duty.model.stepwells.front > .99, 'Bus moved on steps');
          window.ok(!foot.prompt, 'Inert action before clearing the sill');
          run(1 / 60);
        }
        window.ok(!foot.crossingStep, 'Crossing did not finish');
      },
      ok(x, s) {
        if (!x) throw Error(s + ' at ' + [d.index, d.status, d.relief.position, b.v]);
      },
    });
  });
  const key = async (k) => p.keyboard.press(k);
  await key('b');
  await key('q');
  assert.equal(await p.evaluate(() => d.relief.exitRequested), true, 'Q calls for the next open stepwell');
  await key('q');
  assert.equal(await p.evaluate(() => d.relief.exitRequested), false, 'Cancel before the coach is ready');
  await p.evaluate(() => {
    run(38, () => d.index === 1 && d.bus.v >= 2);
    ok(d.index === 1, 'No service');
    a('exit');
    run(0.4);
    ok(d.relief.position === 'aisle' && d.relief.exitRequested, 'Walking out of moving bus');
    const walk = d.foot.walk,
      start = walk.start;
    let blocked = false;
    walk.start = () => {
      blocked = true;
      return false;
    };
    run(140, () => blocked);
    ok(
      blocked && !walk.active && d.relief.position === 'aisle' && !d.relief.exitRequested && d.bus.locked,
      'trapped beside unreachable door',
    );
    walk.start = start;
    a('exit');
    run(140, () => d.relief.position === 'street');
    ok(d.foot.walk.canBoard, 'No access to the bus at the landing');
    draw();
    ok(!d.foot.prompt, 'Boarding was offered during the step down while E is ignored');
    ok(document.querySelector('.ms-walk [data-city=doors]').hidden, 'Inert board button shown');
    run(0.3);
    ok(!d.foot.prompt && d.foot.crossingStep, 'Prompt during the continuous descent');
    land();
    ok(d.foot.prompt === 'Board bus', 'Missing first usable action at the step');
    draw();
    ok(d.relief.position === 'street' && d.foot.walk.active, 'Failed to walk into the city');
    ok(d.parked && b.locked && d.coach.clear && d.model.doors > 0.98, 'Driver collided with passengers');
    Object.assign(window, {
      walk: d.foot.walk,
      parked: [b.x, b.z, b.yaw, d.index, d.time, d.coach.seated],
      now: d.roadTime,
    });
  });
  const street = await p.evaluate(() => [walk.place, walk.distance, walk.hint]);
  console.log('Stepped off at', street);
  for (const k of ['b', 'y', 't', 'l', 'h', 'x', 'g', 'q']) await key(k);
  await p.evaluate(() => {
    ok(!waypoint.journey.active && d.relief.position === 'street' && !d.queued, 'Button moved driver off street');
    input.lookX = 1.48;
    run(0.1);
  });
  await p.keyboard.down('w');
  const h = await p.evaluate(() => {
    run(4);
    draw();
    ok(walk.distance > 4, 'Foot controls did not move player');
    ok(Math.abs(c.street.camera.position.x - walk.x) < 0.1, 'Camera left at bus');
    return walk.hint;
  });
  console.log('Driver on break', h);
  await key('Escape');
  await p.keyboard.up('w');
  await p.evaluate(() => {
    const pos = [walk.x, walk.z, d.roadTime].join();
    run(6);
    ok(pos === [walk.x, walk.z, d.roadTime].join(), 'Duty advanced during pause');
  });
  await key('Escape');
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() => {
    run(70);
    draw();
    ok(
      parked.join() === [b.x, b.z, b.yaw, d.index, d.time, d.coach.seated].join() && d.roadTime > now + 72,
      'Moved coach or charged the driver for a relief',
    );
  });
  await p.locator('.ms-walk [data-city=reset]').click();
  await p.evaluate(() => {
    ok(walk.returning, 'Home guide failed to start');
    run(45, () => walk.canBoard && !walk.returning);
    run(0.22);
    draw();
    ok(walk.canBoard, 'Home guide missed the stepwell');
  });
  await p.locator('.ms-walk [data-city=doors]').click();
  await p.evaluate(() => {
    ok(!walk.active && d.relief.position === 'aisle', 'No way back in');
    ok(!d.foot.prompt, 'Offered to get off while still climbing the steps');
    land();
    ok(d.foot.prompt === 'Get off', 'No exit prompt once back on board');
    a('exit');
    land();
    ok(d.relief.position === 'street', 'Locked in after first walk');
    a('doors');
    land();
    ok(d.relief.position === 'aisle', 'No way back in on second walk');
    a('camera');
    run(0.48);
    input.stick.forward = 1;
    run(2.9);
    ok(d.foot.z > -0.25, 'Cannot walk down physical aisle');
    input.stick.forward = 0;
    a('bags');
    run(0.15);
    ok(d.relief.position === 'wheel' && !input.controls().throttle, 'Driver handover left gas applied');
    draw();
    const old = d.foot.walk;
    c.start(1, 2, 7);
    run(0.13);
    draw();
    ok(!old.active && !c.duty.foot.walk.active && c.duty.relief.position === 'wheel', 'Street carried between duties');
  });
  await p.evaluate(() => {
    Object.assign(window, { d: c.duty });
    a('bags');
    run(60, () => d.status === 'closing' && d.model.doors < 0.45);
    ok(d.status === 'closing', 'Did not close');
    const count = d.coach.boardings;
    a('exit');
    run(1.9);
    ok(
      d.index === 0 && d.relief.position === 'street' && count === d.coach.boardings,
      'Last second request counted passengers twice',
    );
    if(d.foot.crossingStep) land();
    a('doors');
    a('doors');
    ok(d.relief.position === 'aisle', 'Double tap ejected the driver');
    land();
  });
  await p.keyboard.down('w');
  await key('b');
  // Browsers keep generating keydowns after handing control back.
  await p.keyboard.down('w');
  assert.equal(await p.evaluate(() => input.controls().throttle), 0, 'Held walk became accelerator');
  await p.keyboard.up('w');
  await p.keyboard.down('w');
  assert.equal(await p.evaluate(() => input.controls().throttle), 1, 'Throttle failed to re-arm');
  await p.keyboard.up('w');
  await p.evaluate(() => {
    a('bags');
    input.stick.forward = 1;
    a('bags');
    input.controls(); // simulation tick before the next controller poll
    input.stick.forward = 0.9;
    ok(input.controls().throttle === 0, 'Held trigger became accelerator');
    input.stick.forward = 0;
    input.controls();
    input.stick.forward = 0.82;
    ok(input.controls().throttle === 0.82, 'Trigger never resets');
  });
  console.log('Two waits, same riders, phone return, passage down aisle and a new duty');
});
