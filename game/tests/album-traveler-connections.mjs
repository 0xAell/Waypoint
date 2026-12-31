import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { install } from './album-traveler-fixture.mjs';

await shift(async page => {
  await page.locator('.city-start').click();
  await install(page);

  // Take a previously available seat while the guest is still walking up
  // to the entrance. The player really has priority even on that last tick.
  const takeover = await page.evaluate(() => {
    const t = trip(119, 4);
    const { d, album, advance } = t;
    d.doors();
    advance(16, r => d.coach.extra?.step === 'front' && r?.state === 'waiting');
    const aisle = d.model.seats.find(s => s.z === .418 && s.x === -.503);
    const open = !aisle.taken && !aisle.visitor;
    aisle.visitor = true;
    advance(12, r => r?.state === 'seated');
    const companion = album.companion;
    const changed = companion && companion !== aisle && companion.taken && !companion.visitor;
    const kept = aisle.visitor && !aisle.taken;
    delete aisle.visitor;
    return { open, changed, kept };
  });
  assert.deepEqual(takeover, { open: true, changed: true, kept: true }, 'recheck the booking at the step');

  // A seek during boarding is legal. The passenger committed to the step
  // still completes that trip. The next one can use the same service call
  // at which the first one departs, without overlapping in the aisle.
  const transfer = await page.evaluate(() => {
    const t = trip(119, 4);
    const { d, album, advance } = t;
    d.foot.stand();
    d.foot.window(-1);
    const player = d.model.seats.find(s => s.visitor);
    advance(18, r => r?.state === 'boarding' && r.fig.root.position.x < 1.61);
    const first = d.coach.extra.rider;
    const original = first.seat;
    t.frame = { ...t.frame, number: 117, id: 'fixture-117', time: 37 };
    let alighted, next, mixed = false, second, held = false, falseClear = 0;
    const meters = [];
    const time = advance(240, () => second?.state === 'seated' && !first.fig.root.parent, r => {
      if (first.state === 'seated' && d.bus.v > .6) held = !!original?.taken;
      if (first.state === 'walking') alighted ??= d.index;
      if (alighted !== undefined && !second && d.status === 'loading' && d.operation.canClose) falseClear++;
      if (r && r !== first && r.state === 'boarding') {
        next ??= d.index;
        second = r;
        if (first.fig.root.parent === d.model.cabin) mixed = true;
      }
      if (first.state !== 'gone') {
        const before = meters.at(-1);
        if (!before || before[0] !== first.state) meters.push([first.state, d.index]);
      }
    });
    if (!second) return { time, meters, status: d.status, state: d.coach.extra?.rider.state };
    return { time, meters, mixed, alighted, next, held, falseClear,
      company: player.visitor && !player.taken && second.seat === album.companion && second.seat.taken,
      gone: !first.fig.root.parent && first.seat === null && first.role !== second.role };
  });
  console.log('Connection', transfer);
  assert.equal(transfer.falseClear, 0, 'no close command between an alighter and the next reserved step');
  assert.equal(transfer.alighted, transfer.next, 'second rider can board where the first disembarked');
  assert.ok(transfer.held && transfer.gone && transfer.company && !transfer.mixed, 'the first rider finishes in person');

  // Queue a close immediately on arrival. The rear alighter and the
  // new rider have already seen the bus and claimed their steps.
  const requested = await page.evaluate(() => {
    const t = trip(119, 4);
    const { d, advance } = t;
    d.doors();
    d.relief.stand(d);
    advance(45, rider => rider?.state === 'seated' && d.status === 'approach');
    t.frame = { ...t.frame, number: 117, id: 'fixture-117', time: 37 };
    advance(160, () => d.index === 1 && d.status === 'loading');
    const acquired = d.relief.take(d);
    d.doors();
    const queued = d.queued;
    let clear = 0, alighted = false, admitted = false;
    const elapsed = advance(49, () => d.index > 1, rider => {
      if (d.coach.extra?.step === 'rear') alighted = true;
      if (d.coach.extra?.id === 'fixture-117' && rider?.state === 'boarding') admitted = true;
      if (!admitted && d.status === 'closing') clear++;
    });
    return { acquired, queued, alighted, admitted, clear, left:elapsed < 49 && d.model.stepwells.sealed };
  });
  assert.deepEqual(requested, { acquired:true, queued:true, alighted:true, admitted:true, clear:0, left:true },
    'a preselected close must serve both riders and release on its own');

  // Transition back to the city, then replay the same song at another
  // point while the first appearance is still a booking on this duty.
  const seek = await page.evaluate(() => {
    const { d, advance, album } = currentTrip;
    const same = d.coach.extra.rider, chair = album.companion;
    const old = currentTrip.frame;
    currentTrip.frame = null;
    advance(.056);
    currentTrip.frame = { ...old, time: 114.66, paused: true };
    advance(.12);
    const book = same.fig.extras;
    const tilt = book.page29.rotation.x;
    advance(4);
    const held = currentTrip.frame.time === 114.66 && tilt < -.1 && book.page29.rotation.x === tilt &&
      Object.entries(book).filter(([name, page]) => name.startsWith('page') && page.scale.x > .5).map(([name]) => name);
    currentTrip.frame.paused = false;
    currentTrip.frame.time = 10;
    currentTrip.reduced = true;
    advance(.57);
    let number = 0;
    d.model.cabin.traverse(o => { if (o.name === same.fig.root.name) number++; });
    return { held, oldCover: book.page0?.scale.x, unique: number === 1 && d.coach.extra.rider === same &&
        album.companion === chair && chair.taken };
  });
  assert.deepEqual(seek, { held: ['page29', 'page30'], oldCover: 1, unique: true }, 'a turn pauses mid-air, and seeks use one passenger');

  const betweenServices = await page.evaluate(() => {
    const first = currentTrip, oldSeat = first.album.companion;
    const oldRoot = first.d.coach.extra.rider.fig.root;
    const { d, album, advance } = trip(119, 913, 1, 1);
    const firstReleased = !first.d.coach.extra && !oldSeat.taken && !oldRoot.parent;
    d.doors();
    advance(28, r => r?.state === 'seated');
    const chair = album.companion;
    const newTrip = !!chair && chair.taken && !chair.visitor && d.index === 0;
    album.dispose();
    album.dispose();
    advance(2);
    return { firstReleased, newTrip, free: !chair?.taken && !d.coach.extra && !album.companion };
  });
  assert.deepEqual(betweenServices, { firstReleased: true, newTrip: true, free: true }, 'successive duties release their guests');

  // Once Alba has stood up she must finish leaving, even if the player
  // returns to her record before her old seat has physically cleared.
  const replay = await page.evaluate(() => {
    const t = trip(119, 4);
    const { d, album, advance, frame } = t;
    d.foot.stand();
    d.foot.window(-1);
    advance(25, r => r?.state === 'seated');
    const first = d.coach.extra.rider, chair = first.seat;
    t.frame = { ...frame, number: 117, id: 'fixture-117', time: 37 };
    advance(140, () => first.state === 'leaving');
    const alight = d.index;
    const held = first.state === 'leaving' && chair.taken && first.seat === chair && !album.companion;
    t.frame = { ...frame, time: 16 };
    let duplicate = false;
    const elapsed = advance(180, r => r !== first && r?.state === 'seated', r => {
      if (r && r !== first && first.fig.root.parent) duplicate = true;
    });
    const next = d.coach.extra?.rider;
    return { alight, held, elapsed, duplicate, later: d.index > alight,
      gone: !first.fig.root.parent && !first.seat,
      returned: next !== first && next?.state === 'seated' && album.guest?.name === 'Alba Fen' };
  });
  console.log('Replay during exit', replay);
  assert.ok(replay.held && replay.gone && replay.later && !replay.duplicate && replay.returned,
    'returning during an exit must allow a fresh appearance at a later stop');
});
