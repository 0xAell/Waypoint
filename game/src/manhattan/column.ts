import { clamp, smooth } from '../core/math';

// The coach has three and a third turns between stops. All angles on
// this side of the box are in radians, referenced to straight ahead.
export const steeringLock = 0.66;
export const roadLock = (speed: number) =>
  steeringLock - (steeringLock - 0.057) * clamp(Math.abs(speed) / 25, 0, 1) ** 0.55;
export const ratio = (5 * Math.PI) / (1.5 * steeringLock);

class Grip {
  angle = 0;
  raise = 0;
  start = 0;
  end = 0;
  elapsed = 0;
  duration = 0;
  clearance = 0;
  get free() {
    return this.elapsed < this.duration;
  }
  constructor(readonly side: number) {}
  get low() {
    return this.side < 0 ? -0.88 : -0.515;
  }
  get high() {
    return this.side > 0 ? 0.88 : 0.515;
  }
  reset(angle: number) {
    this.raise = this.duration = this.elapsed = 0;
    this.angle = clamp(angle, this.low, this.high);
  }
  lift(to: number, rate: number) {
    this.elapsed = 0;
    this.start = this.angle;
    this.end = to;
    const travel = Math.abs(this.start - to);
    // Small corrections peel the fingertips only slightly. A full
    // stroke clears the spoke and lifts the palm by 56 mm.
    this.clearance = 0.056 * smooth(0, 0.59, travel);
    this.duration =
      rate === 0 ? 0.096 + 0.054 * travel : Math.max(travel * 0.105, 0.114 + 0.14 / (1 + rate * 0.75));
  }
  move(dt: number) {
    this.elapsed = Math.min(this.duration, this.elapsed + dt);
    const f = this.elapsed / this.duration;
    this.angle = this.start + (this.end - this.start) * smooth(0, 1, f);
    this.raise = this.free ? this.clearance * Math.sin(f * Math.PI) ** 2 : 0;
  }
}

/** The wheel can turn more than the operator's wrists. One hand draws the
 * rim, the other moves to a fresh hold. Finish that move even if the bus
 * stops mid-corner. There is no hand animation playing over a still wheel. */
export class Feed {
  readonly grips = [new Grip(-1), new Grip(1)];
  private last = 0;
  private idle = 0;
  private seated = 0;
  move(angle: number, dt: number, horn: boolean, reduced: boolean, occupied = 0) {
    const delta = angle - this.last;
    if (dt === 0 && delta === 0 && !reduced) return;
    this.last = angle;
    if (dt <= 0 || dt > 0.22 || Math.abs(delta) > 1.22 || reduced) {
      for (const h of this.grips) h.reset(0.44 * Math.tanh(angle * 1.68));
      this.idle = 0;
      return;
    }
    const parts = Math.max(1, Math.ceil(dt * 240));
    for (let i = 1; i <= parts; i++)
      this.stroke(angle - delta + (delta * i) / parts, delta / parts, dt / parts, horn, occupied);
  }
  private stroke(angle: number, delta: number, dt: number, horn: boolean, occupied: number) {
    const rate = Math.abs(delta) / dt;
    this.idle = rate < 0.026 ? this.idle + dt : 0;
    const transferring = this.grips[0].free || this.grips[1].free;
    this.seated = transferring ? 0 : this.seated + dt;
    const sense = Math.sign(delta);
    let taken = !!occupied || horn || transferring;
    // The hand drawing downwards has less room above the knee. Give it
    // the first opportunity to transfer before its partner reaches noon.
    for (let i = 0; i < 2; i++) {
      const grip = this.grips[sense < 0 ? 1 - i : i];
      if (grip.free) {
        grip.move(dt);
        continue;
      }
      if (occupied === grip.side || (horn && grip.side > 0)) continue;
      const hi = grip.high,
        lo = grip.low;
      grip.angle = clamp(grip.angle + delta, lo, hi);
      if (
        !taken &&
        rate > 0.04 &&
        ((sense > 0 && grip.angle >= hi - 0.05) || (sense < 0 && grip.angle <= lo + 0.05))
      ) {
        // Catch inside the arc. Landing at the opposite transfer point
        // makes a few degrees of countersteer throw the hand straight back
        // across the rim. Reserve more room on a gentle turn, reach farther
        // when cranking rapidly from lock to lock.
        const inset = 0.37 - 0.25 * smooth(0.45, 7.85, rate);
        grip.lift(sense > 0 ? lo + inset : hi - inset, rate);
        taken = true;
      } else if (
        !taken &&
        this.idle > 0.041 &&
        this.seated > 1 / 30 &&
        Math.abs(angle) < 0.021 &&
        Math.abs(grip.angle - angle) > 0.003
      ) {
        grip.lift(angle, 0);
        taken = true;
      }
    }
  }
}
