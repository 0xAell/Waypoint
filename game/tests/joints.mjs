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
  const { BUS, BusPhysics } = await load('bus/physics');
  const { ironwork, roadInput } = await load('manhattan/iron');
  const { AirRide } = await load('bus/airRide');
  const { FIFTH, MADISON, width, latitude, half } = await load('manhattan/line');
  const steel = ironwork.filter((p) => p.kind === 'steel'),
    drains = ironwork.filter((p) => p.kind === 'iron');
  assert(steel.length >= 7 && drains.length >= 30);
  for (const p of ironwork) {
    const road = p.x > 80 ? MADISON : FIFTH;
    assert(Math.abs(p.x - road) + p.w / 2 <= half(road), 'lateral limits');
    assert(p.z - p.d / 2 > latitude(p.block + 1) + width(p.block + 1) + 5);
    assert(p.z + p.d / 2 < latitude(p.block) - width(p.block) - 5);
    const signal = roadInput(p.x, p.z);
    assert(Math.abs(signal) > 0.005, 'touch the surface you see');
    assert(
      ironwork.filter(
        (q) => q !== p && Math.abs(p.x - q.x) < (p.w + q.w) / 2 + 0.1 && Math.abs(p.z - q.z) < (p.d + q.d) / 2 + 0.1,
      ).length === 0,
      'no overlapping repairs',
    );
  }
  const patch = steel.find((x) => x.w > 2.8 && x.x > 80);
  assert(patch);
  function run(passengers = 0, reduced = false, support = 1, fps = 120, delta = 0) {
    const b = Object.create(BusPhysics.prototype);
    Object.assign(b, {
      x: patch.x + delta,
      z: patch.z + 9,
      v: 8,
      passengers,
      ballast: 0,
      yaw: 0,
      travel: new Float64Array(4),
    });
    const a = new AirRide(roadInput),
      s = [],
      hits = [],
      dt = 1 / fps;
    for (let i = 0; i < fps * 6; i++) {
      const t = dt * i;
      b.z = patch.z + 9 - 8 * Math.min(2, t);
      b.v = t < 2 ? 8 : 0;
      b.travel.fill(0);
      a.update(b, dt, reduced, support);
      if (a.impact) hits.push([t, a.rear, a.impact]);
      s.push([t, a.heave, a.lean, a.dive, ...b.travel]);
    }
    const peak = (i) => Math.max(...s.map((row) => Math.abs(row[i])));
    const max = (i) => s.find((row) => Math.abs(row[i]) === peak(i))[0];
    for (let i = 1; i <= 7; i++) {
      assert(Number.isFinite(peak(i)));
      assert(Math.abs(s.at(-1)[i] - s.at(-fps)[i]) < 1e-5, 'stillness');
    }
    return { hits, heave: peak(1), lean: peak(2), dive: peak(3), tire: peak(4), peakAt: max(1) };
  }
  const ref = run(),
    heavy = run(55),
    low = run(0, false, 1, 30),
    single = run(0, false, 1, 120, 1.02);
  assert.deepEqual(
    ref.hits.map((v) => v[1]),
    [false, true],
  );
  assert(Math.abs(ref.hits[1][0] - ref.hits[0][0] - (BUS.rear - BUS.front) / 8) < 0.045);
  assert(ref.heave > 0.003 && ref.heave < 0.024 && ref.tire > ref.heave);
  assert(ref.dive > 0.001 && ref.lean < single.lean && single.lean < 0.01);
  assert(ref.peakAt !== heavy.peakAt || Math.abs(ref.heave - heavy.heave) > 0.0001, 'payload');
  assert(Math.abs(low.heave - ref.heave) < 0.002);
  assert.equal(low.hits.length, 2);
  assert.equal(run(0, true).heave, 0);
  assert.equal(run(0, false, 0).hits.length, 0);
  assert.equal(run(0, false, 0).tire, 0);
  console.log('Contact maps', ironwork.length, ref, heavy.heave, low.heave, single.lean);
} finally {
  await server.close();
}
