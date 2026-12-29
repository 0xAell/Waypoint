import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { createServer } from 'vite';

const app = await createServer({
  configFile: false, appType: 'custom', logLevel: 'error',
  server: { watch: null, hmr: false, ws: false, middlewareMode: true },
  optimizeDeps: { noDiscovery: true },
});
after(() => app.close());
const load = (file) => app.ssrLoadModule('/src/album/worlds/' + file + '.ts');
const { World, pin } = await load('world');
const { places } = await load('places');
const { trade } = await load('pavement');
const { chestnuts } = await load('roaster');
const winters = places.filter((p) => trade(p.number) === 'roaster');

// A face-on, depth-tested sample of only the enamel and its surrounding
// metal. Measuring assembled vertices catches reversed or buried details
// without uploading any artwork or requiring a display.
const width = 144, height = 100;
function photograph(body, light) {
  const depth = new Float32Array(width * height);
  const pigment = new Uint8Array(width * height * 3);
  const layers = new Map();
  for (const mesh of [body, light]) {
    const { position: p, color: rgb } = mesh.geometry.attributes;
    const index = mesh.geometry.index.array;
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i], b = index[i + 1], c = index[i + 2];
      if (Math.min(p.getZ(a), p.getZ(b), p.getZ(c)) < 0.681) continue;
      const x = p.getX(a) * 200 + 72, y = (p.getY(a) - 0.663) * 200 + 50;
      const dx = (p.getX(b) - p.getX(a)) * 200, dy = (p.getY(b) - p.getY(a)) * 200;
      const ex = (p.getX(c) - p.getX(a)) * 200, ey = (p.getY(c) - p.getY(a)) * 200;
      const area = dx * ey - dy * ex;
      if (Math.abs(area) < 0.00001) continue;
      const flat = p.getZ(a) > .703 && p.getZ(a) === p.getZ(b) && p.getZ(a) === p.getZ(c);
      const tone = [rgb.getX(a), rgb.getY(a), rgb.getZ(a)].join(',');
      const layer = Math.round(1000 * p.getZ(a)) * width * height;
      const minX = Math.max(0, Math.floor(x + Math.min(0, dx, ex)));
      const maxX = Math.min(width - 1, Math.ceil(x + Math.max(0, dx, ex)));
      const minY = Math.max(0, Math.floor(y + Math.min(0, dy, ey)));
      const maxY = Math.min(height - 1, Math.ceil(y + Math.max(0, dy, ey)));
      for (let row = minY; row <= maxY; row++) for (let col = minX; col <= maxX; col++) {
        const u = ((col + .23 - x) * ey - (row + .29 - y) * ex) / area;
        const v = ((row + .29 - y) * dx - (col + .23 - x) * dy) / area;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const k = row * width + col;
        if (flat && col > 3 && col < width - 3 && row > 5 && row < height - 5) {
          assert(area > 0, 'An enamel face is turned inwards');
          const previous = layers.get(layer + k);
          assert(!previous || previous === tone, 'Two different pigments share one depth');
          layers.set(layer + k, tone);
        }
        const z = p.getZ(a) * (1 - u - v) + p.getZ(b) * u + p.getZ(c) * v;
        if (z < depth[k]) continue;
        depth[k] = z;
        for (let j = 0; j < 3; j++) pigment[3 * k + j] = Math.min(255, 255 * Math.sqrt(rgb.array[3 * a + j]));
      }
    }
  }
  return { pigment, depth };
}

function visit(place, check) {
  const w = new World(place, 0);
  try {
    const state = JSON.stringify(w.rng);
    chestnuts(w, w.assembly([pin(0, 0, 0)], 95));
    assert.equal(JSON.stringify(w.rng), state);
    w.read({ time: 2, progress: .01, duration: 200, energy: .52, preview: false }, false);
    w.site.update({ x: 0, z: 5, yaw: 0 }, 2, false, false);
    const parts = w.site.root.children.filter(m => m.isInstancedMesh);
    const get = name => parts.find(m => m.name === name);
    const cart = get('Chestnut cart'), lamps = get('Chestnut cart · lamps');
    check({ cart, lamps, parts, get });
  } finally {
    w.site.dispose();
  }
}

