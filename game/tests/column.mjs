import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
try {
  const { Feed, ratio, steeringLock } = await server.ssrLoadModule('/src/manhattan/column.ts');
  // A lock-to-lock stroke in about 3 seconds. During each hand change one
  // hand remains in contact with the wheel. It moves in both directions.
  const radius = 0.23;
  const lock = steeringLock * ratio;
  assert(lock > 3 * Math.PI && lock < 5 * Math.PI);
  for (const fps of [30, 60, 120, 200]) {
    const dt = 1 / fps;
    // A slight countersteer near the apex should not make the driver
    // windmill between the two ends of a stroke. Play it in both hands,
    // including a steady hold and a deliberate reversal on the way out.
    for (const side of [-1, 1]) {
      const corner = new Feed();
      const changing = corner.grips[side > 0 ? 0 : 1];
      let shifts = 0;
      let back = 0;
      let lifting = false;
      for (let i = 1; i <= 3 * fps; i++) {
        const t = i / fps;
        const settle = t < 2 ? 0.065 * Math.sin(Math.PI * 6 * (t - 0.5)) : 0;
        const turn = t <= 0.5 ? t : t < 2.25 ? 0.5 + settle : Math.max(-0.4, 0.5 - (t - 2.25) * 2);
        corner.move(side * turn, dt, false, false);
        if (!lifting && changing.free) {
          if (t <= 2.25) shifts++;
          else back++;
        }
        lifting = changing.free;
        assert(!corner.grips.every((g) => g.free));
      }
      assert.equal(shifts, 1, `${fps}Hz: chased a small correction with ${shifts} grip changes`);
      assert.equal(back, 1, 'Failed to release for a deliberate reversal');
    }

    const rack = new Feed();
    const left = rack.grips[0],
      right = rack.grips[1];
    let switches = [0, 0],
      seat = 0,
      both = 0,
      peak = 0,
      rolling = 0,
      grasp = 0;
    let angle = 0,
      prev = [0, 0],
      lifting = [false, false];
    for (const aim of [0.09, 0, lock, lock, -lock, -lock, 0.6, 0, 0]) {
      const start = angle,
        travel = aim - start;
      const steps = Math.ceil(fps * (Math.abs(travel) / 7.7 + 0.42));
      for (let i = 0; i < steps; i++) {
        const before = angle,
          a = Math.min(1, ((i + 1) * 8) / fps / Math.max(0.00001, Math.abs(travel)));
        angle = start + travel * a;
        rack.move(angle, dt, false, false);
        assert(left.raise === 0 || right.raise === 0);
        // Re-rendering a paused frame must leave a partially open hand in
        // place. Both grips must not skate toward nine and three together.
        const pose = rack.grips.map((g) => [g.angle, g.raise]);
        rack.move(angle, 0, false, false);
        assert.deepEqual(
          rack.grips.map((g) => [g.angle, g.raise]),
          pose,
        );
        if (angle === before)
          assert(
            rack.grips.some((g, j) => Math.abs(g.angle - prev[j]) < 1e-7),
            'Both palms sliding on a stationary wheel',
          );
        for (const [j, h] of rack.grips.entries()) {
          assert(Number.isFinite(h.angle) && Math.abs(h.angle) < 1.08);
          assert(h.raise >= 0 && h.raise < 0.095);
          if (!lifting[j] && h.raise > 0.01) switches[j]++;
          lifting[j] = h.raise > 0.01;
          if (
            Math.abs(h.angle - prev[j] - (angle - before)) < 0.00001 &&
            h.raise === 0 &&
            Math.abs(angle - before) > 0.01
          )
            grasp++;
          peak = Math.max(peak, (Math.abs(h.angle - prev[j]) * radius) / dt);
          prev[j] = h.angle;
        }
        if (Math.abs(angle - before) > 0.01) rolling++;
        if (!left.raise && !right.raise) both++;
        seat++;
      }
      assert(left.raise === 0 && right.raise === 0, 'A floating hand at rest');
    }
    assert(peak < 3.65, 'Too quick for a grip transition ' + peak);
    assert(Math.min(...switches) > 7);
    assert(grasp > rolling * 0.79);
    assert(both / seat > 0.16);
    assert(Math.abs(left.angle) + Math.abs(right.angle) < 0.02);
    rack.move(0, dt, false, true);
    for (let i = 0; i < 300; i++) {
      rack.move(Math.sin(i / 25) * 7, dt, false, true);
      assert(rack.grips.every((g) => g.raise === 0));
    }
    console.log('Hands', fps, { peak, grasp, rolling, seat, switches });
  }
} finally {
  await server.close();
}
