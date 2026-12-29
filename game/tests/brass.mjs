import { shift } from './through-harness.mjs';
import assert from 'node:assert/strict';
await shift(async (p) => {
  await p.evaluate(() => {
    const { city: c, run, draw, THREE: T } = waypoint;
    c.start(1, 3, 395, undefined, true, 'local');
    const d = c.duty;
    Object.assign(window, {
      c,
      d,
      run,
      draw,
      pick(id) {
        const hit = c.street.console.point(id);
        const v = hit.project(c.street.camera);
        const x = (v.x + 1) * 0.5 * innerWidth,
          y = (1 - v.y) * 0.5 * innerHeight;
        const elem = document.elementFromPoint(x, y);
        return [x, y, elem?.tagName];
      },
    });
    run(0.23);
    draw();
  });
  const tick = (sec = 0.3) =>
    p.evaluate((t) => {
      run(t);
      draw();
    }, sec);
  const press = async (key) => {
    await p.keyboard.press(key);
    await tick(0.67);
  };
  const tap = async (id) => {
    const [x, y, elem] = await p.evaluate((k) => pick(k), id);
    assert.equal(elem, 'CANVAS', 'Obstructed ' + [id, x, y, elem]);
    await p.mouse.click(x, y);
    await tick();
  };
  await tap('beam');
  assert.equal(await p.evaluate(() => c.street.console.side), -1);
  await press('Minus');
  await tap('timetable');
  assert.equal(await p.evaluate(() => c.street.console.side), 1);
  await tap('timetable');
  assert.equal(await p.evaluate(() => c.page), 'timetable');
  await p.evaluate(() => c.act('resume'));
  await tick();
  for (const [width, height] of [
    [1450, 855],
    [384, 816],
    [819, 390],
  ]) {
    await p.setViewportSize({ width, height });
    await press('Minus');
    assert.equal(await p.evaluate(() => c.street.console.side), -1);
    for (const [id, state, n] of [
      ['vent', 'mode', 5],
      ['wiper', 'wiper', 4],
      ['beam', 'beam', 4],
      ['hazards', 'hazards', 2],
    ]) {
      const before = await p.evaluate((s) => +d.operation[s], state);
      await tap(id);
      const after = await p.evaluate((s) => +d.operation[s], state);
      assert.equal(after, (before + 1) % n, id + ' at ' + width);
    }
    await press('Equal');
    assert.equal(await p.evaluate(() => c.street.console.side), 1);
    await tap('starter');
    await tick(1.6);
    assert(await p.evaluate(() => d.gear.engine));
    await tap('starter');
    assert(await p.evaluate(() => !d.gear.engine));
    await press('Equal');
    assert.equal(await p.evaluate(() => c.street.console.side), 0);
  }
  await press('Equal');
  await tap('starter');
  await tick(1.5);
  await p.keyboard.down('Space');
  await tick(1.4);
  await p.keyboard.up('Space');
  await tick();
  await press('Minus');
  // Compare the end switches on both separate handles, then use
  // the master to discharge the front cylinder at departure.
  await tap('rearDoor');
  await tick(1);
  assert.deepEqual(await p.evaluate(() => [d.model.stepwells.front, d.model.stepwells.rear]), [0, 1]);
  await tap('frontDoor');
  await tick(1);
  await tap('rearDoor');
  await tick(1);
  assert.deepEqual(await p.evaluate(() => [d.model.stepwells.front, d.model.stepwells.rear]), [1, 0]);
  await p.evaluate(() => {
    run(35, () => d.parked);
    draw();
  });
  assert(await p.evaluate(() => d.parked && d.model.doors === 1));
  await tap('doors');
  await tick(3);
  await press('Equal');
  for (const ch of ['D', 'N', 'R', 'D']) {
    await tap('select' + ch);
    assert.equal(await p.evaluate(() => d.gear.range), ch);
  }
  await press('Minus');
  await p.keyboard.down('KeyS');
  await tap('panelPark');
  assert(await p.evaluate(() => !d.setBrake));
  await p.keyboard.up('KeyS');
  await p.keyboard.down('KeyW');
  await tick(0.8);
  assert.equal(await p.evaluate(() => c.street.console.side), 0);
  await p.keyboard.up('KeyW');
  await press('KeyB');
  await press('Equal');
  assert.equal(await p.evaluate(() => c.street.console.side), 0);
  console.log('Rotaries, ignition, brake test, open, close, drive, park and release on wide and handheld displays');
});
