import { lerp, smooth } from '../core/math';

// Shared survey for ground, water and the structures that span both.
export const seaLevel = -58;
export const upperLanding = {
  channel: 7.7, deck: -0.678, column: 13.947,
  post: (j: number) => -4.538 + j * 3.066,
  footings: [-3.005, 3.127, 9.259, 15.391],
};
export const fruitLine = { crossing: 680, height: -29.76 };
export const nightLift = { crossing: 780, shore: -41.436 };
export const mooring = { deck: 1.917, post: 2.883, hook: 2.135, edge: 1.294, berth: 2.884 };
const { sin, cos } = Math;
// Dressed stone follows the shape of the rock underneath the landing.
export const quayEdge = (x: number) => 9.142 - 0.031 * Math.max(0, Math.abs(x) - 4.62) ** 2;
/** Distance from the flight centre to the edge of the navigable water.
 * The route is over a winding river at first, crosses an open bay on
 * the coast and follows a deep glacial cut on the way to the night shift. */
export function riverEdge(zone: number, s: number, side: number) {
  if (zone === 1)
    return 132 + 28 * sin(0.019 * s + 2.09 * side) + 14 * cos(0.031 * s + side) + 8 * sin(s * 0.063)
      + 178 * Math.max(0, sin(0.0103 * s - 1.331 * side));
  const bend = 7.9 * sin(s * 0.0231) + 4.8 * sin(s * 0.0414 + 0.21);
  const shallows = 2.78 * cos(s * 0.081 - side * 0.67) + 1.78 * sin(0.117 * s);
  const shore = side * bend + shallows + (zone === 2 ? 37 + 8 * sin(0.034 * s) : 23 + 3 * cos(s * 0.036));
  // Make room for the quay and its low-tide shelf on both banks.
  const bay = smooth(1084, 1154, s) * smooth(1304, 1199, s);
  return lerp(shore, 67.2 + side * bend * 0.41 + shallows, bay);
}
export type Shade = [x: number, z: number, width: number, depth: number];
export type Village = {
  kind: 'sails' | 'sluice' | 'cottages' | 'ridge' | 'station';
  scale: number;
  shadows?: Shade[];
};
export type Landing = { x: number; z: number; yaw: number; posts: [number, number][] };
export type Shoal = {
  x: number; z: number; w: number; d: number; yaw: number; height: number;
  rim?: [number, number][];
  village?: Village;
  landing?: Landing;
  outfall?: [number, number];
};
