import { Matrix4, Vector3, type Group, type Mesh } from 'three';
import { lerp, smooth } from '../core/math';
import { boardingArm } from '../bus/driver';
import { frontLine } from '../borough/landing';
import { stepRail } from '../bus/footboard';
import { armLength, sleeveCut } from './watch';

type Arm = ReturnType<typeof boardingArm>;

/** Reach in the coach's frame. Looking around only turns the head. The
 * hand stays wrapped around the same length of brass as the body passes
 * underneath it, and the opposite hand takes hold on the return journey. */
export class StepSupport {
  private arms = new Map<number, Arm>();
  private acting?: Arm;
  private readonly rail = stepRail;
  private readonly eye = new Vector3();
  private readonly shoulder = new Vector3();
  private readonly elbow = new Vector3();
  private readonly wrist = new Vector3();
  private readonly axis = new Vector3();
  private readonly elbowPlane = new Vector3();
  private readonly right = new Vector3();
  private readonly x = new Vector3();
  private readonly z = new Vector3();
  private readonly frame = new Matrix4();

  clear() {
    if (this.acting) this.acting.root.visible = false;
    this.acting = undefined;
  }

  private fit(node: Group, start: Vector3, end: Vector3) {
    const { x, axis, z, right, frame } = this;
    axis.subVectors(end, start).normalize();
    z.crossVectors(right, axis).normalize();
    x.crossVectors(axis, z);
    node.quaternion.setFromRotationMatrix(frame.makeBasis(x, axis, z));
    node.position.copy(start);
    node.scale.y = armLength / sleeveCut;
  }

  hold(body: Group, eye: Vector3, leaving: boolean, clock: number) {
    const { rail, shoulder, wrist, elbow, axis, frame, elbowPlane } = this;
    const here = this.eye.copy(eye).applyMatrix4(frame.copy(body.matrixWorld).invert());
    const s = here.x - rail.x - (1 - smooth(0.2, 0.53, here.x)) * Math.max(0, here.z + 4.28);
    const side = leaving ? -1 : 1;
    const t = -side * s;
    if (t < -1.32 || t > 1.168) return this.clear();
    if (this.acting?.side !== side) {
      this.clear();
      let arm = this.arms.get(side);
      if (!arm) {
        arm = boardingArm(side);
        this.arms.set(side, arm);
        body.add(arm.root);
      }
      this.acting = arm;
      arm.root.visible = true;
    }
    const { glove, upper, lower, watch } = this.acting;
    const tip = glove.root;
    watch?.set(clock);

    const rise = smooth(-1.32, -0.44, t) * (1 - smooth(0.322, 1.168, t));
    const open = 1 - smooth(-0.483, -0.26, t) * (1 - smooth(0.208, 0.397, t));
    // Turn the chest at the windscreen. Keep the shoulder below and
    // slightly behind the eye as the fingers come around the post.
    const square = smooth(-0.74, 0.052, s);
    shoulder.set(here.x + side * (0.152 - 0.112 * square), here.y - 0.27, here.z - 0.036 - 0.139 * square);
    const yaw = Math.atan2(shoulder.x - rail.x, Math.max(0.19, shoulder.z - rail.z)) - side * 0.326;
    const c = Math.cos(yaw),
      sn = Math.sin(yaw);
    this.right.set(c, 0, -sn);
    tip.rotation.set(-0.56 * (1 - rise), yaw, side * 0.16 * (1 - rise), 'YXZ');
    const peel = side * 0.02 * open;
    const fromAisle = s < 0;
    const spare = Math.max(0, t < 0 ? -t - 0.389 : t - 0.347);
    const arc = spare ** 2 / (spare + 0.104);
    tip.position.set(
      rail.x + c * peel + (fromAisle ? -0.48 : 1.24) * arc,
      lerp(here.y - 0.848, rail.grasp, rise),
      rail.z - sn * peel + (fromAisle ? 1.35 : 0.57) * arc,
    );
    // When walking beside the bus, the lowered arm still follows the body.
    tip.position.z += (here.z - frontLine) * smooth(.61, 1.092, s);
    glove.pose(open, 0);
    wrist
      .set(side * 0.037, -0.039, 0.094)
      .applyQuaternion(tip.quaternion)
      .add(tip.position);

    // Let the shoulder roll forward for the very last part of a reach.
    // Both sections of the wool sleeve keep their actual length.
    let span = axis.subVectors(wrist, shoulder).length();
    axis.normalize();
    const limit = 2 * armLength - 0.008;
    if (span > limit) {
      shoulder.addScaledVector(axis, span - limit);
      span = limit;
    }
    elbowPlane.set(side * 0.054, -1, 0.64);
    elbowPlane.addScaledVector(axis, -elbowPlane.dot(axis)).normalize();
    elbow
      .lerpVectors(shoulder, wrist, 0.5)
      .addScaledVector(elbowPlane, Math.sqrt(armLength * armLength - span * span * 0.25));
    this.fit(upper, shoulder, elbow);
    this.fit(lower, elbow, wrist);
  }

  dispose() {
    this.clear();
    for (const arm of this.arms.values()) {
      arm.root.removeFromParent();
      arm.root.traverse(o => {
        if ((o as Mesh).isMesh) (o as Mesh).geometry.dispose();
      });
    }
    this.arms.clear();
  }
}
