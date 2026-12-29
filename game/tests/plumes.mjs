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
  const T = await import('three');
  const { StreetAir, vents } = await load('manhattan/streetAir');
  const { ironwork } = await load('manhattan/iron');
  const cloud = new StreetAir(new T.Texture());
  assert.ok(vents.length >= 12 && vents.length < 40 && vents.every((v) => v.kind === 'iron' && ironwork.includes(v)));
  const eye = vents[0],
    car = { id: 108, x: eye.x + 4, z: eye.z + 12, yaw: 0, speed: 9, v: 8, kind: 'car', badge: 9 };
  const coach = { x: eye.x - 8, z: eye.z + 13, yaw: 0 };
  const ai = { position: car, car };
  const draw = (sky, t = 25, reduced = false, list = [ai]) =>
    cloud.draw(eye, coach, list, { skyIndex: sky, precip: 0.76 }, t, 0.53, false, reduced);
  const mesh = cloud.plumes;
  draw(0);
  assert.equal(mesh.visible, false);
  draw(1);
  const steam = cloud.warm,
    spray = cloud.spray;
  assert.ok(steam && spray >= 12);
  const poses = mesh.instanceMatrix.array.slice(0, mesh.count * 16),
    n = mesh.count;
  assert.ok(poses.every(Number.isFinite));
  draw(1);
  assert.equal(mesh.count, n);
  assert.deepEqual(mesh.instanceMatrix.array.slice(0, n * 16), poses);
  draw(1, 25.31);
  assert.ok(mesh.instanceMatrix.array.slice(0, n * 16).some((x, i) => Math.abs(poses[i] - x) > 0.01));
  draw(3, 6, true);
  assert.equal(mesh.visible, false);
  car.v = 0.23;
  draw(3);
  assert.equal(cloud.spray, 0);
  assert.ok(cloud.warm > 0);
  Object.assign(coach, { x: eye.x, z: eye.z });
  draw(3);
  assert.ok(cloud.warm < steam);
  car.v = 12;
  draw(1, 71, false, Array(42).fill(ai));
  assert.ok(mesh.count <= mesh.instanceMatrix.count && cloud.spray > 100);
  const cap = mesh.count;
  draw(2);
  assert.equal(cloud.spray, 0);
  console.log({ vents: vents.length, steam, spray, cap });
} finally {
  await server.close();
}
