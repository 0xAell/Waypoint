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
  const { SideWatch, merge } = await load('manhattan/flank');
  const { motor } = await load('manhattan/flow');
  const state = new SideWatch(),
    dt = 1 / 60;
  const c = motor(0, 'taxi', 0, 11);
  const b = { x: 37, z: 50, yaw: 0, hx: 1.27, hz: 5.64, v: 3, side: 0, spin: 0 };
  const pose = (side, dist, v, yaw = 0) => {
    const sn = Math.sin(b.yaw),
      cs = Math.cos(b.yaw);
    Object.assign(c, { yaw: b.yaw + yaw, x: b.x + cs * side - sn * dist, z: b.z - sn * side - cs * dist, v });
    state.scan(dt, b, [c]);
  };
  for (const a of [0, 1.07, Math.PI, -1.38]) {
    b.yaw = a;
    for (const side of [-1, 1]) {
      state.clear();
      pose(side * 3.64, -17.5, 9);
      assert.equal(state.read(side), 'closing');
      assert.equal(state.read(-side), undefined);
      pose(side * 3.68, -2.34, 11);
      assert.equal(state.read(side), 'alongside');
      pose(side * 3.68, 11, 10);
      assert.equal(state.read(side), 'alongside', 'Flicker on boundary');
      for (let i = 0; i < 14; i++) state.scan(dt, b, [c]);
      assert.equal(state.read(side), undefined);
      for (const [offset, distance, v, angle] of [
        [0, -8, 8, 0],
        [7.2, 1, 11, 0],
        [3.3, -21, 1, 0],
        [3.4, 0, 11, 1.57],
        [3, 1, 8, 3.14],
        [4, -31, 11, 0],
        [3.01, -43, 18, 0],
      ]) {
        pose(offset * side, distance, v, angle);
        assert.equal(state.read(side), undefined, String([offset, distance, v, angle]));
      }
    }
  }
  const car = motor(3, 'car', 0, 10);
  car.v = 10;
  for (const sign of [-1, 1]) {
    const speed = (q, side = sign, d = -sign * 3.82) => merge(car, q, 0, d, side, 10);
    assert.equal(speed(24, -sign), 10);
    assert.equal(speed(13), 10, 'Do not brake when already alongside');
    assert.equal(speed(27, sign, -6.9 * sign), 10);
    assert.ok(speed(31) < 10 && speed(31) > 8);
    let worst = 0,
      dist = 31;
    car.v = 10;
    for (let i = 0; i < 300; i++) {
      const target = speed(dist);
      const v = Math.max(car.v - 4.3 * dt, Math.min(car.v + 1.81 * dt, target));
      worst = Math.max(worst, (car.v - v) / dt);
      car.v = v;
      dist -= dt * v;
    }
    assert.ok(dist >= 9.8 && dist <= 12.7 && worst < 4, JSON.stringify({ dist, worst }));
    assert.equal(speed(dist, 0), 10);
    car.v = 10;
  }
  console.log('Mirrored maneuvers, approach rate, lamp hold and signal courtesy passed');
} finally {
  await server.close();
}
