import { clamp01, damp, smooth } from '../core/math';
import { joint, type Point, type Sculpt } from './sculpt';
import type { LipSync } from './speech';
import type { Human } from './portrait';
import { Color, type Bone } from 'three';

const { abs, max, sin, cos, PI } = Math;

/** The corners of a mouth stay anchored as the centre opens and rounds.
 * Two shaped edges, teeth and tongue share the same skin. Each surface
 * stretches across the same arc, including under a moustache. */
export class Mouth {
  readonly hinge: Bone;
  readonly centre: Bone;
  readonly corners: Bone;
  readonly seam: Bone;
  readonly teeth: Bone;
  private readonly smile: number;
  readonly high: Bone;
  readonly low: Bone;
  private readonly height: number;
  private readonly depth: number;
  private readonly recoil: number;
  private readonly bearded: boolean;
  private round = 0;
  private front = 0;
  private grit = 0;
  constructor(b: Sculpt, head: Bone, at: Point, w: number, tone: string, smile: number, type?: Human, skin?: string) {
    this.hinge = joint(head, ...at);
    this.depth = at[2];
    this.bearded = type === 'driver' || type === 'gus';
    this.recoil = type === 'count' || type === 'yaga' ? 0.0059 : skin ? 0.0029 : 0;
    this.centre = joint(this.hinge);
    this.corners = joint(this.hinge);
    this.high = joint(this.hinge);
    this.low = joint(this.hinge);
    this.teeth = joint(this.centre);
    this.smile = smile;
    this.seam = joint(this.hinge);
    this.seam.scale.y = 0.001;
    const h = (this.height = Math.min(this.bearded ? 0.016 : 0.0205, w * 0.426));
    const thick = type === 'jac' || type === 'count' ? 0.0078 : type === 'nina' ? 0.006 : 0.0051;
    const n = type === 'local' ? 18 : 30;
    const lip = new Color(tone), cheek = new Color(skin ?? tone), edge = new Color();
    const front = (x: number) => (skin ? 0.0092 : 0.009) * x * x - (skin ? 0.0031 : 0.004);
    const shape = (x: number) => max(0, 1 - x * x) ** 0.71;
    const flex = (bone: Bone, build: () => void) =>
      b.on(bone, () => b.flex(bone === this.high || bone === this.low ? this.corners : this.seam, 0, w, build, true));
    flex(this.centre, () => {
      b.grid('#441a24', n, 4, (u, v, _, j) => {
        const x = u * 2 - 1;
        return [x * w, (2 * v - 1) * h, front(x) + 0.001, j === 0 ? 0.79 : j === 1 ? 1 : 0.53];
      });
      // The tongue is recessed far behind the lower border.
      b.grid('#be6461', n, 4, (u, v) => {
        const x = (2 * u - 1) * 0.746;
        return [x * w, (-0.99 + (0.62 - 0.991 * x * x) * v) * h, front(x) - 0.0004, 0.51 + 0.56 * v];
      });
    });
    flex(this.teeth, () => {
      b.surface(0.057, 0.03, () =>
        b.grid('#f3e5cf', n, 3, (u, v) => {
          const x = (u * 2 - 1) * 0.817;
          const join = abs(sin(PI * x * 5)) ** 12;
          return [
            x * w,
            (0.474 + 0.55 * v + 0.04 * x * x + 0.037 * join) * h,
            front(x) - 0.0007,
            0.96 - 0.216 * v - 0.48 * x * x - 0.102 * join * (1 - v),
          ];
        }),
      );
    });
    for (const sign of [-1, 1]) {
      const upper = sign > 0;
      const profile = upper
        ? [0.42, 0.71, 0.871, 0.909, 0.893, 0.876, 0.882, 0.941, 0.98]
        : [0.518, 0.838, 1.083, 1.202, 1.127, 0.914, 0.866, 0.91, 0.957];
      const reach = [-0.001, -0.0025, -0.0035, -0.00344, -0.002, -0.0003, 0.00121, 0.008, 0.032];
      const rise = [-0.024, 0.137, 0.341, 0.551, 0.816, 0.983, 1.155, 1.53, 1.77];
      const slope = upper
        ? [-0.611, -0.449, -0.26, -0.178, -0.129, -0.201, -0.158, 0.068, 0.16]
        : [0.793, 0.727, 0.51, 0.278, -0.018, -0.297, -0.456, -0.25, -0.02];
      flex(upper ? this.high : this.low, () => {
        b.surface(0.049, 0.195, () =>
          b.grid(
            tone,
            n,
            8,
            (u, _v, _, i) => {
              const x = u * 2 - 1;
              const bow = upper
                ? 0.841 + 0.391 * sin(8 * x) ** 2 * max(0, 1 - 1.81 * abs(x))
                : 1.146 + 0.092 * cos(PI * x);
              const y = thick * sign * shape(x) * rise[i] * bow;
              const z = front(x) + reach[i] * (i >= 7 ? 1 : shape(x));
              // Lose the hard edge before the cheek takes over. The lower
              // lip catches a little warm light only near its centre.
              const soft = smooth(4.15, 7.26, i);
              const light = !upper && i >= 2 && i <= 4 ? 0.052 * shape(x) : 0;
              edge.copy(lip).lerp(cheek, soft + light);
              return [
                x * w,
                y,
                z,
                profile[i] * (1 - 0.239 * x * x),
                edge,
                [x * 0.371, slope[i], -1],
              ];
            },
            false,
            !upper,
          ),
        );
      });
    }
    if (type === 'count')
      b.on(this.hinge, () => {
        for (const d of [-1, 1])
          b.stroke(
            '#fff4d8',
            [
              [d * w * 0.576, 0.009, -0.007, 0.0062],
              [d * w * 0.571, -0.006, -0.007, 0.0055],
              [d * w * 0.523, -0.023, -0.005, 0.0001],
            ],
            7,
            9,
          );
      });
  }
  move(t: number, dt: number, seed: number, amount: number, speech: number, joy: number, sync?: LipSync) {
    const v = sync?.rounding ?? cos(t * 19.51) * sin(t * 2.71 + seed);
    this.round = damp(this.round, max(0, v) * smooth(0.02, 0.36, amount), 25, dt);
    this.front = damp(this.front, max(0, -v) * smooth(0.02, 0.38, amount), 23, dt);
    this.grit = damp(this.grit, sync?.teeth ?? 0, 33, dt);
    const open = clamp01(amount * (0.924 - 0.24 * this.front) + 0.208 * this.grit);
    const span = 0.053 + open;
    const soften = max(0, joy);
    this.hinge.scale.x = 1.01 + 0.077 * soften - 0.237 * this.round + 0.084 * this.front - 0.085 * amount;
    this.hinge.rotation.z = 0.021 * speech * sin(t * 3.78 + seed);
    // Follow the chin as it recedes. Tilt the palate so that the roots
    // of the teeth stay up against the upper lip throughout a vowel.
    this.hinge.position.z = this.depth - this.recoil * open;
    const tilt = (this.bearded ? -0.134 : -0.289) * smooth(0.014, 0.82, open);
    const setback = this.height * span * Math.tan(-tilt);
    this.centre.rotation.x = tilt;
    this.centre.scale.y = span / cos(tilt);
    this.centre.position.y = (this.bearded ? -0.007 : -0.0089) * open;
    this.centre.position.z = -0.0041 * this.round + setback;
    this.corners.position.y = this.seam.position.y = this.smile + joy * 0.0105 - 0.006 * this.round - 0.0035 * open;
    // Recessed when the lips meet. A little more exposed on sibilants.
    this.teeth.scale.y = 1.08 - 0.092 * this.front;
    this.teeth.position.y = -0.0052 * this.grit;
    this.teeth.position.z = 0.009 * (1 - smooth(0.092, 0.306, open));
    for (const edge of [this.high, this.low]) {
      edge.position.y = this.centre.position.y + (edge === this.high ? 1 : -1) * this.height * span;
      edge.position.z = this.centre.position.z + (edge === this.high ? -setback : setback);
    }
  }
}
