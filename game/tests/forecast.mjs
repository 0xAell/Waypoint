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
  const { Forecast } = await load('manhattan/daylight');
  const A = new Forecast();
  const history = [];
  for (const [id, hour] of [15, 18, 22, 8].entries()) {
    const frames = [];
    A.start(id, hour * 3600 + 1800, 122);
    const track = [];
    for (let s = 0; s < 1800; s += 1 / 4) {
      A.advance(s);
      const v = A.solar;
      assert.ok(v.y > 0.028 && v.y < 0.98 && Math.abs(v.length() - 1) < 1e-6);
      assert.ok(A.cloud >= 0 && A.cloud <= 1 && A.precip >= 0 && A.precip <= 1);
      if (id === 0 || id === 1)
        assert.ok(v.x < 0 && v.z > 0, 'afternoon sun must fall across the avenue from the park');
      if (id === 3) assert.ok(v.x > 0 && v.y < 0.49, 'winter morning low in the east');
      if (frames.length) assert.ok(Math.abs(A.cloud - frames.at(-1)) < 0.004, 'cloud bank has a discontinuity');
      if (!(s % 60)) track.push([A.cloud, A.precip, ...v.toArray()]);
      frames.push(A.cloud);
      assert.equal(A.precip > 0, id === 3 || id === 1);
    }
    assert.ok(Math.max(...frames) - Math.min(...frames) > 0.18);
    assert.ok(Math.abs(track[0][2] - track.at(-1)[2]) > 0.009);
    for (let i = track.length - 1; i >= 0; i--) {
      A.advance(i * 60);
      assert.deepEqual(
        [A.cloud, A.precip, ...A.solar.toArray()],
        track[i],
        'rejoining a service must reproduce the sky',
      );
    }
    A.start(id, hour * 3600 + 1800, 125);
    assert.notEqual(A.cloud, track[0][0], 'different weather on another shift');
    history.push({
      id,
      bank: [Math.min(...frames), Math.max(...frames)].map((n) => n.toFixed(2)),
      dir: A.solar.toArray().map((n) => n.toFixed(2)),
    });
  }
  console.log('Four shifts, the same weather when revisited', history);
} finally {
  await server.close();
}
