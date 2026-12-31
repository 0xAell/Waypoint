import assert from 'node:assert/strict';
import { winter } from './winter-platform.mjs';

await winter(async page => {
  const result = await page.evaluate(async () => {
    const T = waypoint.THREE;
    const { point, lodgeLevel, entry, front, slope, sill, rear } = await import(
      '/src/album/worlds/post/grounds.ts'
    );
    const { worlds } = waypoint.city.duty.voyage.performance;
    const { root } = worlds.world.site;
    root.updateMatrixWorld(true);
    const ray = new T.Raycaster();
    const geometry = [];
    root.traverseVisible(mesh => {
      if (mesh.isMesh && mesh.name.startsWith('Post · ')) geometry.push(mesh);
    });
    const hit = (u, d, y, tx, ty, tz, len) => {
      const { x, z } = point(u, d);
      ray.set(new T.Vector3(x, y, z), new T.Vector3(tx, ty, tz));
      ray.far = len;
      // At the rear a leg of the desk is anchored to the surveyed
      // boards. Check the supporting floor underneath the furniture.
      const hits = ray.intersectObjects(geometry, false);
      return ty === -1
        ? hits.find(h => h.object.name !== 'Post · dispatch desk')
        : hits[0];
    };
    const failures = [];
    let peak = 0,
      count = 0;
    for (const u of [entry - 1.18, entry, entry + 1.18])
      for (let d = slope + 0.11; d < rear - 0.24; d += 0.183) {
        const { x, z } = point(u, d),
          y = lodgeLevel(x, z);
        const cast = hit(u, d, y + 0.116, 0, -1, 0, 0.3);
        // A brass nosing can stand a centimetre proud of a plank.
        if (!cast || Math.abs(cast.point.y - y) > 0.022)
          failures.push([u, d, cast?.object.name, cast?.point.y, y]);
        if (cast) peak = Math.max(peak, Math.abs(cast.point.y - y));
        count++;
      }
    const barrier = () =>
      hit(entry, front - 1, sill + 1.29, -1, 0, 0, 2)?.object.name;
    const shut = barrier();
    const office = worlds.outing;
    for (let i = 0; i < 58; i++) office.step(point(entry, front - 1), 1 / 60);
    waypoint.run(0.04);
    waypoint.draw();
    root.updateMatrixWorld(true);
    return {
      geometry: geometry.length,
      peak,
      count,
      failures: failures.slice(0, 5),
      shut,
      after: barrier(),
      roof: hit(entry, front + 1.2, sill + 1.61, 0, 1, 0, 5)?.object.name,
      wall: hit(entry, rear - 1.2, sill + 1.29, -1, 0, 0, 2)?.object.name,
    };
  });
  console.log(JSON.stringify(result));
  assert.ok(
    result.geometry > 0,
    'The winter stop needs real architecture to walk on',
  );
  assert.deepEqual(result.failures, []);
  assert.ok(result.roof && result.wall, 'The room should enclose the camera');
  assert.ok(result.shut, 'Both leaves must fill the closed door');
  assert.equal(
    result.after,
    undefined,
    'The same door must be physically clear on approach',
  );
});
