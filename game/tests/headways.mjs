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
  const { services, alignment } = await load('manhattan/line');
  const { run, manifest } = await load('manhattan/schedule');
  const { reason } = await load('manhattan/meter');
  for (const line of services) {
    const path = alignment(line);
    const stops = path.stops.length;
    const base = run(line, path);
    const riders = manifest(line, 37074, 0);
    const clean = run(line, path, [], 0);
    const rush = run(line, path, riders, 0);
    const rain = run(line, path, riders, 1);
    const night = run(line, path, riders, 2);
    const winter = run(line, path, riders, 3);
    const reversal = run(line, path, [...riders].reverse(), 3);
    const seasonal = run(line, path, riders, 0, false);
    assert(rush.at(-1).due > seasonal.at(-1).due);
    assert.equal(rush[0].extra, 0);
    const quiet = manifest(line, 7, 0);
    assert.deepEqual(run(line, path, quiet, 1), run(line, path, quiet, 1, false));
    if (line.code === '13L') {
      assert.equal(seasonal.at(-1).due, 1326);
      assert.equal(rush.at(-1).due, 1382);
    }
    assert.deepEqual(base, clean);
    assert.deepEqual(night, rush);
    assert.deepEqual(winter, reversal);
    assert.equal(winter[0].due, 0);
    assert.equal(winter.length, stops + 1);
    assert.ok(
      winter.at(-1).due > rain.at(-1).due && rain.at(-1).due > rush.at(-1).due && rush.at(-1).due > base.at(-1).due,
      'Peak queues, rain and snow need their own allowances',
    );
    for (let i = 1; i <= stops; i++) {
      const leg = (p) => p[i].due - p[i - 1].due;
      assert.equal(winter[i].s, base[i].s);
      assert(leg(rush) >= leg(seasonal) && leg(rush) - leg(seasonal) <= 3);
      assert.equal(leg(winter) - leg(rush), 3);
      assert.equal(leg(rain) - leg(rush), 1);
      assert.equal(winter[i].stop, base[i].stop);
      assert.ok(leg(base) <= leg(rush) && leg(rush) <= leg(rain) && leg(rain) <= leg(winter));
      assert.ok(leg(winter) - leg(base) <= 10);
    }
    for (const q of [base, rush, rain, winter]) assert(q.every((t) => Number.isInteger(t.due)));
    console.log(
      line.code,
      'base, rush, wet and snowfall seconds',
      [base, rush, rain, winter].map((q) => q.at(-1).due),
    );
  }
  // A late arrival cannot be remedied by holding the bus longer.
  const card = { exact: 3, calls: 3, onTime: 2 };
  assert.match(reason({ ...card, detail: [{ early: -81, dwell: 12 }] }), /late/i);
  assert.match(reason({ ...card, detail: [{ early: 49, dwell: 5 }] }), /early/i);
  assert.match(
    reason({
      ...card,
      detail: [
        { early: -181, dwell: 12 },
        { early: 105, dwell: 4 },
      ],
    }),
    /early.*late|late.*early/i,
  );
} finally {
  await server.close();
}
