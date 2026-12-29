import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
const selections = [
  ['local', 0, 7],
  ['local', 1, 13],
  ['local', 2, 4],
  ['alpine', 1, 7],
  ['tide', 1, 13],
  ['ember', 1, 22],
  ['future', 1, 2],
  ['past', 1, 11],
  ['break', 1, 79],
  ['whales', 1, 53],
];
const failed = [];
await shift(async (p) => {
  for (const [kind, line, seed] of selections) {
    const result = await p.evaluate(
      ({ kind, line, seed }) => {
        const { city: c, run, draw } = waypoint;
        c.start(line, 3, seed, undefined, false, kind);
        const { duty: d } = c,
          { bus: b, relief: r, voyage: v } = d;
        c.act('bags');
        run(70, () => v.age >= 11 || (!v.plan.kind && d.time >= 26));
        draw();
        const phenomena = [v.kind, String(v.place), v.snow, b.ice.toFixed(2)];
        let trouble = '';
        for (let n = 0; n <= d.stages && !trouble; n++) {
          if (d.index > n) continue;
          run(242, () => (d.index === n && d.parked && d.status === 'loading') || d.index > n || !d.active);
          if (d.index !== n || !d.parked || !d.active)
            trouble = JSON.stringify([
              n,
              d.index,
              d.status,
              b.v,
              d.guidance.remaining,
              d.gap.f,
              d.gap.blocked,
              v.kind,
              d.time,
            ]);
        }
        draw();
        if (!trouble) {
          c.act('bags');
          c.act('doors');
          run(6, () => !d.active);
          if (d.active || c.log[0]?.seed !== seed || d.coach.seated) trouble = 'Final walk-through or log failed';
        }
        const card = d.score();
        return {
          kind,
          line,
          seed,
          phenomena,
          trouble,
          metres: Math.round(r.metres),
          faults: [d.crashes, d.red, d.missed, d.tows],
          score: card.points,
          calls: d.calls.length,
          expected: d.stages + 1,
          boarded: card.aboard,
          scheduled: d.boardings.length,
          ice: b.ice,
          snow: v.snow,
        };
      },
      { kind, line, seed },
    );
    console.log(JSON.stringify(result));
    if (
      result.trouble ||
      result.faults.some(Boolean) ||
      result.expected !== result.calls ||
      result.scheduled !== result.boarded ||
      result.ice !== 0.53 ||
      !result.snow
    )
      failed.push(result);
  }
  assert.deepEqual(failed, []);
});
