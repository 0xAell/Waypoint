import * as T from 'three';
import { clamp, smooth } from '../core/math';
import { pack } from './packing';

// The sleeve cap is stitched to the coat. A long reach can carry the
// shoulder joint well forward of the seam. Bias the upper rings back to
// the shoulder seam while leaving the arm bones, braid and elbow alone.
export function sewnSleeve(upper: T.Group, side: number) {
  const cloth = pack((upper.children[0] as T.Mesh).geometry);
  const p = cloth.attributes.position as T.BufferAttribute;
  const n = cloth.attributes.normal as T.BufferAttribute;
  p.setUsage(T.DynamicDrawUsage);
  n.setUsage(T.DynamicDrawUsage);
  cloth.computeBoundingSphere();
  cloth.boundingSphere!.radius += 0.42;
  const weights: Array<{
    k: number;
    x: number;
    y: number;
    z: number;
    u: number;
    v: number;
    w: number;
    amount: number;
    slope: number;
  }> = [];
  for (let k = 0; k < p.count; k++) {
    const y = p.getY(k);
    if (y >= 0.045) continue;
    const v = clamp((y + 0.033) / 0.078, 0, 1);
    weights.push({
      k,
      x: p.getX(k),
      y,
      z: p.getZ(k),
      u: n.getX(k),
      v: n.getY(k),
      w: n.getZ(k),
      amount: 1 - v * v * (3 - 2 * v),
      slope: (-6 * v * (1 - v)) / 0.078,
    });
  }
  const inside = new T.Quaternion(),
    shift = new T.Vector3(),
    normal = new T.Vector3();
  let sewn = false;
  return (distance: number, breath: number) => {
    if (!sewn && distance <= 0) return;
    sewn = distance > 0;
    inside.copy(upper.quaternion).invert();
    shift
      .set(0.18 * side, 0.998 + breath, -0.111)
      .sub(upper.position)
      .applyQuaternion(inside)
      .divide(upper.scale)
      .multiplyScalar(smooth(0, 0.057, distance));
    for (const { k, x, y, z, u, v, w, amount, slope } of weights) {
      p.setXYZ(k, x + amount * shift.x, y + amount * shift.y, z + amount * shift.z);
      // Inverse-transpose the normal with the local shear of the fabric.
      normal.set(u, (v - slope * (u * shift.x + w * shift.z)) / (1 + slope * shift.y), w).normalize();
      n.setXYZ(k, normal.x, normal.y, normal.z);
    }
    p.needsUpdate = n.needsUpdate = true;
  };
}
