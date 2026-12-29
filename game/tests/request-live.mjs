import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (p) => {
  const runs = await p.evaluate(async () => {
    const { city: c, run, draw } = waypoint;
    const meter = await import('/src/manhattan/meter.ts');
    const checkpoints = await import('/src/manhattan/relief.ts');
    const assert = (val, label) => {
      if (!val) throw Error(label);
    };
    const runs = [];
    c.link('#13M/local/request');
    assert(c.pattern === 'request', 'missing request service');
    for (const [line, sky, seed] of [
      [0, 0, 21],
      [1, 1, 39],
      [2, 3, 541],
    ]) {
      c.start(line, sky, seed, undefined, false, 'local', true, 'request');
      const d = c.duty,
        through = d.timetable.map((v, i) => (v.clear ? i : -1)).filter((i) => i >= 0);
      c.act('bags');
      let last = -1,
        clips = [],
        firstSave;
      run(2380, () => {
        if (d.status === 'approach' && d.index !== last) {
          last = d.index;
          const clear = through.includes(last);
          assert(clear === d.rolling, 'wrong stop plan at ' + last);
          if (clear) {
            clips.push([last, 0]);
            assert(!d.coach.waiting && !d.coach.gettingOff, 'passenger waiting');
            assert(d.guidance.remaining > d.route.delta(d.s, d.stop.s) + 45, 'wrong braking distance');
          }
        }
        if (d.status === 'approach' && d.rolling && d.route.delta(d.s, d.stop.s) < 9)
          clips.at(-1)[1] = Math.max(clips.at(-1)[1], d.bus.v);
        if (!firstSave && d.index === through[0] + 1 && d.status === 'loading' && d.parked && c.atCurb())
          firstSave = checkpoints.readRelief();
        return d.index === d.stages && d.relief.atDoor(d);
      });
      const q = d.score(),
        rows = meter.csv(q);
      const result = [
        q.code,
        q.sky,
        q.calls,
        q.time,
        q.exact,
        q.missed,
        q.red,
        q.tows,
        q.crashes,
        d.coach.boardings,
        d.coach.exits,
        d.coach.seated,
        q.aboard,
        q.points,
        through,
        clips,
      ];
      console.log('run', JSON.stringify(result));
      assert(firstSave && firstSave.calls.some((q) => q.clear), 'no through checkpoint');
      assert(checkpoints.valid(firstSave), 'invalid through checkpoint');
      const bad = structuredClone(firstSave);
      bad.calls[0].clear = true;
      assert(!checkpoints.valid(bad), 'invented bypass of a mandatory call');
      assert(q.detail.filter((q) => q.clear).length === through.length, 'pass count');
      assert(
        through.every((i) => !q.detail[i].exact && !q.detail[i].miss && !q.detail[i].dwell),
        'counted a pass as a docking',
      );
      assert(
        q.calls === d.stages + 1 && !q.missed && !q.red && !q.tows && !q.crashes,
        'service error ' + JSON.stringify(result),
      );
      assert(d.coach.boardings === d.coach.exits && d.coach.boardings === d.boardings.length, 'lost a fare ' + q.code);
      assert((rows.match(/No request/g) || []).length === through.length, 'wrong csv count');
      assert(clips.length === through.length && clips.some((q) => q[1] > 2.5), 'braking at signed empty stops');
      runs.push(result);
      c.start(line, sky, seed, firstSave);
      assert(c.duty.index === firstSave.index && c.duty.calls.filter((q) => q.clear).length === 1, 'resume');
      draw();
    }
    return runs;
  });
  assert.equal(runs.length, 3);
  console.log(JSON.stringify(runs));
});
