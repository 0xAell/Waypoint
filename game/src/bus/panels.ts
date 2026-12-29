import * as T from 'three';
import type { Metalwork } from './coachwork';
export type Item = 'front lid' | 'rear lid' | 'blade' | 'frame' | 'grille' | 'badge' | 'rear louvre';
type Course = 'paint' | 'metal' | 'dark';
const courses: Course[] = ['paint', 'metal', 'dark'];
type Stamp = { name: Item; spans: { lane: Course; first: number; count: number }[] };
const noop = () => {};

/** Record the production order, before indexing merges the shared
 * vertices. Offsets are index-stream offsets after packing. No extra
 * draws, attributes or spare parts ride on an ordinary service. */
export function mark(kit: Metalwork, name: Item) {
  const press = kit.press;
  if (!press) return noop;
  const marks = courses.map((lane) => ({ lane, first: kit[lane].vertexCount, count: 0 }));
  return () => {
    for (const q of marks) q.count = kit[q.lane].vertexCount - q.first;
    press.stamps.push({ name, spans: marks.filter((q) => q.count > 0) });
  };
}

export class MetalPress {
  readonly stamps: Stamp[] = [];
  private skin!: T.Mesh;
  install(kit: Metalwork, assemble: () => T.Mesh) {
    for (const { spans } of this.stamps)
      for (const s of spans) {
        if (s.lane !== 'paint') s.first += kit.paint.vertexCount;
        if (s.lane === 'dark') s.first += kit.metal.vertexCount;
      }
    this.skin = assemble();
    return this.skin;
  }
  /** Draw the loose section separately, using the actual pressed shape,
   * including any previous dents. Leave the stock positions in place for
   * collision response. A padlocked triangle has no area. */
  release() {
    const g = this.skin.geometry;
    const index = g.getIndex()!;
    const saved = index.array.slice();
    const pieces = this.stamps.map(({ name, spans }) => {
      const ids = new Map<number, number>();
      const order: number[] = [];
      for (const { first, count } of spans) {
        for (let i = first; i < first + count; i++) {
          const id = saved[i];
          if (!ids.has(id)) ids.set(id, ids.size);
          order.push(ids.get(id)!);
        }
      }
      const part = new T.BufferGeometry();
      for (const [key, a] of Object.entries(g.attributes)) {
        const copied = new Float32Array(ids.size * a.itemSize);
        for (const [id, to] of ids)
          for (let k = 0; k < a.itemSize; k++) copied[to * a.itemSize + k] = a.getComponent(id, k);
        part.setAttribute(key, new T.BufferAttribute(copied, a.itemSize));
      }
      part.setIndex(order);
      part.computeBoundingBox();
      const home = part.boundingBox!.getCenter(new T.Vector3());
      part.translate(-home.x, -home.y, -home.z);
      const mesh = new T.Mesh(part, this.skin.material);
      mesh.layers.enable(1);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.name = 'Flying ' + name;
      mesh.position.copy(home);
      return { name, home, mesh };
    });
    for (const { spans } of this.stamps)
      for (const { first, count } of spans) index.array.fill(0, first, first + count);
    index.needsUpdate = true;
    return {
      pieces,
      restore() {
        index.array.set(saved);
        index.needsUpdate = true;
        for (const { mesh } of pieces) {
          mesh.removeFromParent();
          mesh.geometry.dispose();
        }
      },
    };
  }
}
