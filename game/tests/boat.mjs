import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
try {
  const { Driveline } = await server.ssrLoadModule('/src/manhattan/driveline.ts');
  const { BusPhysics } = await server.ssrLoadModule('/src/bus/physics.ts');
  const { Colliders } = await server.ssrLoadModule('/src/world/colliders.ts');
  const { Keel } = await server.ssrLoadModule('/src/voyage/keel.ts');
  function run(passengers, rate = 60, calm = true) {
    const road = {
      at: (s) => ({ x: 0, y: 0, z: -s, hw: 40, bay: 0, tx: 0, tz: -1 }),
      offset: (s, x) => ({ x, y: 0, z: -s, yaw: 0 }),
      project: (x, z) => ({ s: -z, lat: x, dist: Math.abs(x) }),
      onBridge: () => false,
    };
    const b = new BusPhysics(road, { ground: () => 0 }, new Colliders());
    b.place(0, 0);
    const m = (b.transit = new Driveline());
    m.range = 'D';
    m.retarder = 0;
    b.passengers = passengers;
    const h = (b.keel = new Keel());
    const plain = b.mass;
    let t = 0;
    return {
      b,
      m,
      h,
      plain,
      step(seconds, gas = 0, brake = 0, steer = 0, depth = 1) {
        for (let i = 0; i < Math.round(seconds * rate); i++) {
          t += 1 / rate;
          h.flood(b, depth, t, calm);
          b.update(1 / rate, { throttle: gas * m.ratio, brake, steer });
          m.update(1 / rate, b.v, b.throttle, b.brake, b.backing);
          assert.ok([b.y, b.x, b.z, b.v, b.spin, b.gLat, b.roll, b.pitch, h.share].every(Number.isFinite));
        }
      },
    };
  }
  const empty = run(0),
    full = run(47);
  for (const q of [empty, full]) {
    q.step(3, 0, 1);
    assert.equal(q.b.v, 0, 'drifted under an emergency application');
    assert.equal(q.h.share, 1);
    assert.ok(q.b.y > 0.25 && q.b.y < 0.82, 'does the hull displace its weight?');
    assert.ok(q.b.ballast >= 1200 && q.b.mass > q.plain);
    assert.ok(Math.abs(q.b.y - 0.02 + q.h.draft - q.h.depth) < 0.003);
  }
  assert.ok(full.b.y < empty.b.y - 0.12, 'full is riding as high as empty');
  const storm = run(22, 60, false);
  const phases = [];
  for (let i = 0; i < 70; i++) {
    storm.step(0.14, 0, 1);
    phases.push([storm.b.y, storm.b.roll, storm.b.pitch]);
  }
  for (let axis = 0; axis < 3; axis++) {
    const a = phases.map((p) => p[axis]);
    assert.ok(Math.max(...a) - Math.min(...a) > [0.035, 0.025, 0.007][axis], 'waves must move the hull');
  }
  const boat = run(22),
    street = run(22);
  for (const [sim, lift] of [
    [street, 0],
    [boat, 1],
  ]) {
    sim.step(10, 1, 0, 0, lift);
    sim.step(0.85, 0.63, 0, 0.6, lift);
    assert.ok(sim.b.spin > 0.045 && sim.b.yaw > 0.01, 'steer authority');
    sim.step(0.43, 0, 0, 0, lift);
  }
  assert.ok(
    boat.b.v < street.b.v && Math.abs(boat.b.side) > Math.abs(street.b.side) + 0.12,
    'yaw inertia or lateral drift was lost',
  );
  assert.ok(boat.b.skid < 0.01);
  const before = boat.b.v;
  boat.step(5, 0, 1);
  assert.equal(boat.b.v, 0);
  assert.ok(Math.abs(boat.b.spin) < 0.003);
  boat.m.range = 'R';
  boat.step(4, 0.8);
  assert.ok(boat.b.backing && boat.b.v < -0.35);
  boat.step(4, 0, 1, 0, 0);
  assert.equal(boat.b.v, 0);
  assert.equal(boat.b.mass, boat.plain);
  assert.equal(boat.h.share, 0);
  assert.ok(Math.abs(boat.b.y - 0.02) < 0.001 && Math.abs(boat.b.roll) < 0.001);
  const distances = [];
  for (const rate of [60, 120]) {
    const w = run(20, rate);
    w.step(6, 0.89);
    w.step(3, 0.62, 0, 0.23);
    w.step(5, 0, 1);
    distances.push(Math.hypot(w.b.x, w.b.z));
  }
  assert.ok(Math.abs(distances[0] - distances[1]) < 0.2);
  console.log(
    'Buoyancy, passenger mass, current, stern drift, reverse, grounding, braking from',
    before.toFixed(2),
    'm/s and convergence',
    distances,
  );
} finally {
  await server.close();
}
