import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const result = await p.evaluate(() => {
    const { city: c, draw, run } = waypoint;
    c.start(0, 0, 816, undefined, false, 'local');
    c.act('bags');
    const d = c.duty,
      f = d.fleet,
      b = d.bus,
      r = d.route;
    run(
      160,
      () =>
        b.v > 4 && b.v < 6 && d.guidance.distance > 37 && d.guidance.remaining > 96 && Math.abs(r.at(d.s).tx) < 0.001,
    );
    if (b.v < 4 || b.v > 6) throw Error('No approach');
    const make = (dist, offset, car) => {
      const x = b.x - Math.sin(b.yaw) * dist + Math.cos(b.yaw) * offset;
      const z = b.z - Math.cos(b.yaw) * dist - Math.sin(b.yaw) * offset;
      const q = {
        x,
        z,
        yaw: b.yaw,
        hx: 0.91,
        hz: 2.14,
        vx: 0,
        vz: 0,
        mass: 1490,
        inertia: 3000,
        spin: 0,
        surface: 'car',
      };
      f.bump(car, q);
      return q;
    };
    const [cut, far] = f.parked.filter((k) => Math.abs(k.z - b.z) > 250);
    const start = b.v,
      l = d.s;
    const mark = make(25, 0, cut);
    const distant = make(176, 0, far);
    let v = Infinity,
      nearest = 100,
      held = 0;
    for (let k = 0; k < 540; k++) {
      run(1 / 60);
      nearest = Math.min(nearest, Math.hypot(mark.x - b.x, mark.z - b.z));
      v = Math.min(v, b.v);
      if (Math.abs(b.v) < 0.06) held++;
    }
    draw();
    if (d.crashes || nearest < 8.44 || held < 70)
      throw Error('Relief driver did not hold short ' + JSON.stringify({ v, nearest, held, crashes: d.crashes }));
    run(22, () => d.tows > 0);
    if (f.drift.has(cut) || f.using.has(cut) || f.all.includes(cut))
      throw Error(
        'Lane still blocked ' +
          JSON.stringify({
            tows: d.tows,
            v: b.v,
            s: d.s,
            l,
            mark,
            q: d.guidance,
            stalled: d.relief.stalled,
            C: f.incident.clearance(b, b.hx, b.hz),
          }),
      );
    if (!f.drift.has(far)) throw Error('Cleared a distant collision');
    run(72, () => r.delta(l, d.s) > 35);
    const progress = r.delta(l, d.s);
    if (progress < 35 || d.crashes || d.red || d.tows !== 1)
      throw Error('No onward service ' + JSON.stringify({ progress, crashes: d.crashes, tows: d.tows, red: d.red }));
    return { start, nearest, held, progress, tows: d.tows, crashes: d.crashes };
  });
  assert.equal(result.tows, 1);
  console.log('Relief driver stop and local recovery', result);
});
