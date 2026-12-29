import type { BusPhysics } from '../bus/physics';
import type { CarState } from './flow';

export type Warning = 'closing' | 'alongside';
type Coach = Pick<BusPhysics, 'x' | 'z' | 'yaw' | 'hx' | 'hz' | 'v' | 'side' | 'spin'>;

/** Measured in the coach frame, so a car returning past the front door releases
 * the lamp even on the second half of the circuit. Rear approach is relative
 * to the moving tail. No route coordinate, map knowledge or steering input. */
export class SideWatch {
  private held = [0, 0];
  private zones: (Warning | undefined)[] = [];
  clear() {
    this.zones.length = 0;
    this.held.fill(0);
  }
  read(side: number) {
    return this.zones[side < 0 ? 0 : 1];
  }
  scan(dt: number, b: Coach, cars: readonly CarState[]) {
    const sin = Math.sin(b.yaw),
      cos = Math.cos(b.yaw);
    for (let i = 0; i < 2; i++) {
      this.held[i] -= dt;
      if (this.held[i] <= 0) this.zones[i] = undefined;
    }
    for (const c of cars) {
      if (!c.speed) continue;
      const x = c.x - b.x,
        z = c.z - b.z;
      if (Math.abs(x) > 31 || Math.abs(z) > 31) continue;
      const lateral = cos * x - sin * z;
      const out = Math.abs(lateral);
      if (out < b.hx + 0.09 || out > 4.72) continue;
      const index = lateral < 0 ? 0 : 1;
      const dir = c.yaw - b.yaw,
        parallel = Math.cos(dir);
      if (parallel < 0.82) continue;
      const len = (c.hz ?? (c.kind === 'van' ? 2.28 : 2.14)) * parallel + Math.abs(Math.sin(dir)) * (c.hx ?? 0.91);
      const along = -sin * x - cos * z;
      if (along - len > b.hz - 0.66) continue;
      const tail = -along - len - b.hz;
      if (tail > 0.16) {
        const gain = c.v * parallel - b.v - lateral * b.spin;
        if (tail > 19 || gain < 0.68 || tail > gain * 1.85) continue;
        if (this.zones[index] === 'alongside') continue;
        this.zones[index] = 'closing';
      } else this.zones[index] = 'alongside';
      this.held[index] = 0.16;
    }
  }
}

/** Courtesy on a signal. Only a driver with a comfortable stopping margin
 * commits to the gap. Preserve a short headway once stopped, and always
 * respect any lower speed set by a light, pedestrian or vehicle ahead. */
export function merge(c: CarState, q: number, v: number, offset: number, turn: number, goal: number, dt = 1 / 60) {
  if (!turn || turn * offset >= 0 || Math.abs(offset) > 4.78 || v < -0.1 || q > 52 || c.trip) {
    c.givingWay = false;
    return goal;
  }
  const speed = Math.max(v, 0);
  if (!c.givingWay && q < 11 + Math.max(0, c.v * c.v - speed * speed) / 6.4) return goal;
  c.givingWay = true;
  const target = Math.min(Math.sqrt(speed * speed + 4.56 * Math.max(q - 11, 0)), (q - 11) * 0.9 + speed);
  return Math.min(goal, Math.max(0, c.v - dt * 2.9, target));
}
