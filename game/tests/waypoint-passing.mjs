// Leave the camera planted on a walker’s usual line. They should pick
// *one* shoulder, turn with the arc and return to their former stride.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page => {
  const rows = await page.evaluate(async () => {
    const { Promenade } = await import('/src/borough/promenade.ts');
    const { Colliders } = await import('/src/world/colliders.ts');
    const { FIFTH } = await import('/src/manhattan/line.ts');
    const profile = { path: 21.34, lane: 2.39, edge: -1, offset: 0.324 };
    const region = new Colliders();
    const original = new Promenade({ stops: [] }, region).track(75, FIFTH, 0, profile);
    const eye = { active: true, x: 0, z: 0, yaw: 0 };
    original.read(0.5, eye);
    const rows = [];
    for (const dir of [1, -1])
      for (const block of ['none', 'left', 'right', 'both']) {
        const obstacles = new Colliders();
        for (const sign of [-1, 1]) {
          if (block === 'both' || block === (sign > 0 ? 'left' : 'right'))
            obstacles.post(eye.x + sign * 1.013, eye.z, 0.139);
        }
        const path = new Promenade({ stops: [] }, obstacles).track(75, FIFTH, 0, profile);
        let nearest = 10,
          angle = 0,
          delta = 0,
          drift = 0,
          lurch = 0,
          occupied = 0,
          turns = 0,
          where = 0;
        let last;
        const n = 970;
        for (let i = 0; i <= n; i++) {
          const amt = dir > 0 ? i / n : 1 - i / n;
          const p = {},
            q = {};
          path.read(amt, p, eye, dir);
          original.read(amt, q);
          if (obstacles.circle(p.x, p.z, 0.36)) occupied++;
          if (last) {
            delta = Math.max(delta, Math.abs(last.yaw - p.yaw));
            lurch = Math.max(lurch, Math.hypot(last.x - p.x, last.z - p.z));
          }
          const diff = p.x - eye.x;
          if (Math.abs(diff) > 0.005 && Math.sign(diff) !== where) {
            turns++;
            where = Math.sign(diff);
          }
          nearest = Math.min(nearest, Math.hypot(diff, p.z - eye.z));
          angle = Math.max(angle, Math.abs(p.yaw));
          if (Math.abs(p.z - eye.z) > 4.2) drift = Math.max(drift, Math.hypot(p.x - q.x, p.z - q.z));
          last = p;
        }
        rows.push({ dir, block, nearest, angle, delta, drift, lurch, occupied, turns, where });
      }
    return rows;
  });
  console.table(rows);
  for (const p of rows) {
    assert.equal(p.occupied, 0);
    assert(p.drift < 0.001 && p.lurch < 0.028 && p.delta < 0.04);
    if (p.block === 'both') assert(p.turns === 0 && p.angle < 0.01);
    else {
      assert(p.nearest > 0.69 && p.nearest < 0.91, 'The walker should make room on the pavement');
      assert(p.angle > 0.29 && p.angle < 0.56 && p.turns === 1);
      if (p.block !== 'none') assert.equal(p.where, p.block === 'left' ? -1 : 1);
    }
  }
});
