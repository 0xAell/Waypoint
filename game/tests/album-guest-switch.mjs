// The guest who rode here should stay on until a physical stop. A different
// record cannot borrow that person's prop for its own part in the film.
import { studio } from '../scripts/album/studio.mjs';
import assert from 'node:assert/strict';
await studio(992, 558, async (page) => {
  const start = await page.evaluate(() => film.board({ record: 117, seed: 4, sky: 2, at: 25 }));
  const events = await page.evaluate(async () => {
    const { city: c } = waypoint,
      d = c.duty,
      n = c.night;
    const guest = n.travelers.guest;
    if (!guest) return { empty: true };
    n.command('film');
    const before = d.index;
    const events = [];
    for (const [number, at] of [
      [119, 193.2],
      [117, 38],
      [119, 194.8],
    ]) {
      n.conductor.select(number, 'once', at);
      await n.conductor.ready;
      // Keep the bus parked at the boarding stop. Play through the fade.
      for (let i = 0; i < 120; i++) {
        n.before(1 / 60);
        n.after(1 / 60, false, false);
      }
      waypoint.draw();
      events.push({
        number: n.frame?.number,
        t: n.frame?.time,
        performer: n.saloon.film.person?.name,
        stayed: guest === n.travelers.guest,
        person: n.travelers.guest?.name,
        stop: d.index,
        shot: n.saloon.film.shotName,
        seed: !!n.wish?.subject,
      });
    }
    return { before, events };
  });
  console.log(start, events);
  assert.ok(!events.empty);
  assert.equal(events.events.length, 3);
  for (const [i, e] of events.events.entries()) {
    assert.equal(e.number, [119, 117, 119][i]);
    assert.equal(e.stop, events.before);
    assert.equal(e.stayed, true, 'A passenger disappeared between stops');
    if (e.number === 119) {
      assert.equal(e.seed, false, 'A departing guest launched a seed from the wrong prop');
      assert.equal(e.performer, undefined, 'The director followed a passenger from a different song');
    }
  }

  // Closer follows the passenger still in this row. Hold the coach
  // between stops, keeping the passenger, seat and record controls live.
  const detail = await page.evaluate(async () => {
    await film.board({ record: 98, seed: 4, at: 23, seek: 50.5, look: 'detail', actions: [[.7, 'night lighter']] });
    const { city, input, THREE: T } = waypoint, d = city.duty, n = city.night, guest = n.saloon.neighbor;
    if (guest?.number !== 98 || guest.seat.x < 0) throw Error('Missing right-hand letter');
    function pose() {
      for (let i = 0; i < 180; i++) {
        n.before(1 / 60);
        d.foot.step(1 / 60, input, false, false, false);
        n.after(1 / 60, false, true);
      }
      const item = d.model.body.worldToLocal(guest.item.getWorldPosition(new T.Vector3()));
      return {
        record: n.frame?.number,
        seated: n.saloon.neighbor === guest && n.saloon.looking === 'detail',
        offset: guest.seat.z - d.foot.z,
        lift: n.saloon.current.prop.y - item.y,
      };
    }
    const poses = [pose()];
    for (const [number, from] of [[119, 2], [98, 7], [119, 52]]) {
      n.conductor.select(number, 'once', from);
      await n.conductor.ready;
      poses.push(pose());
    }
    return poses;
  });
  console.log('Letter and lens through three changes of record', detail);
  assert.deepEqual(detail.map(p => p.record), [98, 119, 98, 119]);
  for (const [i, p] of detail.entries()) {
    assert.ok(p.seated, 'stay with the same guest');
    assert.ok(Math.abs(p.offset - (i < 2 ? .276 : .108)) < .001, 'lean only for the actual raised letter');
    assert.ok(Math.abs(p.lift - (i < 2 ? .158 : .009)) < .01, 'follow the postman’s hand through the switch');
  }
});
