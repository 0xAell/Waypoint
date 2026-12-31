import assert from 'node:assert/strict';
import { winter } from './winter-platform.mjs';

// The only invitation to walk up the ramp is part of the building. From
// the yard the face must stay out from under the lamps and porch posts.
await winter(async (page, go) => {
  const survey = await page.evaluate(async () => {
    const T = waypoint.THREE;
    const { point, sill, entry, planks } = await import(
      '/src/album/worlds/post/grounds.ts'
    );
    const root = waypoint.city.duty.voyage.performance.worlds.world.site.root;
    const sign = root.getObjectByName('Post · enamel');
    if (!sign) return { visible: false };
    root.updateMatrixWorld(true);
    const fixtures = [];
    root.traverseVisible(n => {
      if (n.isMesh && n.name.startsWith('Post · ')) fixtures.push(n);
    });
    let visible = 0,
      total = 0;
    const obstacles = new Set();
    const east = new T.Vector3(0, 0, 1).transformDirection(sign.matrixWorld);
    for (const d of [5.4, 8, 10.5, 13.2, 14.83])
      for (const side of [-0.69, 0, 0.69]) {
        const u = entry + side;
        const { x, z } = point(u, d);
        const eye = new T.Vector3(
          x,
          (d >= 12.68 ? planks(u, d) : sill - 0.31) + 1.605,
          z,
        );
        for (const dx of [-0.94, 0, 0.94])
          for (const dy of [-0.117, 0, 0.117]) {
            const target = new T.Vector3(dx, dy, 0).applyMatrix4(sign.matrixWorld);
            const ray = new T.Raycaster(
              eye,
              target.clone().sub(eye).normalize(),
              0,
              target.distanceTo(eye) + 0.01,
            );
            const first = ray.intersectObjects(fixtures, false)[0]?.object;
            if (first === sign) visible++;
            else obstacles.add(first?.name || 'missing');
            total++;
          }
      }
    return {
      visible: sign.visible,
      front: east.x,
      clear: visible,
      total,
      obstacles: [...obstacles],
      meshes: fixtures.length,
    };
  });
  console.log(survey);
  assert.ok(survey.visible, 'Can the Night Office be recognized from the step?');
  assert.ok(survey.front > 0.99);
  assert.ok(survey.meshes > 10);
  assert.equal(survey.clear, survey.total);
  await go(0.1);
});
