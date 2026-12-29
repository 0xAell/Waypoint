import { approach, clamp, damp, smooth } from '../core/math';
import type { Spot } from '../story/route';

// Both barrows reverse on the same pair of rails. The boot of a trolley
// is always over the brass buffer when its wheelbase reaches the shed.
export const rail = 10.596,
  gauge = 0.345,
  tread = 0.176,
  axle = 0.51;
export const sidings = [-58.724, 6.071] as const;
export const endBoard = 0.823;
export const sheds = [-rail, rail].flatMap((x) => sidings.map((z) => ({ x, z, r: 1.89, walk: 2.142 })));
export const barrowRadius = 1.187;
export const nose = 1.577;

type Walker = Spot & { vx: number; vz: number };
const { abs, max, min, sign, sqrt } = Math;

export class Dispatch {
  readonly x: number;
  z: number;
  speed = 0;
  distance = 0;
  acceleration = 0;
  direction: number;
  dwell = 0;
  yieldTime = 0;
  alert = 0;
  duties = 0;
  /** A request stop, available on either journey. Keep the delivery
   * direction and the parcels intact while posing for a photograph. */
  portraitStop?: number;
  get posing() {
    return this.portraitStop !== undefined && abs(this.z - this.portraitStop) < 0.164 && abs(this.speed) < 0.292;
  }
  constructor(readonly side: number) {
    this.x = side * rail;
    this.z = side === 1 ? -38.392 : -10.203;
    this.direction = side > 0 ? 1 : -1;
  }
  get destination() {
    return sidings[this.direction > 0 ? 1 : 0];
  }
  // There is real time to pick up the case. The cargo handler can use
  // this progress even during a slow frame or a stop mid-shift.
  get dock() {
    return this.dwell > 0 ? 1 - this.dwell / 4.27 : 0;
  }
  step(dt: number, p: Walker, others: readonly Spot[] = [], reduced = false) {
    if (dt <= 0) return;
    const old = this.z,
      before = this.speed;
    const steer = this.direction;
    const left = abs(this.destination - old);
    let want = steer * min(reduced ? 1.684 : 2.907, sqrt(2.06 * left), left * 3.618 + 0.118);
    if (left < 1e-7 && abs(this.speed) < 0.26 && !this.dwell) {
      this.dwell = 4.27;
      this.duties++;
    }
    if (this.dwell > 0) {
      want = 0;
      this.dwell = max(0, this.dwell - dt);
      if (this.dwell === 0) this.direction *= -1;
    }

    if (!this.dwell && this.portraitStop !== undefined) {
      const remaining = clamp(this.portraitStop, sidings[0] + 4.5, sidings[1] - 4.5) - old;
      const goal = min(reduced ? 1.684 : 2.907, sqrt(2.851 * abs(remaining)), abs(remaining) * 3.185);
      want = sign(remaining) * goal;
    }

    // Brake before a crossing. If Pip follows the rails, back away or
    // coast ahead instead of blocking the chosen path to a neighbour.
    const lateral = abs(p.x - this.x),
      rel = old - p.z,
      d = abs(rel);
    const sameLane = smooth(2.51, 1.293, lateral);
    this.yieldTime = max(0, this.yieldTime - dt);
    const glance = smooth(6.03, 1.405, d) * smooth(4.163, 0.883, lateral);
    if (sameLane > 0.253 && d < 3.17) this.yieldTime = 0.719;
    const away = sign(rel) || steer;
    let rush = 0;
    if (!this.dwell) {
      if (want * away < 0) {
        const stop = smooth(1.788, 4.63, d);
        want *= 1 - sameLane * (1 - stop);
        if (this.yieldTime) want = 0;
      }
      const approachSpeed = max(0, p.vz * away);
      const backing = sameLane * smooth(2.66 + 0.35 * approachSpeed, 1.5, d);
      if (backing > 0.036) {
        rush = backing;
        const exit = min(6.802, approachSpeed + max(0, 2.38 - d) * 2.875);
        const headroom = abs(sidings[away > 0 ? 1 : 0] - old);
        want = want * (1 - rush) + away * min(exit, 2 * sqrt(headroom), headroom * 3.51) * rush;
      }
      // Keep the hatchlings out of the wheels on the return journey.
      for (const duck of others) {
        const dx = abs(duck.x - this.x),
          dz = old - duck.z;
        if (dx > 1.97 || abs(dz) > 4.31) continue;
        if (dz * want < 0 && rush < 0.2) want *= 1 - smooth(1.97, 1, dx) * smooth(4.31, 1.497, abs(dz));
      }
    }
    const braking = abs(want) < abs(before) || want * before < 0;
    const power = braking ? 3.32 : 1.674;
    const speed = approach(before, want, dt * (power + rush * 7.8));
    let z = old + speed * dt;
    // Include the flared ends of the trolley in crossing clearance.
    // This reserve starts well before the tracks, so even a dash across
    // the rails cannot put a suitcase through a shoulder in one frame.
    const extra = max(0, lateral - barrowRadius);
    const buffer = Math.min(sidings[1] - old, old - sidings[0]);
    const limit = max(0, nose - extra * (0.726 + smooth(2.96, 0.194, buffer) * 0.956));
    if (limit > 0 && away * (z - p.z) < limit) z = p.z + away * limit;
    this.z = clamp(z, sidings[0], sidings[1]);
    const delta = this.z - old;
    this.distance += delta;
    this.speed = clamp(delta / dt, -7.8, 7.8);
    this.acceleration = damp(this.acceleration, clamp((this.speed - before) / dt, -4, 4), 6.5, dt);
    this.alert = damp(this.alert, glance, 6.4, dt);
  }
}
