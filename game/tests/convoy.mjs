import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (page) => {
  const counts = await page.evaluate(() => {
    const { city: c, draw, run } = waypoint;
    c.start(0, 1, 2334, undefined, false, 'local');
    const d = c.duty,
      b = d.bus,
      f = d.fleet;
    c.act('bags');
    run(35);
    draw();
    const garage = f.batches;
    if (!garage.far) throw Error('No distance tier');
    const result = {};
    const n = (m) => m.geometry.index.count / 3;
    for (const k of ['taxi', 'car', 'van']) {
      const far = garage.far[k],
        near = garage.shells[k];
      const test = structuredClone(f.all.find((c) => c.kind === k && c.speed !== 0));
      test.indicating = -1;
      test.braking = true;
      test.badge = 0;
      garage.begin(0.61);
      for (const d of [18, 204]) garage.put(test, 0, 0, 0, d * d);
      garage.finish();
      const tag = (m) => Array.from(m.geometry.attributes.motorTag.array.slice(0, 4));
      if (near.count !== 1 || far.count !== 1 || tag(far).join() !== tag(near).join())
        throw Error('Changed vehicle between levels');
      const lamps = tag(garage.lamps[k]);
      if (lamps[0] < 2 || lamps[1] !== -1) throw Error('Missing left turn/brake lights');
      result[k] = [n(near), n(far)];
    }
    f.draw(b, 0.61, false);
    run(1);
    draw();
    return result;
  });
  console.log('Triangles close, distant', counts);
  for (const [a, b] of Object.values(counts)) assert(b < a * 0.23);
});
