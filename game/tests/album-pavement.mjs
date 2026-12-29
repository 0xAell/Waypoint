import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { Box3, Vector3, Matrix4 } from 'three';
import { createServer } from 'vite';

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
const { services, half, elevation, FIFTH, MADISON, latitude, width } = await load('manhattan/line');
const { turnSpoon } = await load('album/worlds/roaster');
const { trade, pitches, pavement } = await load('album/worlds/pavement');
const centre = (m) => new Vector3().setFromMatrixPosition(m);
const avenue = (x) => (x < 70 ? FIFTH : MADISON);
test('A clear strip at every crossing and every stop, enough room for people on foot', () => {
  let count = 0;
  for (const place of places) {
    const n = place.number,
      k = trade(n);
    if (!k) continue;
    const w = new World(place, 0);
    const a = pitches(w, []),
      b = pitches(w, []);
    assert(a.length > 10 && a.length <= 42, [n, a.length].join(' '));
    assert.deepEqual(a, b);
    for (const line of services) {
      for (const x of [FIFTH, MADISON]) {
        const pass = a
          .map((p) => centre(p.matrix))
          .filter((p) => avenue(p.x) === x && p.z > latitude(line.north) && p.z < latitude(line.south));
        assert(pass.some((p) => p.x < x) && pass.some((p) => p.x > x), 'Both sides on ' + line.code + ' for ' + n);
      }
    }
    for (const p of a) {
      const { x, z, y } = centre(p.matrix),
        dx = Math.abs(x - avenue(x)) - half(avenue(x));
      assert(Math.abs(y - elevation(z) - 0.17) < 1e-6);
      assert(dx >= 3.35 && dx <= 5.02);
      for (let i = 57; i <= 97; i++) assert(Math.abs(z - latitude(i)) > width(i) + 7);
      for (const { calls } of services)
        for (const {
          point: [rx, rz],
        } of calls) {
          if (avenue(x) === rx && x < rx === (rx === FIFTH)) assert(Math.abs(rz - z) > 13, n + ' near stop');
        }
      const poles = [{ x, z, hx: 0.15, hz: 0.15, surface: 'metal', yaw: 0 }];
      assert(!pitches(w, poles).some((t) => centre(t.matrix).distanceTo(centre(p.matrix)) < 2.1));
      count++;
    }
    w.site.dispose();
  }
  console.log('Surveyed', count, 'sites');
  assert(count > 200);
});

test('The stirring arc never clips the rim of the roasting pan', () => {
  let widest = 0;
  for (let i = 0; i <= 960; i++) {
    const angle = turnSpoon(i / 30);
    const d = Math.hypot(0.485 * Math.sin(angle), 0.485 * Math.cos(angle) - 0.475);
    widest = Math.max(widest, d);
    assert(d + 0.073 * 1.177 < 0.318, 'Copper against copper');
  }
  assert(widest > 0.14);
});
function check(n, start) {
  const place = places.find((p) => p.number === n);
  const w = new World(place, 0);
  const p = pitches(w, [])[0];
  const { x, z } = centre(p.matrix);
  const bus = { x: avenue(x), z, v: 0, yaw: 0 };
  const read = (t, tiny = false, reduced = false) => {
    w.read({ progress: t / 200, time: t, duration: 200, energy: 0.42, preview: false }, reduced);
    w.site.update(bus, t, tiny, reduced);
    const state = [];
    for (const m of w.site.root.children) {
      if (!m.isInstancedMesh || !m.visible) continue;
      const tx = new Matrix4();
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, tx);
        assert(tx.elements.every(Number.isFinite), m.name);
        const position = centre(tx);
        if (Math.abs(z - position.z) > 5) continue;
        const r = new Box3().setFromBufferAttribute(m.geometry.attributes.position).applyMatrix4(tx);
        const d = Math.min(Math.abs(r.min.x - bus.x), Math.abs(r.max.x - bus.x)) - half(bus.x);
        assert(d > 2.4 && d < 5.8, [m.name, d].join(' '));
        assert(
          r.min.y > elevation(r.min.z) - 0.03 && r.max.y < elevation(r.min.z) + 3,
          [m.name, r.min.y, r.max.y].join(' '),
        );
        state.push([m.name, ...tx.elements]);
      }
    }
    return state;
  };
  try {
    pavement(w, []);
    const initial = read(start);
    assert(initial.length >= 3, 'Expected a built scene on ' + n);
    assert.notDeepEqual(initial, read(start + 1.1));
    assert.deepEqual(initial, read(start));
    assert.deepEqual(read(0, true, true), read(17.5, true, true));
    for (let t = 0; t < 17; t += 0.11) read(t);
  } finally {
    w.site.dispose();
  }
}
test('A hot brazier and spoon share the pavement with the seller, including on reverse seeks', () =>
  check(117, 1.3));

test('A dog follows the bus with the envelope and settles after it passes', async () => {
  const { postGaze } = await load('album/worlds/letterbox');
  for (const dx of [5, 12, 17]) {
    const forward = postGaze(3.5, dx, 0.4, false);
    const back = postGaze(-3.5, dx, 0.4, false);
    assert(forward.azimuth > 0.12 && back.azimuth < -0.12);
    assert(forward.notice > 0.8 && back.notice > 0.8);
    assert.equal(postGaze(97, dx, 0, false).notice, 0);
    assert.deepEqual(postGaze(-3, dx, 0.7, true), postGaze(22, dx, 13, true));
    for (let i = -600; i < 600; i++) {
      const a = postGaze(i / 10, dx, i / 64, false);
      assert(Math.abs(a.azimuth) < 1);
      assert(Math.abs(a.wag) < 0.851);
    }
  }
  check(98, 8.2);
});

test('Street painter', () => check(118, 6.2));

test('The harbour seller and the herring gull clear the pier on reverse seeks', () => check(47, 3.8));

test('The eight news stands carry the daily paper on every street plan', () => {
  const press = [4, 15, 23, 64, 74, 84, 106, 111];
  assert.deepEqual(
    places
      .filter((p) => trade(p.number) === 'newspaper')
      .map((p) => p.number)
      .sort((a, b) => a - b),
    press,
  );
  check(23, 5.1);
});

test('The stamp on the postal dog’s letter and the pillar match the ticket', async () => {
  const { dies } = await load('album/tickets/dies');
  const { postage } = await load('album/worlds/letterbox');
  const post = places.filter((p) => trade(p.number) === 'post');
  assert.equal(post.length, 17);
  for (const place of post) {
    const seen = [];
    const ctx = new Proxy(
      {},
      {
        get:
          (_, key) =>
          (...args) => {
            if (key === 'stroke' && args[0] instanceof Stub) seen.push(args[0].path);
          },
      },
    );
    class Stub {
      constructor(path) {
        this.path = path;
      }
    }
    postage(ctx, place.number, Stub);
    assert.ok(seen.length > 0 && seen.every((d) => d === dies[place.number]));
  }
});

test('Every street in the edition carries an inhabited late-night pitch', () => {
  assert.equal(places.length, 89);
  for (const place of places) assert.ok(trade(place.number), place.name);
  check(44, 8.2);
});

test('The winter seller stirs the pan on both banks of Matchbox Pines', () => {
  assert.equal(trade(120), 'roaster');
  check(120, 43.25);
});
