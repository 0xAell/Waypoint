import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shift } from './through-harness.mjs';

// Captured from the actual V3 localStorage write at the fourth landing
// in tests/relief.mjs, commit 28d9d36. No browser account or personal data.
const legacy = JSON.parse(readFileSync(new URL('./fixtures/28d9d36.json', import.meta.url), 'utf8'));

await shift(async (p, url) => {
  const browserErrors = [];
  p.on('response', (r) => {
    if (r.status() >= 400) browserErrors.push(r.status() + ' ' + r.url());
  });
  const pick = (key) =>
    p
      .locator('[data-city="' + key + '"]:visible')
      .first()
      .click();
  await p.evaluate((q) => localStorage.setItem('waypoint-relief-v1', JSON.stringify(q)), legacy.data);
  await p.locator('#hud .city-start').click();
  await pick('tickets');
  await pick('trip-ember');
  await pick('relief');
  const old = await p.evaluate(() => {
    const h = waypoint.city.duty;
    return {
      i: h.index,
      time: Math.floor(h.time),
      inspection: h.inspection,
      entered: h.coach.boardings,
      exits: h.coach.exits,
      clues: h.notes.clues,
      visit: h.visitor,
      points: h.points,
      seats: h.coach.people
        .filter((t) => t.rider.state === 'seated')
        .map((t) => [t.ticket.style, h.model.seats.indexOf(t.rider.seat)]),
    };
  });
  assert.deepEqual(old, legacy.before);
  assert.equal(
    await p.evaluate(() => waypoint.city.duty.voyage.choice),
    'local',
    'a different ticket may not change an old save',
  );
  await p.keyboard.press('b');
  const prior = await p.evaluate(() => {
    const { city: c, run, draw } = waypoint;
    const d = c.duty;
    run(1600, () => d.index === d.stages && d.relief.atDoor(d));
    c.act('finish-ride');
    run(7);
    draw();
    const q = d.score();
    return [
      c.page,
      q.calls,
      q.aboard,
      d.coach.exits,
      q.missed,
      q.red,
      q.crashes,
      q.tows,
      !!localStorage.getItem('waypoint-relief-v1'),
    ];
  });
  assert.deepEqual(prior, ['overview', 12, 27, 27, 0, 0, 0, 0, false]);
  await pick('home');
  await p.locator('#hud .help').click();
  const body = await p.locator('.help-page').innerText();
  assert.match(body, /Mr\. March/);
  assert.match(body, /Water main/);
  await p.locator('.book .close').click();
  assert.equal(await p.title(), 'Waypoint · Line 13');
  // Real dispatch input. A deterministic seed keeps crossings and
  // boarding reproducible without touching player or coach positions.
  await p.locator('#hud .city-start').click();
  await pick('choose-0');
  await pick('work-request');
  await pick('sky-3');
  await pick('tickets');
  await pick('trip-alpine');
  await p.evaluate(() => {
    window.realRandom = Math.random;
    Math.random = () => {
      Math.random = window.realRandom;
      return 6.25 / 2147483646;
    };
  });
  await pick('begin');
  await p.evaluate(() => {
    Math.random = window.realRandom;
    delete window.realRandom;
  });
  await p.keyboard.press('b');
  const mountains = await p.evaluate(() => {
    const { city: c, run, draw } = waypoint;
    const d = c.duty;
    run(135, () => d.voyage.age > 11);
    draw();
    return [
      d.line.code,
      d.line.pattern,
      d.sky,
      d.relief.position,
      d.voyage.place,
      d.voyage.landscape.substituted,
      d.district.scenery.visible,
    ];
  });
  assert.deepEqual(mountains, ['13M', 'request', 3, 'aisle', 'alpine', true, false]);
  await p.keyboard.press('q');
  const outside = await p.evaluate(() => {
    const { city: c, run, draw } = waypoint;
    const d = c.duty;
    run(230, () => d.foot.walk.active);
    run(0.5);
    draw();
    const pos = () => [d.bus.x, d.bus.z, d.bus.yaw, d.coach.seated, d.time, d.index];
    const a = pos();
    run(28);
    draw();
    return [d.relief.position, d.district.scenery.visible, d.bus.locked, a, pos()];
  });
  assert.deepEqual(outside.slice(0, 3), ['street', true, true]);
  assert.deepEqual(outside[3], outside[4]);
  await p.keyboard.press('r');
  await p.evaluate(() => {
    const d = waypoint.city.duty;
    waypoint.run(38, () => d.foot.walk.canBoard && !d.foot.walk.returning);
    waypoint.run(0.23);
    waypoint.draw();
  });
  await p.keyboard.press('e');
  const present = await p.evaluate(() => {
    const { city: c, run, draw } = waypoint;
    const d = c.duty;
    run(2000, () => d.index === d.stages && d.relief.atDoor(d));
    c.act('finish-ride');
    run(7);
    draw();
    const q = d.score();
    return [
      c.page,
      q.calls,
      q.aboard,
      d.coach.exits,
      q.missed,
      q.red,
      q.crashes,
      q.tows,
      q.passage,
      d.district.scenery.visible,
    ];
  });
  assert(present[2] > 0 && present[2] === present[3]);
  assert.deepEqual(present, ['overview', 12, present[2], present[2], 0, 0, 0, 0, 'alpine', true]);
  assert.equal(browserErrors.length, 0);
  console.log('Legacy duty → Waypoint, same seats and clues', prior);
  console.log('Dispatch → Lake Vesper → wait outside → sign off', present);
});
