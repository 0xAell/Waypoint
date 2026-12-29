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
  const { ratio, steeringLock } = await load('manhattan/column');
  const { drive } = await load('manhattan/instructor');
  const road = {
    offset: (s, x) => ({ x, z: -s, y: 0, yaw: 0 }),
    at: () => ({ hw: 11, bay: 0, y: 0 }),
    project: (x, z) => ({ lat: x, s: -z, dist: Math.abs(x) }),
  };
  function make() {
    const b = new BusPhysics(road, { ground: () => 0 }, new Colliders());
    b.transit = new Driveline();
    b.place(0, 0);
    b.locked = true;
    return b;
  }
  for (const hz of [30, 60, 120]) {
    const dt = 1 / hz;
    const b = make();
    let turns = 0;
    function wheel(steer, time, extra = {}) {
      const n = Math.round(time * hz);
      for (let i = 0; i < n; i++) {
        const before = b.steer;
        b.update(dt, { throttle: 0, brake: 0, steer, ...extra });
        const velocity = ((b.steer - before) * ratio) / dt;
        turns += Math.abs(velocity * dt) / (2 * Math.PI);
        assert(Math.abs(velocity) < 10.85, 'The wheel spun faster than a driver could feed it.');
      }
      return b.steer;
    }
    const nudge = wheel(1, 0.1);
    assert(nudge > 0.015 && nudge < 0.049, 'Control the first inch of movement');
    assert.equal(wheel(1, 1.6), steeringLock);
    turns = 0;
    const center = wheel(-1, 1.1);
    assert(Math.abs(center) < 0.115, 'Crossing center');
    assert.equal(wheel(-1, 1.52), -steeringLock);
    assert(Math.abs(turns - 10 / 3) < 1e-8);
    const across = turns;
    assert.equal(wheel(0, 1.6), 0);
    b.transit.engine = false;
    assert(wheel(1, 0.4) < 0.105, 'No power assistance');
    b.place(0, 0);
    b.transit.engine = true;
    wheel(0.5, 1.1);
    assert(Math.abs(b.steer - 0.33) < 1e-8);
    assert.equal(wheel(0, 1.2, { wheel: -0.25 }), -steeringLock * 0.25);
    console.log('rack', hz, { nudge, across, center });
  }
  const shaft = drive(make(), null, 0, 0, { steer: 0, wheel: 0, throttle: 0, brake: 0 }, { safe: 7 }, true, true);
  assert.equal(shaft.wheel, 0, 'An attached wheel owns the rack even when straight');
} finally {
  await server.close();
}
