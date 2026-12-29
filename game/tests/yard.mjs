import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  await p.keyboard.press('Enter');
  await p.locator('[data-city=inspect]').click();
  await p.keyboard.press('x');
  assert.equal(await p.locator('.ms-yard').count(), 1);
  await p.keyboard.press('e');
  await p.evaluate(() => waypoint.run(0.92));
  assert.match(await p.locator('.ms-yard .ms-testing span b').textContent(), /^\d+$/);
  await p.evaluate(() => waypoint.run(1.74));
  await p.keyboard.press('f');
  assert.equal(await p.evaluate(() => waypoint.city.check.queries), 1);
  await p.locator('.ms-yard [data-city=curtail]').click();
  const result = await p.evaluate(async () => {
    const { yardFault, stations } = await import('/src/manhattan/yardCard.ts');
    const { city: c, run, draw, input } = waypoint;
    const ok = (v, label) => {
      if (!v) throw Error(label);
    };
    const cases = new Map();
    for (let seed = 1; seed < 190; seed++) cases.set(yardFault(seed), seed);
    const records = [];
    const { Check } = await import('/src/manhattan/check.ts');
    const setup = (seed) => {
      c.start(0, seed % 4, seed, undefined, false, 'local');
      c.check = new Check(c.duty, c.cab.road, c.sound);
      c.act('walkaround');
      ok(c.check?.full, 'No extended inspection from pre-trip');
      run(0.05);
    };
    for (const [fault, seed] of cases) {
      setup(seed);
      const d = c.duty,
        w = d.model.stepwells,
        b = d.bus,
        at = [b.x, b.z],
        clock = d.time;
      const y = c.check;
      let reports = 0;
      for (let i = 0; i < stations.length; i++) {
        const id = stations[i].id;
        ok(y.index === i, 'Wrong station ' + id);
        c.act('exercise');
        input.stick.forward = 1;
        run(0.888);
        if (fault === id) {
          if (id === 'blades' && !d.model.windshield.reduced)
            ok(Math.abs(d.model.windshield.right.rotation.z) < 0.1, 'Wiper failure invisible');
          if (id === 'tyre') ok(d.model.wheels[0].spin.scale.y < 0.98, 'Flat tyre not visible');
          if (id === 'centre') ok(w.rear > 0.32 && w.rear < 0.5 && !w.front, 'Jammed guide not visible');
        }
        run(2.38);
        input.clear();
        const first = y.note;
        ok(first && first.ok === (fault !== id), JSON.stringify({ fault, id, first, m: y.gauge }));
        ok(
          w.sealed && b.locked && d.status === 'parked' && d.time === clock && !d.calls.length && !d.coach.boardings,
          'Service advanced during ' +
            id +
            ': ' +
            JSON.stringify([w.sealed, b.locked, d.status, d.time, d.calls.length, d.coach.boardings]),
        );
        if (!first.ok) {
          c.act('exercise');
          ok(y.index === i && y.note && !y.note.ok, 'Unsafe release');
          c.act('remind');
          run(4);
          ok(!y.note && y.index === i, 'Missing retest');
          c.act('exercise');
          run(3.23);
          ok(y.note?.ok, 'Failed retest ' + id + JSON.stringify(y.gauge));
          reports++;
        }
        c.act('exercise');
      }
      ok(
        !c.check && d.operation.detailed && d.setBrake && d.gear.engine && d.gear.range === 'N' && d.operation.checked,
        'Bad hand-off',
      );
      ok(b.x === at[0] && b.z === at[1] && d.model.wheels[0].spin.scale.y === 1, 'Vehicle moved or fault left over');
      ok(d.yard?.fault === fault && d.score().yard?.queries === reports, 'Missing report');
      c.act('doors');
      run(48, () => d.parked);
      draw();
      ok(d.coach.seated > 0 && d.parked, 'Inspection locked out passengers');
      records.push([seed, fault, d.yard.seconds, reports, d.coach.seated]);
      if (fault === 'tanks') {
        c.act('bags');
        run(160, () => d.index === 1 && d.status === 'loading' && d.parked);
        const { readRelief, keepDuty } = await import('/src/manhattan/relief.ts');
        ok(keepDuty(d), 'No save after inspection');
        const q = readRelief();
        c.start(q.line, q.sky, q.seed, q);
        ok(
          c.duty.yard?.fault === fault && c.duty.yard?.queries === 1 && c.duty.operation.detailed,
          'Inspection lost on resume',
        );
      }
    }
    setup(cases.get('tyre'));
    c.act('exercise');
    run(3.5);
    c.act('exercise');
    c.act('exercise');
    run(0.63);
    c.act('curtail');
    run(1);
    ok(
      !c.check && !c.duty.yard && c.duty.model.wheels[0].spin.scale.y === 1 && !c.duty.testPull,
      'Leaked defect on skip',
    );
    return records;
  });
  console.table(result);
  assert.equal(result.length, 6);
});
