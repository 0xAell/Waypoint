// Measure addresses along the carpet. A curved section is an honest
// twelve metres from seam to seam, just like a straight one. The coach
// and the first print are on the same tangent.
export const span = 12;
const sweepAngle = .51;
const curvature = sweepAngle / span;
export const swingWidth = 2 * (1 - Math.cos(sweepAngle)) / curvature;
const plan = [0,1,-1,0,-1,1,0,0,1,-1,-1,1,0,1,-1,0,0,-1,1,0];
export const sweep = (bay: number) => bay < 0 ? 0 : plan[bay % plan.length] * curvature;

/** Local right, up and forward use +X, +Y and -Z. Keep distances
 * across the deck perpendicular even on the outer rail. */
export function onCurve(k: number, x: number, z: number) {
  if (!k) return { x, z, yaw: 0 };
  const yaw = k * z;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return { x: (1 - c) / k + x * c, z: (1 / k - x) * s, yaw };
}

const join = { x: 0, z: span / 2, yaw: 0 };
const joints = plan.map((_,i) => {
  const start = { ...join };
  const { x, z, yaw } = onCurve(sweep(i), 0, -span);
  const c = Math.cos(start.yaw), s = Math.sin(start.yaw);
  join.x += x*c + z*s;
  join.z += z*c - x*s;
  join.yaw += yaw;
  return start;
});
const period = join.z - span / 2;

/** A run ends parallel to its start. Lookups stay constant time and
 * do not depend on which arches are currently in memory. */
export function gallery(metres: number, side = 0) {
  if (metres <= span / 2) return { x: side, z: -metres, yaw: 0 };
  const bay = Math.floor((metres + span / 2) / span);
  const start = joints[bay % plan.length];
  const { x,z,yaw } = onCurve(sweep(bay),side,bay*span - span/2 - metres);
  const c = Math.cos(start.yaw), s = Math.sin(start.yaw);
  return {
    x: start.x + x*c + z*s,
    z: start.z + Math.floor(bay / plan.length) * period + z*c - x*s,
    yaw: start.yaw + yaw,
  };
}

export const origin = (bay: number) => -gallery(bay * span).z;

// A constant-speed walker on the inside rail passes posts faster. If a
// stride straddles a joint, charge each part at the right radius.
export function along(m: number, side: number, stride: number) {
  const bay = Math.floor(m/span+.5);
  const rate = 1 - sweep(bay)*side;
  const end = bay*span + Math.sign(stride)*span/2 - m;
  if (Math.abs(stride) <= Math.abs(end*rate)) return stride/rate;
  return end + (stride - end*rate)/(1 - sweep(bay+Math.sign(stride))*side);
}
