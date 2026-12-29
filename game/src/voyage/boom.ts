import * as T from 'three';
import type { BusPhysics } from '../bus/physics';
import { Builder, matte } from '../core/builder';
import { FIFTH, MADISON, elevation, latitude, width } from '../manhattan/line';
import { smooth } from '../core/math';

function gate() {
  const b = new Builder('indexed');
  // Black rubber membranes with bonded strips. Fawn metal caps, bronze
  // collars and twin enamel reflectors on both faces of each post.
  b.box(0.29, 1, 1.012, 0x123443, [0, 0.5, 0]);
  for (const s of [-1, 1]) {
    b.box(0.059, 0.47, 1, 0x225468, [s * 0.145, 0.49, 0]);
    b.box(0.062, 0.055, 1, 0x48747a, [s * 0.145, 0.763, 0]);
    b.box(0.06, 0.077, 1, 0xde8b44, [s * 0.144, 0.853, 0]);
    for (const z of [-0.29, 0.29]) {
      b.box(0.061, 0.57, 0.032, 0x173845, [s * 0.158, 0.44, z]);
      b.box(0.069, 0.069, 0.042, 0xaac6bc, [s * 0.161, 0.622, z]);
    }
    b.box(0.018, 0.067, 0.093, 0xfcf4c1, [s * 0.205, 0.892, -0.478]);
    b.box(0.031, 0.036, 0.087, 0xe68044, [s * 0.201, 0.804, -0.478]);
  }
  b.box(0.371, 0.087, 1.012, 0xcfa579, [0, 0.946, 0]);
  b.box(0.311, 0.036, 0.96, 0xedddbb, [0, 0.991, 0]);
  b.box(0.401, 1.019, 0.089, 0x172b38, [0, 0.513, -0.478]);
  b.box(0.448, 0.038, 0.104, 0x42636a, [0, 1.029, -0.478]);
  b.cyl(0.063, 0.084, 0.042, 0xce9053, [0, 1.069, -0.478], undefined, 8);
  return b.geometry();
}
type Reach = { x: number; z: number; length: number; across: boolean; y: number; grade: number };
function survey() {
  const all: Reach[] = [];
  const west = FIFTH - 7,
    east = MADISON + 8,
    a = FIFTH + 7,
    b = MADISON - 8;
  const reach = (v: number, lo: number, hi: number, across = false) => {
    const count = Math.ceil((hi - lo) / 3.9),
      length = (hi - lo) / count;
    for (let i = 0; i < count; i++) {
      const u = lo + (i + 0.5) * length;
      const z = across ? v : u,
        x = across ? u : v;
      const rise = across ? 0 : elevation(z + length / 2) - elevation(z - length / 2);
      all.push({ x, z, length, across, y: elevation(z), grade: -Math.atan2(rise, length) });
    }
  };
  for (const x of [west, east]) reach(x, latitude(97) - 72, latitude(57) + 72);
  for (let i = 57; i <= 97; i++) {
    for (const s of [-1, 1]) reach(latitude(i) + s * width(i), a, b, true);
    if (i === 97) break;
    for (const x of [a, b]) reach(x, latitude(i + 1) + width(i + 1), latitude(i) - width(i));
  }
  return all;
}
const reaches = survey();
/** On Pelagos the pavement is a quay. Keep cross street cuts open.
 * The local water level drives each section, so the gates sink into
 * the gutter under their own weight as the road drains at stops. */
export class Boom {
  private readonly beam = new T.Object3D();
  readonly mesh = new T.InstancedMesh(gate(), matte, 184);
  constructor(scene: T.Scene) {
    const m = this.mesh;
    m.name = 'Surge gates';
    m.count = 0;
    m.frustumCulled = false;
    m.receiveShadow = true;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(m);
  }
  update(b: BusPhysics) {
    const m = this.mesh,
      t = this.beam;
    m.count = 0;
    const depth = b.keel?.depth ?? 0;
    if (depth < 0.009) return;
    for (const edge of reaches) {
      if (Math.abs(edge.z - b.z) > 70 || Math.abs(edge.x - b.x) > 70) continue;
      const r = Math.hypot(edge.x - b.x, edge.z - b.z);
      if (r >= 70) continue;
      const h = (depth + 0.171 * smooth(0, 0.13, depth)) * (1 - smooth(36, 70, r));
      if (h < 0.04) continue;
      t.position.set(edge.x, edge.y + 0.024, edge.z);
      t.scale.set(1, h, edge.length);
      t.rotation.set(edge.grade, edge.across ? Math.PI * 0.5 : 0, 0, 'YXZ');
      t.updateMatrix();
      m.setMatrixAt(m.count++, t.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.dispose();
    this.mesh.geometry.dispose();
  }
}
