import assert from 'node:assert/strict';

export async function parcels(server) {
  const { BackStep, footOffset, floorHeight, halts, usable } = await server.ssrLoadModule('/src/inside/backStep.ts');
  const { Dispatch, sidings } = await server.ssrLoadModule('/src/inside/dispatch.ts');
  const { Walker, dry, path } = await server.ssrLoadModule('/src/inside/quays.ts');
  const maybe = [1 / 30, 1 / 60, 1 / 120, 1 / 48];
  let runs = 0,
    steps = 0,
    brakingError = 0,
    worst = 0,
    joint = 0,
    waitTime = 0;
  const sound = (s) => {
    if (s === 'track') joint++;
  };
  const arc = (n) => (n < 0 ? -1 : n > 0 ? 1 : 0);
  for (const stage of [1, 2, 3]) {
    for (const [a, h] of halts.entries()) {
      assert.equal(usable(stage, a), a <= stage);
      if (a > stage) continue;
      const p = new Walker(() => {});
      p.place(stage);
      assert(dry(h.x, h.z, stage, 0.41, false, false), 'Clear apron at ' + a);
      const route = path(p, h, stage, 0.21, false, false);
      assert.equal(route.at(-1)?.z, h.z);
      assert.equal(route.at(-1)?.x, h.x);
      for (const b of halts.keys()) {
        if (b > stage || b === a) continue;
        for (let s = 0; s < 8; s++)
          for (const reduced of [true, false])
            for (const dt of maybe) {
              p.reset(h);
              const car = new Dispatch(-1);
              car.z = s < 2 ? sidings[s] : s === 2 ? h.z + footOffset : -55.12 + (s - 2) * 9.81;
              if (s < 2) {
                car.dwell = 4.27;
                car.speed = 0;
              } else car.speed = s === 2 ? 0 : 1.75 * Math.sin(s * 3);
              const f = new BackStep(car, a, stage, p, sound);
              f.send(stage + 1);
              f.send(a);
              f.send(-1);
              f.send(9);
              f.send(0.123);
              assert.equal(f.next, -1);
              f.send(b);
              const distance = car.distance - car.z;
              const expected = s === 7 ? a + arc(b - a) : b;
              let time = 0,
                turned = false;
              while (!f.done && time < 61) {
                const prev = car.z;
                if (!turned && s === 7 && f.phase === 'ride') {
                  f.cancel();
                  turned = true;
                }
                f.tick(dt, reduced);
                if (f.requesting) waitTime = Math.max(waitTime, time);
                if (car.dwell > 0) assert.equal(car.z, sidings[s], 'No trips during exchange');
                if (f.phase === 'hop' || f.phase === 'land' || f.moving)
                  assert.equal(f.deck, 1, 'No unfolding underfoot');
                if (f.moving) {
                  assert.equal(p.x, car.x);
                  assert.equal(p.y, floorHeight);
                  assert.ok(Math.abs(car.z - footOffset - p.z) < 1e-6);
                  assert.ok(dry(p.x, p.z, stage, 0, false, false), 'Clear rails ' + p.x + ' ' + p.z + ' ' + stage);
                }
                if (f.phase === 'braking')
                  brakingError = Math.max(brakingError, Math.abs(car.z - footOffset - halts[expected].z));
                assert.ok(car.z >= sidings[0] && car.z <= sidings[1]);
                assert.ok(Math.abs(car.z - prev) <= 9.22 * dt);
                assert.ok(Math.abs(car.distance - car.z - distance) < 1e-6, 'Rolling wheel');
                time += dt;
                steps++;
              }
              worst = Math.max(worst, time);
              assert.ok(
                f.done,
                JSON.stringify({
                  a,
                  b,
                  stage,
                  s,
                  dt,
                  z: car.z,
                  v: car.speed,
                  dwell: car.dwell,
                  phase: f.phase,
                  time: f.time,
                  deck: f.deck,
                }),
              );
              assert.equal(car.speed, 0);
              assert.equal(f.deck, 0);
              assert.equal(p.x, halts[expected].x);
              assert.equal(p.z, halts[expected].z);
              assert.equal(p.y, 0);
              assert.equal(p.safe.z, p.z);
              runs++;
            }
      }
    }
  }
  let releases = 0;
  for (const mode of ['call', 'unfold', 'choose', 'hop', 'ride', 'braking', 'land', 'close']) {
    for (const start of [0, 3]) {
      const p = new Walker(() => {});
      p.place(3);
      const a = halts[start],
        destination = 3 - start;
      p.reset(a);
      const car = new Dispatch(-1),
        f = new BackStep(car, start, 3, p, sound);
      const step = 1 / 60;
      const advance = (until) => {
        for (let i = 0; i < 3200 && !until(); i++) f.tick(step, false);
        assert(until(), 'Missed phase ' + mode);
      };
      if (!['unfold', 'choose'].includes(mode)) f.send(destination);
      advance(() => f.phase === mode);
      for (let i = 0; i < 11; i++) f.tick(step, false);
      if (f.requesting) {
        f.cancel();
        advance(() => f.done);
        assert.equal(f.next, -1);
      }
      const at = mode === 'close' ? destination : start;
      f.release();
      assert.equal(p.x, a.x);
      assert.equal(p.z, halts[at].z);
      assert.equal(p.y, 0);
      assert.equal(f.deck, 0);
      assert.equal(car.alert, 0);
      const origin = car.z;
      for (let i = 0; i < 480; i++) car.step(step, { x: 0, z: 0, vx: 0, vz: 0 });
      assert(Math.abs(car.z - origin) > 1, 'Mail route stalled after cancellation at ' + mode);
      releases++;
    }
  }
  assert.equal(releases, 16);
  assert.ok(joint > 0);
  assert.ok(brakingError < 1e-6);
  console.log(
    'Back step',
    runs,
    'trips ·',
    releases,
    'interruptions ·',
    steps,
    'steps ·',
    joint,
    'rail joints · longest pickup',
    waitTime.toFixed(2),
    's · longest journey with pickup',
    worst.toFixed(2),
    's',
  );
}
