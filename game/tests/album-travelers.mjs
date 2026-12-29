import assert from 'node:assert/strict';
import { install } from './album-traveler-fixture.mjs';
import { shift } from './through-harness.mjs';

await shift(async (page) => {
  await page.locator('.city-start').click();

  // An extra rider has no fare in the city manifest. Both levers, the master
  // switch and March still share the same stepwell and payload.
  const interlocks = await page.evaluate(async () => {
    const { city, run } = waypoint;
    const { Rider } = await import('/src/passengers/rider.ts');
    const { Rng } = await import('/src/core/math.ts');
    city.start(0, 2, 782, undefined, false, 'local', false, 'local');
    const d = city.duty;
    d.doors();
    run(40, () => d.parked);
    if (!d.parked) throw Error('Dispatch never cleared');
    const regulars = d.coach.seated;
    const rider = new Rider(null, 1, new Rng(41));
    d.coach.extra = { rider, step: 'front' };
    d.doors('front');
    const front = d.model.stepwells.frontTarget && !d.operation.canClose;
    d.coach.extra.step = 'rear';
    d.doors('rear');
    const rear = d.model.stepwells.rearTarget && !d.operation.canClose;
    d.doors();
    run(.38);
    const stayed = d.status === 'loading' && d.model.stepwells.front === 1 && d.model.stepwells.rear === 1;
    rider.resumeSeat(d.model, d.model.seats.find(s => !s.taken), d.route);
    d.coach.extra.step = undefined;
    d.coach.weigh(d.bus);
    const seated = d.operation.canClose && d.bus.passengers === regulars + 1 && d.coach.boardings === regulars;
    rider.dispose();
    d.coach.extra = undefined;
    d.coach.weigh(d.bus);
    return { front, rear, stayed, seated, left: d.bus.passengers === regulars };
  });
  assert.deepEqual(interlocks, { front: true, rear: true, stayed: true, seated: true, left: true },
    'An extra passenger uses both door interlocks and one seat without adding a fare');

  await install(page);
  const curb = await page.evaluate(() => {
    const { d, advance } = trip(119);
    advance(2);
    const r = d.coach.extra?.rider;
    if (!r) return 'No passenger waiting';
    const onSidewalk = r.fig.root.parent === d.district.scene;
    const point = d.route.project(r.fig.root.position.x, r.fig.root.position.z);
    const inset = point.lat - d.route.at(point.s).hw;
    d.doors('rear');
    advance(2);
    return {
      waiting: r.state, onSidewalk, inset: inset > .44 && inset < 4,
      emptySeat: !r.seat, throughClosed: r.fig.root.parent === d.model.cabin,
    };
  });
  assert.deepEqual(curb, { waiting: 'waiting', onSidewalk: true, inset: true, emptySeat: true, throughClosed: false },
    'A passenger waits on the curb and cannot enter through a closed front door');

  const board = await page.evaluate(() => {
    const { d, album, advance } = currentTrip;
    const w = d.model.stepwells;
    const point = new waypoint.THREE.Vector3();
    let reference, jump = 0, door = false, step = false, aisle = false, early = false, tried = false;
    let premature = !!album.guest;
    d.doors('front');
    advance(24, r => r?.state === 'seated', r => {
      if (!r) return;
      if (r.state !== 'seated' && album.guest) premature = true;
      const actor = r.fig.root;
      actor.getWorldPosition(point);
      if (reference) jump = Math.max(jump, point.distanceTo(reference));
      reference = point.clone();
      if (actor.parent !== d.model.cabin) return;
      const { x, z } = actor.position;
      if (z < -3.85 && x > 1.24) door = true;
      if (door && z < -3.85 && x < 1) step = true;
      if (step && z > -3.4 && Math.abs(x) < .2) aisle = true;
      if (x > .95 && (w.front < .98 || !d.bus.locked)) early = true;
      if (door && !tried) {
        d.doors('front');
        tried = true;
      }
    });
    const seat = album.companion;
    const r = d.coach.extra?.rider;
    if (!seat || !r) return { state: r?.state };
    advance(1);
    const body = r.fig.root;
    const guest = album.guest;
    return {
      state: r.state, door, step, aisle, early, smooth: jump < .12,
      glance: !premature && guest?.seat === seat && guest.name === 'Alba Fen' &&
        guest.face === r.fig.head && guest.item === r.fig.extras.item,
      seated: d.model.seats.includes(seat) && seat.taken && !seat.visitor && body.visible &&
        Math.hypot(seat.x - body.position.x, seat.z - body.position.z) < .015 && r.fig.sit > .98,
      interlock: tried && !!w.frontTarget && d.parked,
      noDuplicate: d.coach.people.every(p => p.rider.seat !== seat) && d.bus.passengers === d.coach.seated + 1,
    };
  });
  assert.deepEqual(board, {
    state: 'seated', door: true, step: true, aisle: true, early: false, smooth: true,
    seated: true, interlock: true, noDuplicate: true, glance: true,
  }, 'The same body clears the step and turns into an empty seat');
  console.log('Manual boarding', board);

  const dispatch = await page.evaluate(() => {
    const t = trip(119, 4);
    const { d, advance, album, frame } = t;
    d.foot.stand();
    d.foot.window(-1);
    const player = d.model.seats.find(s => s.visitor);
    t.frame = null;
    advance(6.2);
    t.frame = frame;
    const seconds = advance(24, () => d.bus.v > 1);
    const seated = album.companion;
    const rider = d.coach.extra?.rider;
    if (!seated || !rider) return { seconds, status: d.status };
    const next = seated.z === player.z && seated.x * player.x > 0 && Math.abs(seated.x - player.x) > .4;
    const guest = rider.state === 'seated' && seated.taken && !seated.visitor;
    const neighbor = player.visitor && !player.taken && d.foot.sitting;
    t.frame = null;
    advance(.38);
    const stayed = d.bus.v > 1 && seated.taken && rider.fig.root.parent === d.model.cabin;
    const states = new Set();
    let unsafe = false, mistimed = false;
    advance(240, () => !rider.fig.root.parent, () => {
      states.add(rider.state);
      if (!!album.guest !== (rider.state === 'seated')) mistimed = true;
      if (rider.state === 'leaving' && (!d.bus.locked || d.model.stepwells.rear < .98)) unsafe = true;
    });
    return { next, guest, neighbor, stayed, unsafe, mistimed, states: [...states],
      gone: !seated.taken && !rider.fig.root.parent && !album.companion && !d.coach.extra,
      untampered: d.coach.seated + d.coach.exits === d.coach.boardings && d.foot.sitting };
  });
  assert.deepEqual(dispatch, { next: true, guest: true, neighbor: true, stayed: true, unsafe: false, mistimed: false,
    states: ['seated', 'leaving', 'walking', 'gone'], gone: true, untampered: true },
    'March waits for the passenger, who rides through the song ending and alights at an open stop');
  console.log('Dispatch, city return, disembark', dispatch);

  const full = await page.evaluate(() => {
    const t = trip(119, 8);
    const { d, advance, frame } = t;
    t.frame = null;
    d.doors();
    advance(30, () => d.parked);
    const vacant = d.model.seats.filter(s => !s.taken);
    const player = vacant.pop();
    for (const place of vacant) place.taken = true;
    player.visitor = true;
    t.frame = frame;
    advance(6);
    const untouched = !player.taken && !t.album.companion && d.parked && d.coach.clear;
    t.album.dispose();
    advance(1);
    const restored = !d.coach.extra && !t.album.companion && vacant.every(s => s.taken) && player.visitor;
    for (const place of vacant) place.taken = false;
    delete player.visitor;
    return { untouched, restored };
  });
  assert.deepEqual(full, { untouched: true, restored: true }, 'A full coach and the player are never displaced');

});
