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
  const { services, alignment } = await load('manhattan/line');
  const { lights } = await load('manhattan/schedule');
  const { Platoon } = await load('manhattan/flow');
  const { TaxiStand, traceHire, occupied } = await load('manhattan/taxiStand');
  const { contact } = await load('world/colliders');
  for (const [line, seed, hz] of [
    [0, 7, 20],
    [1, 1971, 15],
    [2, 2289, 30],
  ]) {
    const service = services[line],
      r = alignment(service),
      plan = lights(service, r),
      column = new Platoon(r, plan, seed);
    const stand = (column.stand = new TaxiStand(r, plan, seed));
    const fleet = column.cars.slice();
    for (const c of fleet) c.badge = c.id;
    const start = new Map(),
      overtake = new Set(),
      done = new Set(),
      seen = new Set();
    let up = 0,
      down = 0,
      flash = 0,
      overlap = 0,
      worst = 0,
      peak = 0,
      angle = 0,
      wait = 0;
    const dt = 1 / hz,
      previous = new Map();
    for (let frame = 0; frame < hz * 290; frame++) {
      const t = frame * dt;
      column.step(t, dt, 0, 999, 0);
      for (const c of fleet) {
        const last = previous.get(c);
        if (last) {
          const ds = Math.hypot(last.x - c.x, last.z - c.z);
          worst = Math.max(worst, ds - c.v * dt);
          const diff = Math.abs(Math.atan2(Math.sin(last.y - c.yaw), Math.cos(last.y - c.yaw)));
          assert.ok(diff < 0.18, 'Yaw discontinuity ' + diff);
          if (last.in !== occupied(c)) {
            assert.equal(c.v, 0);
            assert.ok(c.trip);
            assert.ok(c.trip.seconds >= 1.5);
            if (last.in) down++;
            else up++;
          }
        }
        if (c.trip) {
          const trip = c.trip,
            dx = r.delta(c.s, trip.stop.s);
          if (!seen.has(trip)) {
            seen.add(trip);
            start.set(trip, t);
            assert.ok(dx > 27);
            assert.ok(
              r.stops.every((s) => Math.abs(r.delta(s, trip.stop.s)) > 39),
              'Pullout on stop',
            );
          }
          wait = Math.max(wait, t - start.get(trip));
          if (c.indicating) flash++;
          angle = Math.max(angle, Math.abs(c.spin));
          if (trip.seconds > 0 && trip.phase !== 'out') {
            assert.ok(Math.abs(dx) < 0.05 && c.v === 0, 'Roll at loading');
            assert.ok(Math.abs(r.project(c.x, c.z).lat - r.at(c.s).hw + 1.44) < 0.04);
          }
          for (const q of fleet) {
            if (c === q || Math.abs(c.z - q.z) > 8 || Math.abs(c.x - q.x) > 8) continue;
            const shape = (q) => ({ x: q.x, z: q.z, hx: 0.91, hz: q.kind === 'van' ? 2.28 : 2.14, yaw: q.yaw });
            const collision = contact(shape(c), shape(q));
            if (collision) {
              if (!overlap) console.log({ frame, c, q });
              overlap++;
            }
            if (trip.phase === 'rank' && Math.abs(r.delta(c.s, q.s)) < 0.31) overtake.add(trip);
          }
        } else if (last?.trip) {
          done.add(last.trip);
          assert.equal(c.indicating, 0);
        }
        previous.set(c, { x: c.x, z: c.z, y: c.yaw, in: occupied(c), trip: c.trip });
      }
      peak = Math.max(peak, stand.active.size);
    }
    const result = {
      line,
      bays: stand.stops.length,
      jobs: seen.size,
      up,
      down,
      complete: done.size,
      overtake: overtake.size,
      peak,
      overlap,
      worst,
      angle,
      wait,
    };
    console.log(result);
    assert.equal(overlap, 0, 'Taxi touched passing traffic');
    assert.ok(seen.size > 8 && up > 2 && down > 2 && flash > 100 && overtake.size >= 2);
    assert.ok(done.size > seen.size * 0.7 && stand.active.size === seen.size - done.size);
    assert.ok(angle < 0.32 && worst < 0.084 && wait < 55);
  }
  const test = traceHire(-30);
  assert.equal(test.yaw, 0);
  assert.equal(test.shift, 0);
  assert.equal(traceHire(0).shift, 4.09);
  assert.equal(traceHire(30).shift, 0);
} finally {
  await server.close();
}
