import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (page) => {
  const counts = await page.evaluate(() => {
    const { city: c, draw, run } = waypoint;
    c.start(0, 0, 737, undefined, false, 'local');
    const d = c.duty,
      f = d.fleet;
    c.act('bags');
    run(37);
    draw();
    const garage = f.batches,
      inner = garage.cabs;
    if (!inner) throw Error('Nearby saloons have no cab');
    const rows = [];
    for (const kind of ['car', 'taxi', 'van']) {
      // A full-width opaque deck through the seats hides arms and shoulders.
      const shell = garage.shells[kind].geometry;
      const pos = shell.attributes.position,
        idx = shell.index;
      for (let i = 0; i < idx.count; i += 3) {
        const a = [idx.array[i], idx.array[i + 1], idx.array[i + 2]];
        const centre = kind === 'van' ? -0.8 : 0;
        if (
          a.every(
            (k) => pos.getY(k) > (kind === 'van' ? 1.14 : 0.942) && pos.getY(k) < (kind === 'van' ? 1.218 : 0.993),
          ) &&
          a.some((k) => pos.getX(k) < -0.7) &&
          a.some((k) => pos.getX(k) > 0.7) &&
          a.some((k) => pos.getZ(k) < centre) &&
          a.some((k) => pos.getZ(k) > centre)
        )
          throw Error('No floor cutout: ' + kind + ' ' + a.map((k) => [pos.getY(k), pos.getZ(k)]));
      }
      const test = structuredClone(f.all.find((c) => c.kind === kind && c.speed > 0));
      Object.assign(test, { x: 10, z: 4, yaw: 0.317, badge: 3 });
      const inspect = (occupied, dist, steer) => {
        garage.begin(0.26);
        garage.put({ ...test, speed: occupied ? 10 : 0, spin: steer }, 0, 0, 40, dist ** 2);
        garage.finish();
        const driver = inner.heads.count;
        const pose = inner.heads.instanceMatrix.array.slice(0, 16);
        const glazing = inner.windows[kind].count;
        if (!occupied && driver !== 0) throw Error('Driver seated inside a parked vehicle');
        if (dist > 57 && glazing !== 0) throw Error('Near glass too far');
        if (dist < 20 && glazing !== 1) throw Error('Missing glass at close range');
        return { driver, pose, glazing };
      };
      inspect(false, 5, 0);
      const distant = inspect(true, 112, 0);
      const straight = inspect(true, 5, 0),
        turn = inspect(true, 5, 0.38);
      if (!straight.driver || straight.driver !== turn.driver || distant.driver) throw Error('Wrong number of drivers');
      const p = straight.pose;
      if (!Number.isFinite(p[13]) || p[13] < 1.06 || p[13] > (kind === 'van' ? 1.81 : 1.41))
        throw Error('Driver outside cabin');
      if (Math.abs(p[0] - turn.pose[0]) + Math.abs(p[2] - turn.pose[2]) < 0.031)
        throw Error('Driver looking away from turn');
      rows.push([kind, straight.driver, p[13], straight.glazing]);
    }
    run(0.6);
    draw();
    return rows;
  });
  assert(counts.length === 3);
  console.log('Traffic cabs · chassis, heads, eye height, glazing', counts);
});
