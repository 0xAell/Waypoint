import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

// No camera teleports. Ride to the museum, leave at the kerb, take the
// marked crossing, enter, look up, auto-walk back, board and resume.
await shift(async (page) => {
  const key = (k) => page.keyboard.press(k);
  await page.evaluate(async () => {
    const { city: c, input, run, draw } = waypoint;
    const { lots, halls, at, local } = await import('/src/borough/addresses.ts');
    const { latitude, width } = await import('/src/manhattan/line.ts');
    const e = lots.find((q) => q.entry.name === 'Guggenheim').entry;
    c.start(0, 0, 816, undefined, false, 'local');
    const d = c.duty,
      b = d.bus,
      w = d.foot.walk;
    Object.assign(window, {
      c,
      d,
      b,
      w,
      e,
      at,
      local,
      hall: halls[e.id],
      run,
      draw,
      input,
      latitude,
      width,
      parked: () => [d.index, d.time, b.x, b.z, b.yaw, d.coach.seated],
    });
  });
  await key('b');
  await page.evaluate(() => run(280, () => d.index === 2 && b.v > 0.5));
  await key('q');
  const parked = await page.evaluate(() => {
    run(250, () => w.active);
    run(1.1);
    draw();
    if (!w.canBoard || d.stop.stop.name !== 'Guggenheim') throw Error('Failed to reach landing');
    return parked();
  });
  await page.keyboard.down('Shift');
  await page.keyboard.down('w');
  const stop = await page.evaluate(() => {
    let steps = 0;
    const move = (x, z) => {
      for (let k = 0; k < 500; k++) {
        const dist = Math.hypot(w.x - x, w.z - z);
        if (dist < 0.12) return;
        input.lookX = Math.atan2(w.x - x, w.z - z) - w.yaw;
        run(0.05);
        if (++steps % 60 === 0) draw();
      }
      throw Error('Route blocked to ' + [x, z] + ' from ' + [w.x, w.z]);
    };
    const path = (d) => {
      const { x, z } = at(e, 0, d);
      move(x, z);
    };
    const cross = latitude(89) - width(89) - 2.25;
    move(-9.55, w.z + 0.875);
    move(-9.55, cross);
    move(11.8, cross);
    move(12.37, latitude(89) + 12.4);
    path(-6.2);
    draw();
    path(2.3);
    path(hall.well.d - 1.33);
    return [w.inside, w.place, w.distance];
  });
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  assert.deepEqual(stop.slice(0, 2), [true, 'Guggenheim']);
  assert.ok(stop[2] > 70);
  await page.evaluate(() => {
    input.lookY = w.pitch - 1.14;
    run(1.5);
    draw();
    if (w.pitch < 1) throw Error('Cannot look up');
  });
  await key('r');
  const again = await page.evaluate(() => {
    run(140, () => w.canBoard && !w.returning);
    run(0.12);
    draw();
    if (!w.canBoard || !d.parked || !b.locked) throw Error('Lost bus');
    return parked();
  });
  assert.deepEqual(again, parked);
  await key('e');
  const firstStep = await page.evaluate(() => {
    run(0.1);
    return [d.relief.position, w.active];
  });
  assert.deepEqual(firstStep, ['aisle', false]);
  // While we walk up the aisle March finishes this dwell and seals the doors.
  await page.evaluate(() => run(4, () => d.index === 3));
  await key('b');
  const final = await page.evaluate(() => {
    run(1.23);
    draw();
    return [d.index, d.relief.position, w.active, d.roadTime];
  });
  assert.deepEqual(final.slice(0, 3), [3, 'wheel', false]);
  console.log('Returned to wheel after visiting', stop[1], Math.round(stop[2]), 'm from stepwell', final);
});
