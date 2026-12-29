import { Quaternion, Vector3 } from 'three';
import type { Arm } from '../../passengers/figure';

const reach = new Vector3(), axis = new Vector3(), pole = new Vector3();
const along = new Vector3(), across = new Vector3(), up = new Vector3();
const palm = new Quaternion(), rotation = new Quaternion();
const hand = new Vector3(), forearm = new Vector3();
const flex = (angle: number) => pole.copy(forearm).applyAxisAngle(axis, angle).dot(hand);

/** On the cushion a passenger has room to rest an elbow beside the coat.
 * With the wrist held fixed, all possible elbows lie on a circle around
 * the shoulder-to-wrist axis. Use the nearest point on that circle that
 * clears the waist. Preserve the hand's complete orientation, including
 * the independent thumb and finger contacts. */
export function bend(arm: Arm, seated: number, yaw: number) {
  if (seated < .001) return;
  const { upper, elbow, wrist, side } = arm;
  // The near sleeve comes towards the window as the torso turns.
  const width = .241 * (arm.palmScale ?? 1) - .091 * Math.max(0, -yaw * side - .21);
  pole.copy(elbow.position).applyQuaternion(upper.quaternion);
  const gap = width - side * (upper.position.x + pole.x);
  if (gap <= 0) return;
  palm.copy(upper.quaternion).multiply(elbow.quaternion);
  reach.copy(wrist.position).applyQuaternion(palm).add(pole);
  axis.copy(reach).normalize();
  along.copy(axis).multiplyScalar(axis.dot(pole));
  across.copy(pole).sub(along);
  up.crossVectors(axis, across);
  const span = Math.hypot(across.x, up.x);
  if (span < .001) return;
  const limit = Math.atan2(side * up.x, side * across.x);
  const target = (side * across.x + gap) / span;
  let angle = Math.sign(limit) * (Math.abs(limit) - Math.acos(Math.min(1, target)));

  // Close to a tall handle the wrist's range may run out before the
  // entire fold clears the side seam. Let the cloth take that pressure.
  palm.multiply(wrist.quaternion);
  hand.set(0, -1, 0).applyQuaternion(palm);
  forearm.copy(reach).sub(pole).normalize();
  if (flex(angle) < .284) {
    if (forearm.dot(hand) <= .284) return;
    let lo = 0, hi = angle;
    for (let j = 0; j < 9; j++) {
      const mid = (lo + hi) * .5;
      if (flex(mid) < .284) hi = mid;
      else lo = mid;
    }
    angle = lo;
  }
  upper.quaternion.premultiply(rotation.setFromAxisAngle(axis, angle * seated));
  wrist.quaternion.copy(upper.quaternion).multiply(elbow.quaternion).invert().multiply(palm);
}
