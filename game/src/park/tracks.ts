import * as T from 'three';
import { Beat } from '../world/footfall';
import { streetLevel } from '../borough/streets';
import { paths, type XZ } from './chart';

// Sew ordered centerline fragments at identical junctions. The branch
// to Terrace Drive rejoins from the south and is not part of the circuit.
function join(name: string, start: number) {
  const parts = paths.filter((p) => p.name === name).map((p) => p.points);
  const points = parts.find((p) => Math.abs(p[0][1] - start) < 0.2)!.slice();
  for (;;) {
    const [x, z] = points[points.length - 1];
    const next = parts.find((q) => q[0][0] === x && q[0][1] === z);
    if (!next || points.length > 1200) break;
    points.push(...next.slice(1));
  }
  return points;
}

export class Course {
  readonly length: number;
  private readonly path: T.CatmullRomCurve3;
  constructor(points: XZ[]) {
    const cp = points.filter(([x, z], j) => !j || Math.hypot(x - points[j - 1][0], z - points[j - 1][1]) > 0.044);
    // Split long straights before smoothing a corner. Two sparse, 200 m
    // centerline records would otherwise bow out beyond the bank.
    const keep: T.Vector3[] = [];
    for (let j = 0; j < cp.length - 1; j++) {
      const [x, z] = cp[j],
        [a, b] = cp[j + 1],
        n = Math.ceil(Math.hypot(a - x, b - z) / 5);
      for (let i = 0; i < n; i++) keep.push(new T.Vector3(x + ((a - x) * i) / n, 0, z + ((b - z) * i) / n));
    }
    const [x, z] = cp[cp.length - 1];
    keep.push(new T.Vector3(x, 0, z));
    this.path = new T.CatmullRomCurve3(keep);
    this.path.arcLengthDivisions = keep.length * 6;
    this.length = this.path.getLength();
  }
  // Only sample terrain for someone close enough to draw.
  private readonly center = new T.Vector3();
  near(d: number, x: number, z: number, r: number) {
    const p = this.path.getPointAt(d / this.length, this.center);
    return (p.x - x) ** 2 + (p.z - z) ** 2 < r * r;
  }
  at(d: number, side = 0) {
    const s = Math.max(0, Math.min(1, d / this.length));
    const p = this.path.getPointAt(s),
      v = this.path.getTangentAt(s);
    const x = p.x - side * v.z,
      z = p.z + side * v.x;
    const y = streetLevel(x, z),
      yaw = Math.atan2(-v.x, -v.z);
    const slope = Math.atan(streetLevel(x + 0.5 * v.x, z + 0.5 * v.z) - streetLevel(x - 0.5 * v.x, z - 0.5 * v.z));
    return { x, y, z, yaw, slope };
  }
}

export const drive = new Course(join('EAST DR', -77.4));
export const runLoop = new Course(join('RESERVOIR LOOP', -2238.1));
const link = (s: number, length: number, side: number) => Beat.trail(length, (d) => drive.at(s + d, side));
export const dogs = [
  link(15, 88, -3.7),
  link(773, 64, -3.7),
  link(2409, 108, -3.7),
  link(2695, 88, -3.7),
  link(2965, 141, -3.7),
];
