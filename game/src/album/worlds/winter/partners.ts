import * as T from 'three';
import { clamp, smooth } from '../../../core/math';
import type { Figure, Leg } from '../../../passengers/figure';
import { pose } from '../../../passengers/gestures';
import type { Point } from '../../../passengers/sculpt';
import { frame, motion, steel, type Glide, type Partner } from './sweep';

const { sin, cos, acos, hypot, atan2 } = Math;
const tilt = new T.Quaternion(),
  angles = new T.Euler();
const mark = new T.Vector3(),
  hand = new T.Vector3();

// Solve the knee in the plane from hip to runner. Orient the shoe
// separately so its heel never inherits the slope of the shin.
function push(leg: Leg, ankle: Glide['feet'][number], height: number, shadow: T.Vector3, f: Figure) {
  const { thigh, shin, shoe } = leg;
  const x = ankle.x - thigh.position.x,
    h = height - ankle.lift - steel,
    z = ankle.z;
  const a = -shin.position.y,
    b = -shoe.position.y,
    L = hypot(x, h, z);
  const aim = atan2(-z, hypot(x, h));
  const flex = acos(clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1));
  thigh.rotation.set(aim + flex, 0, atan2(x, h), 'ZXY');
  shin.rotation.set(-acos(clamp((L * L - a * a - b * b) / (2 * a * b), -1, 1)), 0, 0);
  tilt.setFromEuler(angles.set(ankle.pitch, ankle.yaw, 0, 'YXZ'));
  shoe.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert().multiply(tilt);
  mark.set(0, -steel, -0.029).applyQuaternion(tilt);
  mark.x += ankle.x;
  mark.y += steel + ankle.lift;
  mark.z += ankle.z;
  mark.applyMatrix4(f.root.matrix);
  shadow.set(mark.x, -mark.z, mark.y);
}

class Edge {
  private readonly glide = frame();
  private readonly coat = new T.Matrix4();
  private readonly target: Point = [0, 0, 0];
  private readonly swing: Point = [0, 0, 0];
  private readonly facing: Point = [0, 0, 0];
  private readonly brace: Point = [0, 0, 0];
  readonly arm;
  readonly shoulder = new T.Vector3();
  constructor(
    readonly f: Figure,
    readonly side: Partner,
  ) {
    this.arm = f.sleeves[side < 0 ? 1 : 0];
  }
  get pressure() {
    const { feet, bank } = this.glide;
    return (
      (Math.abs(feet[0].yaw) * (1 - smooth(0, 0.06, feet[0].lift)) +
        Math.abs(feet[1].yaw) * (1 - smooth(0, 0.06, feet[1].lift))) *
        2.89 +
      bank * 0.65
    );
  }
  place(t: number, elapsed: number, feet: T.Vector3[], quiet: boolean) {
    const { f, side } = this;
    const g = motion(t, side, this.glide);
    f.root.position.set(g.x, 0, g.z);
    f.root.rotation.set(0, g.yaw, 0);
    f.root.updateMatrix();
    f.hips.position.set(0, g.hip, 0);
    f.hips.rotation.set(0, 0, 0);
    f.hips.updateMatrix();
    push(f.legs[0], g.feet[0], g.hip, feet[side < 0 ? 0 : 2], f);
    push(f.legs[1], g.feet[1], g.hip, feet[side < 0 ? 1 : 3], f);

    const wind = t * 4.192 + side;
    const look = smooth(0.28, 0.89, cos(t * 1.09 - 0.914 * side * 0.33)) * (1 - smooth(0.08, 0.31, g.bank));
    const lean = 0.132 + 0.061 * g.flex + 0.017 * side;
    f.torso.rotation.set(
      -lean,
      0.067 * g.stroke + side * 0.136 * look,
      0.681 * g.bank - 0.034 * g.stroke,
      'ZXY',
    );
    f.torso.updateMatrix();
    f.head.rotation.set(
      lean - 0.045 - 0.114 * look * side + 0.031 * cos(wind),
      0.51 * g.bank + side * 0.842 * look,
      -0.193 * g.bank + 0.057 * side * look,
      'YXZ',
    );
    f.portrait.animate(t, elapsed, f.seed, 0.76 * look, 0, 0, look * side, quiet);
    f.extras.mufflerTail.rotation.set(
      0.11 * sin(wind) + 0.079 * cos(wind * 2.43),
      0.34 * g.bank + 0.13 * sin(wind * 0.63),
      0.199 * side,
    );
    this.coat.copy(f.root.matrix).multiply(f.hips.matrix).multiply(f.torso.matrix);
    this.shoulder.copy(this.arm.upper.position).applyMatrix4(this.coat);

    // The unlinked arm counters the pressure foot and opens out in the turn.
    const free = f.sleeves[side < 0 ? 0 : 1];
    const drift = 0.5 + 0.5 * sin(t * 1.192 + 0.22 * side);
    const dip = 0.815 - 0.359 * drift - 0.97 * g.bank + 0.082 * side * g.stroke;
    const fore = 0.123 * g.stroke * side + 0.046 + 0.043 * cos(t * 0.831);
    const length = 0.453 + 0.044 * drift + 0.018 * g.bank;
    const arc = Math.sqrt(length * length - fore * fore);
    this.target[0] = free.upper.position.x + side * arc * cos(dip);
    this.target[1] = free.upper.position.y - arc * sin(dip);
    this.target[2] = fore;
    this.brace[0] = side * 0.293;
    this.brace[1] = -0.173;
    this.brace[2] = 0.987;
    this.swing[0] = 0.071 - 0.28 * fore;
    this.swing[1] = -0.317 * side;
    this.swing[2] = (1.16 - dip) * side;
    pose(free, 1, this.target, this.brace, this.swing);
  }

