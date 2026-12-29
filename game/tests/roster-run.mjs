import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

// Hold a real accelerator, with both helpers on. Issue the stop and
// operator commands through the same controller as a touch user.
await shift(async (p) => {
  let totals = { calls: 0, board: 0, onTime: 0 };
  for (const i of [8, 1, 0, 2, 3, 4, 5, 6, 7]) {
    const ride = await p.evaluate(async (slot) => {
      const { city: c, input, run } = waypoint;
      const { evaluate } = await import('/src/manhattan/roster.ts');
      const a = (k) => c.act(k);
      c.choose('', true);
      a('roster');
      a('day-' + slot);
      if (!c.training) a('course');
      if (!c.steering) a('assist');
      const cold = slot === 8;
      a(cold ? 'clock-cold' : 'clock-in');
      const d = c.duty,
        op = d.operation;
      const check = (where, ok) => {
        if (!ok)
          throw Error(
            where +
              ' · ' +
              JSON.stringify([
                slot,
                d.index,
                d.status,
                d.gap,
                d.flash,
                d.gear.range,
                d.holdUntil,
                d.gear.available,
                d.bus.v,
                op.hint,
              ]),
          );
      };
      check('Slot', d.slot === slot);
      if (cold) {
        a('starter');
        run(2.3);
        a('brakeTest');
        run(2);
        check('Cold start', op.checked && op.detailed);
      }
      for (let n = 0; n <= d.stages; n++) {
        if (n) {
          if (cold && !d.setBrake) check('Selector', d.gear.range === 'D');
          input.stick.forward = 1;
          run(202, () => d.gap.can || d.notes.requested(n, d.guidance.remaining));
          if (d.notes.requested(n, d.guidance.remaining)) {
            a('remind');
            run(138, () => d.gap.can);
          }
          input.stick.forward = 0;
        }
        check('Lane', d.index === n && d.gap.can);
        a('doors');
        check('Open', d.status === 'loading');
        if (cold) {
          run(1.6);
          if (!op.ready) {
            a('knee');
            run(1.7);
            a('ramp');
            run(2.2);
            check('Plate', op.ready);
          }
          run(71, () => op.stepClear || d.coach.reader.prompt);
          if (d.coach.reader.prompt) {
            a('remind');
            run(70, () => op.stepClear);
          }
          if (op.extended) {
            a('ramp');
            run(2.2);
          }
          if (op.down) {
            a('knee');
            run(1.8);
          }
        }
        run(75, () => d.parked);
        check('Parked', d.parked);
        if (d.holdUntil) run(d.holdUntil + 0.1);
        a('doors');
        run(6, () => !d.active || d.status === 'approach');
        if (cold && !n) {
          a('selectD');
          a('slow');
          check('Drive', d.gear.range === 'D' && !d.setBrake);
        }
      }
      const q = d.score();
      check('Closed', !d.active && q.aboard === d.coach.exits && q.aboard === d.boardings.length);
      return {
        job: slot,
        calls: q.calls,
        onTime: q.onTime,
        points: q.points,
        board: q.aboard,
        exact: q.exact,
        rough: q.rough,
        speed: q.speeding,
        top: Math.max(...q.detail.map((r) => r.meter.mph)),
        mark: evaluate(q),
        signed: !!c.week.slips[slot]?.star,
      };
    }, i);
    for (const k of Object.keys(totals)) totals[k] += ride[k];
    console.log('Shift', i, JSON.stringify(ride));
    assert(ride.signed, JSON.stringify(ride));
  }
  const pin = await p.evaluate(() => [waypoint.city.week.enamel, waypoint.city.week.stars]);
  assert.deepEqual(pin, [2, 9]);
  console.log('Week and extra board completed', totals);
});
