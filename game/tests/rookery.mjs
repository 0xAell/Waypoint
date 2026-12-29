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
  const { Rookery, position, airTime } = await load('manhattan/pigeons');
  const { FIFTH, half, MADISON, elevation } = await load('manhattan/line');
  const { Colliders } = await load('world/colliders');
  const col = new Colliders();
  const count = { pairs: 0, moves: 0, checks: 0 };
  for (let seed = 0; seed < 32; seed++) {
    const flock = new Rookery();
    flock.begin(seed, 0, col);
    assert.ok(flock.places.length >= 9 && flock.places.length <= 23);
    const second = new Rookery();
    second.begin(seed, 0, col);
    assert.deepEqual(flock.places, second.places);
    for (const pair of flock.places) {
      count.pairs++;
      assert.ok(pair.a.x !== pair.b.x);
      for (const site of [pair.a, pair.b]) {
        const dist = Math.abs(site.x - pair.road) - half(pair.road);
        assert.ok(dist > 0.5 && dist < 3);
      }
      for (let bird = 0; bird < pair.count; bird++) {
        let start;
        for (let j = 0; j <= 240; j++) {
          const p = position(pair, bird, j / 240);
          assert.ok(Number.isFinite(p.x + p.y + p.z + p.yaw + p.bank));
          const gap = p.y - elevation(p.z);
          if (Math.abs(p.x - pair.road) < half(pair.road)) assert.ok(gap > 3.84, 'low across lanes ' + gap);
          assert.ok(gap > 0.166 && gap < 9);
          if (j === 0 || j === 240) assert.ok(gap < 0.189);
          if (start) assert.ok(Math.hypot(p.x - start.x, p.y - start.y, p.z - start.z) < 0.44);
          start = p;
          count.checks++;
        }
      }
    }
    const p = flock.places[0],
      dir = p.road === FIFTH ? 1 : -1;
    const b = { x: p.road - dir * (half(p.road) - 1.95), z: p.a.z - dir * 13, v: 9, fx: 0, fz: dir };
    const idle = { x: b.x, z: p.a.z - dir * 25, v: 0, fx: 0, fz: dir };
    const walk = { x: p.a.x, z: p.a.z + 0.6, inside: false };
    const at = (who, t, red = false, eye = who) => flock.step(who, t, red, eye);
    assert.equal(p.start, -Infinity);
    at(idle, 10);
    assert.equal(p.start, -Infinity);
    at(b, 11, true);
    assert.equal(p.start, -Infinity);
    at(b, 12);
    assert.equal(p.start, 12);
    at(b, 13);
    assert.equal(p.start, 12);
    at(b, 13 + airTime + 1);
    assert.equal(p.start, -Infinity);
    assert.equal(p.atB, true);
    at(idle, 42, false, { ...walk, x: p.b.x, z: p.b.z, inside: true });
    assert.equal(p.start, -Infinity);
    at(idle, 44, false, { ...walk, x: p.b.x, z: p.b.z });
    assert.equal(p.start, 44);
    count.moves++;
    second.horn();
    second.step(idle, 74, false, idle);
    assert.equal(second.places[0].start, 74);
  }
  const closed = new Colliders();
  for (const x of [FIFTH, MADISON]) closed.add({ x, z: -1450, hx: 13, hz: 1730, yaw: 0 });
  const empty = new Rookery();
  empty.begin(7, 0, closed);
  assert.equal(empty.places.length, 0);
  empty.begin(7, 2, col);
  assert.equal(empty.places.length, 0);
  console.log('Pigeon hop and lift', count);
} finally {
  await server.close();
}
