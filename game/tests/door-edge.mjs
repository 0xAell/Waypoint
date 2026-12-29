import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const result = await p.evaluate(() => {
    const { city: c, run } = waypoint;
    c.start(0, 0, 7, undefined, false, 'local');
    const d = c.duty,
      b = d.bus;
    const park = (after, gap = 0.22) => {
      d.s = d.route.wrap(d.stop.s + after);
      d.lat = d.route.at(d.stop.s).hw - 1.26 - gap;
      b.place(d.s, d.lat);
      return d.gap;
    };
    const samples = [park(2.81, -0.04), park(2.81, 0.57), park(2.43, -0.04), park(3.06, -0.04), park(2.81, -0.04)];
    d.doors();
    return { access: d.operation.access, samples: samples.map((s) => [s.can, s.blocked]), status: d.status };
  });
  console.log('Walk-up passenger door clearances', result);
  assert(!result.access);
  assert.equal(result.status, 'parked');
  assert.deepEqual(result.samples, [
    [false, true],
    [true, false],
    [true, false],
    [true, false],
    [false, true],
  ]);
});
