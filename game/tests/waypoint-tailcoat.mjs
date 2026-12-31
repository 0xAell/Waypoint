// Look for uncovered spots along the lower hat band and air between
// the shirt front and the folded tie at a passenger's viewing distance.
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
});
try {
  const { Silas, conductor } = await vite.ssrLoadModule('/src/manhattan/silas.ts');
  const head = new Silas().root,
    coat = conductor();
  head.updateMatrixWorld(true);
  coat.updateMatrixWorld(true);
  const ray = new Raycaster();
  const v = new Vector3();
  function sample(group, center, direction) {
    ray.set(v.copy(center).addScaledVector(direction, 1), direction.negate());
    const hits = ray.intersectObject(group);
    assert(hits.length, 'Open fabric');
    const { face, object } = hits[0];
    const tint = object.geometry.attributes.color;
    const r = tint.getX(face.a),
      g = tint.getY(face.a),
      b = tint.getZ(face.a);
    return { r, g, b, protrusion: 1 - hits[0].distance };
  }
  const angles = [];
  for (let i = -30; i <= 30; i++) {
    const a = (i * Math.PI) / 60;
    const y = 0.0695 - 0.016 * Math.cos(a);
    const sampleAt = h => sample(head, new Vector3(0, h, 0), new Vector3(Math.sin(a), 0, Math.cos(a)));
    const band = sampleAt(y);
    const backing = sampleAt(y + 0.0075);
    angles.push({ braid: band.r > band.b * 2 && band.g > 0.17, clear: band.protrusion - backing.protrusion });
  }
  const coverage = angles.filter(a => a.braid).length;
  const gaps = angles.map(a => a.clear);
  console.log({ coverage, min: Math.min(...gaps), max: Math.max(...gaps) });
  assert.equal(coverage, angles.length, 'No patches of hair breaking through the braid');
  assert(Math.min(...gaps) > 0.0001 && Math.max(...gaps) < 0.004, 'Braid sits on the band');
  const lapel = x => sample(coat, new Vector3(x, 0.598 * coat.scale.y, 0), new Vector3(0, 0, -1));
  const centre = lapel(0),
    sides = [-1, 1].map(d => lapel(0.027 * d));
  console.log({ centre, sides });
  for (const side of sides) {
    assert(side.r > 0.4 && side.r > side.b, 'Linen on either side of the tie');
    const depth = centre.protrusion - side.protrusion;
    assert(depth > 0.002 && depth < 0.012, 'Tie follows the contour of the linen');
  }
} finally {
  await vite.close();
}
