import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const rows = await p.evaluate(() => {
    const { city: c, run, draw, THREE: T } = waypoint;
    const wrong = [];
    for (const line of [1, 2, 0]) {
      c.start(line, 0, 12, undefined, false, 'local');
      const d = c.duty;
      for (const stand of d.fleet.ranks.stops) {
        for (let i = 0; i <= 5; i++) {
          const x = stand.x + stand.dir * (0.41 - 0.24 * i);
          if (d.district.col.circle(x, stand.z - stand.dir * 1.07, 0.38)) wrong.push([stand.id, i]);
        }
      }
    }
    const d = c.duty,
      f = d.fleet,
      lot = f.batches;
    if (wrong.length) throw Error('Blocked taxi rank ' + JSON.stringify(wrong));
    const rows = [];
    for (const off of [true, false]) {
      let trip;
      run(
        176,
        () =>
          !!(trip = [...f.ranks.active].find(
            (q) => q.phase === 'rank' && q.seconds > 0 && q.seconds < 0.2 && q.drop === off,
          )),
      );
      if (!trip) throw Error('Missing job');
      const cab = trip.car,
        head = new T.Vector3(),
        hip = head.clone(),
        last = head.clone();
      let near = 0,
        far = 0,
        high = 0,
        low = 5,
        lurch = 0,
        moving = 0;
      for (let frame = 0; frame < Math.ceil(trip.time * 24); frame++) {
        run(1 / 24);
        lot.begin(0.3);
        lot.put(cab, trip.stop.y + 0.03, 0, d.roadTime, 4);
        lot.finish();
        const agent = lot.hail.visible;
        if (!agent) {
          if (!lot.cabs.fares.count) throw Error('Missing at transfer');
          continue;
        }
        if (lot.cabs.fares.count) throw Error('Duplicate fare');
        const a = agent.person;
        if (!agent.skin.skeleton.bones.includes(a.pupils)) throw Error('Faceless taxi fare');
        a.head.getWorldPosition(head);
        a.body.getWorldPosition(hip);
        if (moving) lurch = Math.max(lurch, last.distanceTo(head));
        last.copy(head);
        high = Math.max(high, head.y - trip.stop.y);
        low = Math.min(low, head.y - trip.stop.y);
        if (trip.stop.dir * (cab.x - head.x) < 0.78) near++;
        if (trip.stop.dir * (cab.x - head.x) > 1.88) far++;
        if (!Number.isFinite(head.y)) throw Error('Broken rig');
        moving++;
      }
      rows.push({ off, near, far, high, low, lurch, moving, occupied: cab.occupied });
      draw();
    }
    return rows;
  });
  console.log(rows);
  for (const q of rows) {
    assert.ok(q.near && q.far && q.high > 1.52 && q.low < 1.31 && q.lurch < 0.27);
    assert.equal(q.occupied, !q.off);
  }
});
