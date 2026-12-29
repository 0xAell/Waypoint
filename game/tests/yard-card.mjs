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
  const { yardFault, readCheck, stations, validateSlip, receipt } = await load('manhattan/yardCard');
  const counts = new Map();
  for (let i = 0; i < 1500; i++) {
    const f = yardFault(i);
    counts.set(f, 1 + (counts.get(f) ?? 0));
    assert.equal(f, yardFault(i));
  }
  assert.equal(counts.size, 6);
  assert(counts.get('clear') > 400);
  const good = {
    blink: 2,
    psi: 111,
    front: 1,
    rear: 1,
    sealed: true,
    sweep: 1.478,
    rest: 0.13,
    drop: 4.2,
    held: true,
    rpm: 955,
  };
  for (const s of stations) {
    const note = readCheck(s.id, good);
    assert(note.ok, s.id + ' ' + note.line);
    assert(note.line.length <= 49);
  }
  for (const [id, delta] of [
    ['front', { blink: 0 }],
    ['tail', { blink: 1 }],
    ['tyre', { psi: 68 }],
    ['entry', { sealed: false }],
    ['centre', { rear: 0.38 }],
    ['blades', { sweep: 0.01 }],
    ['tanks', { drop: 12 }],
    ['park', { held: false }],
  ]) {
    const note = readCheck(id, { ...good, ...delta });
    assert(!note.ok, id);
  }
  for (const [f, n] of counts) {
    const slip = { fault: f, seconds: 42, queries: 1 };
    assert(validateSlip(slip), f);
    assert(receipt(slip).length);
  }
  for (const s of [
    {},
    { fault: 'clear', seconds: -1, queries: 0 },
    { fault: 'lamp', seconds: 60, queries: 0 },
    { fault: 'clear', seconds: 60, queries: Infinity },
  ]) {
    assert(!validateSlip(s));
  }
  console.log('Yard roster', Object.fromEntries(counts));
} finally {
  await server.close();
}
