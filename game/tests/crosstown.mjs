import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
const load = (name) => server.ssrLoadModule('/src/' + name + '.ts');
try {
  const { services, alignment, FIFTH, MADISON, latitude, width, direction } = await load('manhattan/line');
  const { lights } = await load('manhattan/schedule');
  const { walk, people } = await load('manhattan/crossing');
  const { Platoon } = await load('manhattan/flow');
  const { contact, discContact } = await load('world/colliders');
  const { Crosstown } = await load('manhattan/crosstown');
  const { addBuildings } = await load('borough/streets');
  const { Colliders } = await load('world/colliders');
  const col = new Colliders();
  addBuildings(col);
  const shape = (c) => ({ x: c.x, z: c.z, yaw: c.yaw, hx: 0.91, hz: c.kind === 'van' ? 2.28 : 2.14 });
  for (const [line, seed] of [
    [2, 5982],
    [1, 48],
    [0, 816],
  ]) {
    const service = services[line],
      r = alignment(service),
      plan = lights(service, r);
    const walks = new Map(plan.map((l) => [l, people(l, seed, false)]));
    const net = new Crosstown(plan, seed, walks, false);
    const road = new Platoon(r, plan, seed),
      outer = new Platoon(r, plan, seed + 9267, 8.91);
    const main = road.cars.concat(outer.cars);
    const seen = new Set();
    let curbs = 0,
      walls = 0;
    for (const q of net.lines) {
      const { route, north, south } = q;
      assert(direction(north) <= 0 && direction(south) >= 0 && south < north);
      for (const n of [north, south]) {
        assert(![service.north, service.south].includes(n));
        assert(!seen.has(n));
        seen.add(n);
      }
      for (let d = 0; d < route.length; d += 0.38) {
        const { x, z, tx, tz } = route.at(d);
        const b = { x, z, yaw: Math.atan2(-tx, -tz), hx: 0.94, hz: 2.3 };
        if (col.contacts(b).length) walls++;
        for (const tail of [-2.28, -1, 0, 1, 2.28])
          for (const side of [-0.91, 0.91]) {
            const u = x + tx * tail - tz * side,
              v = z + tz * tail + tx * side;
            const onRoad =
              Math.abs(u - FIFTH) < 7 ||
              Math.abs(u - 302) < 8 ||
              Math.abs(v - latitude(north)) < width(north) ||
              Math.abs(v - latitude(south)) < width(south);
            if (!onRoad) curbs++;
          }
      }
    }
    assert.ok(net.lines.length >= 14);
    let emergency = 0,
      sharpest = 0;
    let moving = 0,
      turns = 0,
      signals = 0,
      brakes = 0,
      looped = 0,
      worst = 0;
    const lost = new Set(net.cars.map((c) => c.id)),
      start = net.cars.map((c) => c.s);
    const accidents = { person: 0, queue: 0, avenue: 0 };
    const details = {};
    const dt = 1 / 20;
    for (let frame = 0; frame < (line === 2 ? 4200 : 1750); frame++) {
      const t = frame * dt;
      road.step(t, dt, 0, 999, 0);
      outer.step(t, dt, 0, 999, 0);
      const last = net.cars.map((c) => [c.x, c.z, c.s, c.v]);
      net.step(t, dt);
      const grid = new Map();
      for (const a of main) {
        if (Math.abs(a.x - MADISON) > 19 && a.x > 12) continue;
        const k = Math.floor(a.z / 9);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(a);
      }
      let i = 0;
      for (const q of net.lines) {
        const { route, cars } = q;
        for (let j = 0; j < cars.length; j++) {
          const c = cars[j],
            leader = cars[(j + 1) % cars.length];
          const [x, z, s, v] = last[i];
          if ((v - c.v) / dt > 5.01) {
            emergency++;
            sharpest = Math.max(sharpest, (v - c.v) / dt);
          }
          if (c.s < s) looped++;
          if (route.wrap(c.s - start[i]) > 80) lost.delete(c.id);
          i++;
          const step = Math.hypot(x - c.x, z - c.z);
          worst = Math.max(worst, step);
          if (step > 0.2) moving++;
          if (Math.abs(c.spin) > 0.1) turns++;
          if (c.indicating) signals++;
          if (c.braking) brakes++;
          const car = shape(c),
            k = Math.floor(c.z / 9);
          if (contact(shape(leader), car)) accidents.queue++;
          if (c.x > 10 && Math.abs(c.x - MADISON) > 14) continue;
          for (let m = k - 1; m <= k + 1; m++)
            for (const n of grid.get(m) ?? []) {
              if (Math.abs(c.x - n.x) > 5 || Math.abs(c.z - n.z) > 5 || !contact(shape(n), car)) continue;
              accidents.avenue++;
              details.avenue ??= [t, q.north, c.x, c.z, c.v, n.x, n.z, n.v];
            }
          for (const l of q.lights) {
            if (Math.abs(l.x - c.x) > 13 || Math.abs(l.z - c.z) > 16) continue;
            for (const p of walks.get(l) ?? []) {
              const a = walk(l, t, p);
              if (!discContact(a.x, a.z, 0.33, car)) continue;
              accidents.person++;
              details.person ??= [t, q.north, c.x, c.z, c.v, a.x, a.z];
            }
          }
        }
      }
    }
    const result = {
      line,
      emergency,
      sharpest,
      lines: net.lines.length,
      total: net.cars.length,
      curbs,
      walls,
      moving,
      turns,
      signals,
      brakes,
      looped,
      worst,
      stuck: lost.size,
      accidents,
      details,
    };
    console.log(JSON.stringify(result));
    assert.ok(worst < 0.61 && looped > 24 && brakes > 100 && turns > 100 && signals > 100);
    assert.equal(curbs + walls + lost.size, 0);
    assert.equal(emergency, 0);
    assert.deepEqual(accidents, { person: 0, queue: 0, avenue: 0 });
  }
} finally {
  await server.close();
}