test('Eighteen winter stops keep the existing cart, its stirring seller and its draw budget', () => {
  assert.equal(winters.length, 18);
  let peak = 0, reference;
  for (const p of winters) visit(p, ({ cart, lamps, parts, get }) => {
    const count = parts.reduce((sum, m) => sum + m.geometry.index.count / 3, 0);
    peak = Math.max(peak, count);
    assert.equal(parts.length, 6);
    assert(count <= (p.setting.ground[0] === 'snow' ? 13836 : 13476), p.name + ' has ' + count);
    assert(!cart.material.map && !lamps.material.map, 'The emblem lives in the original vertex batches');
    const seller = ['The winter seller', 'Chestnut spoon'].map(name => get(name).geometry.attributes.position.array);
    if (!reference) reference = seller;
    else assert.deepEqual(seller, reference);
    for (const mesh of [cart, lamps]) {
      const { position, normal, color } = mesh.geometry.attributes;
      assert(position.array.every(Number.isFinite) && color.array.every(Number.isFinite));
      const v = new Vector3();
      for (let i = 0; i < normal.count; i++) {
        if (position.getZ(i) > .69 && Math.abs(position.getX(i)) < .369 && position.getY(i) < .92) {
          assert(v.fromBufferAttribute(normal, i).length() > .98);
        }
      }
    }
    const pose = new Matrix4();
    cart.getMatrixAt(0, pose);
    const cam = new PerspectiveCamera(64, 16 / 9, .1, 150);
    cam.position.set(3.4, 1.64, 5.2);
    cam.lookAt(0, 1.16, 0);
    cam.updateMatrixWorld();
    const x = at => new Vector3(at, .663, .719).applyMatrix4(pose).project(cam).x * 960;
    const points = cart.geometry.attributes.position;
    let edge = 0;
    for (let i = 0; i < points.count; i++) {
      const r = Math.abs(points.getX(i)), y = Math.abs(points.getY(i) - .663);
      if (r < .36 && y < .03 && points.getZ(i) > .68) edge = Math.max(edge, r);
    }
    assert(x(edge) - x(-edge) >= 65, 'Badge too small seen obliquely from the front seats');
  });
  console.log('Widest budget', peak, 'triangles, six calls');
});

test('The oak uprights and brass sleeves do not share a surface', () => {
  visit(winters[0], ({ cart }) => {
    const points = cart.geometry.attributes.position;
    for (const centre of [-1.031, 1.031]) {
      // Measure each outside face at the lower end of the post or sleeve.
      function halfWidth(y) {
        for (let i = 0; i < points.count; i++) {
          const x = Math.abs(points.getX(i) - centre), z = Math.abs(points.getZ(i) + .04);
          if (Math.abs(points.getY(i) - y) < .001 && x < .05 && z < .05) return [x, z];
        }
        assert.fail('Missing upright');
      }
      const post = halfWidth(.5525);
      assert(halfWidth(.925).every((d, i) => d - post[i] > .001), 'Flush metal flickers as the bus passes');
    }
  });
});

test('The front of each cart carries a visible and different design', () => {
  const seen = new Map();
  let nearest = 1;
  for (const p of winters) visit(p, ({ cart, lamps }) => {
    const { pigment, depth } = photograph(cart, lamps);
    let lit = 0, enamel = 0;
    for (let i = 0; i < depth.length; i++) {
      const sum = pigment[3 * i] + pigment[3 * i + 1] + pigment[3 * i + 2];
      if (sum > 525) lit++;
      if (depth[i] > .704 && sum < 270) enamel++;
    }
    assert(lit > 275 && enamel > 2100, p.name + ' lost the contrast of its metalwork');
    for (const [name, earlier] of seen) {
      let changed = 0;
      for (let i = 0; i < pigment.length; i += 3) {
        const change = Math.abs(earlier[i] - pigment[i]) + Math.abs(earlier[i + 1] - pigment[i + 1])
          + Math.abs(earlier[i + 2] - pigment[i + 2]);
        if (change > 97) changed++;
      }
      const fraction = changed / (width * height);
      nearest = Math.min(nearest, fraction);
      assert(fraction > .092, p.name + ' resembles ' + name + ' at seat scale');
    }
    seen.set(p.name, pigment);
  });
  console.log('Smallest distinct area', (100 * nearest).toFixed(1) + '%');
});
