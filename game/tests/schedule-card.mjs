import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async (p) => {
  const key = 'waypoint-relief-v1';
  const first = await p.evaluate((key) => {
    const { city: c, run, draw } = waypoint;
    c.start(2, 3, 37074, undefined, false, 'local');
    const d = c.duty;
    c.act('bags');
    run(250, () => d.index === 3 && d.parked);
    draw();
    c.act('timetable');
    return {
      due: d.timetable.map((t) => t.due),
      list: d.calls.map((t) => t.early),
      save: JSON.parse(localStorage.getItem(key)),
      index: d.index,
    };
  }, key);
  assert.equal(first.index, 3);
  assert.equal(first.save.planned, true);
  assert.match(await p.locator('.ms-runsheet + p').innerText(), /snow/i);
  assert.match(await p.locator('.ms-scroll').innerText(), /on time/i);
  const copy = await p.evaluate(({ save }) => {
    const { city: c } = waypoint;
    c.start(2, 3, 37074, save);
    const d = c.duty;
    return { due: d.timetable.map((t) => t.due), list: d.calls.map((t) => t.early), index: d.index };
  }, first);
  assert.equal(copy.index, first.index);
  assert.deepEqual(copy.list, first.list);
  assert.deepEqual(copy.due, first.due);
  // Before the seasonal timetable, the permanent running times applied
  // in all conditions. Resuming and saving must never change that card.
  const legacy = await p.evaluate(
    async ({ save, key }) => {
      const { city: c } = waypoint;
      const { run } = await import('/src/manhattan/schedule.ts');
      const { keepDuty, valid } = await import('/src/manhattan/relief.ts');
      const base = run(c.duty.line, c.duty.route);
      delete save.planned;
      save.calls.forEach((row, i) => (row.early = base[i].due - row.seconds));
      c.start(2, 3, 37074, save);
      keepDuty(c.duty);
      const record = JSON.parse(localStorage.getItem(key));
      return {
        base: base.map((t) => t.due),
        actual: c.duty.timetable.map((t) => t.due),
        issued: record.planned,
        bad: valid({ ...record, planned: 'yes' }),
      };
    },
    { save: first.save, key },
  );
  assert.deepEqual(legacy.base, legacy.actual);
  assert.notDeepEqual(legacy.actual, first.due);
  assert.equal(legacy.issued, false);
  assert.equal(legacy.bad, false);
  console.log(
    'Heavy snow diagram, marked calls, relief and old schedule preserved',
    first.due.at(-1),
    legacy.actual.at(-1),
  );
});
