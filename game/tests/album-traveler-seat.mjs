import assert from 'node:assert/strict';
import { Group, Matrix4, Vector3 } from 'three';
import { createServer } from 'vite';
import { depthMap } from './album-traveler-depth.mjs';

// A depth map of the road chair viewed from behind. The wood itself,
// card pocket, grab rail and fasteners all sit at different depths.
async function chair(server) {
  const { fittedSeats } = await server.ssrLoadModule('/src/bus/fittings.ts');
  const frame = new Group();
  fittedSeats(frame, [{ x: 0, y: 0, z: 0 }], true);
  const { add, sample, depth } = depthMap();
  for (const mesh of frame.children) project(mesh);

  function project(mesh) {
    const matrix = new Matrix4();
    mesh.getMatrixAt(0, matrix);
    const { index, attributes: { position } } = mesh.geometry;
    const vertex = i => {
      const p = new Vector3().fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(matrix);
      return sample(p);
    };
    const count = index ? index.count : position.count;
    add(count, vertex);
    mesh.geometry.dispose();
    mesh.dispose();
  }
  return depth;
}

// Retain the native cushion and chair shapes. Skip only the canvas
// textile pattern, for which there is no browser in this test.
const bare = {
  name: 'plain wool', enforce: 'pre', transform(code, id) {
    if (id.endsWith('/src/bus/cloth.ts'))
      return code.replace('jacquard(group, road)', 'new T.MeshLambertMaterial()');
  },
};
const server = await createServer({
  configFile: false, logLevel: 'error', appType: 'custom', optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, ws: false, hmr: false, watch: null }, plugins: [bare],
});
try {
  const depth = await chair(server);
  assert.ok(depth(0, .795) > .32 && depth(0, 1.14) > .28, 'card lip and grab iron both contribute');
  const { cast, traveler } = await server.ssrLoadModule('/src/album/travelers/cast.ts');
  const { SeatPose } = await server.ssrLoadModule('/src/bus/seatPose.ts');
  const { bench, deck } = await server.ssrLoadModule('/src/bus/saloon.ts');
  const probe = new Vector3();
  const issues = [];
  let poses = 0, clearance = 1;
  for (const [number, part] of cast) {
    if (process.argv[2] && !process.argv[2].split(',').map(Number).includes(number)) continue;
    const actor = traveler(part), { fig, acting } = actor;
    const mesh = fig.root.getObjectByProperty('isSkinnedMesh', true);
    const { skinIndex } = mesh.geometry.attributes;
    const names = mesh.skeleton.bones.map(bone => Object.keys(fig.extras).find(k => fig.extras[k] === bone)
      ?? ['wrist', 'elbow', 'upper'].find(k => fig.sleeves.some(a => a[k] === bone)));
    const vertices = [];
    for (let i = 0; i < skinIndex.count; i++) if (names[skinIndex.getX(i)]) vertices.push(i);
    let worst = { gap: 1 };
    // The short double-seat spacing on both sides and the staggered
    // single chair immediately ahead of 10L cover the tightest fits.
    for (const [side, row] of [[-1, 2], [1, 2], [-1, 9], [-1, 4]]) {
      const seat = { x: side * .503, y: deck, z: bench[row], taken: true };
      const window = { ...seat, x: side * .944, taken: false, visitor: true };
      const front = new Vector3(row === 9 ? -.378 : seat.x, seat.y, bench[row - 1]);
      const duty = { model: { seats: [seat, window, { x: front.x, y: front.y, z: front.z }] } };
      const rider = { seat, fig, state: 'seated' };
      fig.root.position.set(seat.x, seat.y, seat.z);
      fig.onboard = fig.focus = true;
      fig.seatPose = new SeatPose();
      fig.sit = fig.sitTarget = 1;
      fig.seatSide = side;
      for (const [start] of part.score) {
        const time = start + 1.64;
        for (let k = 0; k < 14; k++) {
          acting.prepare(duty, rider, time, .57, 1 / 15, false);
          fig.seatPose.follow(fig, seat, 1 / 15, 0);
          fig.update(1 / 15, time);
        }
        fig.root.updateMatrixWorld(true);
        poses++;
        for (const i of vertices) {
          const p = mesh.getVertexPosition(i, probe).applyMatrix4(mesh.matrixWorld).sub(front);
          if (p.z > .48 || p.y < .363 || p.y > 1.165 || Math.abs(p.x) > .216) continue;
          const gap = p.z - depth(p.x, p.y);
          if (gap < worst.gap) worst = { gap, row: row + 1, side, start, joint: names[skinIndex.getX(i)] };
        }
      }
    }
    if (worst.gap < .004) issues.push({ number, ...worst });
    clearance = Math.min(clearance, worst.gap);
    console.log(number, part.name, (worst.gap * 1000).toFixed(1), 'mm to the chair ahead at', worst.start);
    actor.light.dispose();
    fig.dispose();
  }
  console.log(poses, 'seated poses, minimum clearance', (clearance * 1000).toFixed(1), 'mm');
  assert.ok(poses > 0);
  assert.deepEqual(issues, []);
} finally {
  await server.close();
}
