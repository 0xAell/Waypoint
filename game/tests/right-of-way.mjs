import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const stats = await p.evaluate(async () => {
    const { city: c, input, run } = waypoint;
    const { discContact } = await import('/src/world/colliders.ts');
    const { vehicle, body } = await import('/src/borough/landing.ts');
    c.start(0, 0, 816);
    const d = c.duty,
      w = d.foot.walk,
      r = d.route;
    input.onAction('bags');
    input.onAction('exit');
    run(28, () => w.active);
    run(0.89);
    if (!w.active) throw Error('No landing');
    const at = [d.bus.x, d.bus.z, d.time];
    const results = [];
    const test = (name, car) => {
      const x = car.x,
        z = car.z,
        dx = -Math.sin(car.yaw),
        dz = -Math.cos(car.yaw);
      if (!(car.v >= 5.5)) throw Error('need moving car');
      const mark = { x: x + dx * 14, z: z + dz * 14 };
      Object.assign(w.here, mark);
      let closest = Infinity,
        hit = 0,
        slowing = 0;
      for (let i = 0; i < 240; i++) {
        run(1 / 60);
        const gap = (mark.x - car.x) * dx + (mark.z - car.z) * dz;
        closest = Math.min(gap, closest);
        if (car.braking) slowing++;
        if (discContact(mark.x, mark.z, body, vehicle(car))) hit++;
      }
      const pushed = Math.hypot(w.x - mark.x, w.z - mark.z);
      const stop = car.v;
      w.here.x += dz * 3.6;
      w.here.z -= dx * 3.6;
      run(2.5);
      const returned = car.v;
      results.push({ name, closest, pushed, hit, slowing, stop, returned });
    };
    for (const name of ['road', 'passing']) {
      const cars = d.fleet[name].cars;
      const car = cars.find((car, i) => {
        const l = r.at(car.s),
          lead = cars[(i + 1) % cars.length];
        return (
          car.v > 6.5 &&
          Math.abs(l.tx) < 0.0001 &&
          r.wrap(lead.s - car.s) > 39 &&
          d.plan.every((light) => Math.abs(r.delta(car.s, light.s)) > 26) &&
          Math.abs(l.z - d.bus.z) > 69
        );
      });
      if (!car) throw Error('no test car ' + name);
      test(name, car);
    }
    const cross = d.fleet.cross.lines.flatMap((line) =>
      line.cars.filter((car, i) => {
        const leader = line.cars[(i + 1) % line.cars.length];
        return (
          car.x > 48 &&
          car.x < 108 &&
          car.v > 6 &&
          Math.abs(Math.cos(car.yaw)) < 0.003 &&
          line.route.wrap(leader.s - car.s) > 34
        );
      }),
    )[0];
    if (!cross) throw Error('No crosstown car');
    test('cross', cross);
    if (at[0] !== d.bus.x || at[1] !== d.bus.z || at[2] !== d.time) throw Error('Lost the waiting bus');
    return results;
  });
  console.log('Forecourt and lanes', stats);
  for (const q of stats) {
    assert.equal(q.hit, 0, 'Through a pedestrian in ' + q.name);
    assert.ok(q.closest > 2.6 && q.closest < 5 && q.pushed < 0.02, 'No space for someone on foot');
    assert.ok(q.slowing > 30 && q.stop < 0.04 && q.returned > 1.9, 'Failed to give way, stop and resume');
  }
});
