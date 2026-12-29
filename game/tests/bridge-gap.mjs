import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const alignment = await p.evaluate(() => {
    const { city: c, run } = waypoint;
    c.start(0, 0, 7, undefined, true, 'local');
    const { duty: d } = c,
      { bus: b, operation: o } = d;
    c.act('bags');
    run(568, () => d.status === 'approach' && o.access && d.guidance.remaining < 17);
    c.act('bags');
    const s = d.stop.s,
      p = d.route.at(s);
    const park = (after, gap = 0.22, angle = 0) => {
      d.s = d.route.wrap(s + after);
      d.lat = p.hw - 1.26 - gap;
      b.place(d.s, d.lat);
      b.yaw += angle;
      return d.gap;
    };
    const samples = [-3.5, 0, 1.4, 2.01, 2.6, 2.81, 3.03, 3.9, 4.35].map((q) => park(q).can);
    const angled = park(2.81, 0.42, 0.045);
    const wide = park(2.81, 0.979);
    park(2.81);
    const before = d.calls.length;
    d.doors();
    const stopped = [d.model.doorTarget, d.status, d.calls.length - before, o.ramp, o.hint?.[0]];
    if (stopped[0]) return { samples, stopped };
    c.act('bags');
    run(8, () => d.status === 'loading');
    const relief = [d.status, d.tows, d.gap.blocked, d.guidance.remaining];
    c.act('bags');
    run(1.4);
    o.action('knee');
    run(1.8);
    o.action('ramp');
    run(7);
    return {
      samples,
      relief,
      wide: wide.can,
      angled: angled.can,
      stopped,
      ok: [o.ramp, o.ready, d.calls.length - before],
    };
  });
  console.log('Assisted pickup around a fixed mast', alignment);
  assert.deepEqual(alignment.samples, [true, true, true, true, false, false, false, true, true]);
  assert.equal(alignment.angled, false);
  assert.equal(alignment.wide, false, 'No clearance for the cane beyond the toe');
  assert.deepEqual(alignment.stopped, [0, 'approach', 0, 0, 'Plate blocked by stop pole']);
  assert.deepEqual(alignment.relief.slice(0, 3), ['loading', 0, false]);
  assert(alignment.relief[3] < -3.48 && alignment.relief[3] > -4.74);
  assert.deepEqual(alignment.ok, [1, true, 1]);
});
