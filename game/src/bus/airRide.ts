import { BUS, type BusPhysics } from './physics';
import { clamp, damp } from '../core/math';
import { fareKg } from './payload';

/** A set of four secondary ride units. First filter the residual height
 * through the tyres, then move the sprung body. Keep this independent of
 * the large-scale grade used for braking and the driving line. */
export class AirRide {
  dive = 0;
  lean = 0;
  heave = 0;
  impact = 0;
  rear = false;
  private tyre = new Float64Array(4);
  private wheelSpeed = new Float64Array(4);
  private spring = new Float64Array(4);
  private speed = new Float64Array(4);
  private x = new Float64Array(4);
  private z = new Float64Array(4);
  private rebound = [0, 0];
  private ready = false;
  private level = 0;
  private last = 0;
  private lateral = 0;
  private aft = 0;
  private trim = 0;
  private list = 0;
  constructor(private height: (x: number, z: number) => number) {}
  reset() {
    this.ready = false;
    this.rebound.fill(0);
    this.tyre.fill(0);
    this.speed.fill(0);
    this.wheelSpeed.fill(0);
    this.spring.fill(0);
    this.trim = this.list = this.level = this.dive = this.lean = this.heave = this.impact = 0;
  }
  /** Call once per physics step, after the basic ground contacts have
   * been refreshed. dt may be longer than a tyre spans a joint. */
  update(b: BusPhysics, dt: number, reduced: boolean, support: number) {
    this.impact = 0;
    if (dt <= 0) return;
    const load = BUS.mass / b.mass,
      travel = b.travel;
    const steps = Math.max(1, Math.ceil(dt * 240)),
      h = dt / steps;
    const lateral = BUS.track * 0.5;
    const inContact = support > 0.001;
    for (let i = 0; i < 2; i++) this.rebound[i] = Math.max(0, this.rebound[i] - dt);
    // Differential movement of the secondary springs before the level
    // valves catch up. Even a level floor can load one axle more heavily.
    const x = (b.payload?.across ?? 0) / fareKg,
      z = (b.payload?.aft ?? 0) / fareKg;
    if (this.ready && inContact) {
      const span = 0.5 * (BUS.rear - BUS.front);
      this.level = clamp(this.level + (this.last - b.passengers) * 0.0018, -0.016, 0.016);
      this.list = clamp(this.list + ((x - this.lateral) * 0.0018) / (lateral * lateral), -0.006, 0.006);
      this.trim = clamp(this.trim + ((z - this.aft) * 0.0018) / (span * span), -0.003, 0.003);
    }
    this.last = b.passengers;
    this.lateral = x;
    this.aft = z;
    this.level = damp(this.level, 0, 1.32, dt);
    this.list = damp(this.list, 0, 1.8, dt);
    this.trim = damp(this.trim, 0, 1.8, dt);
    for (let i = 0; i < 4; i++) {
      const axle = i >> 1,
        p = b.toWorld(i % 2 ? lateral : -lateral, 0, axle ? BUS.rear : BUS.front);
      let dx = p.x - this.x[i],
        dz = p.z - this.z[i];
      if (!this.ready || dx * dx + dz * dz > 9) {
        this.spring[i] = this.tyre[i] = inContact ? support * this.height(p.x, p.z) : 0;
        this.wheelSpeed[i] = this.speed[i] = dx = dz = 0;
      }
      let loud = 0;
      for (let j = 1; j <= steps; j++) {
        const a = 1 - j / steps;
        const y = inContact ? support * this.height(p.x - dx * a, p.z - dz * a) : 0;
        // Tire resonance ~10 Hz, air reservoir near 1.25 Hz. A small
        // fraction of the hub velocity transfers through the dampers.
        this.wheelSpeed[i] += ((y - this.tyre[i]) * 3990 - this.wheelSpeed[i] * 82) * h;
        this.tyre[i] += this.wheelSpeed[i] * h;
        this.speed[i] +=
          ((this.tyre[i] - this.spring[i]) * 63 + this.wheelSpeed[i] * 4.1 - this.speed[i] * 9.1) * h * load;
        this.spring[i] += this.speed[i] * h;
        loud = Math.max(loud, Math.abs(this.wheelSpeed[i]));
      }
      this.x[i] = p.x;
      this.z[i] = p.z;
      travel[i] += this.tyre[i];
      if (inContact && Math.abs(b.v) > 1.1 && !this.rebound[axle] && loud > 0.104) {
        this.rebound[axle] = 0.31;
        this.impact = clamp((loud - 0.08) * 2, 0.085, 0.93);
        this.rear = !!axle;
      }
    }
    this.ready = true;
    const [fl, fr, rl, rr] = this.spring;
    this.heave = reduced ? 0 : clamp((fl + fr + rl + rr) * 0.25 + this.level * support, -0.024, 0.024);
    this.dive = reduced
      ? 0
      : clamp((fl + fr - rl - rr) / (2 * (BUS.rear - BUS.front)) + this.trim * support, -0.004, 0.004);
    this.lean = reduced ? 0 : clamp((fl + rl - fr - rr) / (2 * BUS.track) + this.list * support, -0.008, 0.008);
  }
}
