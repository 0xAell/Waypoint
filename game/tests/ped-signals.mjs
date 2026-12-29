import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
const load = (name) => server.ssrLoadModule('/src/manhattan/' + name + '.ts');
try {
  const { FIFTH, MADISON, services, alignment, half } = await load('line');
  const { phase, lamp, lights, allSignals, perpendicular } = await load('schedule');
  const { walk, people, pedFace } = await load('crossing');
  assert.equal(typeof allSignals, 'function', 'No signals beyond the service loop');
  let passed = 0,
    seconds = 0;
  for (const service of services) {
    const r = alignment(service),
      plan = lights(service, r),
      n = plan.length;
    const grid = allSignals(plan);
    assert.equal(grid.length, 76);
    assert.equal(plan.length, n);
    assert(plan.every((l) => grid.includes(l)));
    for (const x of [FIFTH, MADISON])
      for (let k = 59; k <= 96; k++) {
        const hits = grid.filter((q) => q.x === x && q.street === k);
        assert.equal(hits.length, 1);
        const l = hits[0];
        if (l.turn) continue;
        const paths = people(l, 21, false);
        for (let h = -128; h < 129; h += 0.125) {
          const q = pedFace(l, h, false),
            a = pedFace(l, h, true);
          const main = lamp(l, h),
            side = perpendicular(l, h);
          assert(['green', 'amber', 'red'].includes(side));
          if (main !== 'red') assert.equal(side, 'red');
          if (side !== 'red') assert.equal(main, 'red');
          if (q.action === 'walk') assert(main === 'red' && a.action === 'wait');
          if (a.action === 'walk') assert(side === 'red' && q.action === 'wait');
          if (q.action === 'count') {
            assert(q.seconds > 0 && q.seconds <= 24);
            seconds++;
            const next = pedFace(l, h + 1, false);
            if (next.action === 'count') assert.equal(next.seconds, q.seconds - 1);
          }
          for (const path of paths) {
            const u = walk(l, h, path);
            if (u.progress > 0.0 && u.progress <= 0.023)
              assert.equal(q.action, 'walk', 'Cannot leave the curb on a hand');
            if (Math.abs(u.x - l.x) < half(x) + 0.54) {
              assert.notEqual(q.action, 'wait', 'Counting down ended too soon');
              assert.equal(main, 'red');
              passed++;
            }
          }
        }
      }
  }
  assert(passed > 1e5 && seconds > 1e4);
  console.log('All routes · pedestrian crossing samples', passed, 'countdown ticks', seconds);
} finally {
  await server.close();
}
