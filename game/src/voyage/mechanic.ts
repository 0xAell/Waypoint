import * as T from 'three';
import { Builder, enamel } from '../core/builder';
import { conductor, Silas, spectral } from '../manhattan/silas';
import { tailor } from '../inside/tailoring';
import { beam, curve, type XYZ } from '../inside/art';
import { smooth } from '../core/math';
import { pack } from '../bus/packing';

const blue = '#193f57',
  brass = '#e8b966',
  bone = '#eee2c2';
function spanner() {
  const b = new Builder('indexed');
  const face: XYZ = [Math.PI * 0.5, 0, 0];
  b.box(0.027, 0.31, 0.021, '#97b3c5', [0, 0.031, 0]);
  b.box(0.019, 0.213, 0.026, '#627988', [0, 0.053, 0]);
  b.box(0.031, 0.124, 0.028, '#915433', [0, -0.022, 0]);
  for (const z of [-0.014, 0.014]) {
    for (let j = 0; j < 5; j++) b.box(0.033, 0.005, 0.003, '#cf9056', [0, -0.073 + j * 0.026, z]);
  }
  b.add(new T.TorusGeometry(0.026, 0.007, 7, 12), brass, [0, -0.135, 0]);
  b.cyl(0.034, 0.032, 0.029, brass, [0.007, 0.184, 0], face, 16);
  b.box(0.084, 0.023, 0.029, brass, [0.01, 0.2, 0]);
  b.box(0.029, 0.055, 0.026, '#ffe8a7', [0.042, 0.225, 0], [0, 0, -0.25]);
  b.box(0.024, 0.037, 0.021, '#beb79f', [-0.024, 0.222, 0], [0, 0, -0.27]);
  b.box(0.011, 0.059, 0.022, '#b39455', [0.024, 0.234, 0], [0, 0, -0.26]);
  b.cyl(0.011, 0.011, 0.032, '#3b363d', [0, 0.18, 0], face, 12);
  for (let k = 0; k < 5; k++)
    b.cyl(0.012, 0.012, 0.004, '#c1a87a', [0.013 - 0.006 * k, 0.18, 0], [0, 0, Math.PI * 0.5], 11);
  return b.mesh(enamel, false);
}

