import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const first = await p.evaluate(() => {
    const { city: c, run, draw } = waypoint;
    c.link('#13M/local');
    c.start(0, 1, 7, undefined, true, 'local');
    const d = c.duty;
    c.act('bags');
    run(1450, () => d.index === d.stages && d.relief.atDoor(d));
    c.act('finish-ride');
    run(5);
    draw();
    return { code: d.line.code, at: c.page, score: d.score(), psi: d.gear.psi, x: d.bus.x, z: d.bus.z };
  });
  assert.equal(first.at, 'overview');
  assert.equal(first.score.missed + first.score.crashes + first.score.tows, 0);
  const next = p.locator('[data-city="next-run"]');
  await next.click();
  const nextRun = await p.evaluate(() => {
    const { city: c, run, draw } = waypoint;
    const d = c.duty;
    draw();
    return {
      at: c.page,
      code: d.line.code,
      site: d.line.calls[0].name,
      turn: d.connection,
      measured: d.operation.detailed,
      start: d.start,
      retarder: d.gear.retarder,
      psi: d.gear.psi,
      litres: d.gear.litres,
      oil: d.gear.oilC,
      brake: d.gear.brakeC,
      x: d.bus.x,
      z: d.bus.z,
      driver: d.relief.position,
      ready: d.operation.checked,
      seed: d.seed,
    };
  });
  assert.equal(nextRun.at, 'driving');
  assert.equal(nextRun.measured, true);
  assert.equal(nextRun.ready, false);
  assert.equal(nextRun.code, '13L');
  assert.equal(nextRun.driver, 'wheel');
  assert.equal(nextRun.turn.from, 0);
  assert.equal(nextRun.turn.departure, nextRun.start);
  assert.equal(nextRun.turn.plant.litres, first.score.plant.litres);
  assert(nextRun.oil > 9 && nextRun.oil < first.score.plant.oil);
  assert.equal(nextRun.litres, 0);
  assert.equal(nextRun.psi, first.psi);
  assert(Math.hypot(first.x - nextRun.x, first.z - nextRun.z) < 2);
  const result = await p.evaluate(async () => {
    const { city: c, run, draw } = waypoint;
    const { readRelief, valid } = await import('/src/manhattan/relief.ts');
    const d = c.duty;
    c.act('bags');
    run(240, () => d.index >= 1 && d.status === 'loading' && d.parked && c.atCurb());
    const q = readRelief();
    if (!q || q.turn?.from !== 0 || !valid(q) || valid({ ...q, turn: { ...q.turn, pressure: 500 } }))
      throw Error('bad relief ' + JSON.stringify(q?.turn));
    c.start(q.line, q.sky, q.seed, q);
    const next = c.duty;
    if (next.start !== d.start || next.index !== q.index || Math.abs(next.gear.brakeC - d.gear.brakeC) > 0.27)
      throw Error('warm restart');
    c.act('bags');
    run(2200, () => next.index === next.stages && next.relief.atDoor(next));
    c.act('finish-ride');
    run(5);
    draw();
    const list = c.log.slice(0, 2);
    const tally = document.querySelector('.ms-interline')?.textContent;
    c.act('trace');
    c.act('repeat');
    draw();
    return { tally, list, replay: c.duty.start, index: c.duty.index, history: c.duty.connection?.from };
  });
  const [a, b] = result.list;
  assert.equal(a.code, nextRun.code);
  assert.equal(b.code, first.code);
  assert.equal(a.seed, nextRun.seed);
  assert.equal(a.turn.points, b.points);
  assert.equal(a.missed + a.crashes + a.tows + a.red, 0);
  assert(result.tally.includes(a.aboard + b.aboard + ' boarded'));
  assert(result.tally.includes((a.plant.litres + b.plant.litres).toFixed(2) + ' L total'));
  assert.equal(result.replay, nextRun.start);
  assert.equal(result.index, 0);
  assert.equal(result.history, 0);
  console.log(first.code, nextRun.code, result.tally, 'Relief, replay and totals checked.');
});
