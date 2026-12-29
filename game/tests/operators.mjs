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
  const { services } = await load('manhattan/line'),
    { patterned } = await load('manhattan/patterns');
  const { callSign, PublicAddress } = await load('manhattan/publicAddress');
  const { voices } = await load('manhattan/voices');
  const calls = new Set();
  for (const base of services)
    for (const kind of ['local', 'rush', 'limited', 'request']) {
      const line = patterned(base, kind);
      assert.equal(callSign(line, 0), undefined);
      for (let i = 1; i <= line.calls.length; i++) {
        const key = callSign(line, i),
          expected = line.calls[i % line.calls.length];
        assert.ok(voices[key], line.code + ' call ' + i + ' missing');
        assert.equal(key, (i === line.calls.length ? 'last' : expected.uptown ? 'u' : 'd') + expected.cross);
        calls.add(key);
      }
    }
  assert.equal(calls.size, 24);
  assert.equal(Object.keys(voices).length, 42);
  const pa = new PublicAddress(),
    sound = { voices: true, announce: true, muted: true };
  const d = {
    index: 0,
    line: services[0],
    seed: 12,
    clock: 0,
    coach: { company: { line: null } },
    roadTime: 0,
    status: 'loading',
    voyage: { age: 0, kind: null, spent: false },
    relief: { position: 'wheel' },
    stages: services[0].calls.length,
    foot: { walk: { active: false, inside: false, distance: 0 } },
    guidance: { remaining: 88 },
    bus: { v: 0 },
    sky: 0,
  };
  const co = d.coach.company,
    log = [];
  let serial = 0;
  function advance(s) {
    for (let round = 0; round < Math.round(s * 60); round++) {
      d.roadTime += 1 / 60;
      pa.step(d, 1 / 60, sound);
      if (pa.line && pa.line.serial !== serial) {
        log.push(pa.line.key);
        serial = pa.line.serial;
      }
      assert.ok(!co.line || !pa.line, 'passenger overlapping PA');
      assert.ok(pa.jaw >= 0 && pa.jaw <= 1);
    }
  }
  d.relief.position = 'aisle';
  advance(0.75);
  assert.equal(pa.line?.key, 'hands');
  advance(3.4);
  d.status = 'approach';
  d.index = 1;
  co.line = { id: 1 };
  advance(4);
  assert.deepEqual(log, ['hands']);
  co.line = null;
  advance(10);
  assert.deepEqual(log, ['hands', 'd92']);
  advance(32);
  assert.equal(log.filter((x) => x === 'd92').length, 1);
  d.status = 'loading';
  d.relief.position = 'street';
  d.foot.walk.active = true;
  advance(2);
  assert.ok(['hold', 'walk'].includes(pa.line?.key));
  d.foot.walk.inside = true;
  advance(0.4);
  assert.ok(!pa.line);
  d.foot.walk.inside = false;
  d.relief.position = 'aisle';
  d.foot.walk.active = false;
  advance(10);
  d.relief.position = 'wheel';
  advance(1);
  sound.announce = false;
  d.index = 2;
  d.status = 'approach';
  advance(10);
  sound.announce = true;
  advance(5);
  assert.ok(!log.includes('d89'));
  for (let i = 0; i < 12; i++) {
    d.relief.position = 'aisle';
    advance(1.5);
    d.relief.position = 'wheel';
    advance(0.25);
  }
  assert.ok(log.filter((k) => ['hands', 'cover'].includes(k)).length <= 2, 'chatter on rapid swaps');
  pa.reset();
  d.relief.position = 'aisle';
  d.voyage.kind = 'whales';
  for (let i = 0; i < 55; i++) {
    d.voyage.age = i;
    advance(1);
  }
  assert.ok(log.includes('whales'));
  assert.ok(voices[log.at(-1)]);
  console.log('Calls served', calls.size, '· turn taking', log);
} finally {
  await server.close();
}
