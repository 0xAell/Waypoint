import assert from 'node:assert/strict';
import { Scene } from 'three';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
try {
  const { services, alignment, elevation } = await server.ssrLoadModule('/src/manhattan/line.ts');
  const { BusPhysics } = await server.ssrLoadModule('/src/bus/physics.ts');
  const { Colliders } = await server.ssrLoadModule('/src/world/colliders.ts');
  const { Stroll } = await server.ssrLoadModule('/src/borough/stroll.ts');
  const { wrapAngle } = await server.ssrLoadModule('/src/core/math.ts');
  const route = alignment(services[2]);
  // Keep the route clear of street furniture. A straight walk should feel
  // identical whether the breadcrumb spacing divides evenly into a frame.
  function retrace(hz, turns, reduced = false) {
    const col = new Colliders();
    const bus = new BusPhysics(route, { ground: (_x, z) => elevation(z) + 0.16 }, col);
    const notices = [];
    const w = new Stroll({
      bus,
      sky: 0,
      coach: { people: [] },
      model: { doors: 1 },
      route,
      district: { scene: new Scene(), col },
      notice: s => notices.push(s),
    });
    bus.yaw = 0;
    bus.x = bus.z = 0;
    const start = bus.toWorld(2.21, 0, -4.38);
    bus.x = 39 - start.x;
    bus.z = 77 - start.z;
    assert.ok(w.start());
    const dt = 1 / hz;
    const follow = (input, seconds) => {
      for (let k = 0; k < Math.round(seconds * hz); k++) w.step(dt, input, reduced);
    };
    follow({ forward: 1 }, turns ? 4 : 11.9);
    if (turns) {
      follow({ right: 1 }, 3.45);
      follow({ forward: 1 }, 2.91);
    }
    follow({}, 0.32);
    const goal = w.distance;
    assert.ok(goal > 14);
    w.home();
    let n = 0,
      retreat = 0,
      spin = 0,
      accel = 0,
      speed = 0,
      lastTurn = 0,
      twist = 0,
      cruise = 0,
      peak = 0;
    while (n++ < hz * 14 && w.returning) {
      const { yaw, x, z } = w;
      w.step(dt, {}, reduced);
      const dx = w.x - x,
        dz = w.z - z;
      const v = Math.hypot(dx, dz) * hz;
      const rate = wrapAngle(w.yaw - yaw) * hz;
      spin = Math.max(spin, Math.abs(rate));
      twist = Math.max(twist, Math.abs(rate - lastTurn) * hz);
      peak = Math.max(peak, v);
      retreat = Math.max(retreat, (Math.sin(w.yaw) * dx + Math.cos(w.yaw) * dz) * hz);
      if (!turns || w.distance > 2.2) accel = Math.max(accel, Math.abs(v - speed) * hz);
      if (!turns && v > 2.4 && w.distance < goal - 4 && w.distance > 5)
        cruise = Math.max(cruise, Math.abs(v - speed));
      lastTurn = rate;
      speed = v;
    }
    assert.ok(
      w.canBoard && !w.returning,
      JSON.stringify({ n, hz, turns, notices, distance: w.distance }),
    );
    w.dispose();
    return { hz, turns, retreat, spin, peak, accel, twist, cruise, time: n / hz };
  }
  const runs = [];
  for (const hz of [20, 30, 40, 60, 90, 120])
    for (const turns of [false, true]) runs.push(retrace(hz, turns));
  console.table(
    runs.map(row =>
      Object.fromEntries(
        Object.entries(row).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(3) : v]),
      ),
    ),
  );
  for (const run of runs) {
    assert.ok(run.retreat < 0.33, 'Turn before stepping away from the counter');
    assert.ok(run.spin < 3.31, 'The view must follow a corner without whipping round');
    assert.ok(run.peak < 3.81);
    assert.ok(run.twist < 19, 'Turning speed eases in both directions');
    assert.ok(run.cruise < 0.025, 'A steady pace over a straight path');
    if (!run.turns)
      assert.ok(run.accel < 11, 'A continuous stride has no sawtooth at the remembered positions');
    assert.ok(run.time < 12.6);
  }
  for (const t of [true, false]) retrace(60, t, true);
} finally {
  await server.close();
}
