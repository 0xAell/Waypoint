import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { createServer } from 'vite';
import { depthMap, skinProbe } from './album-traveler-depth.mjs';

// Measure inward pressure on the worn jacket in the four horizontal
// directions. Sampling both sides matters when the sleeve is tangent
// to the waist. The frontal projection alone overstates the depth.
function jacket(triangle, vertices, tip) {
  const profile = (side, sign) => {
    const { add, depth, sample } = depthMap(), points = [];
    for (const i of vertices) {
      const { x, y, z } = tip(i);
      points[i] = sample(side ? { x: z, y, z: x * sign } : { x, y, z: z * sign });
    }
    add(triangle.length, k => points[triangle[k]]);
    return depth;
  };
  const front = profile(false, -1), back = profile(false, 1);
  const left = profile(true, -1), right = profile(true, 1);
  return ({ x, y, z }) => {
    if (Math.abs(x) > .23 || Math.abs(z) > .23 || y > .68 || y < 0) return Infinity;
    return Math.max(-z - front(x, y), z - back(x, y), -x - left(z, y), x - right(z, y));
  };
}

const server = await createServer({
  configFile: false, logLevel: 'error', appType: 'custom', optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
});
const probe = new Vector3(), local = new Matrix4();
const roles = process.argv[2]?.split(',').map(Number);
const mm = x => Math.round(x * 1000);
const failures = [];
let poses = 0;
try {
  const { cast, traveler } = await server.ssrLoadModule('/src/album/travelers/cast.ts');
  const { SeatPose } = await server.ssrLoadModule('/src/bus/seatPose.ts');
  const { bench, deck } = await server.ssrLoadModule('/src/bus/saloon.ts');
  for (const [n, part] of cast) {
    if (roles && !roles.includes(n)) continue;
    const actor = traveler(part);
    const { fig, acting } = actor;
    const mesh = fig.root.getObjectByProperty('isSkinnedMesh', true);
    const { affected, tip } = skinProbe(mesh, probe);
    fig.root.updateMatrixWorld(true);
    const hands = fig.sleeves.map(arm => {
      const elbow = [], cuff = [];
      const joint = arm.elbow.getWorldPosition(new Vector3());
      for (const i of affected(arm.elbow)) {
        (tip(i).distanceTo(joint) < .114 ? elbow : cuff).push(i);
      }
      return [affected(arm.wrist), cuff, elbow];
    });
    const limits = [1, 1, 1];
    let widest = 0, bend = 0, clearance;
    for (const [side, row] of [[-1, 4], [-1, 9], [1, 2], [1, 9]]) {
      const seat = { x: .503 * side, y: deck, z: bench[row], taken: true };
      const window = { ...seat, x: .944 * side, taken: false, visitor: true };
      const front = { x: row === 9 ? -.378 : seat.x, y: deck, z: bench[row - 1] };
      const d = { model: { seats: [seat, window, front] } };
      const rider = { seat, fig, state: 'seated' };
      fig.root.position.set(seat.x, seat.y, seat.z);
      fig.seatSide = side;
      fig.onboard = fig.focus = true;
      fig.seatPose = new SeatPose();
      fig.sit = fig.sitTarget = 1;
      for (const [start] of part.score) {
        const time = start + .94;
        for (let k = 0; k < 12; k++) {
          acting.prepare(d, rider, time, .57, 1 / 12, false);
          fig.seatPose.follow(fig, seat, 1 / 12, 0);
          fig.update(1 / 12, time);
        }
        fig.root.updateMatrixWorld(true);
        local.copy(fig.torso.matrixWorld).invert();
        clearance ??= jacket(mesh.geometry.index.array, affected(fig.torso), i => tip(i).applyMatrix4(local));
        for (let arm = 0; arm < 2; arm++) {
          const forward = probe.set(0, -1, 0).applyQuaternion(fig.sleeves[arm].wrist.quaternion);
          bend = Math.max(bend, Math.acos(-forward.y) * 180 / Math.PI);
          for (let k = 0; k < 3; k++) for (const i of hands[arm][k]) {
            const p = tip(i);
            widest = Math.max(widest, side * p.x);
            limits[k] = Math.min(limits[k], clearance(p.applyMatrix4(local)));
          }
        }
        poses++;
      }
    }
    const [palm, cuff, elbow] = limits;
    console.log(n, part.name, limits.map(mm), mm(widest), Math.ceil(bend));
    // A heavy folded sleeve can press into the soft wool around the
    // elbow. Keep skin and fingertips clear even in the short rear bay.
    if (palm < -.006 || cuff < -.021 || elbow < -.036 || widest > .795 || bend > 74.1)
      failures.push({ n, palm: mm(palm), cuff: mm(cuff), elbow: mm(elbow), width: mm(widest), bend });
    actor.light.dispose();
    fig.dispose();
  }
  assert.ok(poses > 0);
  assert.deepEqual(failures, []);
  console.log(poses, 'paired window poses');
} finally {
  await server.close();
}
