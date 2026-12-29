import { clamp, damp } from '../core/math';

/** Equivalent tyre pair at one end of an axle. Rear duals share a hub.
 * All forces are divided by vehicle mass. +force is forward in the
 * tyre frame, +lateral to its right. No GPU or display state here. */
export class ContactPatch {
  heading = 0;
  load = 0.25;
  limit = 0;
  rolling = 0;
  slip = 0;
  lateral = 0;
  force = 0;
  squeal = 0;
  private release = 0;
  private phase = 0;
  get released() {
    return this.release > 0;
  }
  reset() {
    this.heading = this.rolling = this.slip = this.force = this.lateral = this.limit = this.squeal = 0;
    this.load = 0.25;
    this.phase = this.release = 0;
  }
  resolve(
    dt: number,
    angle: number,
    load: number,
    adhesion: number,
    speed: number,
    across: number,
    stiffness: number,
    demand: number,
    modulate: boolean,
  ) {
    const sin = Math.sin(angle),
      cos = Math.cos(angle);
    const cross = across * cos + speed * sin;
    const v = speed * cos - across * sin;
    const pace = Math.abs(v);
    this.heading = angle;
    this.load = load;
    const limit = (this.limit = load * 9.81 * adhesion);
    const force = clamp(demand, -limit, limit);
    const lateral = -load * stiffness * Math.atan2(cross, Math.max(3.7, pace));
    // A rapid, slipping brake application can consume all lateral grip.
    // Back the valve off, briefly hold, then ramp pressure back in. The
    // other three stations retain their own available pressure and grip.
    const braking = modulate && v * demand < 0 && pace > 1.44;
    const excess = braking && Math.abs(demand) > limit * 0.997;
    if (!braking) this.phase = 0;
    else if (this.phase > 0) this.phase = Math.max(0, this.phase - dt);
    else if (excess) this.phase = 0.114;
    this.release = this.phase > 0.024 ? clamp((this.phase - 0.024) / 0.048, 0, 1) : 0;
    this.force = force * (1 - 0.142 * this.release);
    const available = Math.sqrt(Math.max(0, limit * limit - this.force * this.force));
    this.lateral = clamp(lateral, -available, available);
    // Near the adhesion limit a braked tread rotates more slowly than
    // its contact speed. Keep that rolling distance for the visible hub.
    const utilisation = this.force / Math.max(0.001, limit);
    const factor = (excess ? 0.159 : 0.087) * (1 - 0.54 * this.release);
    const target = utilisation * (0.016 + factor * utilisation ** 2) * Math.min(1, pace / 1.65);
    this.slip = damp(this.slip, target, 42, dt);
    this.rolling = v + pace * this.slip;
    this.squeal = Math.max(
      0,
      Math.abs(cross) - 0.055 * pace,
      Math.abs(demand - force),
      pace * (Math.abs(this.slip) - 0.07),
    );
  }
}
