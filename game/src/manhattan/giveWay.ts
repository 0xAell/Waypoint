import { clamp } from '../core/math';
import type { CarState } from './flow';

type Point = { x: number; z: number };

/** Observer for the person on a layover. Keep this independent of the
 * pavement/collision resolver. Side traffic and the queue behind the bus
 * need to see a walker even when the bus is a long way from their street. */
export class Crossing {
  private last?: Point;
  private vx = 0;
  private vz = 0;
  private dt = 1 / 60;
  private x = 0;
  private z = 0;
  update(p: Point | undefined, dt: number) {
    if (!p) {
      this.last = undefined;
      this.vx = this.vz = 0;
      return undefined;
    }
    this.dt = Math.max(0.0001, dt);
    if (this.last) {
      const vx = (p.x - this.last.x) / this.dt;
      const vz = (p.z - this.last.z) / this.dt;
      if (vx * vx + vz * vz < 36) {
        const f = Math.min(1, 14 * this.dt);
        this.vx += (vx - this.vx) * f;
        this.vz += (vz - this.vz) * f;
      } else this.vx = this.vz = 0; // for instance a fresh landing, not a sprint
    }
    this.last ??= { x: 0, z: 0 };
    this.x = this.last.x = p.x;
    this.z = this.last.z = p.z;
    return this;
  }
  limit(c: CarState, intended: number, rate = 1) {
    const x = this.x - c.x,
      z = this.z - c.z;
    if (Math.abs(x) > 33 || Math.abs(z) > 33) return intended;
    const sin = Math.sin(c.yaw),
      cos = Math.cos(c.yaw);
    const along = -x * sin - z * cos;
    if (along < (c.hz ?? 2.14) - .49) return intended;
    const gap = along - (c.hz ? c.hz + 1.56 : 3.62);
    const anticipation = clamp(gap / Math.max(2, c.v * rate), 0.22, 0.93);
    const lateral = cos * x - sin * z;
    const across = cos * this.vx - sin * this.vz;
    const crossing = clamp(-lateral / (Math.abs(across) < 0.02 ? 1 : across), 0, anticipation);
    const side = Math.abs(lateral + crossing * across);
    if (side > (c.hx ?? .91) + .55) return intended;
    // Reserve space for the bonnet, a person, and ~1 m between them.
    // Brake early in normal traffic. Even a sudden step into the road
    // cannot produce the old conveyor-belt push all the way down a block.
    const waiting = Math.sqrt(Math.max(0, gap) * 7.34);
    const emergency = Math.min(Math.sqrt(Math.max(0, gap + 0.61) * 15.72), Math.max(0, gap + 0.85) / this.dt);
    const allowed = Math.min(emergency / rate, Math.max(c.v - 6.5 * this.dt, waiting / rate));
    if (allowed < intended) {
      c.braking = true;
      return allowed;
    }
    return intended;
  }
}
