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
  const { patterned, choices, fromRecord } = await load('manhattan/patterns');
  const { services, alignment } = await load('manhattan/line');
  const { manifest, run } = await load('manhattan/schedule');
  const { cast } = await load('company/casting');
  const { requestDistance } = await load('manhattan/onRequest');
  assert.ok(choices.includes('request'));
  assert.ok(requestDistance(10, false) > 30 && requestDistance(10, true) > requestDistance(10, false));
  assert.ok(requestDistance(2, true) < 7 && requestDistance(0, false) < 2);
  for (const line of services) {
    const local = alignment(line),
      q = patterned(line, 'request'),
      r = alignment(q);
    assert.equal(r.length, local.length);
    assert.equal(fromRecord({ code: q.code, pattern: 'request' }), q);
    assert.equal(q.calls.length, line.calls.length);
    const unique = new Set();
    let skipped = 0,
      pick = 0,
      letOff = 0;
    for (let seed = 1; seed <= 500; seed++) {
      let fares = manifest(q, seed, seed % 2);
      assert.deepEqual(fares, manifest(q, seed, seed % 2));
      const times = run(q, r, fares, seed % 4),
        pass = [];
      const reference = run(line, local, fares, seed % 4);
      for (const [i, call] of times.entries()) {
        assert.equal(call.due, reference[i].due - 10 * pass.length);
        const boarding = fares.some((t) => t.from === i),
          leaving = fares.some((t) => t.to === i);
        if (call.clear) {
          assert.ok(i >= 1 && i < times.length - 3 && !times[i - 1].clear);
          assert.equal(boarding || leaving, false);
          pass.push(i);
          skipped++;
        } else {
          assert.ok(boarding || leaving || i === q.calls.length);
          if (i && i < q.calls.length) {
            if (!boarding && leaving) letOff++;
            if (boarding && !leaving) pick++;
          }
        }
      }
      assert.ok(pass.length >= 2 && pass.length < q.calls.length / 2, JSON.stringify(pass));
      unique.add(pass.join(' '));
      if (seed < 40) assert.equal(cast(fares).size, fares.length);
    }
    assert.ok(unique.size > 5 && letOff > 120 && pick > 50);
    console.log(q.code, { drivers: 500, patterns: unique.size, skipped, pick, letOff });
  }
} finally {
  await server.close();
}
