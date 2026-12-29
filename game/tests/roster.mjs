import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p, url) => {
  const click = (k) =>
    p
      .locator('[data-city="' + k + '"]:visible')
      .first()
      .click();
  const sheet = () => p.locator('.ms-panel').innerText();
  await p.locator('.city-start').click();
  assert.equal(await p.locator('[data-city=roster]').count(), 1);
  await click('roster');
  assert.equal(await p.locator('.wk-row').count(), 9);
  assert.match(await sheet(), /The Met/);
  const startFirst = await p.evaluate(() => waypoint.city.page);
  assert.equal(startFirst, 'roster');
  await click('day-1');
  assert.match(await sheet(), /The Carlyle/);
  for (const aid of ['course', 'assist'])
    if ((await p.locator('[data-city="' + aid + '"]:visible').getAttribute('aria-pressed')) !== 'true')
      await click(aid);
  await click('clock-in');
  const duties = await p.evaluate(() => {
    const { city: c, input: e, run } = waypoint;
    if (!c.training || !c.steering) throw Error('Aids not latched');
    const d = c.duty;
    c.act('pause');
    const text = c.cab.panel.textContent;
    c.act('resume');
    for (let i = 0; i < 5; i++) {
      if (i) {
        e.stick.forward = 1;
        run(190, () => d.gap.can);
        if (!d.gap.can) throw Error('No stop at ' + i);
        e.stick.forward = 0;
      }
      c.act('doors');
      run(52, () => d.parked);
      run(0.33);
      if (i < 4) {
        c.act('doors');
        run(20, () => d.status === 'approach');
      }
    }
    return {
      slot: d.slot,
      seed: d.seed,
      asked: d.notes.asked,
      text,
      saved: JSON.parse(localStorage.getItem('waypoint-relief-v1')).slot,
    };
  });
  assert.equal(duties.slot, 1);
  assert.equal(duties.saved, 1);
  assert(duties.asked);
  assert.match(duties.text, /Kit/);
  await p.goto(url + '&rejoin#roster');
  await p.waitForFunction(() => !!window.waypoint);
  assert.equal(await p.evaluate(() => waypoint.city.page), 'roster');
  await click('day-1');
  await click('week-resume');
  const result = await p.evaluate(() => {
    const { city: c, run, input: e, draw } = waypoint,
      d = c.duty;
    const ix = d.index;
    if (!c.training || !c.steering) throw Error('Aids not restored');
    for (let i = d.index; i <= d.stages && d.active; i++) {
      c.act('doors');
      run(22, () => d.status === 'approach' || !d.active);
      if (!d.active) break;
      if (d.status !== 'approach') throw Error('Failed to leave stop ' + i);
      e.stick.forward = 1;
      run(185, () => d.gap.can || d.notes.requested(d.index, d.guidance.remaining));
      if (d.notes.requested(d.index, d.guidance.remaining)) c.act('remind');
      run(122, () => d.gap.can);
      e.stick.forward = 0;
      if (!d.gap.can)
        throw Error(
          'Missed ' + d.index + ' ' + JSON.stringify([d.gap, d.guidance.remaining, d.bus.v, d.time, d.status]),
        );
      c.act('doors');
      run(55, () => d.parked || !d.active);
    }
    draw();
    return {
      ix,
      helped: d.notes.helped,
      slot: d.slot,
      saved: c.week.slips[1],
      completed: c.week.completed,
      active: d.active,
    };
  });
  assert.equal(result.ix, 4);
  assert.equal(result.active, false);
  assert.equal(result.slot, 1);
  assert.equal(result.completed, 1);
  assert.equal(result.helped, true);
  assert.equal(result.saved.star, true);
  assert.match(await sheet(), /Keeping all three/);
  await click('back-week');
  assert.match(await sheet(), /1 \/ 7/);
  await click('day-1');
  assert.match(await sheet(), /Keeping all three/);
  await click('day-8');
  await click('clock-cold');
  assert.deepEqual(await p.evaluate(() => [waypoint.city.duty.slot, waypoint.city.duty.operation.detailed]), [8, true]);
  await p.goto(url);
  await p.waitForFunction(() => !!window.waypoint);
  await p.locator('.city-start').click();
  await click('roster');
  await click('day-1');
  assert.match(await sheet(), /Keeping all three/);
  await click('dispatch');
  await click('begin');
  assert.equal(await p.evaluate(() => waypoint.city.duty.slot), undefined);
  console.log(
    'Roster playtest passed. Rejoined the crew, reminded Kit before The Carlyle and carried a signed note to the next shift.',
    result,
  );
});