function sleeve(side: number) {
  const upper = new Builder('indexed'),
    fore = new Builder('indexed'),
    hand = new Builder('indexed');
  tailor(
    upper,
    [
      [-0.061, 0.016, 0.016],
      [-0.043, 0.076, 0.066],
      [0.016, 0.094, 0.087],
      [0.108, 0.083, 0.08],
      [0.215, 0.069, 0.074],
      [0.283, 0.068, 0.066],
      [0.318, 0.042, 0.047],
      [0.34, 0.012, 0.009],
    ],
    blue,
  );
  tailor(
    fore,
    [
      [-0.064, 0.013, 0.013],
      [-0.047, 0.057, 0.048],
      [0.023, 0.074, 0.071],
      [0.102, 0.073, 0.068],
      [0.189, 0.058, 0.058],
      [0.253, 0.057, 0.057],
      [0.256, 0.04, 0.04],
      [0.263, 0.016, 0.016],
    ],
    blue,
  );
  for (const y of [0.143, 0.192, 0.215])
    fore.cyl(0.061, 0.064, y < 0.18 ? 0.027 : 0.009, brass, [0, y, 0], undefined, 14);
  fore.cyl(0.055, 0.055, 0.026, bone, [0, 0.262, 0], undefined, 15);
  hand.ball(0.059, bone, [0, 0, 0.016], [0.88, 1, 0.73], 14);
  for (let i = 0; i < 4; i++) {
    const y = 0.037 - i * 0.023;
    beam(hand, [0.016 * side, y, 0], [0.036 * side, y, -0.032], 0.0122, bone, 1, 10);
    beam(hand, [0.036 * side, y, -0.032], [-0.009 * side, y, -0.049], 0.0125, bone, 1, 10);
    hand.ball(0.0128, bone, [-0.009 * side, y, -0.049], undefined, 9);
  }
  beam(hand, [-0.037 * side, 0.035, -0.008], [-0.026 * side, 0.014, -0.056], 0.016, bone);
  hand.ball(0.017, bone, [-0.025 * side, 0.014, -0.056]);
  return { up: upper.mesh(), lower: fore.mesh(), palm: hand.mesh() };
}
const yAxis = new T.Vector3(0, 1, 0);
class Reach {
  readonly tip = new T.Vector3();
  private elbow = new T.Vector3();
  private pivot = new T.Vector3();
  private line = new T.Vector3();
  private pole = new T.Vector3();
  readonly joints;
  constructor(
    root: T.Group,
    private side: number,
  ) {
    this.joints = sleeve(side);
    root.add(this.joints.up, this.joints.lower, this.joints.palm);
  }
  private span(part: T.Mesh, start: T.Vector3, end: T.Vector3, len: number) {
    const v = this.line.subVectors(end, start);
    part.position.copy(start);
    part.scale.y = v.length() / len;
    part.quaternion.setFromUnitVectors(yAxis, v.normalize());
  }
  fit(x: number, y: number, z: number, turn: number) {
    const s = this.side,
      q = this.joints;
    this.pivot.set(s * 0.211, 0.649, -0.026);
    this.tip.set(x, y, z);
    const length = this.line.subVectors(this.tip, this.pivot).length();
    this.line.normalize();
    this.pole.set(s * 0.62, -1, 0.026);
    this.pole.addScaledVector(this.line, -this.line.dot(this.pole)).normalize();
    const a = length / 2 + (0.32 * 0.32 - 0.29 * 0.29) / (2 * length);
    this.elbow
      .copy(this.pivot)
      .addScaledVector(this.line, a)
      .addScaledVector(this.pole, Math.sqrt(Math.max(0, 0.32 * 0.32 - a * a)));
    this.span(q.up, this.pivot, this.elbow, 0.31);
    this.span(q.lower, this.elbow, this.tip, 0.27);
    q.palm.position.copy(this.tip);
    q.palm.rotation.set(0.12, 0, turn);
  }
}
function train() {
  const b = new Builder('indexed');
  tailor(
    b,
    [
      [-0.64, 0.003, 0.004, 0.56],
      [-0.53, 0.06, 0.05, 0.46],
      [-0.32, 0.094, 0.063, 0.33],
      [-0.16, 0.151, 0.095, 0.17],
      [0.04, 0.206, 0.149, 0.03],
      [0.198, 0.191, 0.127],
    ],
    blue,
  );
  for (const s of [-1, 1]) {
    curve(
      b,
      [
        [0.164 * s, 0.14, -0.045],
        [0.139 * s, -0.11, 0.096],
        [0.074 * s, -0.33, 0.33],
        [0, -0.64, 0.56],
      ],
      0.008,
      brass,
      24,
    );
  }
  b.cyl(0.202, 0.21, 0.059, '#51362a', [0, 0.143, 0], undefined, 24, 0.797);
  b.box(0.088, 0.071, 0.02, brass, [0, 0.14, -0.158]);
  b.box(0.056, 0.044, 0.023, '#543126', [0, 0.14, -0.158]);
  return b.mesh();
}

/** The same face and cut of coat as at the wheel, with articulated
 * gloved hands to catch the emblem while the other tightens the lock. */
