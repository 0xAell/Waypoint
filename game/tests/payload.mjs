import { shift } from './through-harness.mjs';
import assert from 'node:assert/strict';

await shift(async (p) => {
  const log = await p.evaluate(() => {
    const { city: c, run } = waypoint;
    c.start(2, 3, 7, undefined, false, 'local', false, 'rush');
    const { bus: b, coach: q } = c.duty;
    let airborne = 0,
      boarding = 0,
      highestKg = 0,
      unloading = 0,
      worst = 0.0,
      maxBias = 0;
    const weigh = q.weigh.bind(q);
    q.weigh = (bus) => {
      weigh(bus);
      const { total, across, aft } = bus.payload;
      let progress = false,
        seated = 0;
      let aftKg = 0,
        acrossKg = 0;
      for (const { rider: r } of q.people) {
        if (r.state === 'boarding' || r.state === 'leaving') {
          progress = true;
          if (total !== Math.round(total)) {
            if (r.state === 'boarding') boarding++;
            else unloading++;
          }
        } else if (r.state === 'seated') {
          seated++;
          aftKg += r.seat.z * 76;
          acrossKg += r.seat.x * 76;
        }
      }
      if (!progress) {
        if (Math.abs(seated - total) > 0.001) airborne++;
        if (Math.abs(aftKg - aft) > 0.01 || Math.abs(acrossKg - across) > 0.01)
          throw Error('Passengers not weighing on their own seats');
      }
      if (total < seated - 0.00001 || total > q.people.length + 0.00001) throw Error('Incorrect supported mass');
      const span = 5.95;
      worst = Math.max(worst, Math.abs(b.mass * 2.95 - b.frontKg * span - aft));
      maxBias = Math.max(maxBias, Math.abs(b.frontKg - (2.95 * b.mass) / span));
      highestKg = Math.max(highestKg, b.mass);
    };
    c.act('bags');
    run(570, () => c.duty.index >= 5);
    return { highestKg, maxBias, airborne, worst, boarding, unloading, served: c.duty.index, aboard: q.seated };
  });
  console.log('Loaded suspension on 13L', log);
  assert.equal(log.airborne, 0);
  assert(log.worst < 1e-4);
  assert(log.highestKg > 11700 && log.maxBias > 50);
  assert(log.boarding > 10 && log.unloading > 10);
  assert.equal(log.served, 5);
});
