import { shift } from './through-harness.mjs';
import assert from 'node:assert/strict';
await shift(async (p) => {
  const coverage = await p.evaluate(async () => {
    const { city: c, THREE: T, draw, run } = waypoint;
    const { limits } = await import('/src/manhattan/seating.ts');
    const { roofEye } = await import('/src/bus/cockpit.ts');
    c.start(0, 0, 231, undefined, false, 'local');
    run(0.5);
    const { model: m, district: D } = c.street;
    const fog = D.scene.fog.density;
    draw();
    if (fog !== D.scene.fog.density) throw Error('Mirror haze in main view');
    const ray = new T.Raycaster(),
      data = [];
    for (const side of [-1, 1]) {
      const face = (side < 0 ? m.finish.wing : m.finish.curb).glass;
      const attr = face.geometry.attributes.position;
      for (const depth of [...limits.depth, 0, -6, 7, -3, 4])
        for (const height of [...limits.height, 0, -5, 5]) {
          c.sight.edit('depth', depth);
          c.sight.edit('height', height);
          const e = c.sight.eye(roofEye),
            origin = m.body.localToWorld(new T.Vector3(e.x, e.y, e.z));
          let hits = 0,
            total = 0;
          for (let i = 0; i < attr.count; i += 4) {
            const point = new T.Vector3().fromBufferAttribute(attr, i).applyMatrix4(face.matrixWorld);
            ray.far = origin.distanceTo(point) - 0.001;
            ray.set(origin, point.sub(origin).normalize());
            const block = ray.intersectObject(m.root, true).some((h) => {
              let mesh = h.object;
              if (
                !mesh.layers.isEnabled(0) ||
                mesh.userData.glass ||
                (mesh.material.transparent && mesh.material.opacity < 0.8)
              )
                return false;
              while (mesh) {
                if (!mesh.visible) return false;
                mesh = mesh.parent;
              }
              return true;
            });
            total++;
            if (block) hits++;
          }
          data.push({ depth, height, side, hits, total });
        }
    }
    return data;
  });
  const blocked = coverage.filter((x) => x.hits / x.total > 0.16);
  console.log(
    coverage.length,
    'driver positions on both sides, obstruction range',
    Math.max(...coverage.map((x) => x.hits)),
    coverage[0].total,
    blocked.slice(0, 8),
  );
  assert(!blocked.length, 'Side window frame masks too much of the mirror when fitting the cab');
});
