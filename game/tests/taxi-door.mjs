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
  const T = await import('three');
  const { streetCar } = await load('manhattan/sheetmetal');
  const { motor } = await load('manhattan/flow');
  const { Rng } = await load('core/math');
  const { partDoor, pivot, openCab } = await load('manhattan/taxiDoor');
  const { Hire } = await load('manhattan/taxiStand');
  const g = streetCar(new Rng(19), 'taxi', 9, true).b.geometry();
  const numbers = (g, leaf = false) => {
    const p = g.attributes.position,
      q = g.index.array,
      uv = g.attributes.uv;
    const v = new T.Vector3(),
      a = v.clone(),
      b = v.clone(),
      c = v.clone();
    let total = 0,
      glass = 0,
      stripe = 0;
    for (let i = 0; i < q.length; i += 3) {
      a.fromBufferAttribute(p, q[i]);
      b.fromBufferAttribute(p, q[i + 1]);
      c.fromBufferAttribute(p, q[i + 2]);
      if (leaf)
        for (const point of [a, b, c])
          assert.ok(point.x >= 0.565 && point.y > 0.25 && point.y < 1.53 && point.z > 0.05 && point.z < 0.97);
      const area = v.subVectors(b, a).cross(c.sub(a)).length() / 2;
      assert.ok(Number.isFinite(area));
      if (uv.getY(q[i]) > 0.573) glass += area;
      if (uv.getX(q[i]) > 0.749 && uv.getY(q[i]) > 0.37 && uv.getY(q[i]) < 0.47) stripe += area;
      total += area;
    }
    return { glass, stripe, total };
  };
  const a = numbers(g),
    { body, leaf } = partDoor(g);
  const b = numbers(body),
    c = numbers(leaf, true);
  for (const k of Object.keys(a)) assert.ok(Math.abs(a[k] - b[k] - c[k]) < 0.0001, k + ' seam cut changed area');
  assert.ok(c.total > 0.7 && c.glass > 0.17 && c.stripe > 0.036);
  const m = new T.Matrix4(),
    world = new T.Matrix4().makeRotationY(1.3).setPosition(4, 7, 9);
  const car = motor(0, 'taxi', 12, 6),
    trip = (car.trip = new Hire({ s: 12 }, car, false, 9));
  trip.phase = 'rank';
  for (const t of [0, 2.45, 3.38, 4.6, 5.6, 6.3, 8, 9]) {
    trip.seconds = t;
    openCab(m, world, car);
    assert.ok(pivot.clone().applyMatrix4(m).distanceTo(pivot.clone().applyMatrix4(world)) < 1e-7);
    const v = new T.Vector3(0.9, 0.59, 0.865).applyMatrix4(m).applyMatrix4(world.clone().invert());
    if (t <= 2.45 || t >= 8) assert.ok(Math.abs(v.x - 0.9) < 1e-6);
    if (t >= 4.6 && t <= 6.3) assert.ok(v.x > 1.53);
  }
  console.log('Door', c, 'swing around a fixed B-pillar preserved');
} finally {
  await server.close();
}
