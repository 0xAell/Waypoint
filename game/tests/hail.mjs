import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const rows = await p.evaluate(() => {
    const { city: c, draw, run } = waypoint;
    c.start(0, 1, 943, undefined, false, 'local');
    run(3);
    draw();
    const f = c.duty.fleet,
      g = f.batches,
      town = g.cabs;
    const taxi = structuredClone(f.all.find((car) => car.kind === 'taxi' && car.speed));
    Object.assign(taxi, { x: 0, z: 0, yaw: 0 });
    const test = (kind, speed, badge, range = 10) => {
      Object.assign(taxi, { badge, speed, kind });
      g.begin(0.32, true);
      g.put(taxi, 0, 0, 0, range * range);
      g.finish();
      const rider = town.fares;
      if (!rider) throw Error('Missing cab passengers');
      const shell = g.shells[kind],
        far = g.far[kind];
      const tag = (shell.count ? shell : far).geometry.attributes.motorTag.getW(0);
      if (tag % 40 !== badge) throw Error('Changed ID');
      if (rider.count) {
        const pos = rider.instanceMatrix.array.slice(12, 15);
        if (pos[0] < 0.26 || pos[0] > 0.54 || pos[1] < 1.1 || pos[1] > 1.27 || pos[2] < 0.532 || pos[2] > 0.815)
          throw Error('Rider outside rear seat ' + pos);
      }
      return [rider.count, tag >= 40];
    };
    const rows = [
      test('taxi', 9, 1),
      test('taxi', 9, 1, 63),
      test('taxi', 0, 1),
      test('taxi', 9, 5),
      test('car', 8, 1),
      test('van', 9, 1),
    ];
    draw();
    return rows;
  });
  assert.deepEqual(rows, [
    [1, true],
    [0, true],
    [0, false],
    [0, false],
    [0, false],
    [0, false],
  ]);
  console.log('Rear seat and roof sign', rows);
});
