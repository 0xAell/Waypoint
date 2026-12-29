import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async (p) => {
  const probe = await p.evaluate(() => {
    const c = waypoint.city;
    // Pin just the manifests, while retaining both real dispatch clicks.
    const drive = c.start.bind(c);
    c.start = (line, sky, seed = 29, ...args) => drive(line, sky, seed, ...args);
    c.link('#ride/13L/local/limited');
    return [c.page, c.selected, c.choice, c.pattern, !!document.querySelector('[data-city="ride-right"]'), !!c.duty];
  });
  assert.deepEqual(
    probe,
    ['dispatch', 2, 'local', 'limited', true, false],
    'Link to a seat picker should respect the requested trip and wait for a click',
  );
  const click = (k) =>
    p
      .locator('[data-city="' + k + '"]:visible')
      .first()
      .click();
  await click('dispatch');
  await click('ride');
  await click('ride-right');
  const changes = await p.evaluate(() => {
    const { city: c, run, draw } = waypoint,
      d = c.duty,
      f = d.foot,
      r = d.relief;
    run(2.0);
    draw();
    const original = f.seated;
    const card = () => [
      c.live,
      r.position,
      f.sitting,
      Math.sign(f.x),
      !!original?.visitor,
      d.model.seats.filter((q) => q.visitor).length,
    ];
    const seated = card();
    const chips = c.cab.road.classList.contains('window');
    c.act('camera');
    run(0.65);
    const turned = f.yaw;
    c.act('camera');
    run(0.65);
    const look = f.yaw;
    run(205, () => d.index >= 1 && d.bus.v > 1);
    c.act('exit');
    run(210, () => f.walk.active);
    run(0.9);
    const street = card(),
      s = d.s;
    run(4);
    const still = s === d.s;
    c.act('doors');
    run(0.92);
    c.act('bags');
    run(0.7);
    const back = card();
    return { seated, street, still, back, turned, look, chips, exit: d.index };
  });
  assert.deepEqual(changes.seated, [true, 'aisle', true, 1, true, 1]);
  assert.ok(changes.chips && changes.turned > -0.6 && changes.look < -1);
  assert.equal(changes.exit, 1);
  assert.equal(changes.street[1], 'street');
  assert.equal(changes.street[5], 0);
  assert.equal(changes.still, true);
  assert.equal(changes.back[1], 'wheel');
  assert.equal(changes.back[5], 0);
  const all = await p.evaluate(() => {
    const { city: c, run, draw } = waypoint;
    c.link('#ride/13L/local/local');
    c.act('ride-left');
    const d = c.duty,
      f = d.foot,
      r = d.relief;
    const original = f.seated;
    let kept = true;
    run(2400, () => {
      kept &&= f.seated === original && !!f.seated && !original.taken && original.x < 0;
      return d.index === d.stages && r.atDoor(d);
    });
    run(0.7);
    draw();
    const end = [kept, r.position, d.index, d.stages, d.missed, d.red, d.tows, d.crashes, d.coach.boardings];
    const ready = c.cab.get('.ms-walk [data-city="finish-ride"]').hidden === false;
    c.act('finish-ride');
    run(6);
    draw();
    return {
      end,
      ready,
      status: d.status,
      hasSeat: d.model.seats.some((q) => q.visitor),
      solo: d.score().reliefMetres < d.score().metres * 0.95,
    };
  });
  console.log('window ride', JSON.stringify({ changes, all }));
  assert.deepEqual(all.end.slice(0, 8), [true, 'aisle', 23, 23, 0, 0, 0, 0]);
  assert.ok(all.end[8] > 12 && all.ready && !all.hasSeat && !all.solo);
  assert.equal(all.status, 'finished');
});
