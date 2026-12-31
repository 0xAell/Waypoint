import * as T from 'three';

type Batch = { bounds: T.Box3; start: number; end: number };

// Geometry in a Landscape is written in construction order. Consecutive
// triangles usually belong to a single plank or a small piece of trim.
// Bound these runs once, sharing them across all live instances. Positions
// and indices are immutable, but the renderer can change instance poses.
const run = 3 * 24;
const batches = new WeakMap<T.BufferGeometry, Batch[]>();
function partition(g: T.BufferGeometry) {
  const cached = batches.get(g);
  if (cached) return cached;
  const pieces: Batch[] = [];
  const index = g.index,
    pos = g.getAttribute('position');
  const count = index?.count ?? pos.count;
  const v = new T.Vector3();
  for (let start = 0; start < count; start += run) {
    const bounds = new T.Box3(),
      end = Math.min(start + run, count);
    for (let i = start; i < end; i++)
      bounds.expandByPoint(v.fromBufferAttribute(pos, index ? index.getX(i) : i));
    pieces.push({ bounds, start, end });
  }
  batches.set(g, pieces);
  return pieces;
}

// For solid, single-material scenery only. Return at the first obstruction:
// no sorting or allocating an array of all the faces along a pointer ray.
export class Occluders {
  private local = new T.Ray();
  private inv = new T.Matrix4();
  private a = new T.Vector3();
  private b = new T.Vector3();
  private c = new T.Vector3();
  private hit = new T.Vector3();
  constructor(private readonly scenery: T.Mesh[]) {}

  blocks(ray: T.Ray, reach: number) {
    if (reach <= 0.03) return false;
    const { inv, local, a, b, c, hit } = this;
    for (const mesh of this.scenery) {
      if (!mesh.visible) continue;
      const g = mesh.geometry,
        pos = g.getAttribute('position'),
        index = g.index;
      if (!g.boundingBox) g.computeBoundingBox();
      const instances = mesh instanceof T.InstancedMesh ? mesh : null;
      const side = (mesh.material as T.Material).side;
      for (let slot = 0; slot < (instances?.count ?? 1); slot++) {
        if (instances) {
          instances.getMatrixAt(slot, inv);
          inv.premultiply(mesh.matrixWorld);
        } else inv.copy(mesh.matrixWorld);
        inv.invert();
        local.origin.copy(ray.origin).applyMatrix4(inv);
        const end = ray.at(reach, hit).applyMatrix4(inv);
        local.lookAt(end);
        if (!local.intersectsBox(g.boundingBox!)) continue;
        const farSq = local.origin.distanceToSquared(end);
        const nearSq = farSq * (0.03 / reach) ** 2;
        for (const group of partition(g)) {
          if (!local.intersectsBox(group.bounds)) continue;
          for (let i = group.start; i < group.end; i += 3) {
            a.fromBufferAttribute(pos, index ? index.getX(i) : i);
            b.fromBufferAttribute(pos, index ? index.getX(i + 1) : i + 1);
            c.fromBufferAttribute(pos, index ? index.getX(i + 2) : i + 2);
            if (
              side === T.BackSide
                ? !local.intersectTriangle(c, b, a, true, hit)
                : !local.intersectTriangle(a, b, c, side === T.FrontSide, hit)
            )
              continue;
            const s = local.origin.distanceToSquared(hit);
            if (s >= nearSq && s <= farSq) return true;
          }
        }
      }
    }
    return false;
  }
}
