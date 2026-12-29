import assert from 'node:assert/strict';
import { Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { createServer } from 'vite';

// The audio tests verify timing. This test poses the actual characters and
// asks if the skin or the beard grows through the centre of a spoken vowel.
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
let closest = Infinity,
  faces = 0,
  poses = 0,
  samples = 0,
  expressions = 0;

let detail,
  closeTris = 0,
  farTris = 0;
try {
  detail = (await server.ssrLoadModule('/src/passengers/distance.ts')).CastDetail;
  const cast = await server.ssrLoadModule('/src/passengers/cast.ts');
  const { printer } = await server.ssrLoadModule('/src/passengers/printer.ts');
  const { commuter } = await server.ssrLoadModule('/src/passengers/commuter.ts');
  const { Rng } = await server.ssrLoadModule('/src/core/math.ts');
  for (const create of [cast.officer, printer, cast.professor, cast.plumber, cast.hermit, cast.count, cast.babaYaga]) {
    check(create());
  }
  for (let i = 0; i < 9; i++) check(commuter(new Rng(5 + i)).fig);
  assert.ok(samples > 20000 && expressions >= faces * 2);
  assert.ok(farTris > 0 && farTris < 0.7 * closeTris);
  console.log('Cloth ·', closeTris, 'near triangles ·', farTris, 'at a distance');
  console.log('Facial animation', { faces, poses, samples, closestMillimetres: (closest * 1000).toFixed(2) });
} finally {
  await server.close();
}

function check(fig) {
  const actor = fig.portrait,
    mesh = fig.meshes[0];
  const g = mesh.geometry;
  const { position: p, skinIndex: index, skinWeight: mix } = g.attributes;
  const bone = (b) => mesh.skeleton.bones.indexOf(b);
  const head = bone(fig.head),
    jaw = bone(actor.lowerFace),
    centre = bone(actor.lips.centre);
  const vertices = new Map(),
    points = [],
    cells = [];
  let halfWidth = 0;
  for (let i = 0; i < p.count; i++) {
    assert.equal(mix.array[i * 4] + mix.array[i * 4 + 1] + mix.array[i * 4 + 2] + mix.array[i * 4 + 3], 255);
    if (
      index.getX(i) === head &&
      index.getY(i) === jaw &&
      Math.abs(p.getX(i)) < 0.096 &&
      p.getY(i) < -0.042 &&
      p.getY(i) > -0.159 &&
      p.getZ(i) < -0.101
    ) {
      vertices.set(i, new Vector3());
    }
    if (index.getX(i) === centre) {
      points.push(i);
      halfWidth = Math.max(halfWidth, Math.abs(p.getX(i)));
    }
  }
  for (let i = 0; i < g.index.count; i += 3) {
    const a = vertices.get(g.index.getX(i));
    if (!a) continue;
    const b = vertices.get(g.index.getX(i + 1)),
      c = vertices.get(g.index.getX(i + 2));
    if (b && c) cells.push([a, b, c]);
  }
  const mouth = points.filter((i) => Math.abs(p.getX(i)) < halfWidth * 0.816 && Math.abs(p.getY(i)) < 0.019);
  assert.ok(cells.length >= 24 && mouth.length >= 21, fig.role);
  const toHead = new Matrix4(),
    probe = new Vector3();
  const locate = (i, out) => mesh.getVertexPosition(i, out).applyMatrix4(mesh.matrixWorld).applyMatrix4(toHead);
  // Hold each extreme long enough that the damping has settled.
  const pose = (voice, rounding, smile, lids = 0) => {
    actor.animate(1, 1, fig.seed, 1, voice, 1, 0, false, { teeth: 0, rounding }, { smile, lids });
    fig.root.updateMatrixWorld(true);
    toHead.copy(fig.head.matrixWorld).invert();
  };
  for (const smile of [-1, 0, 1])
    for (const voice of [0, 0.33, 0.61, 1])
      for (const round of [-1, 0, 1]) {
        pose(voice, round, smile);
        for (const [i, v] of vertices) locate(i, v);
        for (const i of mouth) {
          locate(i, probe);
          const gap = distance(cells, probe);
          if (!Number.isFinite(gap)) continue;
          if (gap < 0) assert.fail(`${fig.role} voice ${voice}, smile ${smile}, rounding ${round}, gap ${gap}`);
          closest = Math.min(gap, closest);
          samples++;
        }
        poses++;
      }
  pose(0, 0, 1, 1);
  const y = actor.cheeks.position.y;
  for (const { top, bottom } of actor.eyes) {
    assert.ok(top.rotation.x < bottom.rotation.x, 'Lids must meet for ' + fig.role);
    expressions++;
  }
  pose(0, 0, -1);
  assert.ok(y > actor.cheeks.position.y + 0.006, 'No cheek movement on ' + fig.role);
  const original = g.index.array;
  const wardrobe = new detail(fig.root);
  const lens = new PerspectiveCamera(57, 1.5, 0.05, 221);
  const orders = g.index;
  lens.position.set(0, 1, 2);
  wardrobe.frame(lens, 768);
  assert.deepEqual(orders.array.subarray(0, original.length), original);
  assert.equal(g.drawRange.start, 0);
  assert.equal(g.drawRange.count, original.length);
  closeTris += original.length / 3;
  lens.position.set(0, 1, 29);
  wardrobe.frame(lens, 768);
  assert.equal(g.drawRange.start, original.length);
  assert.equal(g.drawRange.start + g.drawRange.count, orders.count);
  farTris += g.drawRange.count / 3;
  for (let n = g.drawRange.start; n < orders.count; n++) assert(orders.array[n] < p.count);
  wardrobe.frame(lens, 768, true);
  assert.equal(g.drawRange.start, 0, 'restore print detail');
  lens.position.set(0, 1, 2);
  wardrobe.frame(lens, 768);
  assert.equal(orders, g.index);
  assert.equal(g.attributes.position, p);
  assert.equal(g.attributes.skinWeight, mix);
  faces++;
  fig.dispose();
}

// Intersect a ray from the viewer with head-local triangles. The face
// looks down -Z. A positive gap places the mouth in front of the skin.
function distance(cells, v) {
  let z = Infinity;
  for (const [a, b, c] of cells) {
    if (
      v.x < Math.min(a.x, b.x, c.x) ||
      v.x > Math.max(a.x, b.x, c.x) ||
      v.y < Math.min(a.y, b.y, c.y) ||
      v.y > Math.max(a.y, b.y, c.y)
    )
      continue;
    const den = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
    if (Math.abs(den) < 1e-14) continue;
    const p = ((b.y - c.y) * (v.x - c.x) + (c.x - b.x) * (v.y - c.y)) / den;
    const q = ((c.y - a.y) * (v.x - c.x) + (a.x - c.x) * (v.y - c.y)) / den;
    if (p >= -1e-6 && q >= -1e-6 && p + q <= 1.000001) z = Math.min(z, p * a.z + q * b.z + (1 - p - q) * c.z);
  }
  return z - v.z;
}
