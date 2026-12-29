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
  const { CabFit, limits, readView, saveView } = await load('manhattan/seating');
  const eye = { x: -0.706, y: 1.843, z: -4.203 };
  const invalid = [null, '0', [], [1], { height: Infinity, yaw: {}, depth: '5', angle: NaN, field: 0 }];
  for (const v of invalid) assert.deepEqual(readView(v), readView(null));
  const view = new CabFit();
  assert.deepEqual(view.eye(eye), eye);
  assert.equal(view.fov(76), 76);
  assert.equal(view.dip(0.21), 0.21);
  const combinations = Object.keys(limits);
  for (let mask = 0; mask < 2 ** combinations.length; mask++) {
    const v = Object.fromEntries(combinations.map((k, i) => [k, limits[k][(mask >> i) & 1]]));
    assert.deepEqual(readView(v), v);
    for (const key of combinations) view.edit(key, v[key]);
    const e = view.eye(eye);
    assert(Math.abs(e.y - eye.y) <= 0.125 && Math.abs(e.z - eye.z) < 0.134);
    assert.equal(e.x, eye.x);
    assert(view.fov(76) >= 56 && view.fov(87) <= 102);
    assert(Math.abs(view.dip(0.21)) <= 1.23);
  }
  view.edit('height', NaN);
  view.edit('focus', 10);
  view.edit('depth', -500);
  assert(readView(view.data).height >= -11);
  assert(!('focus' in view.data));
  assert(view.data.depth >= -9);
  const copies = {};
  const store = { setItem: (k, v) => (copies[k] = v), getItem: (k) => copies[k] };
  assert(saveView(view.data, store));
  const b = new CabFit(store);
  assert.deepEqual(view.data, b.data);
  view.reset();
  assert.deepEqual(view.data, readView(null));
  assert(
    !saveView(view.data, {
      setItem() {
        throw Error('Private mode');
      },
    }),
  );
  assert.deepEqual(
    new CabFit({
      getItem() {
        throw Error('Private mode');
      },
    }).data,
    view.data,
  );
  console.log(
    'Cab adjustments',
    2 ** combinations.length,
    'paired extrema, malformed input, unavailable storage and calibrated defaults',
  );
} finally {
  await server.close();
}
