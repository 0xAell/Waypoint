import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
// Keep one browser profile and a stable order. An unusual passenger
// can change whether the next duty is an ordinary trip.
const runs =
  '2/3/37074 2/3/37074/0 2/0/37074 2/3/4 2/2/72612 2/2/72612/0 2/1/444 2/0/222 0/0/7 0/0/7/0 0/3/37074 0/2/39218 0/1/11 1/1/5214 1/1/5214/0 1/3/37074 1/3/111 1/0/8888'.split(
    ' ',
  );
await shift(async (p) => {
  let calls = 0,
    timely = 0,
    boarded = 0;
  for (const code of runs) {
    const trip = await p.evaluate(([line, sky, seed, relief = 1]) => {
      const { city: c, input, run } = waypoint;
      input.clear();
      c.start(line, sky, seed, undefined, false, 'local');
      c.steering = c.training = true;
      const d = c.duty;
      if (relief) c.act('bags');
      for (let n = 0; n <= d.stages; n++) {
        if (relief) run(300, () => (d.index === n && d.status === 'loading' && d.parked) || d.index > n || !d.active);
        else {
          if (n) {
            input.stick.forward = 1;
            run(245, () => d.gap.can || d.index > n || !d.active);
          }
          input.stick.forward = 0;
          c.act('doors');
          run(1.1);
          c.act('doors');
          run(60, () => !d.active || d.status === 'approach');
        }
        if (!d.calls[n] || d.index < n) throw Error(d.line.code + ' could not serve ' + n + ' at ' + d.time);
      }
      if (d.active && relief) {
        c.act('bags');
        c.act('doors');
        run(6, () => !d.active);
      }
      const q = d.score();
      return {
        calls: q.calls,
        boarded: q.aboard,
        exited: d.coach.exits,
        expected: d.boardings.length,
        active: d.active,
        timely: q.onTime,
        points: q.points,
        faults: [d.missed, d.crashes, d.tows, d.red, d.rough, q.speeding],
      };
    }, code.split('/').map(Number));
    console.log(code, trip.timely + '/' + trip.calls, trip.points, trip.boarded);
    assert(!trip.active);
    assert.deepEqual(trip.faults, [0, 0, 0, 0, 0, 0]);
    assert.equal(trip.boarded, trip.expected);
    assert.equal(trip.exited, trip.expected);
    calls += trip.calls;
    timely += trip.timely;
    boarded += trip.boarded;
    assert(trip.timely >= trip.calls * 0.85, code);
  }
  console.log({ calls, timely, boarded });
  assert.equal(calls, 317);
  assert(timely >= 0.97 * calls);
});
