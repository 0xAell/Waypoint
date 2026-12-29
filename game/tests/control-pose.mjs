// Pose tests in metres at the visible cockpit. The sign of a turn
// changes how much room is left between the wrist and the side wall.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
try {
  const T = await server.ssrLoadModule('three');
  const { Pilot } = await server.ssrLoadModule('/src/bus/driver.ts');
  const { ControlReach } = await server.ssrLoadModule('/src/bus/controlReach.ts');
  const { helm } = await server.ssrLoadModule('/src/bus/instruments.ts');
  const driver = new Pilot(true),
    reach = new ControlReach();
  const axis = new T.Matrix4().makeRotationX(helm.axis).setPosition(0, helm.height, helm.z).invert();
  const v = new T.Vector3(),
    at = new T.Vector3(),
    local = new T.Matrix4(),
    other = new T.Vector3(),
    prev = new T.Vector3(),
    shoulder = new T.Vector3();
  const dt = 1 / 90;
  // The shoe and the ten rubber ridges must agree throughout a press.
  // Compare the meshes in sole space, not just the two axle rotations.
  const { treadles } = await server.ssrLoadModule('/src/bus/treadles.ts');
  const floor = new T.Group(),
    move = treadles(floor);
  const plate = floor.getObjectByName('Pedal extensions');
  for (let tick = 0; tick <= 30; tick++) {
    const brake = tick / 30;
    move(brake, 1 - brake);
    driver.update(0, dt, 0, 0, brake, 1 - brake);
    driver.root.updateMatrixWorld(true);
    for (const [side, foot] of driver.feet.entries()) {
      const shoe = foot.getObjectByName('Pedal foot').children[0];
      plate.getMatrixAt(side, local);
      local.premultiply(new T.Matrix4().copy(shoe.matrixWorld).invert());
      const rib = plate.geometry.attributes.position;
      let top = -Infinity;
      for (let i = 0; i < rib.count; i++) {
        v.fromBufferAttribute(rib, i).applyMatrix4(local);
        if (Math.abs(v.z + 0.061) < 0.008 && Math.abs(v.x) > 0.07) top = Math.max(top, v.y);
      }
      const leather = shoe.geometry.attributes.position;
      let low = Infinity;
      const planted = [false, false];
      for (let j = 0; j < leather.count; j++) {
        const gap = leather.getY(j) - top,
          z = leather.getZ(j);
        low = Math.min(low, gap);
        if (Math.abs(gap) < 0.0002 && Math.abs(z + 0.061) < 0.005) planted[0] = true;
        if (Math.abs(gap) < 0.0002 && Math.abs(z - 0.027) < 0.005) planted[1] = true;
      }
      assert(low > -0.0002 && planted.every(Boolean), `Foot ${side} displaced from pedal by ${low}m`);
    }
  }
  const score = { gap: 0, wall: 1, rim: 1, speed: 0, free: 0, pad: 0, reach: 0, right: 0, bend: 0 };
  const worst = {};
  let count = 0,
    strokes = 0,
    presses = 0;
  for (const side of [-1, 1])
    for (let i = side < 0 ? 0 : -1; i < (side < 0 ? 13 : 3); i++)
      for (const initial of [-0.88, 0, 0.88])
        for (const [from, on] of i === 12
          ? [
              [0, -1],
              [0, 1],
              [-1, 1],
              [1, -1],
              [-1, 0],
              [1, 0],
            ]
          : [
              [0, 1],
              [1, 0],
            ]) {
          const turn = initial || 0.01;
          const a = driver.arms[+(side > 0)],
            b = driver.arms[+(side < 0)];
          driver.update(0, 0, turn, 0, 0, 0);
          for (const g of driver.hands.grips) g.reset(initial);
          driver.update(0, 0, turn, 0, 0, 0);
          prev.copy(a.tip.position);
          reach.ask(i === 12 ? 'indicator' : side < 0 ? 'switch' : 'selector', i, from, on, side);
          let hit = false;
          for (let f = 0; f < 100; f++) {
            reach.advance(dt, driver.changingGrip, false);
            driver.update(f * dt, dt, turn, 0, 0, 0, undefined, 1, false, reach);
            const check = (k, x, low = false, tag = '') => {
              if (low ? x < score[k] : x > score[k]) {
                score[k] = x;
                worst[k] = [side, i, initial, f, tag, on];
              }
            };
            const pad = v.copy(b.tip.position).applyMatrix4(axis);
            check('free', Math.hypot(Math.hypot(pad.x, pad.y) - helm.radius, pad.z));
            check('speed', prev.distanceTo(a.tip.position) / dt);
            prev.copy(a.tip.position);
            let seam = 1;
            shoulder.set(0.18 * side, 1.001, -0.133);
            for (const [name, node] of [
              ['glove', a.tip],
              ['forearm', a.lower],
              ['arm', a.upper],
            ]) {
              node.updateMatrix();
              const child = node.children[0];
              child.updateMatrix();
              local.multiplyMatrices(node.matrix, child.matrix);
              if (reach.touch === 1 && node === a.tip) {
                check('pad', at.copy(reach.pad).applyMatrix4(local).distanceTo(reach.goal));
                if (i === 12) {
                  const p = at.applyMatrix4(axis);
                  const theta = Math.PI / 2 - 1.37 + 0.14 * (from + (on - from) * reach.travel);
                  const radial = -p.x * Math.cos(theta) + p.y * Math.sin(theta);
                  const cross = p.x * Math.sin(theta) + p.y * Math.cos(theta);
                  assert(
                    Math.abs(radial - 0.271) < 0.001 && Math.abs(Math.hypot(cross, p.z + 0.104) - 0.017) < 0.001,
                    'Fingertip off turn lever',
                  );
                }
                const heading = new T.Vector3(0, 0, -1).applyQuaternion(a.tip.quaternion);
                const forearm = new T.Vector3(0, 1, 0).applyQuaternion(a.lower.quaternion);
                check('bend', (heading.angleTo(forearm) * 180) / Math.PI);
                hit = true;
                presses++;
              }
              const p = child.geometry.attributes.position;
              if (node === a.upper) {
                const n = child.geometry.attributes.normal;
                for (let j = 0; j < n.count; j += 7) {
                  v.fromBufferAttribute(n, j);
                  if (!Number.isFinite(v.lengthSq())) throw Error('Non-finite normal');
                }
              }
              for (let j = 0; j < p.count; j += node === a.tip ? 1 : 3) {
                v.fromBufferAttribute(p, j).applyMatrix4(local);
                count++;
                if (!Number.isFinite(v.x + v.y + v.z)) throw Error('Nonfinite vertex');
                check('wall', v.x + 0.468, true, name);
                check('right', v.x, false, name);
                if (node === a.upper) seam = Math.min(seam, shoulder.distanceToSquared(v));
                other.copy(v).applyMatrix4(axis);
                if (Math.abs(other.z) < 0.034) {
                  const gap = Math.sqrt(other.x * other.x + other.y * other.y) - helm.radius;
                  if (Math.abs(gap) < 0.04)
                    check('rim', Math.sqrt(gap * gap + other.z * other.z) - 0.018, true, name);
                }
              }
            }
            check('gap', Math.sqrt(seam));
            check('reach', shoulder.distanceTo(a.upper.position));
          }
          strokes++;
          assert(hit && !reach.active);
        }
  console.log({ count, strokes, presses });
  for (const k of Object.keys(score)) console.log(k, +score[k].toFixed(6), worst[k]);
  assert(score.bend < 48, 'Wrist is folded against the panel');
  assert(score.right < 0.55, 'Glove crosses the fare partition');
  assert(score.gap < 0.065, 'A sleeve detached from the driver');
  assert(score.wall > 0.005, 'A hand or sleeve crossed the driver window');
  assert(score.rim > -0.0005, 'Hand entered the wheel');
  assert(score.free < 0.0001 && score.pad < 0.0001, 'Missed contact');
  assert(score.speed < 4.8, 'Hand moved too fast');
} finally {
  await server.close();
}
