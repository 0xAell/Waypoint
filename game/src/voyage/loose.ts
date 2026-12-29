import * as T from 'three';
import type { Duty } from '../manhattan/duty';
import { Builder, enamel, matte } from '../core/builder';
import { smooth, lerp } from '../core/math';
import { curve } from '../inside/art';
import { Mechanic } from './mechanic';

const pi = Math.PI;
const brass = '#d19a58',
  wood = '#884826',
  ink = '#223230',
  cream = '#ebdbb3';
function box() {
  const b = new Builder('indexed');
  b.box(0.548, 0.016, 0.673, '#212d2e', [0, 2.68, 1.23]);
  for (const x of [-0.283, 0.283]) {
    b.box(0.041, 0.035, 0.722, wood, [x, 2.665, 1.23]);
    b.box(0.017, 0.017, 0.722, brass, [x, 2.64, 1.23]);
  }
  for (const z of [0.888, 1.572]) b.box(0.581, 0.021, 0.039, wood, [0, 2.647, z]);
  for (const x of [-0.112, 0.112]) {
    b.cyl(0.081, 0.081, 0.013, '#957755', [x, 2.66, 1.24], undefined, 21);
    for (let i = 0; i < 6; i++) {
      const q = (i * pi) / 3;
      b.box(0.058, 0.012, 0.024, '#92a6a3', [x + Math.cos(q) * 0.045, 2.647, 1.24 - Math.sin(q) * 0.045], [0, q, 0.23]);
    }
    b.cyl(0.029, 0.029, 0.018, brass, [x, 2.642, 1.24], undefined, 14);
  }
  curve(
    b,
    [
      [-0.211, 2.649, 1.04],
      [0, 2.631, 1.089],
      [0.184, 2.649, 1.021],
    ],
    0.009,
    '#b84930',
  );
  return b.mesh(matte);
}
function hatch() {
  const b = new Builder('indexed');
  b.box(0.524, 0.018, 0.647, cream, [0, 0, 0.324]);
  b.box(0.46, 0.014, 0.549, ink, [0, -0.011, 0.324]);
  for (let i = 0; i < 13; i++) b.box(0.412, 0.017, 0.029, '#c0b696', [0, -0.026, 0.084 + 0.04 * i], [0.364, 0, 0]);
  for (const d of [-1, 1]) {
    b.box(0.024, 0.027, 0.552, brass, [d * 0.21, -0.016, 0.321]);
    b.box(0.037, 0.027, 0.087, wood, [d * 0.183, 0.006, 0.023]);
    b.cyl(0.017, 0.017, 0.094, brass, [d * 0.173, 0.007, 0], [0, 0, pi * 0.5], 9);
  }
  b.box(0.124, 0.034, 0.045, ink, [0, -0.031, 0.616]);
  b.box(0.081, 0.027, 0.046, brass, [0, -0.046, 0.615]);
  const mesh = b.mesh(enamel);
  mesh.name = 'Dropping panel';
  mesh.position.set(0, 2.624, 0.907);
  return mesh;
}

function nuts() {
  const b = new Builder('indexed');
  b.cyl(0.014, 0.013, 0.097, '#8c7260', [0, 0.019, 0], undefined, 12);
  b.cyl(0.028, 0.028, 0.024, brass, [0, -0.028, 0], undefined, 6);
  b.cyl(0.031, 0.031, 0.008, '#aec3c8', [0, -0.012, 0], undefined, 11);
  b.cyl(0.013, 0.013, 0.006, '#4c4538', [0, -0.041, 0], undefined, 6);
  b.box(0.019, 0.004, 0.003, ink, [0, -0.044, 0]);
  for (let i = 0; i < 6; i++) b.cyl(0.016, 0.016, 0.004, '#cab299', [0, 0.017 + 0.008 * i, 0], [0.164, 0, 0], 9);
  const m = new T.InstancedMesh(b.geometry(), enamel, 26);
  m.name = 'Airborne fasteners';
  m.frustumCulled = false;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return m;
}

/** A temporary, fully reversible change to this particular vehicle.
 * Existing damage and the normal stop and traffic rules are untouched. */
