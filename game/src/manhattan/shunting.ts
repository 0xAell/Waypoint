/** Longitudinal marks in metres from the bus's reference position at the
 * first timepoint. The furthest paint stays inside the straight curb lane,
 * leaving both crosswalks and the neighboring traffic lane clear. */
export const stations = { initial: -19.5, a: -8, b: -25 };
export const pace = 2.2352; // 5 mph
export const tolerance = 1.28;

export interface Trial {
  a?: number;
  b?: number;
  c: number;
  exact: boolean;
  eyes: number;
  lamp: boolean;
  cones: number;
  peak: number;
}
interface Reading {
  at: number;
  speed: number;
  look: number;
  front: number;
  rear: number;
  signal: number;
  gear: string;
  brake: boolean;
}

const cm = (value: number) => Math.round(Math.abs(value) * 100) / 100;
export class Sequence {
  step = 0;
  eye = 0;
  cones = 0;
  private lamp = false;
  private errors: number[] = [];
  private peak = 0;
  private hold = 0;
  private backing = false;
  private glance = [0, 0];

  get target() {
    return this.step === 0 ? stations.a : this.step === 1 ? stations.b : 0;
  }
  get watching() {
    return this.step === 1 && !this.backing;
  }
  get ready() {
    return this.lamp;
  }
  sample(dt: number, r: Reading) {
    this.peak = Math.max(this.peak, Math.abs(r.speed));
    if (this.step === 2) {
      if (r.signal === 1 && r.at < -3 && r.speed > 0.25) this.lamp = true;
      return;
    }
    if (this.step === 1) {
      if (r.speed < -0.22) this.backing = true;
      if (!this.backing) {
        for (let i = 0; i < 2; i++) {
          const held = r.look * (i ? -1 : 1) > 0.59;
          this.glance[i] = held ? this.glance[i] + dt : 0;
          if (this.glance[i] >= 0.12) this.eye |= 1 << i;
        }
      }
    }
    const error = Math.abs(this.target - r.at);
    const stopped = r.brake && Math.abs(r.speed) < 0.09;
    const lined = r.front >= -0.066 && r.rear >= -0.066 && r.front < 0.91 && r.rear < 0.91;
    const approach = this.step === 0 ? r.gear === 'D' || r.gear === 'R' : this.backing;
    if (!stopped || !lined || !approach || error > tolerance) {
      this.hold = 0;
      return;
    }
    this.hold += dt;
    if (this.hold >= 0.38) {
      this.errors[this.step] = cm(error);
      this.step++;
      this.hold = 0;
    }
  }
  result(exact: boolean, error: number): Trial {
    return {
      a: this.errors[0],
      b: this.errors[1],
      c: cm(error),
      eyes: this.eye,
      lamp: this.lamp,
      cones: this.cones,
      peak: Math.round(this.peak * 2.23694 * 10) / 10,
      exact,
    };
  }
}

export function score(t: Trial) {
  const box = (e: number | undefined) => (e === undefined ? 0 : e <= 0.5 ? 20 : e <= 0.85 ? 16 : 12);
  const checks = (t.eyes & 1 ? 8 : 0) + (t.eyes & 2 ? 8 : 0);
  const slow = t.a !== undefined && t.b !== undefined ? Math.max(0, 8 - Math.ceil(Math.max(0, t.peak - 5) * 3)) : 0;
  const cones = t.b !== undefined ? Math.max(0, 8 - 4 * t.cones) : 0;
  return box(t.a) + box(t.b) + (t.exact ? 20 : t.c <= 1.55 ? 12 : 6) + checks + (t.lamp ? 8 : 0) + slow + cones;
}
export function format(t: Trial) {
  const mark = (e?: number) => (e === undefined ? 'miss' : Math.round(e * 100) + ' cm');
  return 'Curb school · ' + score(t) + ' / 100 · A ' + mark(t.a) + ' · B ' + mark(t.b) + ' · C ' + mark(t.c);
}