export class Mechanic {
  readonly root = new T.Group();
  private readonly face = new Silas();
  private readonly left = new Reach(this.root, 1);
  private readonly right = new Reach(this.root, -1);
  private readonly wrench = spanner();
  private readonly skin;
  readonly catchPoint = new T.Vector3();
  private readonly rest = new T.Vector3();
  private readonly lamp = new T.PointLight(0x9ad7fd, 0, 2.5);
  constructor(parent: T.Group) {
    this.root.add(this.face.root, conductor(), train());
    this.face.root.position.set(0, 0.928, 0);
    this.root.traverse((obj) => {
      if (obj instanceof T.Mesh) pack(obj.geometry);
    });
    this.skin = spectral(this.root);
    this.root.name = 'March at work';
    this.wrench.name = 'Box wrench';
    parent.add(this.root, this.wrench, this.lamp);
  }
  update(t: number, atWheel: boolean, reduced: boolean, speaking=0) {
    this.face.speaking=speaking;
    const root = this.root;
    const power = smooth(13.16, 15.43, t) * (1 - smooth(29.54, 32.06, t));
    root.visible = !atWheel && power > 0.002;
    this.wrench.visible = power > 0.002;
    this.lamp.visible = power > 0.002;
    const catchIt = smooth(14, 16, t) * (1 - smooth(19.7, 22.1, t));
    const dip = smooth(19.5, 22.2, t) * (1 - smooth(25.5, 29.2, t));
    const point = smooth(23.7, 25.4, t) * (1 - smooth(27.2, 30, t));
    const twist = Math.sin(t * 6.51) * smooth(16, 17, t) * (1 - smooth(19.76, 20.55, t));
    const swim = Math.sin(t * 2.5) * (reduced ? 0 : 1);
    const reach = 0.081 * Math.cos(t * 2.42) * (reduced ? 0 : 1);
    const sway = 1 - (reduced ? 0.89 : 0);
    this.skin.opacity = 0.792 * power;
    root.position.set(
      1.183 + 0.07 * catchIt + 0.058 * swim - 0.21 * dip,
      1.027 + 1.67 * (1 - power) + 0.084 * swim - 0.514 * dip + 0.523 * point,
      -6.617 - 0.146 * catchIt + reach + 0.16 * dip,
    );
    root.rotation.set(-0.11 - 0.145 * dip + 0.07 * point, Math.PI - 0.459 + 0.167 * catchIt, -0.16 * swim, 'YXZ');
    this.face.root.rotation.set(
      -0.313 - 0.179 * catchIt + 0.82 * point,
      -0.13 + reach * 1.4 + 0.58 * catchIt,
      0.107 * twist * sway,
      'YXZ',
    );
    this.face.update(t, 1 / 60, -0.63 * catchIt, 0.77 * point, -dip, reduced);
    this.left.fit(
      0.322 - 0.195 * catchIt,
      0.49 + 0.074 * swim + 0.157 * catchIt,
      -0.356 - 0.065 * catchIt,
      0.068 + reach,
    );
    this.right.fit(
      -0.294 + 0.169 * catchIt + 0.076 * twist,
      0.521 + 0.07 * swim + 0.173 * catchIt + 0.438 * point,
      -0.373 - 0.126 * catchIt + 0.135 * point,
      0.514 * twist - 0.62 * catchIt - 0.94 * point,
    );
    root.updateMatrix();
    this.catchPoint.copy(this.left.tip).applyMatrix4(root.matrix);
    this.wrench.position.copy(this.right.tip);
    this.wrench.position.z -= 0.032;
    this.wrench.position.applyMatrix4(root.matrix);
    this.wrench.quaternion.copy(this.right.joints.palm.quaternion).premultiply(root.quaternion);
    this.wrench.scale.setScalar(power);
    this.lamp.position.copy(this.wrench.position);
    this.lamp.position.z += 0.168;
    this.lamp.intensity = 0.099 * power;
    // If he is at the wheel the tool works at a distance. The body never
    // materialises a second time, even during an intermediate handoff.
    if (atWheel) {
      this.rest.set(0.06 * Math.sin(t * 3.7), 0.129 + 0.08 * swim, -0.033);
      this.wrench.position.add(this.rest);
    }
  }
  dispose() {
    this.root.traverse((o) => {
      if (o instanceof T.Mesh) o.geometry.dispose();
    });
    this.wrench.geometry.dispose();
    this.skin.dispose();
    this.lamp.dispose();
    for (const o of [this.root, this.wrench, this.lamp]) o.removeFromParent();
  }
}
