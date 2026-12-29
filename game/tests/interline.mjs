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
  const { validNext, restart, second, eligible } = await load('manhattan/interline');
  const { services } = await load('manhattan/line');
  const { Driveline } = await load('manhattan/driveline');
  const start = 15 * 3600 + 1740;
  for (const [i, n] of [
    [0, 2],
    [1, 1],
    [2, 0],
  ]) {
    const s = services[i];
    const q = {
      code: s.code,
      pattern: 'local',
      sky: 0,
      seed: 7,
      manual: true,
      crashes: 0,
      tows: 0,
      start,
      ticket: 'chance',
      detail: Array(s.calls.length + 1).fill({ miss: false }),
      calls: s.calls.length + 1,
      metres: 3112,
      aboard: 35,
      points: 89,
      time: 601,
      plant: {
        measured: true,
        litres: 3.11,
        brake: 110,
        oil: 87,
        retarded: 330,
        rear: 114,
        assisted: 1,
        saloon: 20,
        retarder: 1,
      },
    };
    assert(eligible(q));
    const job = second(q, 105);
    assert.equal(job.line, n);
    assert.deepEqual(s.calls[0].point, services[job.line].calls[0].point);
    assert(job.turn.departure > start + q.time + 119 && job.turn.departure <= start + q.time + 180);
    assert.equal(job.turn.departure % 60, 0);
    assert.deepEqual(second(q, 105), job);
    assert.equal(eligible({ ...q, turn: job.turn }), false);
    assert.equal(eligible({ ...q, crashes: 1 }), false);
    assert.equal(eligible({ ...q, calls: 1 }), false);
    assert.equal(eligible({ ...q, tows: 1 }), false);
    assert.equal(eligible({ ...q, slot: 0 }), false);
    assert.equal(eligible({ ...q, detail: [...q.detail.slice(0, -1), { miss: true }] }), false);
    assert(validNext(job.turn, n, 0));
    for (const invalid of [
      { departure: -1 },
      { departure: job.turn.departure + 14401 },
      { pressure: NaN },
      { plant: { ...job.turn.plant, brake: -Infinity } },
      { aboard: 1.23 },
      { from: -1 },
      { points: 101 },
      { from: 3 },
    ])
      assert(!validNext({ ...job.turn, ...invalid }, n, 0));
    assert(!validNext(job.turn, n, 2));
    assert(!validNext(job.turn, (n + 1) % 3, 0));
    const gear = new Driveline();
    gear.airC = 15;
    const sample = restart(job.turn, gear.airC);
    assert(sample.brake < 110 && sample.brake > 70 && sample.oil > 60 && sample.oil < 87);
    assert.equal(sample.saloon < 20, true);
    assert.equal(sample.litres, 0);
    assert.equal(sample.assisted, 0);
    assert.equal(sample.retarder, 1);
    assert.equal(gear.litres, 0);
    assert.equal(q.plant.litres, 3.11);
  }
  console.log(
    'Every second departure shares a physical stop. Time, cooling, safe log bounds and defect return checked.',
  );
} finally {
  await server.close();
}
