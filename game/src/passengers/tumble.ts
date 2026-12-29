import { type Object3D, Bone, Matrix4, Quaternion, Vector3, type SkinnedMesh } from 'three';
import { saloonLine } from '../bus/runner';
import type { BusModel } from '../bus/model';
import { clamp, lerp, smooth } from '../core/math';
import type { Figure } from './figure';

const { abs, min, max, exp, ceil } = Math;
const axis = new Vector3(1, 0, 0);
const up = new Vector3(0, 1, 0);
const correction = new Quaternion();
const matrix = new Matrix4();
const offset = new Vector3();

// The rim clears the last double bench before the axle. Delay the
// sideways movement by the distance from the cheek to the rim.
function runner(z: number) {
  return saloonLine(z - 0.061);
}

function relative(point: Vector3, frame: Bone, root: Figure['root']) {
  for (let cur: Object3D | null = frame; cur; cur = cur.parent) {
    point.multiply(cur.scale).applyQuaternion(cur.quaternion).add(cur.position);
    if (cur === root) break;
  }
  return point;
}

/**
 * The Horseman attached one of the post office's retractable twine spools
 * to his uniform. It only winds up while the coach holds a steady course.
 * All distances and velocities here are relative to the cabin.
 */
export class Tumble {
  private head: Bone;
  private shape: ArrayLike<number>;
  private from = new Vector3();
  private grip = new Vector3();
  private seat = new Vector3();
  private start = new Quaternion();
  private normal = new Quaternion();
  private elapsed = 0;
  private rise = -1;
  private safety = 0;
  private lateral = 0;
  private forward = 0;
  private vertical = 0;
  private grounded = false;
  private onDeck = false;
  private radius = 0.233;
  private roll = 0;
  private floor = 0;
  private finger: Bone;
  private sound: () => void;
  get progress() {
    return min(1, (this.safety + max(0, this.rise)) / 3.2);
  }

  constructor(
    private actor: Figure,
    coach: BusModel,
    dropSound: () => void,
  ) {
    const p = (this.head = actor.extras.pumpkin);
    this.sound = dropSound;
    this.floor = coach.floorY + 0.013;
    this.finger = actor.sleeves[actor.seatSide < 0 ? 1 : 0].wrist;
    const mesh = p.children.find((c) => (c as SkinnedMesh).isSkinnedMesh) as SkinnedMesh;
    this.shape = mesh.geometry.attributes.position.array;
    coach.cabin.attach(p);
    p.quaternion.normalize();
    this.from.copy(p.position);
    this.start.copy(p.quaternion);
    // Along the empty bay the crown passes in front of the ridge of
    // the seat. The fore-and-aft movement comes from the bus thereafter.
    this.seat.copy(actor.root.position);
    this.seat.z -= this.seat.z > 0.38 ? 0.049 : 0.263;
    this.seat.x = saloonLine(this.seat.z);
    this.vertical = 0.738;
  }

  // The felt brim and stem have a different radius from the cheeks.
  // Project the actual mesh onto the deck normal at the current spin.
  private support() {
    const { quaternion, scale } = this.head;
    const m = matrix.makeRotationFromQuaternion(quaternion).elements;
    const a = m[1] * scale.x,
      b = m[5] * scale.y,
      c = m[9] * scale.z;
    const v = this.shape;
    let height = 0;
    for (let i = 0; i < v.length; i += 3) {
      const x = v[i] * a + v[i + 1] * b + v[i + 2] * c;
      if (x < height) height = x;
    }
    return -height;
  }

  // The narrow runner arrests the crosswise spin, leaving a roll
  // about the axle direction. The small lateral component is a skid.
  private spin(t: number) {
    this.head.quaternion.setFromAxisAngle(axis, this.roll);
    if (t < 0.493)
      this.head.quaternion.multiply(correction.copy(this.start).slerp(this.normal, smooth(0.02, 0.493, t)));
  }

