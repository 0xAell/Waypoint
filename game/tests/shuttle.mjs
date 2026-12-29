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
  const { services, alignment, latitude, width, FIFTH } = await load('manhattan/line');
  const { lights } = await load('manhattan/schedule');
  const { people, walk } = await load('manhattan/crossing');
  const { Crosstown } = await load('manhattan/crosstown');
  const { Platoon } = await load('manhattan/flow');
  const { contact, discContact, Colliders } = await load('world/colliders');
  const { addBuildings } = await load('borough/streets');
  const col = new Colliders();
  addBuildings(col);
  const shape = (c) => ({ x: c.x, z: c.z, yaw: c.yaw, hx: c.hx ?? 0.91, hz: c.hz ?? (c.kind === 'van' ? 2.28 : 2.14) });
  for (const [line, seed] of [
    [2, 272],
    [0, 7],
    [1, 35],
  ]) {
    const r = alignment(services[line]),
      plan = lights(services[line], r);
    const walks = new Map(plan.map((l) => [l, people(l, seed, false)]));
    const net = new Crosstown(plan, seed, walks, false);
    const fleet = net.lines.flatMap((q) => q.cars.flatMap((c) => (c.shuttle ? [{ q, c }] : [])));
    assert.equal(fleet.length, 6, 'six neighbourhood loops');
    const avenue = [5.53, 8.91].map((offset, i) => new Platoon(r, plan, seed + i * 9267, offset));
    const lane = avenue.flatMap((a) => a.cars);
    const seen = new Set(),
      stops = new Map(),
      edges = new Set();
    const errors = {};
    const fail = (code, q, c, t, ...data) => (errors[code] ??= [q.north, t, c.x, c.z, c.yaw, c.v, ...data]);
    const dt = 1 / 15;
    for (let n = 0; n < 15 * 327; n++) {
      let t = n * dt;
      for (const a of avenue) a.step(t, dt, 0, 999, 0);
      net.step(t, dt);
      for (const { q, c } of fleet) {
        const { shuttle: h } = c;
        const car = shape(c);
        assert.equal(car.hx, 1.15);
        assert.equal(car.hz, 3.65);
        if (c.v > 5) seen.add(c.id);
        if (h.door > 0.001) {
          if (c.v > 0.002) fail('moving', q, c, t, h.door);
          const s = c.yaw > 0 ? q.north : q.south;
          const d = width(s) - Math.abs(c.z - latitude(s)) - car.hx;
          if (d < 0.14 || d > 0.36) fail('boardingGap', q, c, t, s, d);
          if (h.door > 0.99) stops.set(s, (stops.get(s) ?? 0) + dt);
        }
        if (Math.abs(c.spin) > 0.15) edges.add(c.id);
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            const cos = Math.cos(c.yaw),
              sin = Math.sin(c.yaw);
            const x = c.x + a * car.hx * cos + b * car.hz * sin;
            const z = c.z - a * car.hx * sin + b * car.hz * cos;
            if (
              Math.abs(x - FIFTH) > 7 &&
              Math.abs(x - 302) > 8 &&
              [q.north, q.south].every((s) => Math.abs(z - latitude(s)) > width(s))
            )
              fail('curb', q, c, t, x, z);
          }
        if (col.contacts(car).length) fail('wall', q, c, t);
        const check = (a, label) => {
          if (a === c || Math.abs(c.x - a.x) > 7 || Math.abs(c.z - a.z) > 7) return;
          if (contact(car, shape(a))) fail(label, q, c, t, a.x, a.z, a.v);
        };
        for (const a of q.cars) check(a, 'queue');
        if (c.x < 15 || Math.abs(c.x - 155.7) < 22) for (const a of lane) check(a, 'traffic');
        for (const l of q.lights) {
          if (Math.abs(l.x - c.x) > 14 || Math.abs(l.z - c.z) > 18) continue;
          for (const p of walks.get(l) ?? []) {
            const a = walk(l, t, p);
            if (discContact(a.x, a.z, 0.32, car)) fail('ped', q, c, t, a.x, a.z);
          }
        }
      }
    }
    console.log(
      'Loop',
      line,
      seed,
      seen.size,
      edges.size,
      stops.size,
      'stops served',
      Math.min(...stops.values()),
      JSON.stringify(errors),
    );
    assert.equal(seen.size, 6);
    assert.equal(edges.size, 6);
    assert.equal(stops.size, 12);
    assert(Math.min(...stops.values()) > 4);
    assert.deepEqual(errors, {});
  }
} finally {
  await server.close();
}
