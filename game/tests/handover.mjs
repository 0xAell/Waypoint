import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async (p) => {
  await p.evaluate(() => {
    const { city: c, input, run, draw } = waypoint;
    c.start(0, 0, 7);
    c.training = false;
    c.steering = false;
    Object.assign(window, { c, d: c.duty, input, run, draw, a: (k) => input.onAction(k) });
  });
  await p.keyboard.press('b');
  assert.equal(
    await p.evaluate(() => d.relief?.position),
    'aisle',
    'Standing up must transfer control in the same coach',
  );
  const summary = await p.evaluate(() => {
    const ok = (yes, msg) => {
      if (!yes) throw Error(msg);
    };
    Object.assign(window, { ok });
    const { bus: b, coach, relief: r } = d;
    ok(c.live && !waypoint.journey.active, 'The physical saloon is part of the running street');
    run(2);
    draw();
    const m = d.model,
      ghost = m.body.getObjectByName('Silas March');
    ok(ghost?.visible && !m.driver.visible, 'A different driver must occupy the seat');
    const face = ghost.getObjectByName('Silas · portrait');
    ok(face?.visible, 'The relief driver has no visible head');
    const coat = [];
    ghost.traverse((obj) => {
      if (obj.isMesh && obj.material.transparent && obj.material.opacity < 1) coat.push(obj);
    });
    ok(coat.length >= 6, 'The old conductor must be translucent, including the gloves');
    const screen = new waypoint.THREE.Vector3();
    face.getWorldPosition(screen);
    screen.project(c.street.camera);
    ok(
      Math.abs(screen.x) < 0.93 && Math.abs(screen.y) < 0.92 && Math.abs(screen.z) < 1,
      'The first step should look back toward the driver at the wheel',
    );

    ok(d.status === 'loading' && b.locked && d.model.doorTarget === 1, 'Operator did not open the doors before moving');
    a('bags');
    ok(r.position === 'wheel' && !d.queued, 'Returning during boarding must cancel any pending departure');
    run(26);
    draw();
    ok(!ghost.visible && m.driver.visible, 'Both operators are still present after sitting');
    ok(
      coat.every((obj) => !obj.castShadow),
      'Ghost shadow on the road',
    );

    ok(d.status === 'loading' && coach.clear && b.locked, 'Ghost still in control');
    a('bags');
    run(0.12);
    const responses = coach.company.responses;
    ok(responses.length === coach.seated && responses.length > 1, 'The service lost its cast');
    ok(
      responses.every((seat) => ['handover', 'again'].includes(seat.event)),
      'Passengers missed the change of driver',
    );
    const reactions = new Set(responses.map((seat) => seat.reaction));
    ok(reactions.size === responses.length, 'Passengers all did the same thing');
    input.stick.steer = 1;
    input.stick.back = 1;
    run(100, () => b.v > 4);
    ok(b.v > 4 && d.index === 1, 'First departure failed');
    draw();
    a('pause');
    const time = d.time;
    run(25);
    ok(time === d.time && d.relief.position === 'aisle', 'Handover clock advanced during pause');
    a('pause');
    // Hand back a moving, occupied bus without changing its velocity.
    const pos = b.x,
      speed = b.v;
    a('bags');
    ok(
      r.position === 'wheel' && b.x === pos && b.v === speed && !c.training && !c.steering,
      'Takeover reset the bus or the controls',
    );
    input.stick.hold = true;
    run(6);
    ok(Math.abs(b.v) < 0.02, 'The service brake was not returned to Evelyn');
    a('bags');
    run(400, () => d.index === 3);
    ok(
      d.index === 3 && d.calls.length === 3 && r.metres > 250,
      'Relief service stalled ' + JSON.stringify([d.index, d.status, b.v, d.guidance, d.gap]),
    );
    const tally = {
      entered: coach.boardings,
      left: coach.exits,
      seated: coach.seated,
      count: d.calls.length,
      exact: d.exact,
      red: d.red,
      crashes: d.crashes,
    };
    return tally;
  });
  assert.equal(summary.entered - summary.left, summary.seated);
  assert.equal(summary.exact, summary.count);
  assert.equal(summary.crashes + summary.red, 0);
  console.log('Handover after boarding and in motion', summary);
  await p.evaluate(() => {
    const { journey: j } = waypoint;
    a('rear');
    ok(j.active && j.phase === 'walk' && c.page === 'inside', 'The Long Aisle is inaccessible');
    const t = d.time;
    run(4);
    ok(d.time > t + 3.9, 'Street froze behind the Long Aisle');
    j.pause(true);
    const frozen = d.time;
    run(3);
    ok(frozen === d.time, 'Pause failed in the Long Aisle');
    j.pause(false);
    draw();
  });
  await p.locator('.back-cab').click();
  await p.evaluate(() => {
    run(0.15);
    draw();
    ok(c.live && d.relief.position === 'wheel' && d.index === 3, 'Wrong run after leaving the Long Aisle');
    a('bags');
  });
  for (let i = 3; i <= (await p.evaluate(() => d.stages)); i++) {
    await p.evaluate((i) => {
      run(260, () => d.index === i && d.status === 'loading' && d.parked);
      ok(
        d.index === i && d.parked && d.bus.locked,
        'Unserved stop ' + i + ' ' + JSON.stringify([d.status, d.index, d.bus.v, d.gap, d.guidance]),
      );
    }, i);
  }
  const finish = await p.evaluate(() => {
    const { bus: b } = d;
    const before = d.time,
      road = d.roadTime;
    run(80);
    ok(d.active && d.coach.seated === 0 && c.live && d.status === 'loading', 'Lost the player at the terminus');
    ok(b.locked && d.time < before + 0.1 && d.roadTime > road + 79, 'Terminal wait is a protected layover');
    a('bags');
    a('doors');
    run(4);
    ok(!d.active && c.log.length === 1, 'Unable to sign off after the handover');
    const q = c.log[0];
    return {
      passengers: d.boardings.length,
      served: q.aboard,
      missing: q.missed,
      red: q.red,
      crashes: q.crashes,
      meters: q.reliefMetres,
    };
  });
  assert.equal(finish.passengers, finish.served);
  assert.equal(finish.missing + finish.red + finish.crashes, 0);
  assert.ok(finish.meters > 2400);
  console.log('Terminal layover, passenger accounting and sign-off', finish);
});
