// The marsh has one wind-borne seed. Its path is a transport-time function,
// so a seek, a dropped frame and a pause all leave the same image.
import assert from 'node:assert/strict';
import { serveTests } from './album-server.mjs';

await serveTests(async (load) => {
  const { seedPose } = await load('flight');
  const seen = [];
  let max = 0;
  for (const side of [-1, 1])
    for (const z of [0.418, -1.198, 2.027, 4.394]) {
      const lamp = [0.51 * side, 1.652, z - 0.296];
      assert.equal(seedPose(30, lamp), null);
      assert.equal(seedPose(255, lamp), null);
      assert.equal(seedPose(200, lamp, true), null);
      assert.equal(seedPose(222, lamp, true).height, 0);
      assert.deepEqual(seedPose(222, lamp), seedPose(222, lamp, true));
      let old;
      for (let i = 191 * 120; i < 254 * 120; i++) {
        const t = i / 120;
        const p = seedPose(t, lamp);
        if (!p) continue;
        const { x, y, z: depth, alpha, height } = p;
        assert(Object.values(p).every(Number.isFinite));
        assert(y >= 1.29 && y < 2.28 && depth >= -5.248);
        assert(alpha >= 0 && alpha <= 1 && height >= 0);
        if (t > 196 && t < 211) assert(Math.abs(x) < 0.24);
        if (t > 218.8) {
          assert(Math.abs(x + 0.291) < 0.048 && Math.abs(depth + 5.158) < 0.04);
          assert(Math.abs(y - 1.296) < 0.006);
        }
        if (old) {
          const d = Math.hypot(x - old.x, y - old.y, depth - old.z) * 120;
          max = Math.max(max, d);
        }
        if (i % 17 === 0) seen.push([t, lamp, p]);
        old = p;
      }
    }
  assert(max < 2.15, 'Teleported through cabin at ' + max + ' m/s');
  for (const [time, lamp, p] of seen.reverse()) assert.deepEqual(seedPose(time, lamp), p);
  console.log(
    'Continuous from both sides of all four benches. Reverse seeks',
    seen.length,
    'max m/s',
    max.toFixed(3),
  );
});
