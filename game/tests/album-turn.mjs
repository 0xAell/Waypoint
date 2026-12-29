import { shift } from './through-harness.mjs';
import assert from 'node:assert/strict';
await shift(async (page) => {
  await page.locator('.city-start').click();
  const states = await page.evaluate(() => {
    const { city: c, run, draw } = window.waypoint;
    const q = [];
    for (const line of [0, 1, 2]) {
      c.start(line, 2, 193, undefined, false, 'local', false, 'local');
      const d = c.duty;
      d.circulate = true;
      const before = d.boardings;
      const b = d.bus,
        old = d.model;
      // The two calls share a single kerb. Bring an empty bus to closing time.
      d.coach.bypass();
      d.index = d.stages;
      d.time = d.stop.due + 5;
      const start = d.time;
      d.coach.expect(d.index, d.stop.s);
      c.act('bags');
      const driver = d.relief;
      run(29, () => d.index === 0 || !d.active);
      const turn = {
        same: b === d.bus && d.model === old && d.relief === driver,
        active: d.active,
        line,
        loop: d.circuits,
        relative: d.timetable[0].due - start,
        index: d.index,
        passengers: d.boardings !== before,
        waiting: d.coach.waiting,
        clock: d.time >= start,
        doors: d.status,
        driving: d.relief.operating,
      };
      if (d.circuits && d.active) {
        run(60, () => d.index > 0);
        turn.away = d.index;
        turn.aboard = d.coach.seated;
        turn.waitingNext = d.coach.waiting;
        turn.expectedNext = d.boardings.filter((t) => t.from === 1).length;
        turn.late = d.stop.due - d.time;
        turn.clear = d.model.stepwells.sealed;
        draw();
      }
      q.push(turn);
    }
    return q;
  });
  console.log(states);
  for (const s of states) {
    assert.ok(s.same && s.active && s.driving && s.clock && s.passengers);
    assert.equal(s.loop, 1);
    assert.equal(s.index, 0);
    assert.equal(s.away, 1);
    assert.ok(s.late > 0 && s.late < 220 && s.relative >= 0 && s.relative < 35);
    assert.ok(s.clear && s.aboard === s.waiting && s.aboard > 0 && s.waitingNext === s.expectedNext);
  }
});
