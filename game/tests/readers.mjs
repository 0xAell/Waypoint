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
  const { FaultReader, needsHelp, validFare, cause } = await load('manhattan/reader');
  const ticket = { from: 1, to: 5, style: 4, paid: true };
  for (const paid of [true, false]) {
    const set = Array.from({ length: 3000 }, (_, i) => ({ ...ticket, style: i * 1274461, paid })).filter(needsHelp);
    assert(set.length >= 60 && set.length <= 245);
    assert(set.every((q) => !needsHelp({ ...q, guest: 'kappa' })));
    assert(cause(set[0]).length > 0);
    for (const by of ['driver', 'march', 'rider']) {
      const card = set[0],
        s = new FaultReader();
      let hits = 0;
      const done = () => hits++;
      assert(!s.offer(card, false, done));
      assert(s.offer(card, true, done));
      assert(!s.offer(card, true, done));
      assert.equal(s.active, card);
      for (let i = 0; i < 420; i++) {
        if (by === 'driver' && i === 51) {
          assert(s.help());
          assert(!s.help());
        }
        s.step(1 / 60, by === 'march');
      }
      assert.equal(hits, 1);
      assert(!s.active);
      assert(!s.help());
      const slip = s.record;
      assert(validFare(slip));
      assert.equal(slip.by, by);
      assert.equal(slip.paid, paid);
      assert(!validFare({ ...slip, by: 'no' }));
      assert(!validFare({ ...slip, tenths: -1 }));
      assert(!s.offer(card, true, done));
      s.clear();
      assert(s.offer(card, true, done));
      s.clear();
      s.step(30, false);
      assert.equal(hits, 1);
      console.log(paid ? 'Card' : 'Transfer', set.length, by, slip.tenths / 10);
    }
  }
} finally {
  await server.close();
}
