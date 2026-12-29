// Check the underside of the real casting as well as the nominal rim.
// The bakelite ridges and the protruding ferrules are invisible to a
// torus-only fit. Send a short ray down the wheel axis from each pad.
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
  const { helm } = await server.ssrLoadModule('/src/bus/instruments.ts');
  const { handwheel } = await server.ssrLoadModule('/src/bus/handwheel.ts');
  const { RimShade } = await server.ssrLoadModule('/src/bus/rimShade.ts');
  const driver = new Pilot(true);
  const wheel = new T.Group(),
    shade = new RimShade(helm);
  handwheel(wheel, helm.radius, shade);
  const rim = wheel.children[0].geometry;
  const p = rim.attributes.position,
    indices = rim.index.array;
  const grid = new Map();
  const cell = (x) => Math.floor(x * 400);
  const at = (i) => new T.Vector3().fromBufferAttribute(p, i);
  for (let k = 0; k < indices.length; k += 3) {
    const a = at(indices[k]),
      b = at(indices[k + 1]),
      c = at(indices[k + 2]);
    const u = b.clone().sub(a),
      v = c.clone().sub(a);
    const axis = new T.Vector3().crossVectors(u, v).normalize();
    if (Math.abs(axis.z) < 0.0001) continue;
    const det = 1 / (u.x * v.y - u.y * v.x);
    const tri = { a, u, v, d: axis.z, det };
    const hiX = cell(Math.max(a.x, b.x, c.x)),
      hiY = cell(Math.max(a.y, b.y, c.y));
    for (let x = cell(Math.min(a.x, b.x, c.x)); x <= hiX; x++)
      for (let y = cell(Math.min(a.y, b.y, c.y)); y <= hiY; y++) {
        const id = x + y * 512;
        let list = grid.get(id);
        if (!list) grid.set(id, (list = []));
        list.push(tri);
      }
  }
  const coord = new T.Vector3(),
    matrix = new T.Matrix4(),
    local = new T.Matrix4();
  const tilted = new T.Matrix4().makeRotationX(helm.axis).setPosition(0, helm.height, helm.z).invert();
  let depth = 0,
    worst,
    count = 0,
    keyed = 0,
    shading = 0;
  const err = new T.Vector3();
  // Sweep from full left lock to full right. Include a steering transfer,
  // where the open glove must lift off both the spokes and their rivets.
  for (let frame = 0; frame < 360; frame++) {
    const angle = 10.47 * Math.sin((frame * Math.PI) / 120);
    const dt = 1 / 90;
    driver.update(frame * dt, dt, angle, 0, 0, 0, undefined, 1, false, undefined, shade);
    local.makeRotationZ(-angle).multiply(tilted);
    for (const [side, arm] of driver.arms.entries()) {
      arm.tip.updateMatrix();
      matrix.multiplyMatrices(local, arm.tip.matrix);
      const contact = side ? shade.right : shade.left;
      shading = Math.max(shading, err.setFromMatrixPosition(matrix).distanceTo(contact));
      if (!driver.hands.grips[side].free) keyed++;
      const q = arm.tip.children[0].geometry.attributes.position;
      for (let j = 0; j < q.count; j++) {
        const { x, y, z } = coord.fromBufferAttribute(q, j).applyMatrix4(matrix);
        if (z > 0.021 || z < -0.025) continue;
        const facets = grid.get(cell(x) + 512 * cell(y));
        if (!facets) continue;
        count++;
        let inFront = 0,
          behind = 0,
          near = 1;
        for (const { a, u, v, d, det } of facets) {
          const s = ((x - a.x) * v.y - (y - a.y) * v.x) * det;
          if (s < 0 || s > 1) continue;
          const t = (u.x * (y - a.y) - u.y * (x - a.x)) * det;
          if (t < 0 || t + s > 1) continue;
          const gap = a.z + s * u.z + t * v.z - z;
          near = Math.min(near, Math.abs(gap * d));
          if (gap > 0) inFront += Math.sign(d);
          else behind -= Math.sign(d);
        }
        if (inFront > 0 && behind > 0 && near > depth) {
          depth = near;
          const piece = arm.glove.pieces.find(([, lo, hi]) => j >= lo && j < hi);
          worst = { frame, side, j, part: piece?.[0], x, y, z };
        }
      }
    }
  }
  console.log({ count, keyed, depth, shading, worst });
  assert(count > 100000 && keyed > 200);
  assert(shading < 1e-6, 'Rim shading lost the thumb');
  assert(depth < 0.00075, 'Wheel hardware inside glove by more than 0.75 mm');
} finally {
  await server.close();
}
