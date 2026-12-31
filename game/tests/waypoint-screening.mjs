// The cursor should stop at a wooden slat, not at the gaps beside it.
// Compare the fast yes/no test with the full renderer hit list.
import assert from 'node:assert/strict';
import * as T from 'three';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, ws: false, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
try {
  const { Occluders } = await server.ssrLoadModule('/src/core/occluders.ts');
  const parent = new T.Group();
  const indexed = new T.TorusGeometry(1, 0.18, 12, 44);
  const rail = new T.InstancedMesh(indexed, new T.MeshBasicMaterial(), 4);
  const cap = new T.Mesh(indexed.toNonIndexed(), new T.MeshBasicMaterial({ side: T.DoubleSide }));
  parent.add(rail, cap);
  parent.scale.set(1.18, 0.96, 1.25);
  parent.position.set(-1.4, 0.23, 0.4);
  cap.rotation.y = -0.33;
  cap.position.set(2.4, -0.9, 1.7);
  const meshes = [rail, cap],
    sight = new Occluders(meshes);
  const tracer = new T.Raycaster();
  tracer.near = 0.03;
  let checks = 0,
    blocked = 0;
  let seed = 91245;
  const f = () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296;
  for (let pass = 0; pass < 9; pass++) {
    parent.rotation.y = pass * 0.22;
    rail.count = pass % 5;
    cap.visible = pass % 3 !== 2;
    for (let j = 0; j < 4; j++)
      rail.setMatrixAt(
        j,
        new T.Matrix4()
          .makeRotationY(pass * 0.48 + j)
          .scale(new T.Vector3(1, 1 + j * 0.15, 0.6))
          .setPosition(1.34 * j - 1.01, 1 - j * 0.6, -j),
      );
    rail.computeBoundingSphere();
    parent.updateMatrixWorld();
    for (let i = 0; i < 1200; i++) {
      tracer.ray.origin.set(4 * f() - 2, 4 * f() - 2, 4 * f() + 1);
      tracer.ray.lookAt(new T.Vector3(f() * 5 - 3, 4 * f() - 2, f() * 4 - 3));
      tracer.far = i % 3 === 0 ? 2 + f() * 3 : 100;
      const reference =
        tracer.intersectObjects(
          meshes.filter(m => m.visible),
          false,
        ).length > 0;
      assert.equal(sight.blocks(tracer.ray, tracer.far), reference, `line of sight ${pass}/${i}`);
      checks++;
      if (reference) blocked++;
    }
  }
  assert.ok(blocked > 1200 && checks - blocked > 2000);
  console.log({ checks, blocked });
} finally {
  await server.close();
}
