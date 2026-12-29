import * as T from 'three';
import { Rng, smooth, clamp } from '../core/math';
import type { BusPhysics } from '../bus/physics';
import type { Box } from '../world/colliders';
import type { Forecast } from './daylight';
import { FIFTH, MADISON, elevation, half } from './line';

/** Leaves gather on both sides of the kerbstone. Each is a little folded
 * fan with a stem. No alpha fill, no particle texture and one draw call. */
function blade() {
  const pos: number[] = [],
    rgb: number[] = [];
  const rim = [
    [-0.08, 0.49],
    [-0.18, 0.31],
    [-0.57, 0.33],
    [-0.41, 0.13],
    [-0.64, -0.11],
    [-0.27, -0.068],
    [-0.33, -0.378],
    [-0.145, -0.272],
    [0, -0.686],
    [0.146, -0.328],
    [0.292, -0.392],
    [0.262, -0.085],
    [0.581, -0.166],
    [0.39, 0.139],
    [0.59, 0.32],
    [0.2, 0.306],
    [0.069, 0.477],
  ];
  const push = (x: number, z: number, k: number) => {
    pos.push(x, 0.142 * Math.abs(x) + 0.11 * z * z, z);
    rgb.push(k, k, k);
  };
  for (const [i, [x, z]] of rim.entries()) {
    const [x1, z1] = rim[(i + 1) % rim.length];
    const k = i % 2 ? 0.92 : 0.79;
    push(x, z, k);
    push(x1, z1, k);
    push(0, 0.127, 0.61);
  }
  push(-0.022, 0.24, 0.54);
  push(0.035, 0.2, 0.47);
  push(0.148, 0.916, 0.38);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geo.computeVertexNormals();
  return geo;
}
type Leaf = {
  shift: number;
  edge: number;
  x: number;
  y: number;
  z: number;
  angle: number;
  k: number;
  tint: T.Color;
  mass: number;
  phase: number;
  t: number;
  lift: number;
  dx: number;
  dz: number;
};
const tau = 2 * Math.PI;
const leafColours = [0xcc7b28, 0xa45524, 0xdec14d, 0xdf9e3a, 0xc45a29, 0xe4b444, 0x826638, 0x924427];
const rotation = new T.Euler(0, 0, 0, 'YXZ'),
  spin = new T.Quaternion(),
  position = new T.Vector3(),
  scale = new T.Vector3();
const matrix = new T.Matrix4();
const section = (z: number) => Math.floor(z / 16);

export class Windrows {
  readonly mesh = new T.InstancedMesh(
    blade(),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    512,
  );
  private readonly groups = new Map<number, Leaf[]>();
  private moved = new Set<Leaf>();
  private time = 0;
  private hidden = false;
  private lifted = new Set<Leaf>();
  get airborne() {
    return this.lifted.size;
  }

