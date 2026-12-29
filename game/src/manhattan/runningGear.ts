import { clamp } from '../core/math';
import type { CarState } from './flow';

/** Both front tyres describe circles around one instantaneous centre.
 * Positive yaw is left. The tyre nearer the centre turns further. */
export function jointAngle(steering: number, halfTrack: number) {
  const tangent = Math.tan(clamp(steering, -0.62, 0.62));
  return Math.atan2(2.7 * tangent, 2.7 + halfTrack * tangent);
}

export class Springs {
  pitch = 0;
  heel = 0;
  rise = 0;
  private nod = 0;
  private roll = 0;
  private heave = 0;
  private speed: number;
  constructor(car: CarState) {
    this.speed = car.v;
  }
  // Sample the same pieces of iron as the bus. Wheel motion is unsprung.
  // Suspension travel is measured from the axle plane, not the world.
  step(car: CarState, dt: number, surface: (x: number, z: number) => number) {
    if (dt <= 0) return;
    const { x, z, yaw, v, spin } = car,
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    const xf = x - s * 1.35,
      zf = z - c * 1.35,
      xr = x + s * 1.35,
      zr = z + c * 1.35;
    const a = 0.815 * c,
      b = 0.815 * s;
    const fl = surface(xf - a, zf + b),
      fr = surface(xf + a, zf - b);
    const rl = surface(xr - a, zr + b),
      rr = surface(xr + a, zr - b);
    const vertical = (fl + fr + rl + rr) * 0.25;
    const acceleration = clamp((v - this.speed) / dt, -7, 4);
    this.speed = v;
    const lateral = clamp((v * v * Math.tan(spin)) / 2.7, -5.8, 5.8);
    const soft = car.kind === 'van';
    const angle = (fl + fr - rl - rr) / 5.4 + acceleration * (soft ? 0.0036 : 0.00295);
    const tilt = (fr + rr - fl - rl) / 3.26 - lateral * (soft ? 0.0058 : 0.0046);
    const omega = soft ? 8.6 : 10.61;
    // Semi-implicit damped oscillators. Bound the substep if the simulation
    // catches up after a missed frame. Preserve travel under compound inputs.
    for (let left = Math.min(dt, 0.25); left > 0; left -= 1 / 60) {
      const h = Math.min(1 / 60, left),
        spring = h * omega * omega,
        damper = 1.32 * h * omega;
      this.nod += spring * (angle - this.pitch) - damper * this.nod;
      this.roll += spring * (tilt - this.heel) - damper * this.roll;
      this.heave += spring * (vertical - this.rise) - damper * this.heave;
      this.pitch += this.nod * h;
      this.heel += this.roll * h;
      this.rise += this.heave * h;
      const travel = Math.abs(this.pitch) * 1.35 + Math.abs(this.heel) * 0.815 + Math.abs(this.rise);
      if (travel > 0.04) {
        const gain = 0.04 / travel;
        this.pitch *= gain;
        this.heel *= gain;
        this.rise *= gain;
      }
    }
  }
}
