import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  let encounters = 0,
    stopped = 0;
  for (const config of [
    [0, 0, 917],
    [1, 1, 508],
    [2, 3, 772],
  ]) {
    const q = await p.evaluate(([line, sky, seed]) => {
      const { city: c, run } = waypoint;
      c.start(line, sky, seed, undefined, false, 'local');
      const d = c.duty,
        b = d.bus;
      c.act('bags');
      const taxis = new Map();
      let min = 100,
        hard = 0,
        wait = 0,
        tick = 0,
        tip;
      const stop = () => {
        if (++tick % 6 === 0) {
          const hit = d.guidance.taxi;
          if (hit) {
            const { trip, room } = hit;
            min = Math.min(min, room);
            const seen = taxis.get(trip) ?? { least: 100, slowed: false };
            seen.least = Math.min(b.v, seen.least);
            if (b.v < 2 && room < 18) seen.slowed = true;
            if (b.v < 0.15 && room < 10) wait += 0.1;
            taxis.set(trip, seen);
            hard = Math.max(hard, -b.gLong);
          }
        }
        return d.index === d.stages && d.status === 'loading';
      };
      run(1980, stop);
      return {
        complete: stop(),
        min,
        seen: taxis.size,
        stopped: [...taxis.values()].filter((a) => a.slowed).length,
        wait,
        hard,
        crash: d.crashes,
        red: d.red,
        tow: d.tows,
        rough: d.rough,
        miss: d.calls.filter((a) => a.miss).length,
      };
    }, config);
    console.log(config, q);
    assert.ok(q.complete && q.min > 1.64 && q.hard < 3.3);
    assert.equal(q.crash + q.red + q.tow + q.rough + q.miss, 0);
    encounters += q.seen;
    stopped += q.stopped;
  }
  assert.ok(encounters > 4 && stopped > 0);
});
