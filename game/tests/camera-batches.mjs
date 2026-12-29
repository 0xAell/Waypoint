import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
await shift(async (page) => {
  const metrics = await page.evaluate(() => {
    const { city: c, run, draw, renderer: R, THREE: T } = waypoint;
    c.start(0, 1, 7, undefined, false, 'local');
    c.act('bags');
    run(49);
    c.act('bags');
    run(0.06);
    draw();
    const S = c.street,
      D = S.district,
      scene = D.scene,
      cam = S.camera,
      sets = D.batches;
    if (!sets) throw Error('Missing screen culling');
    const target = new T.WebGLRenderTarget(720, 412);
    const render = R.getRenderTarget(),
      auto = R.autoClear;
    const people = [];
    for (const root of [S.neighbors.group, S.platforms.group])
      root.traverse((m) => {
        if (m.isSkinnedMesh) people.push(m);
      });
    if (!people.length || people.some((m) => !m.frustumCulled)) throw Error('Animated bounds absent');
    const tally = [];
    try {
      R.setRenderTarget(target);
      R.autoClear = true;
      const snap = (enable, shade) => {
        sets.enabled = enable;
        for (const mesh of people) mesh.frustumCulled = enable;
        R.shadowMap.enabled = shade;
        R.shadowMap.needsUpdate = shade;
        R.info.reset();
        R.render(scene, cam);
        const { calls, triangles } = R.info.render;
        const pixels = new Uint8Array(target.width * target.height * 4);
        R.readRenderTargetPixels(target, 0, 0, target.width, target.height, pixels);
        return { pixels, calls, triangles };
      };
      const original = cam.quaternion.clone();
      for (const [angle, shade] of [
        [0, true],
        [1.21, true],
        [-0.835, false],
        [2.23, false],
        [Math.PI, false],
      ]) {
        cam.quaternion.copy(original);
        cam.rotateY(angle);
        cam.updateMatrixWorld();
        const raw = snap(false, shade),
          cut = snap(true, shade);
        const again = snap(false, shade);
        let count = 0,
          repeat = 0,
          max = 0;
        for (let i = 0; i < raw.pixels.length; i++) {
          const delta = Math.abs(cut.pixels[i] - raw.pixels[i]);
          max = Math.max(delta, max);
          if (delta > 2) count++;
          if (Math.abs(again.pixels[i] - raw.pixels[i]) > 2) repeat++;
        }
        tally.push({
          angle,
          shade,
          calls: cut.calls - raw.calls,
          triangles: cut.triangles - raw.triangles,
          max,
          count,
          repeat,
        });
      }
    } finally {
      sets.enabled = true;
      for (const mesh of people) mesh.frustumCulled = true;
      R.setRenderTarget(render);
      target.dispose();
      R.autoClear = auto;
      R.shadowMap.enabled = true;
    }
    return tally;
  });
  console.table(metrics);
  for (const m of metrics) {
    assert(m.count <= m.repeat + 8, 'Unexpected image change ' + JSON.stringify(m));
    assert(m.triangles < 0);
  }
  assert(metrics.some((m) => m.triangles < -120000));
});
