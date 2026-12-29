// A rank on the last stretch of Fifth. If a stopped car is too close
// to let a cab rejoin, it has right of way past the rank even on green.
// A through bus in the kerb lane waits for the actual rear bumper.
import { serveTests } from './album-server.mjs';
import assert from 'node:assert/strict';

await serveTests(async (load) => {
  const { alignment, services } = await load('../manhattan/line');
  const { lights, lamp } = await load('../manhattan/schedule');
  const { Platoon, motor } = await load('../manhattan/flow');
  const { TaxiStand, Hire } = await load('../manhattan/taxiStand');
  const { contact } = await load('../world/colliders');
  const line = services[1],
    r = alignment(line),
    plan = lights(line, r);
  const lane = new Platoon(r, plan, 4);
  const at = 1427.86004889044;
  const stand = (lane.stand = new TaxiStand(r, plan, 4));
  const stop = stand.stops.find((x) => Math.abs(x.s - at) < 0.1);
  assert.ok(stop, 'Rank missing on Fifth, nearest ' + Math.min(...stand.stops.map((k) => Math.abs(k.s - at))));
  const s = 1415.19543714124;
  const lat = 4.749824;
  const next = plan.find((f) => f.s > at);
  const shape = (c) => ({ x: c.x, z: c.z, hx: 0.91, hz: c.kind === 'van' ? 2.28 : 2.14, yaw: c.yaw });
  const box = r.offset(s, lat);
  const bus = { x: box.x, z: box.z, hx: 1.28, hz: 5.64, yaw: box.yaw };
  function wait(distance, offset, hz, v = 0) {
    stand.active.clear();
    const cab = motor(2, 'taxi', at - offset, 10.7);
    const follower = motor(1, 'van', cab.s - distance, 10.7);
    follower.v = v;
    const fare = (cab.trip = new Hire(stop, cab, true, 9));
    Object.assign(fare, { phase: 'rank', seconds: 632, elapsed: 640, taken: true });
    cab.indicating = -1;
    stand.active.add(fare);
    lane.cars.splice(0, lane.cars.length, follower, cab);
    // Wet road. Deliberately straddle the next green cycle.
    let green = 0,
      join = -1,
      blocked = 0;
    for (let frame = 0; frame < hz * 82; frame++) {
      const time = 14228.53333 + frame / hz;
      lane.step(time, 1 / hz, s, lat, 0, undefined, false);
      if (lamp(next, time) === 'green') green++;
      assert.ok(!contact(shape(follower), shape(cab)), 'Side collision ' + [distance, offset, hz, v, frame]);
      assert.ok(!contact(shape(follower), bus), 'Cut across waiting bus');
      assert.ok(!contact(shape(cab), bus), 'Taxi reversed into coach');
      if (fare.phase === 'out' && join < 0) join = frame / hz;
      const current = stand.read(s, lat, true);
      if (current && current.safe < 0.2) blocked++;
      if (!cab.trip) {
        assert.ok(join >= 0);
        return { join, blocked: blocked / hz };
      }
    }
    assert.fail(
      'Taxi never merged. ' +
        JSON.stringify({
          hz,
          distance,
          offset,
          v,
          green,
          phase: fare.phase,
          left: r.delta(follower.s, at),
          dv: follower.v,
        }),
    );
  }
  const p = wait(8.05, 0.017699, 60);
  console.log('13P blocked merge', p);
  let tests = 0,
    longest = 0;
  for (const hz of [15, 30, 60, 120])
    for (const offset of [0.0, 0.017699, 0.0249]) {
      for (const distance of [
        6.5, 7.96, 7.99, 8, 8.01, 8.04, 8.05, 8.07, 8.0999, 8.1001, 8.11, 8.5, 9, 10, 10.5, 11, 13, 22,
      ]) {
        for (const v of [0, 0.19, 1, 3.7]) {
          const { join } = wait(distance, offset, hz, v);
          longest = Math.max(longest, join);
          tests++;
        }
      }
    }
  console.log(tests, 'merge cases, longest wait', longest);
});
