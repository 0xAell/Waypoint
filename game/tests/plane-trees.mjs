import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async (page) => {
  const stats = await page.evaluate(() => {
    const { city: c, run, draw, THREE: T } = waypoint;
    c.start(0, 0, 97, undefined, false, 'local');
    c.act('bags');
    c.act('exit');
    run(44, () => c.duty.foot.walk.active);
    const d = c.duty,
      D = d.district,
      w = d.foot.walk;
    const sample = (x, z, reduced = false) => {
      Object.assign(w.here, { x, z });
      w.rise = w.level();
      w.heading = 1.2;
      w.tilt = 0.19;
      c.settings.reduced = reduced;
      run(0.12);
      draw();
      const layers = ['London planes · limbs', 'London planes · twigs', 'London planes · distance'].map((k) =>
        D.scenery.getObjectByName(k),
      );
      if (layers.some((q) => !q)) throw Error('missing deciduous tier');
      const m = new T.Matrix4(),
        p = new T.Vector3();
      const positions = layers.map((mesh) =>
        Array.from({ length: mesh.count }, (_, i) => {
          mesh.getMatrixAt(i, m);
          p.setFromMatrixPosition(m);
          return [p.x, p.z].map((n) => n.toFixed(3)).join('/');
        }),
      );
      if (JSON.stringify(positions[0]) !== JSON.stringify(positions[1])) throw Error('leaves without stems');
      for (const q of layers) {
        if (!q.count || q.count > q.instanceMatrix.count) throw Error('missing ' + q.name);
        if (!q.geometry.boundingSphere || !Number.isFinite(q.geometry.boundingSphere.radius))
          throw Error('invalid bounds');
        if (!q.material.customProgramCacheKey().includes('snowpack')) throw Error('bare in snow');
        if (q.castShadow && !q.customDepthMaterial) throw Error('static shadows');
      }
      const tree = layers[1],
        probes = positions[0].filter((pair) => {
          const [x, z] = pair.split('/').map(Number);
          return D.col.all.some(
            (s) => s.surface === 'timber' && Math.abs(x - s.x) < 0.002 && Math.abs(z - s.z) < 0.002,
          );
        });
      return [
        tree.count,
        layers[2].count,
        new Set(positions.flat()).size,
        probes.length,
        tree.material.map.image.width,
        D.sky.uniforms.time.value,
      ];
    };
    const first = sample(-13, -2215),
      second = sample(-13, -2215),
      flat = sample(-13, -2215, true);
    const cross = sample(147, -2215),
      far = sample(-49, -2473);
    return { first, second, flat, cross, far };
  });
  for (const [k, [n, far, places, posts, art]] of Object.entries(stats)) {
    assert.ok(n > 3 && far > 24 && places > 60 && posts >= n * 0.75 && art >= 256, k + ' ' + JSON.stringify(stats));
  }
  assert.deepEqual(stats.first.slice(0, 5), stats.second.slice(0, 5));
  assert.ok(stats.second[5] > stats.first[5]);
  assert.equal(stats.flat[5], 0);
  console.log(stats);
});
