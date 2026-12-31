import * as T from 'three';
import { smooth } from '../../../core/math';

// Four actual runners, one circular buffer. Leave two edges to the cut:
// a narrow pale shaving and a longer blue groove. The white dies first.
// Use the regular fog program, with no texture history or extra pass.
const count = 408;
export class Pencil {
  private readonly born = new Float64Array(count);
  private readonly pos = new T.BufferAttribute(new Float32Array(count * 12), 3).setUsage(T.DynamicDrawUsage);
  private readonly shade = new T.BufferAttribute(new Float32Array(count * 16), 4).setUsage(T.DynamicDrawUsage);
  private readonly previous = Array.from({ length: 4 }, () => new T.Vector3());
  private head = 0;
  private used = 0;
  private last = -1;
  readonly ink: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;

  constructor() {
    const geometry = new T.BufferGeometry(),
      triangles = new Uint16Array(count * 6);
    for (let i = 0; i < count; i++) {
      const j = i * 4;
      triangles.set([j, j + 1, j + 2, j + 2, j + 1, j + 3], 6 * i);
    }
    geometry.setAttribute('position', this.pos);
    geometry.setAttribute('color', this.shade);
    geometry.setIndex(new T.BufferAttribute(triangles, 1));
    geometry.setDrawRange(0, 0);
    const m = new T.MeshBasicMaterial({
      side: T.DoubleSide,
      transparent: true,
      forceSinglePass: true,
      depthWrite: false,
      vertexColors: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.ink = new T.Mesh(geometry, m);
    this.ink.name = 'Garden · fresh cuts';
    this.ink.frustumCulled = false;
    this.ink.visible = false;
  }

  private add(a: T.Vector3, b: T.Vector3, t: number) {
    if (a.z > 0.009 || b.z > 0.009) return;
    const dx = b.x - a.x,
      dz = a.y - b.y;
    const len = Math.hypot(dx, dz);
    if (len < 0.007 || len > 0.87) return;
    const x = (dz * 0.014) / len,
      z = (-dx * 0.014) / len,
      i = 4 * this.head;
    this.pos.setXYZ(i, a.x + x, 0.0014, -a.y + z);
    this.pos.setXYZ(i + 1, a.x - x, 0.0014, -a.y - z);
    this.pos.setXYZ(i + 2, b.x + x, 0.0014, -b.y + z);
    this.pos.setXYZ(i + 3, b.x - x, 0.0014, -b.y - z);
    this.born[this.head] = t;
    this.head = (this.head + 1) % count;
    this.used = Math.min(count, this.used + 1);
  }

  take(feet: T.Vector3[], t: number) {
    const elapsed = t - this.last;
    if (this.last < 0 || elapsed < 0 || elapsed > 0.18) {
      this.head = this.used = 0;
    } else {
      if (elapsed < 0.031) return;
      for (let i = 0; i < 4; i++) this.add(this.previous[i], feet[i], t);
      this.pos.needsUpdate = true;
    }
    for (let i = 0; i < 4; i++) this.previous[i].copy(feet[i]);
    this.last = t;
    let visible = false;
    for (let j = 0; j < this.used; j++) {
      const age = t - this.born[j];
      const cut = 0.344 * (1 - smooth(0.12, 4.02, age));
      const flake = cut * (0.69 + 0.97 * (1 - smooth(0, 0.82, age)));
      const i = j * 4;
      this.shade.setXYZW(i, 0.64, 0.82, 1, flake);
      this.shade.setXYZW(i + 1, 0.052, 0.158, 0.24, cut);
      this.shade.setXYZW(i + 2, 0.64, 0.82, 1, flake);
      this.shade.setXYZW(i + 3, 0.052, 0.158, 0.24, cut);
      visible ||= cut > 0.001;
    }
    this.ink.visible = visible;
    this.shade.needsUpdate = true;
    this.ink.geometry.setDrawRange(0, this.used * 6);
  }
}