  private floorRoll(dt: number, across: number, along: number) {
    const p = this.head,
      x = p.position.x,
      z = p.position.z;
    const t = this.elapsed;
    const pull = smooth(0.596, 0.919, this.safety);
    // Rind on wool, followed by a critically damped draw to the seat.
    const spring = 4.97 * pull;
    const dx = this.seat.z - z;
    const acceleration = along * (this.onDeck ? 0.72 : 0.18) * (1 - pull) + spring * spring * dx;
    this.forward = clamp((this.forward + dt * acceleration) * exp(-dt * (1.21 + 1.77 * spring)), -5.57, 5.57);
    const centre = runner(z);
    this.lateral =
      (this.lateral + dt * (across * (0.367 - 0.303 * pull) - (0.9 + pull * 62) * (x - centre))) *
      exp(-dt * (2.72 + 13 * pull));
    const end = z + dt * this.forward;
    p.position.z = clamp(end, -3.262, 3.669);
    if (end !== p.position.z) {
      if (abs(this.forward) > 1.28) this.sound();
      this.forward *= -0.396;
    }
    // Keep a corridor between the handposts, pairs of seats and the
    // luggage lockers. The rear bays are single seats.
    const z1 = p.position.z;
    const centre1 = runner(z1);
    const rear = smooth(2.343, 2.72, z1) * (1 - smooth(3.57, 3.99, z1));
    const bend = smooth(2.16, 2.32, z1) * (1 - smooth(2.51, 2.758, z1));
    const width = (0.018 + 0.056 * rear) * (1 - 0.96 * bend);
    const side = x - centre + dt * this.lateral;
    p.position.x = centre1 + clamp(side, -width, width);
    if (abs(side) > width) this.lateral *= -0.384;
    this.roll += this.onDeck ? (z1 - z) / this.radius : dt * 2.91;
    this.spin(t);
    if (!this.grounded) {
      this.vertical -= 9.81 * dt;
      p.position.y += this.vertical * dt;
    }
    const surface = this.floor + this.support();
    if (this.grounded || p.position.y <= surface) {
      p.position.y = surface;
      if (!this.grounded) {
        this.onDeck = true;
        if (this.vertical < -1.28) this.sound();
        this.vertical *= -0.297;
        this.grounded = this.vertical < 0.31;
      }
    }
    if (this.safety >= 2.274 && abs(this.seat.z - p.position.z) < 0.17 && t > 1.5) {
      this.rise = 0;
      this.from.copy(p.position);
      this.start.copy(p.quaternion);
    }
  }

  private reelIn() {
    const a = this.actor,
      p = this.head,
      k = this.rise / 0.926;
    const target = relative(offset.set(0, 0.928, 0), a.torso, a.root);
    const slide = smooth(0.497, 0.981, k);
    const lift = smooth(0, 0.718, k);
    p.position.set(
      lerp(this.from.x, target.x, slide),
      lerp(this.from.y, target.y, lift) + 0.047 * smooth(0.395, 0.699, k) * (1 - smooth(0.706, 1, k)),
      lerp(this.from.z, target.z, smooth(0.568, 0.988, k)),
    );
    this.normal.copy(a.root.quaternion).multiply(a.hips.quaternion).multiply(a.torso.quaternion);
    correction.setFromEuler(a.head.rotation);
    this.normal.multiply(correction);
    p.quaternion.slerpQuaternions(this.start, this.normal, smooth(0.033, 0.96, k));
    p.position.y = max(p.position.y, this.floor + this.support());
  }

  private line() {
    // Both endpoints live in moving frames. The lanyard is skinned to
    // the coat and stays inside the spool while the head is on.
    const a = this.actor,
      twine = a.extras.lanyard;
    a.reel = smooth(0.316, 0.77, this.elapsed) * (1 - smooth(0.096, 0.535, this.rise));
    const hand = relative(this.grip.set(-a.seatSide * 0.063, 0.065, 0), this.finger, a.root);
    const point = relative(offset.set(0, 0.722, 0), a.torso, a.root);
    hand.lerp(point, 1 - a.reel);
    point.copy(this.head.position);
    for (const bone of [a.root, a.hips, a.torso]) {
      correction.copy(bone.quaternion).invert();
      point.sub(bone.position).applyQuaternion(correction).divide(bone.scale);
      hand.sub(bone.position).applyQuaternion(correction).divide(bone.scale);
    }
    twine.position.copy(hand);
    point.sub(hand);
    twine.scale.y = max(0.0001, point.length());
    twine.quaternion.setFromUnitVectors(up, point.normalize());
  }

  step(dt: number, across: number, along: number) {
    const p = this.head;
    const n = max(1, ceil(dt * 120)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      const t = (this.elapsed += h);
      if (this.rise >= 0) {
        this.rise += h;
        this.reelIn();
        if (this.rise >= 0.926) {
          this.stow();
          return true;
        }
      } else {
        if (abs(across) < 1.5 && abs(along) < 1.9) this.safety = min(2.274, this.safety + h);
        else this.safety = max(0, this.safety - 2 * h);
        if (t < 0.345) {
          const u = 1 - (1 - t / 0.345) ** 2;
          p.position.x = lerp(this.from.x, this.seat.x, u);
          p.position.z = lerp(this.from.z, this.seat.z, u);
          this.vertical -= 9.81 * h;
          p.position.y += this.vertical * h;
          this.roll += h * 2.91;
          this.spin(t);
        } else this.floorRoll(h, across, along);
      }
    }
    this.line();
    return false;
  }

  stow() {
    const a = this.actor,
      p = this.head;
    a.torso.add(p);
    p.position.set(0, 0.928, 0);
    p.rotation.copy(a.head.rotation);
    p.scale.setScalar(1);
    a.reel = 0;
    const string = a.extras.lanyard;
    string.scale.y = 0.001;
    string.position.set(0, 0.712, 0);
  }
}
