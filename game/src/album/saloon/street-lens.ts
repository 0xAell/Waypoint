import type { Vector3 } from 'three';
import { clamp, smooth } from '../../core/math';
import type { Duty } from '../../manhattan/duty';
import { elevation } from '../../manhattan/line';
import type { Route } from '../../world/route';

const spline = (a: number, b: number, c: number, t: number) =>
  b + ((a - b) * (1 - t) ** 2 + (c - b) * t * t) * 0.5;

// Stabilise against the road, independently of the four tyre contacts.
// The change in grade at a survey boundary should pass under the camera
// over roughly one wheelbase instead of tilting the horizon in one frame.
function grade(z: number) {
  const i = Math.round(z / 6);
  return spline(elevation(6 * (i - 1)), elevation(6 * i), elevation(6 * (i + 1)), z / 6 - i + 0.5);
}

// Preserve the horizontal angle of the square frame on a narrow display.
function field(vertical: number, extra: number, aspect: number) {
  const angle = vertical + extra * clamp(1.33 - aspect, 0, 0.33);
  if (aspect >= 1) return angle;
  const portrait = (Math.atan(Math.tan((angle * Math.PI) / 360) / aspect) * 360) / Math.PI;
  // A tall phone can reach the director's 101° limit halfway through a
  // zoom. Round off the last seven degrees to keep the move continuous.
  return portrait <= 94 ? portrait : 94 + 7 * Math.tanh((portrait - 94) / 7);
}

/** A camera car in the inner lane. Travel along the route in metres,
 * so the boom rounds the same corner as the coach. A rigid arm on the
 * coach would swing right through the stop poles on these turns. */
export class StreetLens {
  private x = 0;
  private z = 0;
  private tx = 0;
  private tz = 0;

  // Quadratic interpolation across three neighbouring survey points.
  // Both position and velocity match at the joins, including the depot.
  private rail(route: Route, s: number) {
    const pts = route.pts;
    const n = pts.length;
    const pos = (route.wrap(s) * n) / route.length;
    const i = Math.round(pos);
    const t = pos - i + 0.5;
    const a = pts[(i + n - 1) % n];
    const b = pts[i % n];
    const c = pts[(i + 1) % n];
    this.x = spline(a.x, b.x, c.x, t);
    this.z = spline(a.z, b.z, c.z, t);
    const tx = spline(a.tx, b.tx, c.tx, t);
    const tz = spline(a.tz, b.tz, c.tz, t);
    const norm = Math.hypot(tx, tz);
    this.tx = tx / norm;
    this.tz = tz / norm;
  }

  private station(duty: Duty) {
    const { route, bus } = duty;
    // The driver's odometer projects onto the nearest two-metre sample.
    // Refine along the tangent so that changing sample doesn't bump the
    // lens sideways. This also gives the same pose immediately after a seek.
    let s = duty.s;
    for (let i = 0; i < 4; i++) {
      this.rail(route, s);
      s += 0.8 * ((bus.x - this.x) * this.tx + (bus.z - this.z) * this.tz);
    }
    return s;
  }

  private track(duty: Duty, eye: Vector3, s: number, across: number) {
    this.rail(duty.route, s);
    eye.x = this.x - this.tz * across;
    eye.z = this.z + this.tx * across;
    eye.y = grade(eye.z);

    // Measure from the whole cross street. This keeps the lens down
    // under elevated trains until it has turned onto the next avenue.
    // The shortest block measures 79 m. Ease speed and acceleration to
    // zero over 30 m so the boom settles before the next approach.
    let gap = 39;
    for (const light of duty.grid) gap = Math.min(gap, Math.abs(eye.z - light.z));
    const t = Math.max(0, (gap - 9) / 30);
    return t ** 3 * (10 - 15 * t + 6 * t * t);
  }

  private aim({ bus }: Duty, target: Vector3, lead: number, pan: number, height: number) {
    const sn = Math.sin(bus.yaw);
    const cs = Math.cos(bus.yaw);
    target.x = bus.x - sn * lead + cs * pan;
    target.z = bus.z - cs * lead - sn * pan;
    target.y = grade(target.z) + height;
  }

  follow(
    duty: Duty,
    kind: 'bridge' | 'front' | 'street',
    eye: Vector3,
    aim: Vector3,
    side: number,
    u: number,
    aspect: number,
  ) {
    const s = this.station(duty);
    const slim = smooth(1.33, 0.85, aspect);
    if (kind === 'street') {
      // Skim the roof with the vanishing point between the signal heads.
      // On ultrawide screens, reduce the sideways move to keep the near
      // signal at the edge of the frame as the coach passes underneath.
      const panSide = side * clamp(1 - (aspect - 16 / 9) * 0.45, 0.2, 1);
      // Lift the aim with the lens so the horizon holds through each rise.
      const lift = 0.54 * this.track(duty, eye, s - 6.7 + 0.74 * u, 2.25 + panSide * (0.59 + 0.15 * u));
      const pan = -1.9 + panSide * (2.2 + 0.82 * u - 0.95 * slim);
      eye.y += 3.9 + 0.04 * u + lift;
      this.aim(duty, aim, 18.6, pan, 4.82 + 1.3 * u + lift);
      return field(53.6 + 10.4 * u, 11, aspect);
    }
    if (kind === 'front') {
      const open = this.track(duty, eye, s + 17.4 - 2.4 * u, 1.7 + side * (1.3 - 0.56 * u));
      eye.y += 4.01 + open * (1.87 - 1.46 * u);
      this.aim(duty, aim, 2.48 - 0.76 * u - 1.29 * slim, -0.09 * side, 1.78);
      return field(36.4 + 1.4 * u + 2 * open, 17, aspect);
    }
    // Leave a view of the destination sign and roof on the far side of every
    // overhead arm, even at the highest point of the crane move.
    const open = this.track(duty, eye, s - 15.7 - 3.2 * u, 1.55 + side * (0.44 + u));
    eye.y += 4.07 + open * (2.12 + 2.35 * u);
    this.aim(duty, aim, 0.83 + 1.6 * u - 1.89 * slim, side * 0.32 * (1 - slim), 1.68 - 0.54 * open);
    return field(39 + 2.9 * u + 3 * open, 13, aspect);
  }
}
