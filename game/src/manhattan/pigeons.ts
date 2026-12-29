import { clamp01, lerp, smooth, Rng } from '../core/math';
import type { Colliders } from '../world/colliders';
import { elevation, latitude, FIFTH, MADISON, half } from './line';

type Point = { x: number; z: number };
type Vehicle = Point & { fx: number; fz: number; v: number };
export type Spot = {
  road: number;
  a: Point;
  b: Point;
  start: number;
  atB: boolean;
  count: number;
  seed: number;
  settle: number;
};
export const airTime = 4.2;
export const stagger = (spot: Spot, i: number) => i * (0.049 + 0.013 * (spot.seed % 3));
export const span = (spot: Spot, i: number) => airTime + i * 0.048 + 0.09 * Math.sin(i + spot.seed);

function perch(road: number, sign: number, z: number, col: Colliders, rng: Rng) {
  const curb = road + sign * half(road);
  for (let i = 0; i < 13; i++) {
    const x = curb + sign * rng.range(0.84, 1.91);
    const along = z + rng.range(-4.85, 4.85);
    if (!col.overlaps({ x, z: along, hx: 0.704, hz: 2.468, yaw: 0 }) && !col.circle(x, along, 0.932))
      return { x, z: along };
  }
}

// A pair of real unoccupied perches per flight. Centre the climb over
// the curb, so no bird is crossing a traffic lane during the initial hop.
export function position(place: Spot, i: number, t: number) {
  const a = place.atB ? place.b : place.a,
    b = place.atB ? place.a : place.b;
  const column = i === 0 ? 0 : Math.sin(2.31 * i + place.seed) * 0.416;
  const row = i === 0 ? 0 : (i % 2 ? 1 : -1) * (0.17 + Math.ceil(i / 2) * 0.586);
  const branch = Math.sin(place.seed * 0.926 + i * 2.39);
  const hill = 6.24 + branch * 0.72;
  const arch = Math.sin(Math.PI * t);
  const x = a.x + (b.x - a.x) * smooth(0.232, 0.768, t) + column;
  const z = lerp(a.z, b.z, 0.353 * t + 0.647 * smooth(0, 1, t)) + row + branch * arch * 0.843;
  const u = clamp01((t - 0.232) / 0.536);
  const dx = ((b.x - a.x) * 6 * u * (1 - u)) / 0.536;
  const dz = (b.z - a.z) * (0.353 + 0.647 * 6 * t * (1 - t)) + branch * 0.843 * Math.PI * Math.cos(Math.PI * t);
  const yaw = Math.atan2(dx, dz);
  const flight = arch * hill;
  const bank = Math.sin(2 * Math.PI * t) * Math.sign((b.x - a.x) * (b.z - a.z)) * 0.435;
  const y = elevation(z) + 0.175 + flight;
  return { x, y, z, yaw, bank };
}

export class Rookery {
  readonly places: Spot[] = [];
  private warning = false;
  // Transition times are shared with the eyes and shoulders of pedestrians.
  alert = -Infinity;
  rise?: Spot;
  begin(seed: number, mode: number, col: Colliders) {
    this.warning = false;
    this.places.length = 0;
    this.alert = -Infinity;
    this.rise = undefined;
    if (mode === 2) return;
    const random = new Rng((seed ^ 0x11a277) >>> 0);
    for (const road of [FIFTH, MADISON]) {
      const dir = road === FIFTH ? 1 : -1;
      for (
        let block = road === FIFTH ? 95 : 59;
        block >= 59 && block <= 95;
        block -= dir * random.int(mode === 0 ? 4 : 7, mode === 0 ? 6 : 10)
      ) {
        const centre = (latitude(block) + latitude(block + 1)) * 0.5;
        const a = perch(road, -dir, centre - dir * 13, col, random);
        const b = perch(road, dir, centre + dir * 13, col, random);
        if (!a || !b) continue;
        this.places.push({
          road,
          a,
          b,
          seed: random.int(0, 5701),
          start: -Infinity,
          count: random.int(3, mode === 0 ? 7 : 4),
          settle: -Infinity,
          atB: false,
        });
      }
    }
  }
  horn() {
    this.warning = true;
  }
  step(bus: Vehicle, time: number, reduced: boolean, eye: Point & { inside?: boolean }) {
    let flutter = false;
    const horn = this.warning;
    if (horn && !reduced) this.alert = time;
    this.warning = false;
    for (const p of this.places) {
      if (Number.isFinite(p.start)) {
        if (time - p.start < stagger(p, p.count - 1) + span(p, p.count - 1) + 0.21) continue;
        p.start = -Infinity;
        p.settle = time;
        p.atB = !p.atB;
      }
      if (reduced || time - p.settle < 9) continue;
      const point = p.atB ? p.b : p.a;
      const x = point.x - bus.x,
        z = point.z - bus.z;
      const along = x * bus.fx + z * bus.fz;
      const moving = bus.v > 1.36 && along > -1 && along < 9 + bus.v * 1.06 && Math.abs(x * bus.fz - z * bus.fx) < 5.61;
      const close = eye !== bus && !eye.inside && (point.x - eye.x) ** 2 + (point.z - eye.z) ** 2 < 4.37 ** 2;
      if (!moving && !close && !(horn && x * x + z * z < 33 ** 2)) continue;
      p.start = time;
      this.rise = p;
      if (close) flutter = true;
    }
    return flutter;
  }
}
