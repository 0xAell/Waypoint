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
  const { elevation, latitude, width, services } = await server.ssrLoadModule('/src/manhattan/line.ts');
  const { streetLevel } = await server.ssrLoadModule('/src/borough/streets.ts');
  assert.equal(services[0].calls[0].cross, 95);
  assert.equal(services[0].calls[0].name, 'Reservoir walk');
  const { bodies, waterAt, rise, openSpace, paths, gates, bank } = await server.ssrLoadModule('/src/park/chart.ts');
  assert.equal(bodies.length, 3);
  assert.ok(paths.length > 12 && new Set(paths.map((q) => q.name)).size >= 5);
  assert.equal(waterAt(-185, -155)?.name, 'The Pond');
  assert.equal(waterAt(-100, -1207)?.name, 'Conservatory Water');
  assert.equal(waterAt(-165, -2550)?.name, 'Reservoir');
  for (const { points, level, name } of bodies) {
    assert.ok(points.length > 32);
    let near = 0;
    for (const [x, z] of points) {
      if (x < -220) continue;
      near++;
      const y = rise(x, z);
      assert.ok(y > level && y <= level + 0.65, `${name} has a gap at ${x}, ${z}, ${y} / ${level}`);
      assert.ok(!openSpace(x, z, 2));
      assert.ok(Math.abs(y - streetLevel(x, z)) < 0.03);
      assert.ok(Math.abs(bank(x, z).distance) < 0.008);
    }
    assert.ok(near > 12);
  }
  let peak = 0;
  for (let z = 0; z > -3086; z -= 1.9)
    for (let x = -17; x > -214; x -= 2.6) {
      const y = rise(x, z);
      const dy = Math.max(Math.abs(y - rise(x + 1, z)), Math.abs(y - rise(x, z + 1)));
      peak = Math.max(dy, peak);
      assert.ok(dy < 0.68, `park slope at ${x},${z} = ${dy}`);
      if (x > -21) assert.ok(Math.abs(y - elevation(z) + 0.15) < 0.003);
    }
  for (const n of [65, 79, 86, 97])
    for (let x = n === 86 ? -72 : -204; x < -18; x += 8)
      for (const dz of [0, width(n), -width(n)]) {
        const z = latitude(n) + dz;
        assert.equal(waterAt(x, z), null);
        assert.ok(Math.abs(rise(x, z) - elevation(z) + 0.15) < 0.003);
      }
  assert.equal(gates.find((q) => q.name === 'Engineers’ Gate').street, 90);
  for (const g of gates) assert.ok(!openSpace(-22, g.z, 1), g.name);
  console.log(
    'Three mapped park waters, ' + paths.length + ' trail segments, ' + gates.length + ' gates. Largest one-metre rise',
    peak.toFixed(3),
  );
} finally {
  await server.close();
}
