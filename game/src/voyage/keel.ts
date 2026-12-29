import type { BusPhysics } from '../bus/physics';
import { clamp, clamp01, smooth, damp } from '../core/math';

// Displacement on Pelagos. Treat the underframe as a watertight section;
// water arriving through the rear aisle is an additional load on it.
// Distance in metres, forces per unit mass, +v bows first.
const density = 1021;
const area = 22.9;
const wetDeck = 4.7;
export const peak = 1.105;
export const cabin = 0.365;
export class Keel {
  depth = 0;
  draft = 0;
  share = 0;
  rise = 0;
  heel = 0;
  trim = 0;
  current = 0;
  rudder = 0;
  flood(b: BusPhysics, fraction: number, t: number, calm: boolean) {
    const q = clamp01(fraction);
    this.depth = peak * q;
    b.ballast = wetDeck * q * cabin * density;
    this.draft = b.mass / (area * density);
    // Weight comes off the rubber before the chassis clears the road.
    this.share = smooth(0.2, 1.04, this.depth / this.draft);
    const lift = Math.max(0, this.depth - this.draft);
    const f = calm ? 0 : smooth(0, 0.21, lift);
    const a = 0.193 * b.x + 0.281 * b.z + 1.711 * t,
      c = 0.37 * b.x - 0.099 * b.z - 2.257 * t;
    this.rise = lift + f * (0.045 * Math.sin(a) + 0.026 * Math.sin(c));
    this.heel = f * (0.028 * Math.sin(0.121 * b.z + t * 1.86) + 0.009 * Math.sin(c));
    // Aft crew and passengers sink the stern. A restoring moment
    // limits heel so the amphibious section stays playable at full load.
    const stern = clamp((b.payload?.aft ?? 0) / b.mass, -.41, .41);
    const list = clamp((b.payload?.across ?? 0) / b.mass, -.07, .07);
    this.trim = f * (.042 * stern + .009*q + 0.007 * Math.cos(a) - 0.008 * Math.sin(c));
    this.heel -= f * .29 * list;
    // Reduced motion changes camera movement, never steering or traction.
    this.current = 0.134 * Math.sin(0.074 * b.z + t * 0.41) + 0.048 * Math.cos(a);
    if (!this.share) this.rudder = 0;
  }
  force(b: BusPhysics, dt: number, drive: number, braking: number) {
    const v = b.v,
      speed = Math.abs(v);
    const flow = smooth(0, 2.7, speed) * smooth(0.03, 0.77, speed);
    this.rudder = damp(this.rudder, b.steer, 3.34, dt);
    const steer = clamp((Math.tan(this.rudder) * v) / 5.95, -0.56, 0.56);
    const yaw = (steer - b.spin) * (1.68 + 0.18 * speed);
    const hold = b.backing && b.transit?.range === 'auto' ? 0 : b.brake;
    const wash = this.current * (1 - 0.83 * hold) * flow;
    const slip = b.side - wash - b.spin * 1.93;
    // The keel resists sideways motion more strongly than surge. The
    // lateral acceleration also includes the rotating frame v * yaw rate
    // in the common integrator, so the stern continues to swing on release.
    const sway = -slip * (2.39 + 0.45 * Math.abs(slip)) - 0.57 * b.spin * v;
    const load = 12600 / b.mass;
    const surge = 1.04 * drive + 0.835 * braking;
    const drag = (0.057 + 0.0232 * speed * speed + 0.034 * Math.abs(b.side)) * load;
    return { sway, yaw, surge, drag };
  }
}
