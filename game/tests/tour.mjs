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
  const { Passage, ticket, validPassage } = await load('voyage/events');
  const { services } = await load('manhattan/line');
  const { choices, patterned } = await load('manhattan/patterns');
  const places = ['past', 'alpine', 'ember', 'tide', 'future'];
  const rule = ticket('tour', 11, 12);
  assert.equal(rule.kind, places[0], 'a through ticket must leave town via 1936');
  const frame = {
    index: 1,
    time: 80,
    progress: 45,
    approach: true,
    aboard: true,
    exit: false,
    remaining: 132,
    stages: 11,
  };
  function step(p, f, seconds) {
    for (let n = 0; n < Math.round(60 * seconds); n++) p.tick(1 / 60, f);
  }
  let legs = 0;
  for (const line of services)
    for (const pattern of choices) {
      const stops = patterned(line, pattern).calls.length;
      const p = new Passage('tour', 762, stops);
      let seen = [],
        last;
      for (let index = 1; index < stops; index++) {
        const f = { ...frame, stages: stops, index };
        step(p, f, 19);
        assert(places.includes(p.kind), [line.code, pattern, index, p.kind, p.age]);
        if (last !== p.kind) seen.push(p.kind);
        last = p.kind;
        assert.equal(p.blend, 1);
        if (p.kind === 'tide') assert.equal(p.adrift, 1);
        step(p, { ...f, remaining: 7 }, 4);
        assert.equal(p.lift, 0);
        step(p, { ...f, approach: false }, 21);
        legs++;
        const q = p.snapshot();
        assert(validPassage(q));
        const r = new Passage('tour', 762, stops);
        r.restore(q);
        assert.deepEqual(r.snapshot(), q);
        assert.equal(r.kind, p.kind);
        assert.equal(r.blend, p.blend);
      }
      assert.deepEqual(seen, places);
      step(p, { ...frame, stages: stops, index: stops }, 8);
      assert.equal(p.active, false);
      assert.equal(p.spent, true);
      assert.equal(p.marks, 31);
      assert(validPassage(p.snapshot()));
    }
  const p = new Passage('tour', 1, 11);
  step(p, frame, 188);
  assert.equal(p.kind, 'past', 'The scenery follows the line, even behind a long signal');
  assert(validPassage(p.snapshot()));
  assert(!validPassage({ ...p.snapshot(), choice: 'local' }));
  for (const data of [{ stamp: 32 }, { stamp: -1 }, { stamp: 0.5 }, { part: 22 }, { part: undefined }, { part: -1 }]) {
    assert(!validPassage({ ...p.snapshot(), ...data }));
  }
  step(p, { ...frame, exit: true }, 7);
  assert.equal(p.kind, null);
  step(p, { ...frame, aboard: false }, 20);
  assert.equal(p.kind, null);
  step(p, frame, 10);
  assert.equal(p.kind, null, 'no repeat on the same stretch after the bus stops to let you off');
  step(p, { ...frame, index: 3 }, 10);
  assert.equal(p.kind, 'alpine');
  console.log(legs, 'travel legs · twelve services · same landscapes through save, load and long red lights');
} finally {
  await server.close();
}
