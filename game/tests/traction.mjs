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
  const dt = 1 / 60;
  function bus(passengers, wet = 0, grade = 0) {
    const road = {
      at: (s) => ({ x: 0, y: grade * s, z: -s, hw: 5, bay: 0, tx: 0, tz: -1 }),
      offset: (s, x) => ({ x, y: grade * s, z: -s, yaw: 0 }),
      project: (x, z) => ({ s: -z, lat: x, dist: Math.abs(x) }),
      onBridge: () => false,
    };
    const b = new BusPhysics(road, { ground: (x, z) => -z * grade }, new Colliders());
    const m = new Driveline();
    b.place(0, 0);
    b.transit = m;
    b.passengers = passengers;
    b.wetness = wet;
    m.range = 'D';
    m.retarder = 0;
    function tick(gas = 0, pedal = 0) {
      b.update(dt, { throttle: gas * m.ratio, brake: pedal, steer: 0 });
      m.update(dt, b.v, b.throttle, b.brake, b.backing);
    }
    return { b, m, tick };
  }
  function brake(load, wet = 0, speed = 13.4112, hot = false) {
    const { b, m, tick } = bus(load, wet);
    b.v = speed;
    if (hot) m.brakeC = 462;
    let i = 0;
    while (b.v > 0 && i++ < 600) tick(0, 1);
    assert.equal(b.v, 0);
    assert.ok(m.brakeC > 30);
    return +(-b.z).toFixed(2);
  }
  const emptyStoppingDistance = brake(0),
    loadedStoppingDistance = brake(42);
  assert.ok(loadedStoppingDistance > emptyStoppingDistance, 'Load should increase distance');
  const medium = brake(22),
    slow = brake(22, 0, 8.9408),
    wet = brake(22, 0.9),
    hot = brake(22, 0, 13.4112, true);
  console.log('Stopping, metres', { emptyStoppingDistance, loadedStoppingDistance, medium, slow, wet, hot });
  assert.ok(medium > 14 && medium < 20 && slow > 6.5 && slow < 10 && wet > medium && hot > wet);
  const timed = bus(22),
    seconds = [];
  let t = 0;
  while (t < 36 && seconds.length < 4) {
    timed.tick(1);
    t += dt;
    if (timed.b.v > 4.4704 * (seconds.length + 1)) seconds.push(+t.toFixed(2));
  }
  console.log('Elapsed seconds at 10 mph intervals', seconds, 'fuel used', timed.m.litres);
  assert.equal(seconds.length, 4);
  for (const [i, ref] of [4.6, 8.37, 13.32, 21.08].entries())
    assert.ok(Math.abs(seconds[i] - ref) < ref * 0.21, 'Governor, ratios or wheel force out of range');
  assert.ok(timed.m.litres > 0.05 && timed.m.litres < 0.6);
  const n = bus(0, 0, 0.07);
  n.m.range = 'N';
  for (let i = 0; i < 90; i++) n.tick(1);
  assert.ok(n.b.v < -0.35, 'Uphill roll in neutral');
  for (let i = 0; i < 90; i++) n.tick(0, 0.7);
  assert.equal(n.b.v, 0, 'Hold on grade');
  const reverse = bus(4);
  reverse.m.range = 'R';
  for (let i = 0; i < 240; i++) reverse.tick(0.63);
  assert.ok(reverse.b.v < -1 && reverse.b.v > -3.2 && reverse.b.backing);
  for (let i = 0; i < 90; i++) reverse.tick(1, 1);
  assert.equal(reverse.b.v, 0, 'Emergency override in R');
  const creep = bus(4);
  for (let i = 0; i < 600; i++) creep.tick();
  assert.ok(creep.b.v > 0.4 && creep.b.v < 1.9, 'Creep at idle');
  const a = bus(10),
    ret = bus(10);
  a.m.airC = ret.m.airC = a.m.brakeC;
  ret.m.retarder = 2;
  a.b.v = ret.b.v = 12;
  for (let i = 0; i < 180; i++) {
    a.tick();
    ret.tick();
  }
  assert.ok(ret.b.v < a.b.v - 1.2 && ret.m.retardedKJ > 120);
  assert.ok(ret.m.brakeC <= a.m.brakeC + 0.01, 'Retarder heated the service brakes');
  const off = bus(10);
  off.m.engine = false;
  off.m.psi = 68;
  for (let i = 0; i < 360; i++) off.tick(1, 0);
  assert.equal(off.b.v, 0, 'Stopped engine produced torque');
  assert.equal(off.m.psi, 68, 'Stopped compressor produced air');
  assert.equal(off.m.rpm, 0);
  const emergency = bus(24);
  emergency.b.v = 9;
  emergency.m.engine = false;
  emergency.m.psi = 44;
  emergency.m.rearPsi = 43;
  for (let i = 0; i < 240; i++) emergency.tick(1, 0);
  assert.ok(emergency.m.spring && emergency.b.v === 0, 'Loss of air never applied spring brakes');
  console.log('Passenger mass, two reservoirs, neutral, rollback, retarder, heat and emergency braking verified.');
} finally {
  await server.close();
}