export class LooseWork {
  private root = new T.Group();
  private lid = hatch();
  private recess = box();
  private screws = nuts();
  private mechanic;
  private kit;
  private obj = new T.Object3D();
  readonly focus = new T.Vector3();
  constructor(private d: Duty) {
    const g = this.root;
    this.kit = d.model.press.release();
    this.mechanic = new Mechanic(g);
    g.name = 'Loose work';
    for (const { mesh } of this.kit.pieces) g.add(mesh);
    for (const o of [this.lid, this.recess, this.screws]) {
      o.layers.enable(1);
      g.add(o);
    }
    d.model.body.add(g);
  }
  update(t: number, reduced: boolean) {
    const d = this.d;
    const sway = reduced ? 0.135 : 1;
    const bump = (x: number) => sway * (0.037 * Math.cos(x * 3.7) + 0.018 * Math.cos(x * 8.1));
    const free = (start: number, end: number, dt = 1.85) =>
      smooth(start, start + dt, t) * (1 - smooth(end, end + dt, t));
    // The front joint stays pinned. Even fully open the grille clears
    // the rear door and the driver's moving eye.
    const loose = free(0.84, 25.7, 0.726);
    this.lid.rotation.x =
      loose * (0.452 + 0.056 * Math.cos(t * 3) * sway) +
      sway * 0.08 * Math.exp(-Math.max(0, t - 1.4) * 1.68) * Math.sin(t * 10.42) * loose;
    const bolts = this.screws;
    const o = this.obj;
    for (let i = 0; i < 26; i++) {
      const s = i % 2 ? 1 : -1;
      const k = free(1.8 + i * 0.186, 26.4 - i * 0.394, 1.269);
      const q = i * 45.315 + Math.sin(t * 1.847 + i) * 0.216 * sway;
      if (i < 6)
        o.position.set(
          s * (0.2 + k * 0.109 * Math.cos(q)),
          2.603 - k * (0.304 + i * 0.083 + bump(q + t)),
          1.088 + i * 0.088 - k * 0.73 * Math.sin(t * 0.45 + q),
        );
      else if (i < 20)
        o.position.set(
          s * (0.636 + k * 0.409 * Math.cos(q)),
          3.301 + (1.119 + 0.235 * Math.cos(q)) * k,
          1.83 + (i - 6) * 0.109 + k * Math.sin(q + t * 0.31),
        );
      else
        o.position.set(
          s * (0.268 + k * (0.441 + 0.16 * Math.cos(q))),
          0.779 + (0.61 + 0.71 * Math.abs(Math.cos(q))) * k,
          -5.632 - k * (0.848 + 0.457 * Math.sin(q)),
        );
      o.rotation.set(q * k, k * t, k * Math.cos(q * 1.511));
      o.scale.setScalar(Math.max(0.001, smooth(0, 0.17, k)));
      o.updateMatrix();
      bolts.setMatrixAt(i, o.matrix);
    }
    bolts.instanceMatrix.needsUpdate = true;
    this.mechanic.update(t, d.relief.operating, reduced, d.model.marchSpeech);
    let slot = 0;
    const focus = this.focus;
    focus.copy(this.lid.position);
    for (const part of this.kit.pieces) {
      const { name, home, mesh } = part;
      const v = mesh.position,
        r = mesh.rotation;
      v.copy(home);
      r.set(0, 0, 0, 'YXZ');
      const jolt = bump(t + 0.31 * home.z);
      switch (name) {
        case 'frame': {
          const k = free(2.26, 21.32);
          v.y += k * (1.39 + jolt);
          v.z += k * 0.124;
          r.set(k * 0.245, k * 0.327, k * (0.23 + jolt));
          break;
        }
        case 'blade': {
          const i = slot++,
            s = i % 2 ? 1 : -1;
          const k = free(3.74 + i * 0.269, 19.66 - i * 0.418, 1.244);
          const a = i / 9;
          v.x += k * (i % 2 ? 0.11 : -0.085);
          v.y += k * (0.373 + 0.468 * Math.sin(a * pi) + jolt);
          v.z += k * ((a - 0.58) * 1.491);
          r.set(k * (s * 0.49 + jolt), k * (0.14 + 0.044 * Math.cos(t * 6) * sway), k * (0.31 * s + jolt));
          break;
        }
        case 'front lid':
        case 'rear lid': {
          const dir = name === 'rear lid' ? 1 : -1;
          const k = dir > 0 ? free(6.1, 20.74, 2.03) : free(7.22, 23.49, 1.91);
          v.y += k * (0.887 + jolt);
          v.x += k * 0.502 * dir;
          r.set(-k * (0.739 + jolt), k * dir * 0.283, k * dir * 1.21);
          break;
        }
        case 'rear louvre': {
          const s = Math.sign(home.x);
          const k = free(4.16 + 1.03 * s, 18.141 + 1.417 * s, 2.1);
          v.x += k * (0.143 * s + jolt);
          v.y += k * (1.33 + 0.31 * s + jolt);
          v.z += k * (0.79 + jolt);
          r.set(0.31 * k, k * s * 1.27, k * 0.841 * s);
          break;
        }
        case 'grille': {
          const k = free(6.96, 24.14, 2.79);
          v.x += 0.33 * k;
          v.z -= k * 1.19;
          v.y += k * k * (0.375 + jolt);
          r.set(k * (0.22 + jolt), k * 0.287, k * (0.14 + 1.85 * jolt));
          break;
        }
        case 'badge': {
          const k = free(5.39, 25.47, 2.318);
          const grab = free(14.4, 19.61, 1.35);
          v.x += k * (0.426 + 0.133 * Math.cos(0.94 * t) * sway);
          v.z -= k * (1.541 + 0.26 * Math.cos(0.57 * t) * sway);
          v.y += k * (1.04 + 0.113 * Math.sin(t * 1.92) * sway);
          r.set(
            k * (0.087 + jolt),
            k * (pi + 0.346 + 0.328 * Math.sin(t * 1.55) * sway),
            k * (0.152 + 0.162 * Math.sin(0.97 * t) * sway),
          );
          v.lerp(this.mechanic.catchPoint, grab);
          v.y -= 0.076 * grab;
          v.z += 0.123 * grab;
          r.y = lerp(r.y, pi - 0.045, grab);
          r.z *= 1 - grab * 0.73;
          focus.lerp(v, smooth(5.7, 8.31, t) * (1 - smooth(23.46, 26.1, t)));
          break;
        }
      }
    }
  }
  dispose() {
    this.kit.restore();
    this.mechanic.dispose();
    this.screws.dispose();
    for (const q of [this.recess, this.lid, this.screws]) q.geometry.dispose();
    this.root.removeFromParent();
  }
}
