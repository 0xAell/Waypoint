import { approach, clamp } from '../../core/math';
import { FIFTH, MADISON, half, elevation } from '../../manhattan/line';
import { plots, type Lot } from '../worlds/world';
import { reedFocus, reedLot, sunLot } from '../worlds/river-lots';
import markers from './sights.json';

type Point = { x: number; y: number; z: number };
type Road = Point & { yaw: number; v: number };
const origin = plots.find((p) => p.i === 95)!.z;
const special = (p: Lot) => p.i === 78 || p.i === 95;

// Follow the same repeated lots as the physical street. A few sculptures
// have their own spacing to fit a wide sail, an oven or a second platform.
export function present(n: number, p: Lot) {
  switch (n) {
    case 1:
      return p.group % 3 !== 2;
    case 4:
    case 119:
      return true;
    case 68:
      return p.i % 3 === 2 || p.i === 78;
    case 75:
      return sunLot(p);
    case 101:
      return p.group % 3 === 2 || special(p);
    case 117:
      return p.group % 3 === 1 || special(p);
    default:
      return p.feature();
  }
}
export function focus(n: number, p: Lot, ref: number[]): Point {
  let depth = ref[1] - FIFTH - half(FIFTH),
    along = ref[2] - origin;
  if (n === 1) {
    depth = 36;
    along = 0;
  }
  if (n === 101) {
    depth = 42;
    along = p.i === 95 ? 10.7 : 0;
  }
  if (n === 117) {
    depth = 19;
    along = special(p) ? 19.67 : 0;
  }
  if (n === 119) {
    depth = 19;
    along = p.group % 4 === 1 ? -15 : p.group % 4 === 0 ? 3 : 19.63;
  }
  const z = p.z + along;
  return { x: p.centre + p.sign * (half(p.centre) + depth), y: elevation(z) + ref[3], z };
}

/** Choose one subject ahead of a window turn and keep following it as
 * the bus moves. Never switch across the aisle or follow a passing object
 * through the back of the passenger's head. */
export class Landmark {
  private point?: Point;
  private last = -1;
  azimuth = 1.17;
  elevation = 0.035;
  constructor(private readonly eye: Point) {}
  private pick(track: number, road: Road) {
    this.point = undefined;
    const marker = markers[track - 1];
    if (!marker) return;
    const c = Math.cos(road.yaw);
    if (Math.abs(c) < 0.78) return;
    const side = Math.sign(c * this.eye.x);
    const street = Math.abs(road.x - FIFTH) < Math.abs(road.x - MADISON) ? FIFTH : MADISON;
    if (Math.abs(road.x - street) > 15) return;
    let closest = 93;
    // Look ahead into the next four seconds of travel. Never point at the
    // closest obstacle directly behind the passenger as a new turn begins.
    const seek = road.z - c * (clamp(road.v, 0, 15) * 3.6 + 6);
    const find = (reeds: boolean) => {
      for (const p of plots) {
        if (p.centre !== street || p.sign !== side || !(reeds ? reedLot(p) : present(track, p))) continue;
        const candidate = reeds ? reedFocus(p) : focus(track, p, marker);
        const delta = Math.abs(candidate.z - seek);
        if (delta >= closest) continue;
        const lead = (road.z - candidate.z) * c;
        if (lead < -Math.abs(candidate.x - road.x) * 0.45) continue;
        closest = delta;
        this.point = candidate;
      }
    };
    find(false);
    if (!this.point && track === 75) find(true);
  }
  update(n: number, road: Road, mix: number, dt: number) {
    if (mix <= 0.001) {
      this.last = -1;
      return;
    }
    const cold = this.last < 0;
    const start = n !== this.last;
    if (start) {
      this.last = n;
      this.pick(n, road);
    }
    let yaw = 1.17,
      tilt = 0.035;
    if (this.point) {
      const x = this.point.x - road.x,
        z = this.point.z - road.z;
      const c = Math.cos(road.yaw),
        s = Math.sin(road.yaw);
      const lateral = (c * x - s * z - this.eye.x) * Math.sign(this.eye.x);
      const ahead = this.eye.z - s * x - c * z;
      if (lateral > 8 && ahead > -lateral * 0.85) {
        yaw = clamp(Math.atan2(lateral, ahead), 0.86, 1.89);
        tilt = clamp(Math.atan2(this.point.y - road.y - this.eye.y, Math.hypot(lateral, ahead)), 0.028, 0.28);
      }
    }
    this.azimuth = cold ? yaw : approach(this.azimuth, yaw, dt * 0.49);
    this.elevation = cold ? tilt : approach(this.elevation, tilt, dt * 0.13);
  }
}