  // Both sleeves finish at the same clasp, even as shoulders bank
  // at different angles. The wool and leather palms lie one above the other.
  clasp(mid: T.Vector3) {
    const { side, target, facing, brace } = this;
    hand.copy(mid);
    hand.y += side * 0.019;
    hand.applyMatrix4(this.coat.invert());
    facing[0] = 0.204;
    facing[1] = 0;
    facing[2] = -1.19 * side;
    hand.sub(mark.set(0, -0.079, 0).applyEuler(angles.set(...facing, 'ZYX')));
    hand.toArray(target);
    brace[0] = -0.53 * side;
    brace[1] = -1;
    brace[2] = 0.371;
    pose(this.arm, 1, target, brace, facing);
  }
}

export class Partners {
  private readonly a: Edge;
  private readonly b: Edge;
  private readonly meet = new T.Vector3();
  private previous = 0;
  constructor(
    readonly inner: Figure,
    readonly outer: Figure,
    readonly feet: T.Vector3[],
  ) {
    this.a = new Edge(inner, -1);
    this.b = new Edge(outer, 1);
  }
  get pressure() {
    return clamp(0.55 * this.a.pressure + 0.63 * this.b.pressure, 0, 1);
  }
  pose(t: number, reduced: boolean) {
    if (reduced) t = 0;
    const elapsed = clamp(t - this.previous, 0, 0.079);
    this.previous = t;
    this.a.place(t, elapsed, this.feet, reduced);
    this.b.place(t, elapsed, this.feet, reduced);
    const yaw = this.inner.root.rotation.y;
    const ahead = 0.167 + 0.04 * sin(1.09 * t);
    const mid = this.meet.copy(this.a.shoulder).lerp(this.b.shoulder, 0.5);
    mid.x -= sin(yaw) * ahead;
    mid.z -= cos(yaw) * ahead;
    mid.y -= 0.223 - 0.042 * cos(1.09 * t);
    this.a.clasp(mid);
    this.b.clasp(mid);
  }
}
