import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import './traction.mjs';

await shift(async (p) => {
  await p.evaluate(() => {
    const { city: c, input, run, draw } = waypoint;
    c.selected = 0;
    c.sky = 1;
    c.choose();
    Object.assign(window, {
      c,
      input,
      run,
      draw,
      a: (k) => input.onAction(k),
      ok: (t, msg) => {
        if (!t) throw Error(msg);
      },
    });
  });
  const launch = p.locator('[data-city="operator"]');
  assert.equal(await launch.count(), 1, 'No operator shift in Dispatch');
  await launch.click();
  await p.evaluate(() => {
    const d = c.duty,
      { operation: op, bus: b, gear: m } = d;
    Object.assign(window, { d, op, b, m });
    ok(op.detailed && op.panel && d.setBrake && !m.engine && m.range === 'N', 'Cold start');
    a('doors');
    run(0.5);
    ok(d.status === 'parked' && !d.model.doors, 'No startup test');
    ok(d.time === 0, 'Passengers penalised the driver before sign on');
  });
  await p.keyboard.press('3');
  await p.evaluate(() => {
    run(0.7);
    ok(!m.engine && m.rpm > 0, 'Starter motor must turn over');
    run(2);
    ok(m.engine && m.rpm > 640, 'No ignition');
    const before = m.psi;
    input.stick.hold = true;
    run(1);
    ok(m.cylinder > 74 && before - m.psi > 1.55 && !op.checked, 'Need to release after applying service brake');
    input.stick.hold = false;
    run(0.4);
    ok(op.checked && m.cylinder < 1, 'Service brake did not release');
    a('doors');
    input.stick.forward = 1;
    run(32, () => d.parked);
    ok(d.status === 'loading' && d.coach.seated && b.locked && b.v === 0, 'Boarding under full throttle');
    a('selectD');
    ok(m.range === 'N', 'Selected D with door open');
    a('doors');
    run(4);
    ok(d.index === 1 && d.setBrake, 'Lost handbrake on sign-on');
    a('slow');
    run(1);
    ok(b.v === 0 && d.setBrake, 'Released with an open throttle');
    input.clear();
  });
  await p.keyboard.press('6');
  await p.evaluate(() => {
    ok(m.range === 'D', 'Interlocked whilst secured');
    a('slow');
    run(1.9);
    ok(
      /* The first stop is on a 2.9% grade. */ !d.setBrake && b.v > 0.04 && b.v < 0.7,
      'No torque converter creep ' +
        JSON.stringify({
          v: b.v,
          grade: b.pitch,
          setBrake: d.setBrake,
          brake: b.brake,
          locked: b.locked,
          flash: d.flash,
          range: m.range,
        }),
    );
    input.stick.forward = 1;
    c.training = false;
    c.steering = true;
    run(4.2);
    const v = b.v;
    a('selectR');
    a('starter');
    a('knee');
    a('ramp');
    ok(v > 2.9 && m.range === 'D' && m.engine && op.ramp === 0 && b.kneel === 0, 'Unsafe control changed in motion');
    input.stick.hold = true;
    run(2);
    ok(!b.v && b.brake > 0.99 && !b.backing, 'Emergency priority');
    input.clear();
    input.stick.back = 1;
    run(0.9);
    ok(!b.v && !b.backing, 'Service selected reverse');
    a('selectR');
    input.clear();
    input.stick.forward = 0.5;
    run(1);
    ok(
      b.v < -0.3 && b.backing,
      'R on the selector failed ' +
        JSON.stringify([
          b.v,
          b.backing,
          m.range,
          b.throttle,
          b.brake,
          d.setBrake,
          b.pitch,
          d.flash,
          d.guidance.color,
          d.safety,
        ]),
    );
    input.stick.hold = true;
    run(1);
    input.clear();
    a('slow');
    a('selectN');
    a('starter');
    run(2);
    ok(!m.engine && m.rpm === 0, 'Shutdown while secured');
    for (let i = 0; i < 16; i++) {
      input.stick.hold = true;
      run(0.22);
      input.stick.hold = false;
      run(0.22);
    }
    ok(m.spring && m.warning, 'Drained circuits did not lock');
    a('starter');
    input.stick.forward = 1;
    run(2.1);
    a('selectD');
    a('slow');
    run(1);
    ok(m.range === 'N' && !b.v, 'Low air interlock');
    input.clear();
    run(64, () => !m.spring && m.available > 96);
    ok(m.available > 96 && !m.spring, 'Cannot recover air');
    for (const key of ['wiper', 'hazards', 'beam', 'vent', 'retard']) a(key);
    run(0.3);
    draw();
    ok(op.wiper !== 1 && op.hazards && m.retarder === 1, 'Auxiliary controls inactive');
  });
  // Silas also starts from cold. Hand control back to Evelyn at the
  // assisted-access stop, check the actual moving floor and guard edges.
  const summary = await p.evaluate(() => {
    c.start(0, 1, 7, undefined, true);
    const d = c.duty,
      { operation: op, bus: b, gear: m, coach } = d,
      person = coach.company.access;
    Object.assign(window, { d, op, b, m });
    ok(person && !op.checked && !m.engine, 'No accessible trip');
    a('bags');
    run(580, () => d.index === person.from && d.status === 'loading');
    ok(d.index === person.from && d.status === 'loading', 'Relief never made the assistance pickup');
    a('bags');
    run(1.6);
    ok(op.access && !op.ready && coach.waiting > 0 && d.model.doors === 1, 'Rider walked across an unextended plate');
    const y = () => {
      const p = new waypoint.THREE.Vector3(1.22, 0.44, -4.45);
      return d.model.cabin.localToWorld(p).y;
    };
    const high = y();
    a('ramp');
    run(0.6);
    ok(!op.ramp, 'Plate before kneel');
    a('knee');
    run(1.85);
    const low = y();
    ok(b.kneel === 1 && high - low > 0.062 && high - low < 0.17, 'Kneel should lower the actual body ' + (high - low));
    a('ramp');
    run(0.73);
    ok(op.ramp > 0 && op.ramp < 1 && !op.ready && coach.waiting > 0, 'Plate motion');
    run(2);
    draw();
    ok(op.ready && op.ramp === 1 && d.model.body.getObjectByName('Front bridge plate')?.visible, 'Missing plate');
    a('ramp');
    a('knee');
    a('doors');
    input.stick.forward = 1;
    run(2);
    ok(op.ramp === 1 && b.kneel === 1 && d.model.doors === 1 && !b.v, 'Unsafe stow');
    input.clear();
    run(70, () => coach.clear);
    ok(coach.clear && b.locked, 'Passengers cannot clear');
    a('ramp');
    run(2.5);
    ok(op.ramp === 0 && b.kneel === 1, 'Stow plate first');
    a('knee');
    run(3);
    ok(b.kneel === 0 && !op.ramp, 'Restored ride height');
    if (d.status === 'loading') a('doors');
    run(4);
    ok(d.index === person.from + 1, 'No departure');
    a('bags');
    run(2000, () => d.index === d.stages && d.parked);
    ok(d.parked && d.index === d.stages && !d.missed && !d.red && !d.crashes, 'Ghost unable to finish operator shift');
    ok(op.assisted >= 2, 'No assisted alighting');
    ok(coach.boardings === coach.exits, 'Left someone behind');
    return {
      pickup: person.from,
      dropoff: person.to,
      low,
      high,
      assisted: op.assisted,
      delivered: coach.exits,
      litres: m.litres,
    };
  });
  console.log('Cold start, two drivers, access, gearbox, air recovery and all stops', summary);
});
