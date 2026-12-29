import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, watch: null, ws: false, hmr: false },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
const load = (path) => server.ssrLoadModule('/src/' + path + '.ts');
try {
  const { Sequence, stations, score, format } = await load('manhattan/shunting');
  const { services, alignment, latitude, dock } = await load('manhattan/line');
  const { patterned, choices } = await load('manhattan/patterns');
  for (const line of services)
    for (const pattern of choices) {
      const service = patterned(line, pattern);
      const r = alignment(service),
        origin = r.stops[0],
        first = service.calls[0];
      for (let n = -33.5; n < 6; n += 0.25) {
        const s = r.wrap(origin + n),
          p = r.at(s);
        assert.ok(p.tz > 0.999 && Math.abs(p.curve) < 0.0001, [line.code, n, p.tz, p.curve]);
        const track = r.offset(s, dock(r, s));
        const q = r.project(track.x, track.z);
        assert.ok(Math.abs(r.delta(q.s, s)) < 0.02);
        assert.ok(Math.abs(track.z - latitude(first.cross + 1)) > 15, 'Keep crosswalk clear');
      }
    }
  let seq = new Sequence();
  const rest = { look: 0, front: 0.28, rear: 0.29, speed: 0, brake: true, gear: 'D', signal: 0 };
  const go = (at, data = {}, time = 0.52) => seq.sample(time, { ...rest, at, ...data });
  go(stations.a, { speed: 0.48 });
  assert.equal(seq.step, 0, 'moving');
  go(stations.a, { brake: false });
  assert.equal(seq.step, 0, 'no brake');
  go(stations.a, { front: 1.4 });
  assert.equal(seq.step, 0, 'too far from curb');
  go(stations.a, { look: 1 }, 0.18);
  go(stations.a + 0.02);
  assert.equal(seq.step, 1);
  assert.equal(seq.eye, 0, 'Check again before backing up');
  go(stations.a, { look: 1 });
  go(stations.a, { look: -1 });
  go(stations.a, { gear: 'R', speed: -1.26, brake: false });
  assert.equal(seq.eye, 3);
  go(stations.b - 0.08, { gear: 'R', speed: -0.24 });
  assert.equal(seq.step, 1);
  go(stations.b + 0.24, { gear: 'R' });
  assert.equal(seq.step, 2);
  go(-8, { signal: 1, speed: 2.02, brake: false });
  go(0.1);
  const good = seq.result(true, 0.1);
  assert.deepEqual([good.a, good.b, good.c, good.eyes, good.lamp, good.cones], [0.02, 0.24, 0.1, 3, true, 0]);
  assert.equal(score(good), 100);
  assert.ok(format(good).includes('100'));
  seq = new Sequence();
  go(stations.a);
  go(stations.b + 1.1, { gear: 'R', speed: -3.22 });
  go(stations.b + 1.1, { gear: 'R' });
  go(stations.b, { gear: 'R', look: -1 });
  go(stations.b, { gear: 'R', look: 1 });
  go(-1.1, { signal: 1 });
  assert.equal(seq.eye, 0, 'Late shoulder check credited');
  assert.equal(seq.result(true, 1.1).lamp, false, 'Late signal credited');
  assert.ok(score(seq.result(true, 1.1)) < 68);
  seq = new Sequence();
  const missed = seq.result(false, 3.2);
  assert.equal(missed.a, undefined);
  assert.ok(score(missed) <= 20, 'Passing the bay was credited');
  assert.ok(!format(missed).includes('NaN'));
  console.log('First departure · geometry clear on all nine lines · scoring checked');
} finally {
  await server.close();
}
