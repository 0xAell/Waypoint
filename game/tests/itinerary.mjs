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
  const { Passage, ticket, validPassage } = await server.ssrLoadModule('/src/voyage/events.ts');
  const seasons = new Map();
  for (let s = 1; s <= 5000; s++) {
    const rule = ticket('chance', s, 11);
    assert.deepEqual(rule, ticket('chance', s, 11));
    assert.equal(ticket('local', s, 11).kind, null);
    if (rule.kind) {
      assert.ok(rule.call >= 3 && rule.call <= 8, 'surprise too early or too late');
      assert.ok(rule.delay >= 100);
    }
    seasons.set(rule.kind, (seasons.get(rule.kind) ?? 0) + 1);
  }
  assert.ok(seasons.get(null) > 2800 && seasons.get(null) < 4000);
  assert.equal(seasons.size, 8);
  const moving = {
    index: 1,
    time: 91,
    progress: 5,
    approach: true,
    aboard: true,
    exit: false,
    remaining: 162,
    stages: 11,
  };
  function play(p, s, frame = moving) {
    for (let i = 0; i < Math.round(60 * s); i++) p.tick(1 / 60, frame);
  }
  for (const name of ['past', 'future', 'alpine', 'ember', 'tide', 'whales', 'break']) {
    const p = new Passage(name, 578, 11);
    play(p, 60, { ...moving, aboard: false });
    play(p, 60, { ...moving, approach: false });
    play(p, 60, { ...moving, progress: 0 });
    assert.equal(p.active, false);
    play(p, 18);
    assert.equal(p.active, true);
    assert.equal(p.kind, name);
    assert.equal(p.blend, 1);
    const saved = p.snapshot();
    assert.ok(validPassage(saved));
    assert.equal(validPassage({ ...saved, age: 1e48 }), false);
    assert.equal(validPassage({ ...saved, choice: 'toString' }), false);
    const q = new Passage(name, 578, 11);
    q.restore(saved);
    assert.deepEqual(q.snapshot(), saved);
    if (p.place) {
      play(q, 0.25, { ...moving, exit: true });
      assert.ok(q.blend > 0.5, 'weather must recede on cue instead of jumping straight to the street');
      play(q, 10, { ...moving, exit: true });
      assert.ok(q.canLeave && q.spent);
    }
    play(p, 220);
    assert.ok(p.spent && p.canLeave && !p.active && !p.blend && !p.water && !p.adrift);
    play(p, 1000, { ...moving, index: 6 });
    assert.ok(!p.active, 'a diversion cannot repeat after returning');
  }
  const random = new Passage(
    'chance',
    Array.from({ length: 200 }, (_, i) => i + 1).find((s) => ticket('chance', s, 11).kind),
    11,
  );
  const f = { ...moving, index: random.plan.call, time: random.plan.delay - 1 };
  play(random, 3, f);
  assert.ok(!random.active);
  play(random, 3, { ...f, time: f.time + 1 });
  assert.ok(random.active);
  console.log(
    'One-off passage clock, quiet option, exits, save integrity and 5,000 seeds passed',
    Object.fromEntries(seasons),
  );
} finally {
  await server.close();
}
