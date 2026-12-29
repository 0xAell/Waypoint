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
  const { Meter, validMeasure } = await load('manhattan/meter');
  const { who, trip, readTape, bestSolo, driverName } = await load('manhattan/recorder');
  const meter = new Meter();
  function stretch(v, t, ghost = false, aided = false, brake = 0, power = 0) {
    for (let i = 0; i < t * 60; i++) meter.sample(1 / 60, v, 0, 0, false, aided || ghost, ghost, ghost, power, brake);
  }
  const origin = meter.arrive();
  stretch(10, 10, false, false, 0, 0.768);
  stretch(6, 5, false, true, 0.5);
  stretch(5, 3, true);
  stretch(0, 5, true);
  stretch(-2, 2);
  let m = meter.arrive();
  assert.equal(who(m.road), 'shared');
  assert.deepEqual(m.road.metres, [104, 30, 15]);
  assert.equal(m.road.seconds, 25);
  assert(validMeasure(m));
  const tape = readTape(m.road);
  assert.equal(tape.length, 50);
  assert.deepEqual(tape[4], { speed: 22.5, gas: 77, brake: 0, driver: 1 });
  assert.deepEqual(tape[22], { speed: 13.5, gas: 0, brake: 50, driver: 2 });
  assert.equal(tape.at(-1).driver, 1);
  assert.equal(tape.at(-1).speed, 4.5);
  for (const road of [
    null,
    {},
    { ...m.road, metres: [1, 3, -0.1] },
    { ...m.road, metres: [1, 3] },
    { ...m.road, step: 0 },
    { ...m.road, step: NaN },
    { ...m.road, seconds: '25' },
    { ...m.road, tape: '+/\\<script>' },
    { ...m.road, tape: 'A'.repeat(20000) },
  ])
    assert(!validMeasure({ ...m, road }));
  stretch(4, 900);
  const v = meter.arrive();
  assert.equal(who(v.road), 'solo');
  assert(v.road.tape.length <= 960);
  assert.equal(v.road.step, 4);
  assert.equal(v.road.seconds, 900);
  assert.equal(v.road.metres[0], 3600);
  assert(validMeasure(v));
  assert(readTape(v.road).every((s) => s.speed === 9 && s.driver === 1));
  stretch(4, 20, true);
  const auto = meter.arrive();
  stretch(4, 20, false, true);
  const coach = meter.arrive();
  const q = (points, ...legs) => ({
    calls: legs.length + 1,
    code: '13M',
    points,
    detail: [origin, ...legs].map((meter) => ({ meter })),
  });
  const first = q(83, v, v),
    shared = q(100, v, auto),
    assisted = q(96, coach, v),
    march = q(99, auto),
    prior = q(93, {});
  assert.equal(trip(first).driver, 'solo');
  assert.equal(trip(assisted).driver, 'aided');
  assert.equal(trip(march).driver, 'march');
  assert.equal(trip(shared).driver, 'shared');
  assert.equal(trip(prior).driver, 'legacy');
  assert.equal(trip(q(81, {}, auto)).driver, 'legacy');
  assert.equal(trip({}).driver, 'legacy');
  assert.equal(bestSolo([shared, assisted, march, prior]), undefined);
  assert.equal(bestSolo([assisted, shared, first, march, prior]), 83);
  assert.equal(driverName('march'), 'Mr. March');
  console.log(
    'Measured by actual distance, five histories kept separate, old records supported. Long leg fits',
    v.road.tape.length,
    'bytes',
  );
} finally {
  await server.close();
}
