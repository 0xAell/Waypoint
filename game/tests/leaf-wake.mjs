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
  const { Windrows } = await load('manhattan/windrows');
  const { elevation, latitude, FIFTH, half } = await load('manhattan/line');
  const tree = { x: FIFTH - half(FIFTH) - 2.48, z: latitude(77) + 24, hx: 0.23, hz: 0.23, surface: 'timber', yaw: 0 };
  const here = { x: FIFTH - half(FIFTH) + 1.84, z: tree.z };
  function flight(v = 10, wet = 0, quiet = false, winter = false, offset = 0) {
    const air = new Windrows([tree]);
    const bus = { ...here, x: here.x + offset, yaw: Math.PI, v };
    const sky = { precip: wet, skyIndex: winter ? 3 : wet ? 1 : 0 };
    const clouds = new Map();
    air.draw(here, false);
    const total = air.mesh.count;
    const { Matrix4, Vector3 } = THREE;
    const m = new Matrix4(),
      p = new Vector3();
    let peak = 0,
      turn = 0;
    for (let i = 0; i < 420; i++) {
      bus.z = tree.z - 10 + (v * i) / 60;
      air.step(bus, sky, i / 60, quiet);
      air.draw(here, false);
      for (let j = 0; j < air.mesh.count; j++) {
        air.mesh.getMatrixAt(j, m);
        p.setFromMatrixPosition(m);
        const h = p.y - elevation(p.z);
        peak = Math.max(peak, h);
        if (h > 0.35) {
          clouds.set(j, true);
          assert.ok(Math.abs(p.x - bus.x) > 1.25 || Math.abs(p.z - bus.z) > 5.6, 'leaf inside coach');
        }
      }
      turn += air.airborne;
    }
    return [total, peak, turn, clouds.size, air.airborne, air.mesh.visible];
  }
  const THREE = await import('three');
  const good = flight();
  assert.ok(good[0] > 15 && good[1] > 0.52 && good[2] > 99 && good[3] > 1 && good[4] === 0, JSON.stringify(good));
  assert.deepEqual(good, flight());
  for (const row of [flight(2), flight(10, 0, true), flight(10, 0, false, false, 7)]) assert.equal(row[2], 0);
  assert.ok(flight(10, 1)[1] < good[1] * 0.72);
  assert.ok(!flight(10, 0, false, true)[5]);
  console.log('Dry, heavy rain, crawl, winter and reduced motion checked', good);
} finally {
  await server.close();
}
