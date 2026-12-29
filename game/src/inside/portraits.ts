import { Vector3 } from 'three';
import type { PerspectiveCamera } from 'three';
import { clamp, damp, lerp, smooth } from '../core/math';
import { Reading } from '../passengers/direction';
import { townsfolk } from '../story/route';

const { atan2, asin, atan, tan, cos, sin, hypot, PI, max, min } = Math;

// Height of the eyes, highest trimming, framing height at the face,
// bearing along the street, eye line, focal angle, turned shoulder,
// half-width including a raised hand. All lengths in world metres.
const sitting = [
  [1.632, 2.11, 1.622, 0.561, -0.077, 34, 0.302, 0.513],
  [1.491, 1.81, 1.344, -0.45, 0.063, 32, 0.223, 0.465],
  [1.362, 1.596, 1.224, 0.176, 0.004, 37, 0.157, 0.383],
  [1.686, 2.156, 1.614, -0.203, -0.099, 34, 0.337, 0.514],
  [1.774, 2.201, 1.625, -0.323, -0.138, 32, 0.214, 0.79],
  [1.862, 2.284, 1.781, -0.54, -0.248, 38, 0.26, 0.664],
  [1.432, 1.798, 1.372, 0.336, -0.019, 32, 0.13, 0.564],
  [1.812, 2.124, 1.381, -0.741, -0.169, 35, 0.319, 0.564],
  [1.923, 2.266, 1.491, 0.377, -0.117, 36, 0.221, 0.463],
  [1.69, 2.032, 1.718, -0.537, -0.029, 33, 0.195, 0.522],
  [1.72, 2.012, 1.548, -1.184, -0.082, 33, 0.271, 0.505],
];

export function shoulders(i: number) {
  return sitting[i][6];
}

// Off-axis composition with a screen mark for the near eye. Derive
// a yaw offset first and solve the vertical angle on its corrected
// plane. This keeps the same frame on a phone or an ultrawide without
// asking the renderer to change its projection centre.
export function stage(
  cam: Vector3,
  aim: Vector3,
  subject: Vector3,
  az: number,
  elevation: number,
  range: number,
  aspect: number,
  fov: number,
  fx: number,
  fy: number,
) {
  const k = tan((fov * PI) / 360);
  const u = (fx * 2 - 1) * aspect * k,
    v = (1 - fy * 2) * k;
  const pan = asin(clamp((u * hypot(1, elevation / range)) / hypot(1, u, v), -0.96, 0.96));
  const pitch = atan2(-elevation, range * cos(pan)) - atan(v);
  cam.set(subject.x + range * sin(az), subject.y + elevation, subject.z + range * cos(az));
  aim.set(
    cam.x - range * sin(az + pan) * cos(pitch),
    cam.y + range * sin(pitch),
    cam.z - range * cos(az + pan) * cos(pitch),
  );
  return fov;
}

