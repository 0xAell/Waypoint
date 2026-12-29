import { clamp, damp, lerp, smooth } from '../core/math';

type Motion = { x: number; y: number; vx: number; vy: number; speed: number; s: number };
export type Crossing = { x: number; y: number; radius: number; s: number };
const bow = 8.194;

// These are free-flying weather floats. The two lines on the same
// heading move independently in the pressure wave of a passing whale.
// Capture the side of a line as the bow approaches. Never let that
// change while the spar is between Marigold's nose and tail.
export class FloatLine {
  slide = 0;
  drift = 0;
  passage = 0;
  buffeted = false;
  constructor(readonly side: -1 | 1) {}
  clear() {
    this.slide = this.drift = this.passage = 0;
    this.buffeted = false;
  }
  advance(f: Motion, g: Crossing, dt: number) {
    const d = g.s - f.s;
    if (d > bow || d < -33) return;
    const x = g.x + this.side * g.radius;
    const y = f.y - g.y;
    // The cap is soft, about a metre wider than the spar. Leave
    // enough clearance above the saddle for the post pennant too.
    const outer = g.radius / 5.13;
    const span = smooth(-6 * outer - 6.58, -6 * outer - 5.25, y) * smooth(7.7 * outer + 5.58, 7.7 * outer + 4.24, y);
    if (!this.passage || (!span && !this.slide)) {
      const drift = f.vx * clamp((d - 0.73) / Math.max(1, f.speed), 0, 0.254);
      this.passage = Math.sign(x - f.x - drift) || this.side;
    }
    const away = this.passage;
    const cap = smooth(2.53 * outer, 4.26 * outer, y);
    const spanY = Math.abs(y / outer);
    const strap = 0.19 + 0.514 * smooth(1.63, 3.94, spanY);
    const width = away === this.side ? lerp(strap, 1.55, cap) : lerp(2.18, 1.55, smooth(5.13, 8.52, spanY));
    const batten = width * outer;
    // The shoulder is at the plane just before the saddle. The
    // trailing flukes sweep to the outside of a turn.
    const gap = clamp(d, -6.9, 5.4);
    const axis = f.x + Math.sin(0.016 * f.vx) * gap;
    const passing = smooth(bow, 5.14, d) * smooth(-10.54, -7.39, d);
    const body = 2.53 + 1.221 * smooth(4.9, 2.4, d) - 0.351 * smooth(-2.41, -4.93, d);
    const need = passing * span * Math.max(0, body + batten - (x - axis) * away);
    const spring = -this.slide * 40 - this.drift * 9.35;
    this.drift += dt * spring;
    this.slide += this.drift * dt;
    if (this.slide * away < need && passing > 0) {
      const v = (need - this.slide * away) / dt;
      this.drift = away * clamp(Math.max(v * 0.29, away * this.drift), 0, 5.57);
      this.slide = away * need;
    }
    // Transfer an impulse only when the central hull presses into
    // a tether. A push from the larger fin wake is still a clean run.
    if (this.buffeted) {
      // The fabric pulls back on the runner if the pilot holds a turn
      // into a snagged line. Do not carry one float across its partner.
      const excess = this.slide * away - 3.74;
      if (excess > 0 && away * f.vx > 0 && d > -7.26) f.vx *= Math.exp(-dt * clamp(excess * 6, 0, 22));
      return;
    }
    if (d > 2.53 || d < -0.64 || Math.abs(y) > g.radius + 1.98) return;
    const squeeze = away * (x - axis) - Math.max(0, batten - 0.26);
    if (squeeze < 1.403) {
      this.buffeted = true;
      const speed = clamp(away * f.vx, 0, 16);
      f.vx -= away * (speed * 0.63 + lerp(1.7, 4.3, smooth(1.4, -0.2, squeeze)));
      f.speed = damp(f.speed, f.speed * 0.54, 32, 0.022);
    }
  }
}

export class Slipstream {
  readonly lines = Array.from({ length: 13 }, () => [new FloatLine(-1), new FloatLine(1)]);
  reset() {
    for (const pair of this.lines) for (const line of pair) line.clear();
  }
  push(f: Motion, g: Crossing, index: number, dt: number) {
    const [left, right] = this.lines[index];
    left.advance(f, g, dt);
    right.advance(f, g, dt);
    // If flung inwards the leading line pushes a pocket of air
    // ahead of it. Keep the neighbouring canopies apart as well.
    const drift = left.slide - right.slide - g.radius * 0.948;
    if (drift > 0) {
      if (left.slide > 0) right.slide += drift;
      else left.slide -= drift;
    }
  }
}
