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
  const { BusPhysics, BUS } = await load('bus/physics');
  const { AirRide } = await load('bus/airRide');
  const { Driveline } = await load('manhattan/driveline');
  const { Colliders } = await load('world/colliders');
  const { Keel } = await load('voyage/keel');
  const road = {
    onBridge: () => false,
    offset: (s, x) => ({ x, z: -s, y: 0, yaw: 0 }),
    at: () => ({ hw: 1e3, bay: 0, y: 0 }),
    project: (x, z) => ({ lat: x, s: -z, dist: Math.abs(x) }),
  };
  const dt = 1 / 60;
  const b = new BusPhysics(road, { ground: () => 0 }, new Colliders());
  b.transit = new Driveline();
  b.transit.range = 'N';
  b.airRide = new AirRide(() => 0);
  b.place(0, 0);
  assert.ok(b.payload, 'No way to apply an off-centre load');
  const update = (n = 1, reduced = false) => {
    for (let k = 0; k < n; k++) b.airRide.update(b, dt, reduced, 1);
  };
  const reset = () => {
    b.payload.reset();
    b.passengers = 0;
    b.ballast = 0;
  };
  const add = (x, z, count = 1, fraction = 1) => {
    for (let i = 0; i < count; i++) b.payload.add(x, z, fraction);
    b.passengers = b.payload.total;
  };
  const capacity = BUS.mass;
  reset();
  update();
  const F = b.frontKg;
  add(0.9, -4.47, 1, 0.5);
  assert.equal(b.mass, capacity + 38);
  assert.ok(b.frontKg > F + 38, 'Load ahead of the axle needs a lever arm');
  assert.ok(b.mass - b.frontKg < capacity - F);
  update(3);
  assert(b.airRide.lean > 0 && b.airRide.dive < 0, 'Curbside step should compress the front-right airbag');
  const boarding = [b.airRide.heave, b.airRide.lean, b.airRide.dive];
  update(600);
  assert.ok(
    Math.abs(b.airRide.dive) + Math.abs(b.airRide.lean) < 1e-7,
    'Leveling valves failed to restore ride height',
  );
  reset();
  add(-0.9, 4.6);
  update(3);
  assert.ok(b.airRide.lean < 0 && b.airRide.dive > 0);
  update(1, true);
  assert.equal(b.airRide.lean, 0);
  const fractions = (x, z) => {
    reset();
    add(x, z, 10);
    b.place(0, 0);
    b.v = 5;
    b.update(dt, { throttle: 0, brake: 0, steer: 0 });
    const loads = b.rubber.map((k) => k.load);
    assert(Math.abs(loads.reduce((s, v) => s + v, 0) - 1) < 1e-8);
    assert.equal(b.mass, capacity + 760);
    assert(Math.abs((loads[0] + loads[1]) * b.mass - b.frontKg) < 0.01);
    const torque = b.mass * ((loads[0] + loads[1]) * BUS.front + (loads[2] + loads[3]) * BUS.rear);
    assert(Math.abs(torque - 760 * z) < 0.02, 'Static axle reactions do not balance load');
    return loads;
  };
  const front = fractions(0.75, -3),
    rear = fractions(-0.75, 3.25);
  assert(front[1] > front[0] && front[0] > rear[0] && rear[2] > rear[3]);
  const keel = new Keel();
  keel.flood(b, 1, 0, false);
  const trim = keel.trim;
  fractions(0.75, -3);
  keel.flood(b, 1, 0, false);
  assert(trim > keel.trim, 'The coach must float lower at the more heavily loaded end');
  console.log({ front, rear, boarding, trim: trim - keel.trim });
} finally {
  await server.close();
}
