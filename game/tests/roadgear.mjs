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
  const { Springs, jointAngle } = await load('manhattan/runningGear');
  const { motor } = await load('manhattan/flow');
  const car = motor(4, 'taxi', 0, 10);
  Object.assign(car, { v: 8, x: 3, z: 2, yaw: 0.282 });
  const ride = new Springs(car);
  const flat = () => 0;
  const travel = (n, fn = flat, a = 0) => {
    for (let i = 0; i < n; i++) {
      car.v = Math.max(0, car.v + a / 60);
      car.z -= car.v / 60;
      ride.step(car, 1 / 60, fn);
      assert.ok(
        Math.abs(ride.pitch) * 1.35 + Math.abs(ride.heel) * 0.81 + Math.abs(ride.rise) <= 0.041,
        'metal passes through rubber',
      );
    }
  };
  travel(12);
  assert.equal(ride.pitch, 0);
  travel(30, flat, -4);
  const dive = ride.pitch;
  assert.ok(dive < -0.009);
  travel(130);
  assert.ok(Math.abs(ride.pitch) < 0.00006);
  car.spin = 0.281;
  travel(30);
  assert.ok(ride.heel < -0.008);
  const turn = ride.heel;
  car.spin = 0;
  travel(130);
  assert.ok(Math.abs(ride.heel) < 0.00005);
  const z = car.z;
  travel(20, (_, p) => (p < z - 1 ? 0.02 : 0));
  assert.ok(ride.rise > 0.003 && ride.pitch > 0);
  travel(130);
  assert.ok(Math.abs(ride.rise) < 0.00005);
  travel(60, flat, -26);
  const inside = jointAngle(0.375, -0.815),
    outside = jointAngle(0.375, 0.815);
  assert.ok(inside > 0.375 && outside < 0.375 && outside > 0.25);
  assert.equal(inside, -jointAngle(-0.375, 0.815));
  assert.equal(jointAngle(0, 0.815), 0);
  assert.equal(jointAngle(0, -0.815), 0);
  console.log('Taxi pitch under brakes, roll in a bend, inner and outer steer', dive, turn, inside, outside);
} finally {
  await server.close();
}