export class CloseUp {
  private station = new Vector3();
  private mark = new Vector3();
  private push = 0;
  private sweep = 0;
  private intimacy = 0;
  private origin = 0;
  private aspect = 0;
  private key = '';
  private duration = 1;
  readonly reading = new Reading();
  elapsed = 0;
  audio?: number;
  reset() {
    this.key = '';
    this.reading.reset();
    this.audio = undefined;
    this.origin = this.elapsed = this.push = this.sweep = this.intimacy = 0;
  }
  speak(key: string, duration: number) {
    this.reading.next();
    this.key = key;
    this.duration = duration;
    this.elapsed = 0;
    this.origin += 1;
  }
  get phrase() {
    return this.key;
  }
  get progress() {
    return clamp(this.elapsed / this.duration, 0, 1);
  }
  get line() {
    return this.origin;
  }
  step(dt: number, reduced: boolean, index: number) {
    this.elapsed = this.audio ?? this.elapsed + dt;
    this.audio = undefined;
    this.reading.mark(index, this.key, this.elapsed, reduced, dt);
    const k = this.key;
    const weight =
      k === 'memory' || k === 'ends' || k === 'dad' || k === 'rider' || k === 'copy'
        ? 1
        : k === 'scarf' || k === 'solved' || k === 'warm'
          ? 0.61
          : k === 'relic'
            ? -0.371
            : k === 'hint'
              ? -0.125
              : 0;
    this.intimacy = damp(this.intimacy, reduced ? 0 : weight, 2.73, dt);
  }
  frame(
    cam: Vector3,
    aim: Vector3,
    c: PerspectiveCamera,
    index: number,
    served: boolean,
    since: number,
    reduced: boolean,
  ) {
    const n = townsfolk[index],
      ar = c.aspect,
      upright = ar < 0.93;
    const giving = this.key === 'relic';
    if (index === 2 && served && !giving) {
      // In portrait the slate sits beneath them. In landscape fit every
      // pair of feet inside the left side even on the smallest deck.
      const length = upright ? max(3.584, 0.171 + 1.62 / ar) : max(2.866, 5.487 / ar);
      this.aspect = ar;
      this.station.set(n.x - 0.566, upright ? 0.129 : 0.716, n.z + 0.949);
      return stage(
        cam,
        aim,
        this.station,
        0,
        1.078 - this.station.y,
        length,
        ar,
        upright ? 61 : 39.6,
        upright ? 0.5 : clamp(0.5 - 0.426 / ar, 0.28, 0.403),
        upright ? 0.489 : 0.514,
      );
    }
    const [eye, trim, field, bearing, up, fov, , breadth] = sitting[index];
    const missing = index === 8 && !served;
    this.aspect = ar;
    const height = missing ? 1.609 : eye;
    const top = missing ? 1.85 : trim;
    const creep = reduced ? 0 : smooth(0, 6.46, since);
    const over = sin(1.44 * index + 0.91);
    this.sweep = bearing + over * (0.057 * creep + 0.081 * this.intimacy);
    this.push = 1 - 0.073 * creep - 0.117 * this.intimacy;
    const rise = giving ? 0.349 : up - 0.061 * this.intimacy;
    // Leave room for the palm as it reaches toward Pip. In particular
    // the cap, the long spoon and the envelope reach beyond the elbow.
    const reach = [0.97, 0.97, 0.933, 0.977, 1.017, 1.045, 1.044, 0.991, 1.035, 1.091, 1.027][index];
    const span = field * (giving ? reach : this.push);
    const anchor = upright
      ? index === 5
        ? 0.467
        : 0.5
      : clamp(0.5 - min(0.182, 0.397 / ar) - 0.013 * over - (index === 5 ? 0.024 : 0), 0.279, 0.47);
    const x = !giving
      ? anchor
      : index === 9
        ? upright
          ? 0.416
          : 0.211 + 0.056 * smooth(1.19, 1.88, ar)
        : upright
          ? anchor
          : anchor - 0.019 - (index === 7 || index === 8 || index === 5 ? 0.044 * (1 - smooth(1.051, 1.353, ar)) : 0);
    const width = upright ? 0.449 : Math.min(x - 0.029, 0.56 - x);
    const limit = ar * Math.max(0.183, width);
    const needed = (breadth * (upright && index === 5 ? 1.129 : index === 4 ? 0.84 : 0.959)) / limit;
    // Leave a whole line of type below the photographer’s outstretched
    // hands. His offer includes the flight invitation as a second row.
    const seating = giving ? (index === 5 ? 1.793 : 1.637) : 1.59;
    const metres = max(needed, upright ? span * seating : span);
    const lens = giving ? (upright ? 48 : 38) : upright ? fov + 13 : lerp(fov, 31, smooth(2.1, 3.25, ar));
    const dist = metres / (2 * tan((lens * PI) / 360));
    const above = (top - height) / metres;
    const y =
      (giving ? (upright ? (index === 5 ? -0.009 : index === 6 ? 0.019 : 0.004) : 0.024) : 0) +
      (upright ? 0.095 : 0.114) +
      above +
      0.014 * creep +
      0.012 * over;
    this.station.set(n.x + 0.072 * sin(this.sweep), height, n.z + 0.072 * cos(this.sweep));
    return stage(cam, aim, this.station, this.sweep, rise, dist, ar, lens, x, y);
  }
  heading(i: number, first: boolean) {
    return (first ? sitting[i][3] : this.sweep) + PI;
  }
  light(target: Vector3, index: number) {
    // A soft shop light at the near cheek. It crosses with the lens so
    // a change of bank never leaves the eyes in silhouette.
    const az = this.sweep - 0.645;
    target.set(townsfolk[index].x + 1.678 * sin(az), sitting[index][0] + 0.849, townsfolk[index].z + 1.678 * cos(az));
  }
  focus(c: PerspectiveCamera) {
    const z = -this.mark.copy(this.station).applyMatrix4(c.matrixWorldInverse).z;
    return max(0.6, z - (this.key === 'relic' ? 0.323 : 0.112));
  }
  resized(ar: number) {
    return this.aspect !== ar;
  }
}
