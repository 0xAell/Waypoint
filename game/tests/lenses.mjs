import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async (p) => {
  const traces = await p.evaluate(() => {
    const { city: c, renderer: R, draw, run } = waypoint;
    const out = [];
    for (const [id, mode] of [
      [0, 'local'],
      [2, 'rush'],
    ]) {
      c.start(id, id ? 3 : 0, 7, undefined, false, 'local', false, mode);
      c.act('bags');
      run(64);
      c.act('bags');
      run(0.1);
      const d = c.duty;
      const poles = d.signals.root.children.filter((x) => x.name === 'Junction metalwork');
      if (poles.length < 6) throw Error('A single route-sized mesh still draws every signal in the district');
      const count = poles.reduce((s, o) => s + o.geometry.index.count / 3, 0);
      const peak = Math.max(
        ...poles.map((o) => {
          o.geometry.computeBoundingSphere();
          return o.geometry.boundingSphere.radius;
        }),
      );
      const functions = R.renderBufferDirect;
      for (const role of ['wheel', 'side', 'aisle']) {
        if (role === 'side') c.view = 1;
        if (role === 'aisle') {
          c.act('bags');
          d.foot.angle = Math.PI;
        }
        run(0.1);
        draw();
        const tally = {
          id,
          role,
          count,
          peak,
          lamps: 0,
          full: 0,
          skin: 0,
          shadow: 0,
          shadowFull: 0,
          mirror: 0,
          mirrorFull: 0,
          face: 0,
        };
        R.renderBufferDirect = function (camera, s, g, m, o, x) {
          const main = camera === c.street.camera,
            glass = camera === c.street.mirror,
            shade = m.isMeshDepthMaterial;
          const n = Math.min(g.drawRange.count, g.index?.count ?? 0) / 3;
          if (main && poles.includes(o)) tally.lamps += n;
          if (o.isSkinnedMesh && g.getAttribute('finish')) {
            const full = (g.userData.fullCount ?? g.index.count) / 3;
            if (main) {
              tally.full += full;
              tally.skin += n;
              if (n === full && g.userData.fullCount > 30000) tally.face++;
            }
            if (shade) {
              tally.shadow += n;
              tally.shadowFull += full;
            }
            if (glass) {
              tally.mirror += n;
              tally.mirrorFull += full;
            }
          }
          return functions.call(this, camera, s, g, m, o, x);
        };
        draw();
        R.renderBufferDirect = functions;
        out.push(tally);
      }
    }
    return out;
  });
  for (const t of traces) {
    assert.ok(t.peak < 149, 'Junction batch covers several avenues');
    assert.ok(t.count > 75000 && t.lamps > 0 && t.lamps < t.count * 0.54, 'Signal visibility ' + JSON.stringify(t));
    if (t.role === 'wheel') {
      assert.ok(
        t.mirrorFull > 40000 && t.mirror < t.mirrorFull * 0.55,
        'Full close-up mesh in saloon mirror ' + JSON.stringify(t),
      );
      assert.ok(t.shadowFull > 25000 && t.shadow < t.shadowFull * 0.44, 'Full crowd in shadow map');
    }
    if (t.role === 'aisle') assert.ok(t.face > 0 && t.skin > 50000, 'Nearby faces lost detail');
  }
  console.log(traces);
});
