import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const results = await p.evaluate(() => {
    const { city: c, run, draw } = waypoint;
    const check = (x, t) => {
      if (!x) throw Error(t);
    };
    const res = [];
    for (const late of [false, true]) {
      c.start(0, 1, 21, undefined, false, 'local', true, 'request');
      const d = c.duty,
        b = d.bus,
        i = d.timetable.findIndex((q) => q.clear);
      c.act('bags');
      run(670, () => d.rolling && (!late || d.route.delta(d.s, d.stop.s) < 6));
      draw();
      check(d.rolling && d.index === i, 'missed first empty stop');
      const speed = b.v,
        left = d.route.delta(d.s, d.stop.s);
      check(!late || speed > 3, 'not moving ' + speed);
      if (!late) {
        c.act('exit');
        check(d.requested && !d.rolling, 'walk did not override through call');
        c.act('exit');
        check(d.rolling && !d.requested, 'failed to cancel');
      }
      c.act('exit');
      run(0.06);
      check(d.relief.exitRequested && d.rolling === late, 'wrong exit plan');
      run(162, () => d.foot.walk.active);
      const q = d.score();
      const on = d.index,
        s = d.s;
      draw();
      run(14);
      check(
        d.foot.walk.active && d.relief.position === 'street' && on === d.index && d.s === s,
        'March left the walker',
      );
      check(on === i + (late ? 1 : 0) && d.calls[on].exact, 'wrong stop ' + on);
      check(!q.rough && !q.red && !q.crashes && !q.missed && !q.tows, 'unsafe stop ' + JSON.stringify(q.detail));
      check(!!d.calls[i].clear === late, 'log disagrees');
      res.push({ late, speed, left, i, on });
    }
    return res;
  });
  assert.equal(results.length, 2);
  console.log(results);
});
