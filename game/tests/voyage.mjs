import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async (p, url) => {
  await p.evaluate(() => {
    const { city: c, input, run, draw } = waypoint;
    Object.assign(window, {
      c,
      input,
      run,
      draw,
      ok: (yes, msg) => {
        if (!yes) throw Error(msg);
      },
      a: (k) => input.onAction(k),
    });
    c.link('#13P/alpine');
  });
  assert.deepEqual(
    await p.evaluate(() => [c.selected, c.choice, c.page]),
    [1, 'alpine', 'dispatch'],
    'a trip ticket should reach dispatch without starting time',
  );
  await p.locator('[data-city="tickets"]').click();
  assert.equal(await p.locator('button[data-city^="trip-"]').count(), 11);
  await p.locator('[data-city="trip-ember"]').click();
  assert.equal(await p.evaluate(() => c.choice), 'ember');
  const detail = await p.evaluate(() => {
    c.start(0, 0, 7);
    const d = c.duty,
      v = d.voyage;
    ok(v.plan.kind === 'ember', 'lost ticket');
    a('bags');
    run(120, () => v.age >= 9);
    ok(v.age >= 9 && v.blend === 1 && v.place === 'ember', 'departure missed the red moon');
    draw();
    const hidden = d.district.scenery;
    ok(!hidden.visible && v.landscape.substituted, 'overlapping streets');
    ok(d.coach.company.context.event === 'space', 'passengers missed the journey');
    const pos = [d.bus.x, d.bus.z],
      age = v.age;
    a('pause');
    run(9);
    a('pause');
    ok(v.age === age && d.bus.x === pos[0] && d.bus.z === pos[1], 'world advanced in menus');
    // Board, record the state while away, then actually reload the page.
    run(150, () => d.index === 1 && d.status === 'loading' && d.parked);
    ok(d.index === 1 && d.parked && v.active && d.coach.seated > 0, 'no saved passengers in the new place');
    const q = JSON.parse(localStorage.getItem('waypoint-relief-v1'));
    ok(q?.passage?.age > 9 && q.passage.choice === 'ember', 'passage was not saved');
    return { age: q.passage.age, people: d.coach.boardings, hidden: hidden.visible };
  });
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.waypoint);
  const back = await p.evaluate(({ age, people }) => {
    const { city: c, input, run, draw } = waypoint;
    const ok = (yes, msg) => {
      if (!yes) throw Error(msg);
    };
    c.link('#13M');
    c.act('relief');
    const d = c.duty,
      v = d.voyage;
    run(0.1);
    draw();
    ok(
      Math.abs(v.age - age) < 0.2 && d.coach.boardings === people && v.landscape.substituted,
      'relief changed the journey',
    );
    const x = d.bus.x,
      z = d.bus.z;
    input.onAction('exit');
    run(2);
    ok(d.relief.exitRequested && !d.foot.walk.active && d.bus.locked, 'walked into deep space');
    run(10);
    draw();
    ok(d.foot.walk.active && d.district.scenery.visible && !v.landscape.substituted, 'no street for the driver');
    ok(d.bus.x === x && d.bus.z === z && d.bus.locked && d.coach.boardings === people, 'vehicle or fares changed');
    c.start(0, 2, 116, undefined, false, 'alpine');
    input.onAction('bags');
    run(120, () => c.duty.voyage.age > 10);
    draw();
    ok(c.duty.voyage.place === 'alpine' && c.duty.bus.wetness > 0.8, 'snow should change road feel');
    const original = c.duty;
    c.start(1, 0, 117, undefined, false, 'local');
    run(0.16);
    draw();
    ok(
      !original.voyage.landscape.substituted && c.duty.district.scenery.visible,
      'service replacement did not retire a landscape',
    );
    ok(!c.duty.voyage.plan.kind && c.duty.bus.wetness < 0.1, 'city-only shift contaminated');
    return { age, people, status: d.status, layover: d.relief.waiting };
  }, detail);
  console.log('Ticket choices, driver, scenery, company, pause, saved boarding, ground exit, restart', back);
});
