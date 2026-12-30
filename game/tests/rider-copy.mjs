import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  appType: 'custom',
  logLevel: 'error',
  server: { middlewareMode: true, watch: null, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { SPECIALS } = await server.ssrLoadModule('/src/passengers/rules.ts');
  const { bindings } = await server.ssrLoadModule('/src/core/bindings.ts');
  const { ruleCopy } = await server.ssrLoadModule('/src/ui/riderbook.ts');
  function check(key) {
    for (const rider of SPECIALS) {
      const plain = ruleCopy(rider, 'text');
      const rich = ruleCopy(rider);
      if (rider.id === 'mothman' || rider.id === 'count') {
        assert.ok(plain.endsWith(`Use the lamp button or ${key}.`), rider.id + ' tooltip');
        assert.ok(rich.includes(`<span data-hint="L" data-deck="road">${key}</span>`), rider.id + ' live key hint');
      } else {
        assert.equal(plain, rider.ruleText);
        assert.equal(rich, rider.ruleText);
      }
    }
  }
  check('L');
  bindings.assign('L', 'KeyJ');
  check('J');
  bindings.usingPad(true);
  check('LB');
  bindings.assignButton(4, 5);
  check('RB');
  const ruleText = 'Keep 0 < speed < 45 and mood > 80%.';
  assert.equal(ruleCopy({ ruleText }, 'text'), ruleText);
} finally {
  await server.close();
}
