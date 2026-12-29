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
  const { patterned, choices, fromRecord, indexOfService } = await load('manhattan/patterns');
  const { services, alignment } = await load('manhattan/line');
  const { manifest, run } = await load('manhattan/schedule');
  const { valid } = await load('manhattan/relief');
  const { cast } = await load('company/casting');
  assert.deepEqual(choices, ['local', 'rush', 'limited', 'request']);
  for (const [i, base] of services.entries()) {
    const route = alignment(base),
      n = base.calls.length;
    const tests = [];
    for (const mode of choices) {
      const line = patterned(base, mode),
        path = alignment(line);
      assert.equal(fromRecord({ code: base.code, pattern: mode }), line);
      assert.equal(indexOfService(line), i);
      assert.equal(line.calls[0], base.calls[0]);
      assert.equal(line.calls.at(-1), base.calls.at(-1));
      assert.equal(route.length, path.length);
      if (mode === 'local') assert.equal(line, base);
      const k = line.calls.length;
      if (mode === 'limited') assert(k >= 6 && k <= n * 0.72);
      else assert.equal(n, k);
      let peak = 0,
        volume = 0;
      for (let seed = 0; seed < 200; seed++) {
        const fares = manifest(line, seed, seed % 2);
        assert(fares.length <= 108);
        if (seed < 12) {
          assert.deepEqual(fares, manifest(line, seed, seed % 2));
          const parts = [...cast(fares).values()];
          assert.equal(new Set(parts.map((p) => p.name)).size, fares.length);
          assert.equal(new Set(parts.map((p) => p.handover.reaction)).size, fares.length);
        }
        assert(fares.every((t) => t.from >= 0 && t.to > t.from && t.to <= k));
        assert(fares.filter((t) => t.guest).length <= 1);
        const calls = run(line, path, fares, seed % 4);
        assert.equal(calls.length, k + 1);
        for (let m = 0; m < k; m++) {
          const queue = fares.filter((f) => f.from === m).length;
          const seats = fares.filter((f) => f.from <= m && f.to > m).length;
          if(mode==='request'&&queue===0)assert(calls[m].clear||fares.some(t=>t.to===m))
          else assert(queue >= 1 && queue <= 8);
          assert(seats >= (mode==='request'?0:1) && seats <= 26);
          assert(calls[m + 1].due > calls[m].due);
          peak = Math.max(peak, seats);
        }
        const checkpoint = {
          version: 1,
          pattern: mode,
          planned: true,
          seed,
          line: i,
          sky: seed % 4,
          index: 2,
          rest: !!(seed % 2),
          time: 97,
          psi: 107,
          red: 0,
          rough: 0,
          speeding: 0,
          crashes: 0,
          tows: 0,
          asked: false,
          helped: false,
          read: 0,
          answer: -1,
          calls: [0, 1, 2].map((j) => ({ exact: true, miss: false, early: 0, seconds: j * 39, gap: 0.22, dwell: 12 })),
          seats: fares.filter((t) => t.from <= 2 && t.to > 2).map((_, i) => i),
        };
        assert(valid(checkpoint));
        assert(!valid({ ...checkpoint, pattern: 'unknown' }));
        if (mode === 'rush') assert(!valid({ ...checkpoint, planned: false }));
        volume += fares.length;
      }
      tests.push([mode, peak, volume / 200, k]);
    }
    assert(tests[1][1] >= 18);
    assert(tests[1][2] > 1.5 * tests[0][2]);
    assert.equal(fromRecord({ code: base.code }), base);
    console.log(base.code, tests);
  }
  assert(!fromRecord({ code: 'xyz', pattern: 'local' }));
  assert(!fromRecord({ code: '13M', pattern: '!' }));
} finally {
  await server.close();
}
