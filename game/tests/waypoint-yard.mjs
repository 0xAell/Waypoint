import assert from 'node:assert/strict';
import { winter } from './winter-platform.mjs';

// Sweep the whole boundary, including coming around the corner of the
// kerb. A missed contact here used to send the eye back to the high street.
await winter(async page => {
  const result = await page.evaluate(async () => {
    const { point, entry, lot, yard, front } = await import(
      '/src/album/worlds/post/grounds.ts'
    );
    const { body } = await import('/src/borough/landing.ts');
    const { discContact } = await import('/src/world/colliders.ts');
    const { city, THREE: T } = waypoint,
      d = city.duty,
      w = d.foot.walk;
    const album = d.voyage.performance.worlds;
    const a = album.outing,
      root = album.world.site.root;
    root.updateMatrixWorld(true);
    const meshes = [];
    root.traverseVisible(n => {
      if (n.isMesh && n.name.startsWith('Post · ')) meshes.push(n);
    });
    let worst = 0,
      at = [],
      loss = [],
      checked = 0;
    const test = (u, depth, du, dd) => {
      Object.assign(w.here, point(u, depth));
      const old = { ...w.here };
      w.move(-dd, -du, 1 / 60);
      const step = Math.hypot(old.x - w.x, old.z - w.z);
      if (step > worst) {
        worst = step;
        at = [u, depth, du, dd];
      }
      const q = lot.z - w.z;
      if (
        depth > 3.7 &&
        (q > yard.right - 0.252 || q < yard.left + 0.252)
      )
        loss.push([u, depth, q]);
      checked++;
    };
    for (let z = 3; z < yard.end - 0.42; z += 0.021) {
      test(yard.left + 0.373, z, -0.056, 0);
      test(yard.right - 0.373, z, 0.056, 0);
    }
    for (let u = yard.left + 0.42; u < yard.right - 0.42; u += 0.021)
      test(u, yard.end - 0.373, 0, 0.056);
    const barriers = [];
    for (const side of [-1, 1]) {
      const p = point(entry + side * 2.12, 5.18);
      const blocks = a.near(p.x, p.z, body);
      barriers.push(blocks.some(b => !!discContact(p.x, p.z, body, b)));
    }
    const looks = [];
    for (const [u, depth, x, z] of [
      [yard.left + 0.69, 10, 0, 1],
      [yard.right - 0.69, 10, 0, -1],
      [entry, yard.end - 0.77, -1, 0],
    ]) {
      const p = point(u, depth);
      const ground = a.level(p.x, p.z);
      const trace = new T.Raycaster(
        new T.Vector3(p.x, ground + 0.67, p.z),
        new T.Vector3(x, 0, z),
        0,
        0.9,
      );
      looks.push(
        trace.intersectObjects(meshes, false)[0]?.object.name ?? 'gap',
      );
    }
    return {
      worst,
      at,
      loss: loss.slice(0, 3),
      checked,
      barriers,
      looks,
      depth: front,
    };
  });
  console.log(result);
  assert.ok(
    result.worst < 0.075,
    'One footstep can never snap across the garden',
  );
  assert.deepEqual(result.loss, []);
  assert.ok(result.checked > 3100);
  assert.ok(
    result.barriers.every(Boolean),
    'The two approach lantern posts must stop the feet',
  );
  assert.ok(
    !result.looks.includes('gap'),
    'Give every perimeter collision a visible fence',
  );
});
