// Ground contacts, sight lines and moving gaze for the verge.
import { createServer } from 'vite';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4, Vector3, Box3 } from 'three';
const app = await createServer({
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { watch: null, hmr: false, ws: false, middlewareMode: true },
  optimizeDeps: { noDiscovery: true },
});
after(() => app.close());
const load = (path) => app.ssrLoadModule('/src/' + path + '.ts');
const { World } = await load('album/worlds/world');
const { places } = await load('album/worlds/places');
const { trade, pitches, pavement } = await load('album/worlds/pavement');
const { half, FIFTH, MADISON, elevation } = await load('manhattan/line');
const visits = [5, 7, 9, 13, 14, 16, 38, 41, 48, 49, 62, 65, 71, 76, 81, 93, 113, 116];
test('Keep the deer with the long grass, not the bare towns or the harbour', () => {
  assert.deepEqual(
    places
      .filter((t) => trade(t.number) === 'deer')
      .map((t) => t.number)
      .sort((a, b) => a - b),
    visits,
  );
});
test('The doe notices a live coach before the youngster does and turns back to the ground', async () => {
  const { browsing } = await load('album/worlds/clearing');
  for (const side of [-1, 1]) {
    const pose = (z, young = false, t = 16, still = false) => browsing(z, 9, side, t, young, still);
    const a = pose(-67),
      b = pose(-14),
      c = pose(14);
    assert(Math.abs(a.rise) < 0.001);
    assert(b.rise > 0.95 && c.rise > 0.95);
    assert(b.yaw < c.yaw, 'the head must turn as the coach passes');
    assert(pose(28).rise > pose(28, true).rise, 'watchful doe');
    assert.deepEqual(pose(-12, true, 40, true), pose(43, true, 1, true));
    assert.deepEqual(pose(45, false, 40, true), pose(-16, false, 1, true));
    let prior;
    for (let i = -180; i <= 180; i++) {
      const m = pose(i * 0.375, false, 10 + i / 30);
      if (prior)
        for (const k of ['yaw', 'pitch', 'bank', 'neck'])
          assert(Math.abs(m[k] - prior[k]) < 0.11, k + ' jump on ' + i);
      prior = m;
    }
  }
});
test('Stay on the dry verge and preserve the aisle even at maximum reach', async () => {
  let count = 0;
  for (const n of visits) {
    const place = places.find((p) => p.number === n);
    const w = new World(place, 0);
    try {
      const pins = pitches(w, []);
      pavement(w, []);
      const inspect = (p, along, t, reduced = false) => {
        const [x, , z] = p.matrix.elements.slice(12);
        const lane = x < 70 ? FIFTH : MADISON;
        const bus = { x: lane, z: z + along, v: -5, yaw: 0 };
        w.read({ time: t, progress: t / 180, duration: 180, energy: 0.27, preview: false }, reduced);
        w.site.update(bus, t, false, reduced);
        const out = [];
        let planted = false;
        for (const m of w.site.root.children) {
          if (!m.isInstancedMesh || !m.visible) continue;
          const tx = new Matrix4(),
            v = new Vector3(),
            box = new Box3();
          for (let i = 0; i < m.count; i++) {
            m.getMatrixAt(i, tx);
            v.setFromMatrixPosition(tx);
            if (Math.abs(v.z - z) > 4 || Math.abs(v.x - x) > 4) continue;
            assert(tx.elements.every(Number.isFinite) && tx.determinant() > 0, m.name);
            box.setFromBufferAttribute(m.geometry.attributes.position).applyMatrix4(tx);
            const d = Math.min(Math.abs(box.min.x - lane), Math.abs(box.max.x - lane)) - half(lane);
            const exact = elevation(v.z);
            const context = [n, m.name, d, box.min.y - exact, box.max.y - exact].join(' ');
            assert(d > 2.6 && d < 5.8, context);
            assert(box.min.y - exact > -0.035 && box.max.y - exact < 3.01, context);
            if (m.name === 'Pair of hooves') {
              planted = true;
              assert(Math.abs(box.min.y - exact - 0.17) < 0.053, context);
            }
            out.push([m.name, ...tx.elements]);
            count++;
          }
        }
        assert(planted, 'No contact at ' + n);
        return out;
      };
      for (const p of pins.slice(0, 4)) {
        const still = inspect(p, 0, 0, true);
        assert.deepEqual(still, inspect(p, 0, 52, true));
        const near = inspect(p, 0, 1);
        assert.notDeepEqual(near, inspect(p, 0, 1.8));
        for (let i = -16; i <= 16; i++) inspect(p, i * 3.55, 15 + i * 0.64);
        assert.deepEqual(near, inspect(p, 0, 1));
      }
    } finally {
      w.site.dispose();
    }
  }
  console.log(count, 'checked poses');
  assert(count > 14000);
});
