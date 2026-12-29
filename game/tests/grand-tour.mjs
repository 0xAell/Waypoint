import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { readFile } from 'node:fs/promises';
await shift(async (p, url) => {
  const pick = (k) =>
    p
      .locator('[data-city="' + k + '"]:visible')
      .first()
      .click({ timeout: 4000 });
  await p.evaluate(() => {
    const c = waypoint.city,
      drive = c.start.bind(c);
    c.start = (line, sky, seed = 47, ...args) => drive(line, sky, seed, ...args);
    c.link('#ride/13L/tour/limited');
  });
  await pick('ride-right');
  const ride = await p.evaluate(() => {
    const { city: c, run, draw } = waypoint,
      d = c.duty,
      v = d.voyage;
    const shots = [];
    const drawView = () => {
      draw();
      return [v.landscape.place, v.visitors?.place || null, d.district.scenery.visible];
    };
    let water = 0,
      prev;
    for (let i = 0; i < 1200; i++) {
      run(2);
      if (v.kind && v.blend > 0.93 && v.kind !== prev) {
        prev = v.kind;
        shots.push([prev, d.index, ...drawView()]);
      } else if (v.blend < 0.38 && v.landscape.substituted) draw();
      water = Math.max(water, d.bus.keel?.share || 0);
      if (d.index === d.stages && d.relief.atDoor(d)) break;
    }
    const end = drawView();
    c.act('finish-ride');
    run(6);
    draw();
    const q = d.score();
    return {
      shots,
      end,
      water,
      marks: q.stamps,
      all: d.stages + 1,
      calls: q.calls,
      reached: d.coach.exits,
      aboard: q.aboard,
      errors: q.crashes + q.tows + q.red + q.missed,
      screen: c.page,
    };
  });
  console.log(ride);
  assert.deepEqual(
    ride.shots.map((q) => q[0]),
    ['past', 'alpine', 'ember', 'tide', 'future'],
  );
  for (const [kind, i, scene, vis, city] of ride.shots) {
    assert.equal(scene, kind);
    assert.equal(vis, kind === 'alpine' ? null : kind);
    assert.equal(city, false);
    assert(i > 0);
  }
  assert(ride.water > 0.93);
  assert.deepEqual(ride.end, [null, null, true]);
  assert.equal(ride.marks, 31);
  assert.equal(ride.reached, ride.aboard);
  assert.equal(ride.calls, ride.all);
  assert.equal(ride.errors, 0);
  assert.equal(ride.screen, 'overview');
  assert.equal(await p.locator('.gt-book [data-stamped=yes]').count(), 5);
  const print = async () => {
    const [download] = await Promise.all([p.waitForEvent('download', { timeout: 7000 }), pick('memento')]);
    const file = await download.path(),
      arr = await readFile(file);
    assert(download.suggestedFilename().endsWith('.jpg'));
    assert.equal(arr[0], 255);
    assert.equal(arr[1], 216);
    assert.equal(arr.readUInt16BE(14), 300);
    const dimensions = await p.evaluate(async (data) => {
      const q = new Image();
      q.src = 'data:image/jpeg;base64,' + data;
      await q.decode();
      return [q.naturalWidth, q.naturalHeight];
    }, arr.toString('base64'));
    assert.deepEqual(dimensions, [2250, 900]);
    return arr;
  };
  const original = await print();
  await pick('trace');
  const copy = await print();
  assert.deepEqual(copy, original, 'reprint matches the end card');
  await pick('repeat');
  assert.deepEqual(await p.evaluate(() => [waypoint.city.duty.voyage.choice, waypoint.city.duty.voyage.marks]), ['tour', 0]);
  console.log('Five stamps and a matching ticket from the driver’s record', original.length);
});
