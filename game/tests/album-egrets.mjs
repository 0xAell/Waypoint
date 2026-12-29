import assert from 'node:assert/strict';
import { serveTests } from './album-server.mjs';
await serveTests(async (load) => {
  const { dawn } = await load('reed-flight');
  let maxSpeed = 0,
    maxWing = 0,
    lift = 0,
    travel = 0,
    n = 0;
  for (const parity of [0, 1, 2, 3])
    for (const bird of [0, 1, 2]) {
      let was, first;
      let moving = 0,
        gliding = 0;
      for (let i = 0; i < 15400; i++) {
        const t = i / 60;
        const p = dawn(t, bird, parity);
        if (!i) first = p;
        assert(Object.values(p).every(Number.isFinite), 'Pose');
        assert(p.trip >= 0 && p.trip <= 1);
        assert(p.height > 0.36 && p.height < 12);
        if (was) {
          const speed = (p.trip - was.trip) * 240 * 60;
          assert(speed > -0.00005);
          maxSpeed = Math.max(maxSpeed, speed);
          if (speed > 2) moving++;
          if (speed > 9 && Math.abs(p.stroke - was.stroke) < 0.001) gliding++;
          assert(Math.abs(p.height - was.height) < 0.09);
          maxWing = Math.max(maxWing, Math.abs(p.stroke - was.stroke));
        }
        was = p;
        lift = Math.max(lift, p.height);
        n++;
      }
      travel += was.trip;
      assert.equal(first.trip, 0);
      assert.equal(was.trip, 1);
      assert.ok(was.height < 0.62);
      assert(moving > 1500 && gliding > 70);
      assert.deepEqual(dawn(0, bird, parity, true), dawn(153, bird, parity, true));
    }
  assert(maxSpeed < 14 && maxWing < 0.281 && lift > 5);
  console.log(
    n,
    'poses. Completed crossings',
    travel,
    'max speed m/s',
    maxSpeed.toFixed(3),
    'largest wing rotation per frame',
    maxWing.toFixed(3),
  );
});
