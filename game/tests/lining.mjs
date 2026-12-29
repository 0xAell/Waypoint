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
  const { berth } = await load('manhattan/schedule');
  const { alignment, dock, services, elevation } = await load('manhattan/line');
  const { BusPhysics } = await load('bus/physics');
  const { Colliders } = await load('world/colliders');
  const { approachCard, brakeCue, departureAdvice } = await load('manhattan/lining');
  const early = { holdUntil: 12, queued: true, coach: { clear: false }, report: 'All aboard', reportTime: 13 };
  assert.match(departureAdvice(early, false), /E to cancel/);
  assert.match(departureAdvice(early, true), /Doors to cancel/);
  early.queued = false;
  early.coach.clear = true;
  assert.match(departureAdvice(early, true), /early/);
  early.holdUntil = 0;
  assert.equal(departureAdvice(early, true), 'All aboard');
  early.reportTime = 0;
  assert.match(departureAdvice(early, false), /E to close/);
  const r = alignment(services[2]),
    b = new BusPhysics(r, { ground: (_x, z) => elevation(z) }, new Colliders());
  for (const s of r.stops) {
    const read = (amount = 0, yaw = 0, offset = 0, blocked = false) => {
      b.place(r.wrap(s + amount), dock(r, s) + offset);
      b.yaw += yaw;
      return approachCard({ ...berth(r, b, s), blocked });
    };
    assert.equal(read().mark, 'At mark');
    assert.equal(read().front, '11 in');
    assert.equal(read().rear, '11 in');
    assert.equal(read().shade, 'exact');
    assert.equal(read().pointer, 50);
    assert(read(-5).pointer < read(-1).pointer && read(1).pointer < read(5).pointer);
    assert.equal(read(2, 0, 0, true).shade, 'blocked');
    assert.equal(read(1.72).shade, 'in');
    assert.equal(read(7).shade, 'outside');
    assert.match(read(4).mark, /past/);
    assert.match(read(-6).mark, /to go/);
    assert.equal(read(-19), undefined);
    assert.equal(read(14), undefined);
    assert.notEqual(read(-3, 0.07).front, read(-3, 0.07).rear);
    assert.equal(read(1, 0, -0.91).shade, 'wide');
    assert.equal(read(1, 0, 0.42).shade, 'wide');
  }
  const stop = (wet = 0, pitch = 0, passengers = 0, fade = 1) =>
    brakeCue({ v: 10, wetness: wet, pitch, mass: 10900 + 76 * passengers }, fade);
  assert(stop() > 29 && stop() < 43);
  assert(stop(1) > stop(0) && stop(0.8, -0.025) > stop(0.8, 0));
  assert(stop(0, 0, 20) > stop(0) && stop(0, 0, 20, 0.66) > stop(0, 0, 20));
  console.log('Curb window verified on', r.stops.length, 'physical stops. Braking heads-up distances in metres', [
    stop(),
    stop(0.8),
    stop(0.86, -0.03, 18),
  ]);
} finally {
  await server.close();
}
