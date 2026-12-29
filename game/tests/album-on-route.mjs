// Start with the ordinary dispatch, issue a record on a moving route, and
// check the exact same service against the game's own checkpoint reader.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { studio } from '../scripts/album/studio.mjs';
const out = process.env.WAYPOINT_ALBUM_EVIDENCE;
if (out) await mkdir(out, { recursive: true });
await studio(1280, 720, async (page) => {
  const shot = async (key) => {
    if (out) await page.screenshot({ path: out + '/' + key + '.jpg', quality: 92 });
  };
  const normal = async (ticket = 'local', seed = 368) =>
    page.evaluate(
      async ({ ticket, seed }) => {
        await film.board({ line: 1, sky: 1, ticket, seed, at: 18 });
        const c = waypoint.city,
          d = c.duty;
        c.minimal = false;
        c.view = 3;
        waypoint.run(0.1);
        window.pinned = [d, d.coach, d.bus, d.operation, d.time, d.seed, d.roadTime, d.line, d.calls, d.timetable];
        return film.state();
      },
      { ticket, seed },
    );
  const initial = await normal();
  assert.ok(initial.live);
  await page.evaluate(() => waypoint.city.act('pause'));
  const songs = page.locator('[data-city="songs"]');
  const shelf = page.locator('.night-shelf[open]');
  const item = (k) => shelf.locator('[data-night="' + k + '"]');
  await shot('on-duty');
  assert.ok(await songs.isVisible(), 'No way to start an album from the driver’s log');
  await songs.click();
  assert.equal(await item('line').inputValue(), '1');
  assert.equal(await item('sky').inputValue(), '1');
  assert.ok(await item('line').isDisabled());
  assert.ok(await item('sky').isDisabled());
  assert.equal(await item('mode').inputValue(), 'once');
  assert.equal(await item('request').isVisible(), false);
  await shot('locked');
  await page.keyboard.press('Escape');
  assert.ok(!(await shelf.count()));
  assert.deepEqual(
    await page.evaluate(() => [waypoint.city.live, waypoint.city.page, waypoint.city.duty === pinned[0], waypoint.city.night.active]),
    [false, 'overview', true, false],
  );
  await page.evaluate(() => waypoint.city.act('resume'));
  await page.keyboard.press('Shift+KeyN');
  assert.ok(await shelf.isVisible(), 'Shift+N on duty');
  await item('back').click();
  assert.deepEqual(await page.evaluate(() => [waypoint.city.live, waypoint.city.duty === pinned[0], waypoint.city.night.active]), [
    true,
    true,
    false,
  ]);
  await page.evaluate(() => waypoint.city.act('pause'));
  await songs.click();
  await shelf.locator('[data-record="119"]').click();
  await item('seat').click();
  const inPlace = await page.evaluate(async () => {
    const c = waypoint.city,
      d = c.duty;
    await c.night.conductor.ready;
    return [
      c.live,
      d === pinned[0],
      d.coach === pinned[1],
      d.bus === pinned[2],
      d.operation === pinned[3],
      d.time === pinned[4],
      d.seed === pinned[5],
      d.roadTime === pinned[6],
      d.line === pinned[7],
      d.calls === pinned[8],
      d.timetable === pinned[9],
      !d.circulate,
      d.foot.sitting,
    ];
  });
  assert.ok(inPlace.every(Boolean), JSON.stringify(inPlace));
  const ride = await page.evaluate(() => {
    waypoint.run(11);
    waypoint.draw();
    return film.state();
  });
  console.log('Aboard', ride);
  assert.equal(ride.id, 119);
  assert.ok(ride.t > 4);
  await shot('shared');
  await page.keyboard.press('KeyN');
  assert.ok(await shelf.isVisible());
  await item('drive').click();
  const same = await page.evaluate(() => {
    waypoint.run(0.05);
    return film.state();
  });
  assert.equal(same.id, 119);
  assert.equal(same.wheel, 'wheel');
  assert.equal(same.line, initial.line);
  assert.ok(same.t >= ride.t && same.t < ride.t + 0.12);
  // Mr. March drives to the berth. Preserve the ordinary log and last stop.
  const record = await page.evaluate(() => {
    const { city: c } = waypoint,
      d = c.duty;
    c.act('bags');
    for (let j = 0; j < 200 && !(d.index >= 1 && d.parked && d.status === 'loading'); j++) waypoint.run(0.75);
    waypoint.draw();
    const read = () => JSON.parse(localStorage.getItem('waypoint-relief-v1'));
    const arrival = read();
    waypoint.run(0.09);
    const wrote = c.atCurb(),
      updated = read();
    return {
      index: d.index,
      status: d.status,
      time: d.time,
      waiting: d.parked,
      seed: d.seed,
      checkpoint: arrival?.index,
      change: updated?.time - arrival?.time,
      wrote,
      saved: c.saved,
      store: updated?.seed,
      n: c.night.frame?.number,
    };
  });
  console.log('Ordinary berth', record);
  assert.ok(record.wrote && record.saved && record.change > 0);
  assert.equal(record.checkpoint, record.index);
  assert.equal(record.store, record.seed);
  assert.equal(record.n, 119);
  await shot('at-stop');
  // A scripted voyage owns its scenery. An album shortcut must not
  // switch, dispose, or reset a trip under way.
  await normal('future');
  await page.keyboard.press('Shift+KeyN');
  assert.ok(!(await shelf.count()));
  assert.ok(await page.evaluate(() => waypoint.city.live && waypoint.city.duty === pinned[0] && !waypoint.city.night.active));
  await page.evaluate(() => waypoint.city.act('pause'));
  assert.ok(!(await songs.isVisible()));
  await normal('works');
  await page.keyboard.press('Shift+KeyN');
  assert.ok(await shelf.isVisible());
  await item('back').click();
  // Force one of the existing chance events to coincide with the record.
  // It should wait for the city, play, then give the street back before
  // unfreezing the interval. Keep its final, almost invisible ticks in QA.
  await normal('chance', 317);
  await page.evaluate(() => Object.assign(waypoint.city.duty.voyage.plan, { call: 1, delay: 29, kind: 'future' }));
  await page.keyboard.press('Shift+KeyN');
  await shelf.locator('[data-record="117"]').click();
  await item('mode').selectOption('all');
  await item('seat').click();
  const forecast = await page.evaluate(async () => {
    const d = waypoint.city.duty,
      v = d.voyage,
      p = waypoint.city.night.conductor;
    await p.ready;
    waypoint.run(14);
    const first = [p.frame?.number, v.active, v.age, d.status];
    p.seek(p.frame.duration - 0.06);
    waypoint.run(2.93);
    const before = p.rest;
    waypoint.run(8);
    waypoint.draw();
    return {
      first,
      event: v.kind,
      queued: p.queue.next,
      held: before === p.rest,
      province: v.scenery.place,
      actor: d.coach.extra?.rider?.state,
    };
  });
  console.log('Interlude', forecast);
  assert.deepEqual(forecast.first, [117, false, 0, 'approach']);
  assert.equal(forecast.event, 'future');
  assert.equal(forecast.province, 'future');
  assert.ok(forecast.held && forecast.queued);
  await shot('interlude');
  await page.keyboard.press('Shift+KeyN');
  assert.ok(!(await shelf.count()));
  const landing = await page.evaluate(async () => {
    const d = waypoint.city.duty,
      v = d.voyage,
      p = waypoint.city.night.conductor;
    v.age = v.duration - 2;
    waypoint.run(2.6);
    const fade = {
      hidden: !v.active,
      fresh: v.scenery.place === null,
      released: !v.scenery.substituted,
      visible: d.district.scenery.visible,
    };
    waypoint.run(p.rest + 0.3);
    await p.ready;
    waypoint.run(9.4);
    waypoint.draw();
    return { fade, newTrip: p.frame?.number, same: d === pinned[0], early: v.active, returned: !v.scenery.place };
  });
  console.log('Landing', landing);
  assert.ok(Object.values(landing.fade).every(Boolean), 'Old voyage did not release its scenery');
  assert.ok(landing.same && !landing.early && landing.returned);
  assert.equal(landing.newTrip, forecast.queued);
  await shot('new-song');
  console.log('Preserved the same bus, log and service through the first unscripted song.');
});
