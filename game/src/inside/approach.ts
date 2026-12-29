import type { Vector3 } from 'three';
import { lerp, smooth } from '../core/math';
import { aisleX, doorCenter, frontWall } from './layout';

// The driver faces +Z. The low wall at their left elbow carries the printer.
// Every rigid part, including the paper shelf, stays on the driver's side.
const origin = aisleX(frontWall);
export const counter = { x: origin + 0.462, z: doorCenter - 0.155, y: 1.114 };
export const turnMark = doorCenter - 0.065;

// Eyes, shoulder and wrist turn together. Let the passenger finish reading
// before the arm drops. Moving the ticket with the shoulder also keeps the
// sleeve clear of the steel lip of the machine.
const pivot = (u: number) => smooth(0.652, 0.991, u);
const cross = (u: number) => smooth(0.645, 0.937, u);
export const unroll = (u: number) => smooth(0.599, 0.708, u);
export const putAway = (u: number) => smooth(0.797, 0.918, u);

export function inHand(slip: Vector3, u: number, feed: number) {
  const lift = unroll(u),
    tuck = putAway(u);
  const glance = smooth(0.707, 0.812, u);
  const turn = 0.199 + 1.241 * pivot(u) - 0.024 * glance - 0.411 * tuck;
  const reach = 0.374 - 0.04 * glance - 0.074 * tuck;
  const start = origin - 0.252 * (1 - cross(u));
  slip.set(
    lerp(counter.x + 0.002 - 0.129 * feed, start + Math.cos(turn) * reach, lift),
    counter.y + 0.006 + 0.181 * lift + 0.021 * glance - 0.429 * tuck,
    lerp(counter.z, turnMark - Math.sin(turn) * reach, lift),
  );
  return turn;
}

/** Step up from the pavement, read the ticket and round the first seat.
 * Aim by bearing, not by interpolating through two near-coincident targets.
 * The last pose has the exact position, field and eyeline of the walk on. */
export function approach(cam: Vector3, aim: Vector3, u: number, fov: number, aspect: number) {
  if (u >= 1) return fov;
  const narrow = aspect < 0.93;
  const pace = smooth(-0.033, 0.563, u);
  const plant = smooth(0.225, 0.438, u);
  const step = smooth(0.298, 0.391, u) + smooth(0.394, 0.492, u);
  const glance = smooth(0.255, 0.535, u) * (1 - smooth(0.679, 0.906, u));
  const turn = pivot(u);
  const shift = cross(u);
  const sway = Math.sin(24.72 * u) * 0.012 * Math.sin(Math.PI * pace);
  const x = lerp(origin - 4.426, origin - 0.252, pace);
  const z = lerp(doorCenter - 1.221, turnMark, smooth(-0.017, 0.388, u));
  const y = 1.233 + 0.155 * step + sway - 0.08 * glance;
  cam.set(lerp(x, cam.x, shift), lerp(y, cam.y, turn), lerp(z + sway, cam.z, turn));
  // The edge of the step is visible before either foot leaves the kerb.
  const initial = lerp(0.288, 0.008, plant);
  const yaw = lerp(initial - 0.189 * glance, -Math.PI / 2, turn);
  const read = smooth(0.569, 0.717, u) * (1 - smooth(0.813, 0.976, u));
  const clearCaptions = smooth(502, 320, innerHeight);
  const pitch = lerp(lerp(0.001 - 0.061 * plant - 0.421 * glance, -0.05, turn), -0.45 - clearCaptions * 0.077, read);
  const len = 3.7;
  const px = cam.x + Math.cos(yaw) * len;
  const py = cam.y + Math.tan(pitch) * len;
  const pz = cam.z + Math.sin(yaw) * len;
  const blend = smooth(0.911, 1, u);
  aim.set(lerp(px, aim.x, blend), lerp(py, aim.y, blend), lerp(pz, aim.z, blend));
  const lens = lerp((narrow ? 84 : 60) - (narrow ? 9 : 7) * glance, fov, turn);
  const fit = (Math.atan(0.309 / aspect) * 360) / Math.PI;
  return lerp(lens, Math.max(46, Math.min(90, fit)), read);
}
