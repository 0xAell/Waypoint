// Each gift is rigid in the space of the hand. Find the silhouette facing
// the palm. Project triangles instead of using the size of a box around
// e.g. the key or the curved brim. The back of the pin has real thickness.
export function supports() {
  const { Vector3, Matrix4 } = window.waypoint.THREE;
  const story = window.waypoint.journey,
    world = story.world;
  const contacts = [];
  for (const [i, actor] of world.locals.entries()) {
    const b = actor.body;
    actor.gift.present(true);
    const { wrist, side } = b.sleeves[i === 3 ? 1 : 0];
    b.root.updateMatrixWorld(true);
    const item = wrist.children.find((x) => x.name === 'keepsake');
    const transform = new Matrix4().copy(wrist.matrixWorld).invert();
    const points = [];
    b.root.traverse((m) => {
      if (!m.isSkinnedMesh) return;
      const joint = m.skeleton.bones.indexOf(wrist);
      if (joint < 0) return;
      const { skinIndex, position, skinWeight } = m.geometry.attributes;
      for (let j = 0; j < position.count; j++) {
        if (skinIndex.getX(j) !== joint) continue;
        const q = new Vector3().fromBufferAttribute(position, j);
        const wt = skinWeight.getY(j);
        if (wt > 0) q.addScaledVector(m.skeleton.bones[skinIndex.getY(j)].position, wt);
        points.push({ q, h: Infinity });
      }
    });
    const matrix = new Matrix4(),
      a = new Vector3(),
      c = new Vector3(),
      d = new Vector3();
    item.traverse((o) => {
      if (!o.isMesh) return;
      const pos = o.geometry.attributes.position,
        inds = o.geometry.index;
      matrix.multiplyMatrices(transform, o.matrixWorld);
      for (let j = 0; j < (inds?.count ?? pos.count); j += 3) {
        a.fromBufferAttribute(pos, inds ? inds.getX(j) : j).applyMatrix4(matrix);
        c.fromBufferAttribute(pos, inds ? inds.getX(j + 1) : j + 1).applyMatrix4(matrix);
        d.fromBufferAttribute(pos, inds ? inds.getX(j + 2) : j + 2).applyMatrix4(matrix);
        const lowY = Math.min(a.y, c.y, d.y),
          highY = Math.max(a.y, c.y, d.y);
        const lowZ = Math.min(a.z, c.z, d.z),
          highZ = Math.max(a.z, c.z, d.z);
        c.sub(a);
        d.sub(a);
        const det = c.y * d.z - c.z * d.y;
        if (Math.abs(det) < 1e-12) continue;
        for (const p of points) {
          const q = p.q;
          if (q.y < lowY || q.y > highY || q.z < lowZ || q.z > highZ) continue;
          const y = q.y - a.y,
            z = q.z - a.z;
          const u = (y * d.z - z * d.y) / det;
          const v = (c.y * z - c.z * y) / det;
          if (u >= 0 && v >= 0 && u + v <= 1)
            p.h = Math.min(p.h, -side * (a.x + c.x * u + d.x * v - q.x) * 1000 * b.scale);
        }
      }
    });
    points.sort((x, y) => x.h - y.h);
    actor.gift.present(false);
    const palm = points.filter((el) => el.q.z > -0.023 && el.h < 9999);
    contacts.push({
      i,
      worst: +points[0].h.toFixed(2),
      mm: palm.length ? +palm[0].h.toFixed(2) : null,
      overlap: points.filter((el) => el.h < -2).length,
      nearest: points[0].q.toArray().map((x) => Math.round(x * 1000)),
    });
  }
  return contacts;
}
