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
  const { ScreenBatches } = await load('manhattan/prune');
  const q = new T.BoxGeometry(1, 1, 1);
  const tag = new T.InstancedBufferAttribute(new Float32Array(20 * 3), 3);
  q.setAttribute('ink', tag);
  const m = new T.InstancedMesh(q, new T.MeshBasicMaterial(), 20);
  const scene = new T.Scene();
  scene.add(m);
  m.castShadow = true;
  const eye = new T.PerspectiveCamera(90, 1, 0.1, 10);
  const sun = new T.DirectionalLight();
  sun.castShadow = true;
  scene.add(sun.target, sun);
  sun.position.set(0, 9, 3);
  sun.target.position.set(0, 0, 3);
  Object.assign(sun.shadow.camera, { left: -3, right: 3, bottom: -2, top: 2, far: 14 });
  sun.shadow.camera.updateProjectionMatrix();
  const batches = new ScreenBatches(scene, sun);
  batches.add(m);
  const full = [
    [-6, 0, -9],
    [7, 3, -8],
    [0, 0, -5],
    [0, 0, 3],
    [2, 0, 3],
    [0, 0, -15],
    [13, 0, -12],
    [4, 0, -3],
    [0, 0, 26],
    [-5, 0, -2],
  ];
  m.count = full.length;
  let gen = 0;
  for (const [id, v] of full.entries()) {
    const r = new T.Matrix4().makeTranslation(...v);
    if (id === 7) r.scale(new T.Vector3(1, 4, 2));
    m.setMatrixAt(id, r);
    tag.setXYZ(id, id, id / 3, 2);
    m.setColorAt(id, new T.Color(id / 10, 0.5, 0.6));
  }
  const contents = () => [
    m.count,
    m.visible,
    Array.from(tag.array),
    Array.from(m.instanceMatrix.array),
    Array.from(m.instanceColor.array),
  ];
  const snapshot = contents();
  const check = (want, shadow = false) => {
    const o = { shadowMap: { enabled: shadow, needsUpdate: shadow, autoUpdate: false } };
    eye.updateMatrixWorld();
    scene.updateMatrixWorld();
    scene.onBeforeRender(o, scene, eye);
    const got = m.visible ? Array.from({ length: m.count }, (_, i) => tag.getX(i)) : [];
    assert.deepEqual(got, want);
    for (const [i, id] of got.entries()) {
      assert.equal(m.instanceMatrix.array[16 * i + 14], full[id][2]);
      assert(Math.abs(m.instanceColor.getX(i) - id / 10) < 1e-5);
    }
    scene.onAfterRender(o, scene, eye);
    assert.deepEqual(contents(), snapshot);
    gen++;
  };
  check([0, 1, 2, 7]);
  check([0, 1, 2, 3, 4, 7], true);
  eye.rotation.y = Math.PI;
  check([3, 4]);
  eye.position.x = 81;
  check([]);
  eye.position.x = 0;
  check([3, 4]);
  eye.layers.set(1);
  check(full.map((_, i) => i));
  eye.layers.set(0);
  m.visible = false;
  scene.onBeforeRender({ shadowMap: { enabled: false } }, scene, eye);
  scene.onAfterRender({}, scene, eye);
  assert(!m.visible);
  console.log(
    'Per-camera packing kept matrix, tint and driver tags aligned. Included the light volume. Restored',
    gen,
    'full arrays.',
  );
} finally {
  await server.close();
}
