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
  const { lots, at } = await load('borough/addresses');
  const { addBuildings } = await load('borough/streets');
  const { services, alignment, MADISON, FIFTH, latitude } = await load('manhattan/line');
  const { Colliders } = await load('world/colliders');
  const { platforms } = await load('borough/shelter');
  const { Sidewalk } = await load('borough/sidewalk');
  const { sidewalks, distanceAlong } = await load('guide/walkway');
  const { waterAt } = await load('park/chart');
  const col = new Colliders();
  addBuildings(col);
  const route = alignment(services[2]),
    stops = platforms(route),
    stalls = new Sidewalk(col, stops);
  const t = performance.now();
  const planner = sidewalks(col.all, stops.all, stalls.all);
  const raster = performance.now() - t;
  const cases = [];
  const gap = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
  const find = (a, b, id = undefined) => {
    const begin = performance.now();
    const path = planner(a, b);
    if (!path.length) return false;
    const len = distanceAlong(path),
      dt = performance.now() - begin;
    assert.ok(len >= gap(a, b) - 1.4, ['under', len, id]);
    assert.ok(gap(a, path[0]) < 0.88 && gap(path.at(-1), b) < 0.83, JSON.stringify({ id, b, last: path.at(-1) }));
    for (let j = 1; j < path.length; j++) {
      const p = path[j - 1],
        q = path[j],
        s = Math.ceil(gap(p, q) * 5);
      for (let n = 0; n <= s; n++) {
        const x = p.x + ((q.x - p.x) * n) / s,
          z = p.z + ((q.z - p.z) * n) / s;
        assert.ok(!col.circle(x, z, 0.26) && !stops.circle(x, z, 0.26), JSON.stringify({ id, x, z, p, q }));
        if (x < -17) assert.ok(!waterAt(x, z), 'Wet route');
      }
    }
    cases.push({ id, dt, len, n: path.length });
    return path;
  };
  const cross = find({ x: FIFTH - 10, z: latitude(83) - 36 }, { x: FIFTH + 11, z: latitude(83) - 36 });
  assert.ok(
    cross && cross.some((p) => Math.abs(p.z - latitude(83)) < 11 || Math.abs(p.z - latitude(84)) < 11),
    'Should cross at a corner',
  );
  find({ x: FIFTH - 9, z: -2880 }, { x: MADISON + 10, z: -122 });
  const feet = route.stops.map((s) => route.offset(s, route.at(s).hw + 1.7));
  const lost = [];
  for (const { entry: e } of lots) {
    const near = feet.reduce((a, b) => (gap(e, a) < gap(e, b) ? a : b));
    if (!find(near, at(e, 0, -0.8), e.id)) lost.push(e.id);
  }
  console.log({
    walks: cases.length,
    lost: lost.slice(0, 30),
    raster,
    slowest: cases.sort((a, b) => b.dt - a.dt)[0],
    total: Math.round(cases.reduce((sum, c) => sum + c.dt, 0)),
  });
  assert.deepEqual(lost, []);
  assert.equal(cases.length, lots.length + 2);
} finally {
  await server.close();
}
