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
  const { skyline } = await load('park/west');
  const { bounds } = await load('borough/streets');
  const { Group, Vector3 } = await import('three');
  const { clearGround } = await load('park/chart');
  const { latitude } = await load('manhattan/line');
  for (const n of [59, 65, 79, 97])
    for (const x of [-219, -208, -224]) {
      assert(clearGround(x, latitude(n)) <= 1, 'Ground must clear the full width of E ' + n + ' St at ' + x);
    }
  const root = new Group();
  skyline(root, { fog: { color: null } });
  const point = new Vector3();
  let count = 0;
  for (const m of root.children) {
    const ps = m.geometry.attributes.position;
    for (let n = 0; n < ps.count; n++) {
      point.fromBufferAttribute(ps, n);
      const { x, z } = point;
      if (z > bounds.south + 12 || z < bounds.north - 12) continue;
      assert(
        x >= bounds.east + 12 || x <= bounds.west - 10,
        `Inaccessible skyline geometry reached from playable street at ${[x, z]}`,
      );
      count++;
    }
  }
  const { interiorTrees, groves } = await load('park/groves');
  const { width } = await load('manhattan/line');
  const { Matrix4 } = await import('three');
  const offRoad = (x, z) => {
    if (x < -241) return;
    for (const n of [65, 79, 97]) {
      assert(Math.abs(z - latitude(n)) > width(n) + 3, 'Tree crosses transverse ' + n + ' at ' + [x, z]);
    }
  };
  const trees = new Group();
  groves(trees, { night: 0 });
  const q = new Matrix4();
  for (const m of trees.children)
    for (let j = 0; j < m.count; j++) {
      m.getMatrixAt(j, q);
      offRoad(q.elements[12], q.elements[14]);
    }
  interiorTrees({ tree: offRoad }, { circle: () => false, post: () => {} });
  assert(count > 50);
  console.log(count, 'scenic vertices clear of the borough');
} finally {
  await server.close();
}
