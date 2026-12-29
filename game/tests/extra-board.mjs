import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p, url) => {
  const tap = (key) => p.locator('.ms-panel [data-city="' + key + '"]').click({ timeout: 4000 });
  const read = () => p.locator('.ms-panel').innerText();
  const manifest = () =>
    p.evaluate(() => {
      const d = waypoint.city.duty;
      return [d.line.code, d.line.pattern, d.seed, d.boardings, d.timetable.map((v) => [v.stop.name, v.due]), d.sky];
    });
  const seat = () =>
    p.evaluate(() => {
      const d = waypoint.city.duty;
      return [d.index, d.coach.seatNumbers(), d.coach.seated, d.timetable[d.index].stop.name, d.s];
    });
  await p.locator('.city-start').click();
  await tap('choose-0');
  await tap('work-limited');
  assert.match(await read(), /6 stops/);
  assert.doesNotMatch(await read(), /Jewish Museum/);
  await tap('sky-2');
  await tap('tickets');
  await tap('trip-local');
  await tap('begin');
  const line = await manifest();
  assert.equal(line[1], 'limited');
  assert.equal(line[4].length, 7);
  assert.equal(line[4][1][0], 'Guggenheim');
  await p.evaluate(() => {
    const { city: c, run } = waypoint,
      d = c.duty;
    c.act('bags');
    run(520, () => d.index === 2 && d.parked);
    if (!c.saved || d.index !== 2) throw Error('No limited checkpoint at Met');
    c.act('bags');
  });
  const before = await seat();
  // A different pattern may be selected in dispatch. Resume still
  // belongs to the actual run, never the highlighted schedule.
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.waypoint);
  await p.locator('.city-start').click();
  await tap('work-rush');
  assert.match(await read(), /13M Limited · The Met/);
  await tap('relief');
  assert.deepEqual(await manifest(), line);
  const here = await seat();
  assert.deepEqual(here.slice(0, -1), before.slice(0, -1));
  assert(Math.abs(here.at(-1) - before.at(-1)) < 2.5);
  const result = await p.evaluate(() => {
    const { city: c, run } = waypoint,
      d = c.duty;
    c.act('bags');
    run(1200, () => d.index === d.stages && d.parked);
    if (!d.parked || d.index !== d.stages) throw Error('Turnback failed at ' + d.index);
    c.act('bags');
    c.act('doors');
    run(5);
    return c.log[0];
  });
  assert.equal(result.pattern, 'limited');
  assert.equal(result.calls, 7);
  assert.equal(result.missed + result.red + result.tows + result.crashes, 0);
  await tap('trace');
  await tap('leg-1');
  assert.match(await read(), /Guggenheim/);
  await tap('repeat');
  assert.deepEqual(await manifest(), line);
  console.log(
    'Limited diagram, reload through a different dispatch, all seats, return and identical replay',
    result.aboard,
  );
});
