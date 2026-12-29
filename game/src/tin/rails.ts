import { phase, sign, stations, type Stop } from './routes';

export type RailPoint = { x: number; z: number; s: number };
export type Bogie = { x: number; z: number; yaw: number; travel: number; speed: number };
const inc = 18;
const depot = 2.195;
const outer = 4.784;
const corner = 4.028;
const branchX = 1.84;
const bendZ = 1.148;
const stopZ = -0.32;
const approach = 1.12;

// Sample the stamped routes once. The lengths drive wheel rotation and
// the tangent for the heading comes from the very line the player sees.
function makeTrack(stop: Stop) {
  const [dest, z] = sign[stop];
  const side = Math.sign(dest);
  const x = Math.abs(dest);
  const points: RailPoint[] = [{ x: 0, z: depot, s: 0 }];
  let s = 0;
  function path(bx: number, bz: number, cx: number, cz: number, dx: number, dz: number) {
    const a = points[points.length - 1];
    for (let i = 1; i <= inc; i++) {
      const t = i / inc,
        r = 1 - t;
      const coord = (start: number, b: number, c: number, d: number) =>
        r * r * r * start + (3 * r * r * t * b + 3 * r * t * t * c + t * t * t * d);
      const x = coord(a.x, side * bx, side * cx, side * dx);
      const z = coord(a.z, bz, cz, dz);
      const last = points[points.length - 1];
      s += Math.hypot(x - last.x, z - last.z);
      points.push({ x, z, s });
    }
  }
  path(0, 1.8, 0, 1.5, 0, approach);
  path(0, 0.122, 0.936, stopZ, branchX, stopZ);
  const fork = s;
  if (z < stopZ) {
    path(2.682, stopZ, 2.154, z, x, z);
  } else path(2.4, z, 2.86, z, x, z);
  const destination = s;
  path(outer + 0.012, z, outer, z + 0.804, outer, bendZ);
  path(outer + 0.001, 2.031, outer, 2.76, corner - 0.318, 2.76);
  path(3.023, 2.76, 2.047, 2.76, 0.7, 2.76);
  path(0.265, 2.76, 0, 2.652, 0, depot);
  return { points, length: s, fork, destination };
}
export const tracks = Object.fromEntries(stations.map((s) => [s, makeTrack(s)])) as Record<
  Stop,
  ReturnType<typeof makeTrack>
>;

function pointAt(points: RailPoint[], s: number) {
  let l = 0,
    r = points.length - 1;
  while (r - l > 1) {
    const m = (l + r) >> 1;
    if (points[m].s < s) l = m;
    else r = m;
  }
  const a = points[l],
    b = points[r];
  const t = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s)));
  return { x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z) };
}
const accelerate = (t: number) => t * (2 - t) * t;
const arrival = (t: number) => 1 - accelerate(1 - t);
// Stops ease in and out, but the clockwork motor runs freely through
// both switches. Preserve a dwell when the toy comes back to Central.
export function carAt(stop: Stop, lap: number): Bogie {
  const { points, length, fork, destination } = tracks[stop];
  const { arrive, leave, dwell } = phase;
  const u = Math.min(1, Math.max(0, lap));
  const oneWay = Math.min(1, u / arrive);
  const homeward = Math.min(1, Math.max(0, (u - leave) / (dwell - leave)));
  // Ease the short inner route slightly longer to reach its branch.
  const edge = (fork * 2 + destination * 0.5) / 3;
  const s = oneWay <= 0.5 ? edge * accelerate(oneWay * 2) : edge + (destination - edge) * arrival(2 * oneWay - 1);
  const returnS = homeward <= 0.5 ? 0.5 * accelerate(2 * homeward) : 1 - 0.5 * accelerate(2 - 2 * homeward);
  const travel = s + returnS * (length - destination);
  const here = pointAt(points, travel);
  const a = pointAt(points, travel - 0.164),
    b = pointAt(points, travel + 0.164);
  const speed = u <= arrive ? Math.min(1, oneWay * 7, (1 - oneWay) * 7) : Math.min(1, homeward * 7, (1 - homeward) * 7);
  return {
    ...here,
    yaw: travel < 0.01 || travel >= length - 0.01 ? Math.PI : Math.atan2(b.x - a.x, b.z - a.z),
    travel,
    speed,
  };
}
