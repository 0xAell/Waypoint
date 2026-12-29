import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { install } from './album-traveler-fixture.mjs';

await shift(async page => {
  await page.locator('.city-start').click();
  await install(page);

  // Preparing a costume during dispatch should not put a single extra
  // person in the street, reserve a chair or hold either door.
  const fit = await page.evaluate(async () => {
    const { Rider } = await import('/src/passengers/rider.ts');
    const { d, album } = trip(119, 4);
    const people = d.district.scene.children.length;
    const old = Rider.prototype.dispose;
    let freed = 0;
    Rider.prototype.dispose = function () { freed++; old.call(this); };
    try {
      if (!album.prepare) return { missing: true };
      album.prepare(117);
      album.prepare(117);
      const cached = freed === 0;
      album.prepare(119);
      const replaced = freed === 1;
      const hidden = d.district.scene.children.length === people && !d.coach.extra && !album.companion;
      album.dispose();
      album.prepare(1);
      album.dispose();
      return { cached, replaced, hidden, freed };
    } finally {
      Rider.prototype.dispose = old;
    }
  });
  assert.deepEqual(fit, { cached: true, replaced: true, hidden: true, freed: 2 }, 'at most one unused costume');

  // Between Banks lasts barely a minute. Catch a scheduled city stop
  // during the gap without putting the musician or lyrics on early.
  const doors = await page.evaluate(() => {
    const t=trip(82,4);
    const { d, album, frame, advance } = t;
    t.frame=null;
    d.foot.stand();
    d.foot.window(-1);
    advance(6.2);
    t.platform=frame;
    const settledAt=advance(18,()=>!!album.guest);
    const actor=album.guest, held=actor?.gestureTime;
    const seated=!!actor && actor.number===82 && actor.seat.taken && !actor.seat.visitor;
    t.platform=undefined;
    t.frame=frame;
    advance(4);
    const retained=actor && album.guest===actor && actor.gestureTime>3.9;
    const same=d.coach.extra?.number===82;
    album.dispose();
    return { settledAt,seated,held,retained,same };
  });
  console.log('Catching a city stop', doors);
  assert.ok(doors.settledAt<18 && doors.seated && doors.held===0 && doors.retained && doors.same,
    'The locksmith should be aboard, with cold keys until Between Banks begins');

  const changes = await page.evaluate(() => {
    const t = trip(119, 4);
    const { album, d, advance } = t;
    album.prepare(119);
    const f = t.frame;
    t.frame = null;
    advance(2);
    const hidden = !d.coach.extra;
    f.time = f.duration - 5;
    t.frame = f;
    advance(.26);
    const short = !d.coach.extra;
    const roles = new Set();
    for (let i = 0; i < 33; i++) {
      const n = [1, 117, 119, 109][i % 4];
      t.frame = { ...f, number: n, id: 'fixture-' + n, time: i };
      advance(.31, null, r => { if (r) roles.add(r.fig.root); });
    }
    const around = [...roles].filter(root => root.parent);
    const unique = new Set(around.map(obj => obj.name)).size === around.length;
    album.dispose();
    return { hidden, short, unique, bounded: around.length <= 2, cleanup: [...roles].every(x => !x.parent) };
  });
  assert.deepEqual(changes, { hidden: true, short: true, unique: true, bounded: true, cleanup: true },
    'repeated changes on the pavement never make an army of guests');

  for (const [number, route, seed, sky] of [[119, 0, 4, 2], [117, 1, 913, 1], [109, 2, 865, 3]]) {
    const result = await page.evaluate(([number, route, seed, sky]) => {
      const t = trip(number, seed, sky, route);
      const { d, album, frame, advance } = t;
      t.reduced = route === 2;
      t.frame = null;
      album.prepare(number);
      d.foot.stand();
      d.foot.window(-1);
      advance(6.2);
      t.frame = frame;
      const early = advance(140, r => r?.state === 'waiting' && d.coach.extra?.step === 'front');
      const rider = d.coach.extra?.rider;
      if (rider?.state !== 'waiting') return { early, status: d.status, at: d.index, state: rider?.state };
      const current = d.index;
      // Take the wheel in the middle of the approach and try to close.
      const wheel = d.foot.take();
      d.doors('front');
      advance(.13);
      const held = d.model.stepwells.front >= .99 && d.bus.locked;
      const relief = d.foot.stand();
      const ride = advance(37, () => rider.state === 'seated' && d.bus.v > .8);
      const seated = rider.state === 'seated' && album.companion?.taken && !album.companion?.visitor;
      const fresh = d.status === 'approach' && d.index > current && d.bus.v > .7;
      const intact = d.coach.seated + d.coach.exits === d.coach.boardings;
      return { wheel, relief, held, ride, seated, fresh, intact, current };
    }, [number, route, seed, sky]);
    console.log('Assisted dispatch', number, route, result);
    assert.ok(result.wheel && result.relief && result.held && result.ride < 37 && result.seated &&
      result.fresh && result.intact, 'the step is protected across a handover on route ' + route);
  }
}, { viewport: { width: 390, height: 844 } });
