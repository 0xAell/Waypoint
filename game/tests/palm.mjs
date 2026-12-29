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
  const T = await server.ssrLoadModule('three');
  const { GripZone } = await load('manhattan/palm');
  const rim = new T.Group(),
    cam = new T.PerspectiveCamera(72, 1.5, 0.05, 45);
  rim.rotation.set(-0.84, 0.05, 0.22);
  rim.position.set(-0.12, -0.51, -0.73);
  rim.updateMatrixWorld();
  cam.updateMatrixWorld();
  const points = (x, y) => new T.Vector3(x, y, 0).applyMatrix4(rim.matrixWorld).project(cam);
  const spec = { wheel: rim, cam };
  const hand = new GripZone();
  for (let i = 0; i < 10; i++) {
    const a = i * 0.628;
    assert.equal(hand.hit(spec, points(Math.cos(a) * 0.23, Math.sin(a) * 0.23)), 'steer');
  }
  assert.equal(hand.hit(spec, points(0, 0)), 'horn');
  assert.equal(hand.hit(spec, points(0.18, 0.29)), undefined);
  assert.equal(hand.hit(spec, points(0.3, -0.1)), undefined);
  // Grab the real projected rim and cross the seam twice. Camera motion
  // from the bus's suspension must not manufacture steering input.
  let last = points(-0.23, 0);
  const angle = hand.arc(spec, last);
  const n = Math.PI / 48;
  let theta = Math.PI,
    net = 0;
  for (let i = 0; i < 192; i++) {
    theta += n;
    const to = points(0.23 * Math.cos(theta), 0.23 * Math.sin(theta));
    net += angle(to.x, to.y);
  }
  assert(Math.abs(net - Math.PI * 4) < 1e-7, 'Lost turn at the -pi seam');
  const target = points(0, 0);
  assert.equal(angle(target.x, target.y), 0, 'Centre crossing must not add half a turn');
  const across = points(0.23, 0);
  assert.equal(angle(across.x, across.y), 0, 'Reacquire after crossing the hub');
  cam.rotation.y = Math.PI;
  cam.updateMatrixWorld();
  assert.equal(hand.hit(spec, points(0, 0)), undefined);
  assert.equal(hand.demand(0.25, 300, 300, 1256), 0.25);
  const frames = [320, 600, 1280, 1930].map((w) => {
    const small = hand.demand(0, w * 0.4, w * 0.46, w),
      large = hand.demand(0, w * 0.4, w * 0.58, w);
    assert(small < -0.052 && small > -0.16 && large < -0.31 && large > -0.83 && large < small * 3.75);
    assert.equal(hand.demand(0, w * 0.35, w * 0.8, w), -1);
    return [small, large];
  });
  console.log('Pulled rim by normalized travel', frames);
} finally {
  await server.close();
}