  constructor(boxes: readonly Box[]) {
    const mesh = this.mesh;
    mesh.name = 'Leaves · slipstream';
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    const rng = new Rng(17825);
    for (const tree of boxes) {
      if (tree.surface !== 'timber' || Math.abs(tree.hx - 0.23) > 0.001 || tree.hx !== tree.hz) continue;
      const ax = tree.x < 80 ? FIFTH : MADISON,
        side = Math.sign(tree.x - ax),
        gutter = ax + side * half(ax);
      if (Math.abs(Math.abs(tree.x - gutter) - 2.48) > 0.05) continue;
      const count = rng.int(17, 39);
      for (let i = 0; i < count; i++) {
        const sidewalk = i % 4 === 0;
        const x = sidewalk ? tree.x + side * rng.range(-2.08, 0.76) : gutter - side * (0.119 + 1.195 * rng.next() ** 2);
        const z = tree.z + (rng.next() + rng.next() - 1) * (sidewalk ? 3.6 : 10.67);
        const k = rng.range(0.094, 0.19);
        const l = {
          shift: 0,
          edge: side * (gutter - x),
          x,
          z,
          y: elevation(z) + (sidewalk ? 0.184 : 0.041),
          k,
          tint: new T.Color(rng.pick(leafColours)),
          mass: rng.range(0.51, 1),
          angle: rng.next() * tau,
          phase: rng.next() * tau,
          t: -80,
          lift: 0,
          dx: 0,
          dz: 0,
        };
        const iZ = section(z),
          bank = this.groups.get(iZ);
        if (bank) bank.push(l);
        else this.groups.set(iZ, [l]);
      }
    }
  }
  reset() {
    for (const f of this.moved) {
      f.shift = 0;
      f.t = -80;
    }
    this.moved.clear();
    this.lifted.clear();
    this.time = 0;
  }
  step(
    bus: Pick<BusPhysics, 'x' | 'z' | 'v' | 'yaw'>,
    sky: Pick<Forecast, 'precip' | 'skyIndex'>,
    t: number,
    reduced: boolean,
  ) {
    this.hidden = sky.skyIndex === 3;
    if (this.time > t) this.reset();
    if (this.hidden || reduced) this.lifted.clear();
    if (this.hidden || reduced) return;
    this.time = t;
    for (const p of this.lifted) if ((t - p.t) * (0.92 + 0.3 * p.mass) > 1) this.lifted.delete(p);
    if (bus.v <= 3.25) return;
    const sn = Math.sin(bus.yaw),
      cs = Math.cos(bus.yaw);
    const power = smooth(3.25, 11.3, bus.v) * (1 - 0.838 * clamp(sky.precip, 0, 1));
    for (let i = section(bus.z - 10); i <= section(bus.z + 10); i++) {
      const bank = this.groups.get(i);
      if (!bank) continue;
      for (const p of bank) {
        if (t - p.t < 2 && p.t <= t) continue;
        const x = p.x - bus.x,
          z = p.z - bus.z,
          rear = x * sn + z * cs,
          across = x * cs - z * sn;
        // Outside the wheel tracks the bow wave reaches the pavement
        // first. Under the floor nothing can lift until the bumper passes.
        const wake = Math.abs(across) > 1.52 ? -5.9 : 5.76;
        if (rear < wake || rear > wake + 1.13 || Math.abs(across) > 3.79) continue;
        const rush = power * (1 - smooth(1.48, 3.79, Math.abs(across)));
        if (rush < 0.045) continue;
        p.t = t;
        p.lift = rush * p.mass;
        const side = Math.sign(across);
        p.dx = side * cs - 0.37 * sn;
        p.dz = -side * sn - 0.37 * cs;
        p.shift = clamp(-cs * rush * (0.931 + 0.4 * p.mass), -1.3, 1.3);
        this.moved.add(p);
        this.lifted.add(p);
      }
    }
  }
  draw(eye: { x: number; z: number }, small: boolean) {
    const q = this.mesh;
    q.count = 0;
    q.visible = false;
    if (this.hidden) return;
    const range = small ? 22 : 39;
    for (let i = section(eye.z - range); i <= section(eye.z + range); i++) {
      const bank = this.groups.get(i);
      if (!bank) continue;
      for (const p of bank) {
        const dist = (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2;
        if (dist > range * range || q.count === q.instanceMatrix.count) continue;
        const k = p.k * (1 - smooth((range - 6) ** 2, range * range, dist));
        const elapsed = clamp((this.time - p.t) * (0.92 + 0.3 * p.mass), 0, 1);
        const a = this.lifted.has(p) ? elapsed : 1;
        const f = p.shift * smooth(0, 1, a);
        let x = p.x,
          z = p.z + f,
          y = p.y + (f ? elevation(z) - elevation(p.z) : 0);
        rotation.set(0, p.angle + f * 3.2, 0);
        if (this.lifted.has(p)) {
          const lift = p.lift * Math.sin(a * Math.PI);
          const swirl = (1.17 + 0.32 * Math.sin(a * 7 + p.phase)) * lift;
          x += p.dx * swirl;
          z += p.dz * swirl;
          y +=
            lift * (1.06 + 0.19 * Math.sin(p.phase + 9 * a)) +
            0.15 * smooth(p.edge - 0.08, p.edge + 0.082, Math.abs(p.dx * swirl)) * Number(p.edge >= 0);
          rotation.x = lift * 2.41 * Math.cos(a * 9 + p.phase);
          rotation.y += lift * 4.7;
          rotation.z = lift * 3 * Math.sin(a * 11 + p.phase);
        }
        matrix.compose(position.set(x, y, z), spin.setFromEuler(rotation), scale.setScalar(k));
        q.setMatrixAt(q.count, matrix);
        q.setColorAt(q.count++, p.tint);
      }
    }
    q.visible = !!q.count;
    q.instanceMatrix.needsUpdate = true;
    if (q.instanceColor) q.instanceColor.needsUpdate = true;
  }
}
