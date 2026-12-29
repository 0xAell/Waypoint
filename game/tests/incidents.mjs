import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (page) => {
  const data = await page.evaluate(async () => {
    const { city: c, run, draw } = waypoint;
    c.start(0, 0, 816, undefined, false, 'local');
    c.act('bags');
    c.act('exit');
    const d = c.duty;
    run(30, () => d.foot.walk.active);
    run(1);
    const { contact } = await import('/src/world/colliders.ts');
    const { fleet: f, route: r, bus: b } = d;
    const reset = () => f.reset(r, d.plan, d.seed, d.walks, false, d.roadTime);
    let t = d.roadTime;
    const step = () => f.step(b, d.s, d.lat, (t += 1 / 60), 1 / 60);
    const mock = (v, x = v.x, z = v.z, yaw = v.yaw) => ({
      x,
      z,
      yaw,
      vx: 0,
      vz: 0,
      spin: 0,
      mass: 1480,
      inertia: 3030,
      hx: 0.91,
      hz: 2.14,
      surface: 'car',
    });
    const start = f.road.cars.find((q) => q.v > 4);
    const stopped = mock(start);
    const original = start.s;
    f.bump(start, stopped);
    for (let i = 0; i < 60; i++) step();
    if (start.s !== original || f.road.cars.includes(start)) throw Error('A wreck is still driving in its former lane');
    const lanes = [];
    for (const id of ['road', 'passing', 'cross']) {
      reset();
      const road = f[id];
      const laneset = id === 'cross' ? road.lines : [road];
      const lane = laneset
        .map((line) =>
          line.cars.find((car, i) => {
            const lead = line.cars[(i + 1) % line.cars.length];
            if (car.v < 5.9 || Math.abs(car.z - b.z) < 120 || Math.abs(car.spin) > 0.001 || car.braking) return false;
            if (id === 'cross')
              return (
                Math.abs(car.x - 74) < 27 && Math.abs(Math.cos(car.yaw)) < 0.02 && line.route.wrap(lead.s - car.s) > 43
              );
            return (
              Math.abs(Math.sin(car.yaw)) < 0.001 &&
              d.plan.every((a) => Math.abs(r.delta(a.s, car.s)) > 27) &&
              r.wrap(lead.s - car.s) > 43
            );
          }),
        )
        .find(Boolean);
      if (!lane) throw Error('No suitable test driver ' + id);
      const driver = lane,
        cut = f.parked[0];
      const dx = -Math.sin(driver.yaw),
        dz = -Math.cos(driver.yaw);
      const q = mock(cut, driver.x + dx * 18, driver.z + dz * 18, driver.yaw + 0.24);
      f.bump(cut, q);
      let speed = driver.v,
        brakes = 0,
        min = 99,
        hit = 0;
      for (let i = 0; i < 228; i++) {
        step();
        min = Math.min(min, (q.x - driver.x) * dx + (q.z - driver.z) * dz);
        if (driver.braking) brakes++;
        if (contact(mock(driver), q)) hit++;
      }
      if (hit || min < 4.42 || driver.v > 0.1 || !brakes || f.drift.has(driver))
        throw Error('Unsafe approach: ' + JSON.stringify({ id, min, hit, speed, v: driver.v, brakes }));
      lanes.push({ id, min, speed, brakes });
    }
    reset();
    const [a, n, h] = f.parked.slice(0, 3);
    // Isolate an impulse chain in a long, level part of the traffic lane.
    const x = 302,
      z = -440;
    const one = mock(a, x, z),
      two = mock(n, x, z - 5.54),
      three = mock(h, x, z - 10.812);
    one.vz = -13;
    f.bump(a, one);
    Object.assign(n, { x, z: two.z, yaw: 0, kind: 'car' });
    Object.assign(h, { x, z: three.z, yaw: 0, kind: 'car' });
    let received = false,
      moved = false,
      secondary = false,
      dents = false;
    let energy = 0,
      ink = 0;
    for (let i = 0; i < 106; i++) {
      step();
      const q = f.drift.get(n),
        k = f.drift.get(h);
      if (q && q.vz < -0.5) received = true;
      if (k && k.vz < -0.1) secondary = true;
      if (q && q.z < two.z - 0.2) moved = true;
      if (f.using.get(a)?.damage > 0 && f.using.get(n)?.damage > 0) dents = true;
      const kinetic = (q) => (q ? q.mass * 0.5 * (q.vx * q.vx + q.vz * q.vz) + q.inertia * 0.5 * q.spin * q.spin : 0);
      energy = Math.max(energy, kinetic(one) + kinetic(q) + kinetic(k));
      if (f.collateral?.length) ink += f.collateral.length;
    }
    if (!received || !moved || !secondary || !dents || !ink)
      throw Error('No chain ' + JSON.stringify({ received, moved, secondary, dents, ink }));
    if (energy > (1480 * 13 * 13) / 2 + 1) throw Error('Escalating energy');
    if (contact(one, f.drift.get(n))?.depth > 0.01) throw Error('Cars fused');
    draw();
    return { speed: b.v, lanes, energy, ink, received, moved, secondary, dents };
  });
  assert(data.lanes.length === 3 && data.speed === 0);
  console.log('Traffic yielding and secondary damage', data);
});
