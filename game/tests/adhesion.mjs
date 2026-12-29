import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, watch: null, ws: false, hmr: false },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
const load = (path) => server.ssrLoadModule('/src/' + path + '.ts');
try {
  const { BusPhysics } = await load('bus/physics');
  const { Driveline } = await load('manhattan/driveline');
  const { Colliders } = await load('world/colliders');
  const road = {
    onBridge: () => false,
    offset: (s, x) => ({ x, z: -s, y: 0, yaw: 0 }),
    at: () => ({ hw: 1e3, bay: 0, y: 0 }),
    project: (x, z) => ({ lat: x, s: -z, dist: Math.abs(x) }),
  };
  const dt = 1 / 60;
  function make(v) {
    const b = new BusPhysics(road, { ground: () => 0 }, new Colliders());
    b.transit = new Driveline();
    b.transit.range = 'N';
    b.place(0, 0);
    b.passengers = 15;
    b.v = v;
    b.wetness = 0.08;
    return b;
  }
  function step(b, wheel, brake) {
    b.update(dt, { steer: 0, wheel, brake, throttle: 0 });
    b.transit.update(dt, b.v, b.throttle, b.brake, b.backing);
  }
  const curve = make(7);
  assert(curve.rubber?.length === 4, 'Each wheel station needs its own contact');
  for (let i = 0; i < 50; i++) step(curve, 0.38, 0);
  const [fl, fr, rl, rr] = curve.rubber;
  assert(fl.heading > fr.heading && fr.heading > 0 && rr.heading === 0);
  assert(fl.load < fr.load && rl.load < rr.load, 'Load shifts onto the outside pair');
  assert(Math.abs(fl.load + fr.load + rl.load + rr.load - 1) < 1e-8);
  assert(rl.rolling < rr.rolling && fl.rolling > rl.rolling);
  function stop(frozen) {
    const b = make(12);
    b.ice = frozen;
    const pulses = [0, 0, 0, 0],
      flag = pulses.map(() => false);
    let diff = 0;
    for (let t = 0; t < 610 && b.v > 0; t++) {
      step(b, 0, 1);
      if (b.v > 3)
        for (const wheel of b.rubber) {
          const load = Math.hypot(wheel.lateral, wheel.force);
          assert(load <= wheel.limit + 1e-6, 'No tyre can spend its force twice');
          assert(wheel.rolling > b.v * 0.72, 'Locked tyre');
          diff = Math.max(diff, b.v - wheel.rolling);
        }
      b.rubber.forEach((wheel, i) => {
        if (wheel.released && !flag[i]) pulses[i]++;
        flag[i] = wheel.released;
      });
      assert.equal(b.abs, flag.some(Boolean));
    }
    assert.equal(b.v, 0);
    assert(Math.abs(b.x) < 0.02);
    const distance = -b.z;
    for (let n = 0; n < 60; n++) step(b, 0, 0);
    assert(!b.abs);
    b.place(0, 0);
    assert(b.rubber.every((w) => w.slip === 0 && !w.released && w.rolling === 0));
    return [distance, pulses, diff];
  }
  const dry = stop(0),
    ice = stop(1);
  console.log({ dry, ice });
  assert.equal(Math.max(...dry[1]), 0, 'Dry straight stop should not cycle');
  assert(Math.min(...ice[1]) >= 2 && ice[2] > 0.6 && ice[0] > dry[0] * 1.31);
} finally {
  await server.close();
}
