import * as T from 'three';
import { clamp, lerp, smooth } from '../core/math';
import { Paint, PI } from './art';
import { felt } from './tailoring';
import { sock } from './livery';
import { stepLength } from './quays';

// Compact piston legs, with a hinge that folds behind the ankle.
// The shank and breeches turn separately. Both are built along local +Y.
const axis = new T.Vector3(0, 1, 0);
const hipAt = 0.252;
const shank = 0.113,
  upper = 0.191;

function limb() {
  const shin = new Paint(),
    thigh = new Paint();
  shin.b.cyl(.033,.031,shank,'#966035',[0,shank*.5,0],undefined,14);
  for (const y of [.029,.059,.087]) shin.b.cyl(.04,.04,.009,'#dea453',[0,y,0],undefined,12);
  shin.b.ball(.052,'#0e3540',[0,shank,0],1,12);
  thigh.b.cyl(.069,.051,upper,'#174958',[0,upper*.5,0],undefined,14);
  thigh.b.cyl(.064,.063,.018,'#dc9948',[0,.06,0],undefined,14);
  thigh.b.cyl(.046,.046,.128,'#975f38',[0,.008,0],[0,0,PI/2],14);
  thigh.b.cyl(.032,.032,.132,'#efb765',[0,.008,0],[0,0,PI/2],14);
  return { shin: felt(shin), thigh: felt(thigh) };
}

const maxPitch = 0.64,
  count = 72;
// Support height of the actual boot mesh for every angle in a stride.
// Compute once, then interpolate. The boots on either side share a sole.
function heights(foot: T.Group) {
  const sole = new Float32Array(count + 1);
  const p = (foot.children[0] as T.Mesh).geometry.attributes.position;
  for (let i = 0; i <= count; i++) {
    const a = ((2 * i) / count - 1) * maxPitch;
    const c = Math.cos(a),
      s = Math.sin(a);
    let lowest = Infinity;
    for (let k = 0; k < p.count; k++) lowest = Math.min(lowest, p.getY(k) * c - p.getZ(k) * s);
    sole[i] = lowest;
  }
  return sole;
}
let cached: ReturnType<typeof limb> | undefined;
let heel: Float32Array | undefined;
function direct(part: T.Group, from: T.Vector3, to: T.Vector3, len: number, dir: T.Vector3) {
  part.position.copy(from);
  dir.subVectors(to, from);
  const distance = dir.length();
  part.scale.y = distance / len;
  if (distance > 0.0001) part.quaternion.setFromUnitVectors(axis, dir.multiplyScalar(1 / distance));
}
export class Leg {
  readonly foot: T.Group;
  readonly shin: T.Group;
  readonly thigh: T.Group;
  private hip = new T.Vector3();
  private ankle = new T.Vector3();
  private knee = new T.Vector3();
  private dir = new T.Vector3();
  private bend = new T.Vector3();
  private heel: Float32Array;
  constructor(
    parent: T.Group,
    readonly side: number,
  ) {
    const parts = (cached ??= limb());
    this.foot = sock(side);
    this.heel = heel ??= heights(this.foot);
    this.shin = parts.shin.clone();
    this.thigh = parts.thigh.clone();
    parent.add(this.foot, this.shin, this.thigh);
  }
  bendTo(torso: T.Group) {
    const { hip, knee, ankle, dir, bend, foot } = this;
    hip
      .set(this.side * 0.115, hipAt, 0.013)
      .applyQuaternion(torso.quaternion)
      .add(torso.position);
    ankle.set(0, 0.069, -0.014).applyQuaternion(foot.quaternion).add(foot.position);
    const d = Math.max(0.0001, dir.subVectors(hip, ankle).length());
    dir.multiplyScalar(1 / d);
    // The upper joint can tuck into the coat. Fold back as the leg
    // shortens, and ease towards a straight line at full extension.
    const along = clamp((d * d + shank * shank - upper * upper) / (2 * d), 0.027, shank);
    const out = Math.sqrt(Math.max(0, shank * shank - along * along));
    bend.set(0, 0.14, 1);
    bend.addScaledVector(dir, -dir.dot(bend)).normalize();
    knee.copy(ankle).addScaledVector(dir, along).addScaledVector(bend, out);
    knee.y = Math.max(knee.y, ankle.y + 0.029);
    direct(this.shin, ankle, knee, shank, dir);
    direct(this.thigh, knee, hip, upper, dir);
  }
  stride(phase: number, speed: number, pace: number, run: number, air: number) {
    const stride = stepLength(speed);
    const reach = Math.min(0.38 + 0.061 * run, 1.075 * stride);
    const contact = reach / stride;
    const u = clamp((phase - contact) / (2 - contact), 0, 1);
    const swing = Math.sin(PI * u);
    const follow = reach * 0.59 * u * (1 - u) * (1 - 2 * u);
    const push = smooth(0.715 * contact, contact, phase) * (1 - smooth(0.18, 0.57, u));
    const pitch = pace * (-(0.23 + 0.101 * run) * push + 0.19 * swing * smooth(0.39, 0.74, u)) - air * 0.32;
    const f = (1 + pitch / maxPitch) * count * 0.5,
      bin = Math.floor(f);
    const floor = lerp(this.heel[bin], this.heel[bin + 1], f - bin);
    const step = phase <= contact ? phase * stride : reach * (1 - smooth(0, 1, u)) + follow;
    // The toe is the pivot late in the push. The moving ankle and the
    // flexing knee stay attached through a brake, a leap or a landing.
    const pivot = 0.176 * (1 - Math.cos(pitch)) + 0.025 * Math.sin(pitch);
    const z = step - reach * (0.411 - 0.057 * run) - pivot;
    this.foot.position.set(
      this.side * (0.116 + 0.018 * air),
      0.001 - floor + pace * Math.pow(swing, 1.45) * (0.085 + 0.038 * run) + air * 0.116,
      pace * z + air * 0.161,
    );
    this.foot.rotation.set(pitch, -this.side * (0.14 + 0.18 * air), 0, 'YXZ');
  }
}
