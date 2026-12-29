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
  const { services, alignment } = await load('manhattan/line');
  const { lights } = await load('manhattan/schedule');
  const { Crosstown } = await load('manhattan/crosstown');
  const { contact, Colliders } = await load('world/colliders');
  const { addBuildings } = await load('borough/streets');
  const r = alignment(services[2]),
    plan = lights(services[2], r);
  const col = new Colliders();
  addBuildings(col);
  const net = new Crosstown(plan, 731, new Map(), false);
  const buses = net.cars.filter((c) => c.shuttle);
  assert.equal(buses.length, 6);
  assert.equal(typeof buses[0].shuttle.people, 'function', 'standing and waiting positions on each link');
  const map = new Map();
  let served = 0,
    closest = Infinity,
    fastest = 0;
  const dt = 1 / 15;
  for (let j = 0; j < 15 * 355; j++) {
    net.step(j * dt, dt);
    for (const c of buses) {
      const h = c.shuttle;
      const riders = h.people(c);
      assert.equal(new Set(riders.map((p) => p.id)).size, 3);
      const here = riders.filter((p) => p.carried);
      if (h.door === 0 && c.v > 0.3) assert.equal(here.length, 1);
      for (const p of riders) {
        const old = map.get(c.id * 10 + p.id);
        if (old) {
          const v = Math.hypot(p.x - old.x, p.y - old.y, p.z - old.z) / dt;
          fastest = Math.max(fastest, v);
          assert(v < 10.7, 'jump at ' + [c.id, c.s, h.elapsed, h.visits, p.id, v]);
          if (old.carried !== p.carried) {
            assert(c.v < 0.015 && h.door > 0.98, 'rider left through closed doors');
            served++;
          }
        }
        map.set(c.id * 10 + p.id, { ...p });
        if (!p.carried) {
          assert(!col.circle(p.x, p.z, 0.22), 'rider in a building');
        }
        for (const q of riders) {
          if (p.id === q.id) continue;
          const gap = Math.hypot(p.x - q.x, p.z - q.z);
          closest = Math.min(gap, closest);
          assert(gap >= 0.604, 'shared seat ' + [h.elapsed, p.id, q.id, gap]);
        }
      }
    }
  }
  assert(served > 29);
  console.log({ served, closest, fastest });
} finally {
  await server.close();
}
