import * as T from 'three';
import { clamp, damp, smooth } from '../core/math';
import type { Effect } from '../core/audio';
import { type BirdCall } from '../story/reels';
import { joint, sides, type Side, type Sculpt } from '../passengers/sculpt';

const { sin, cos, PI } = Math;
const ink = '#21172b',
  light = '#fff0be';
const colours = [
  { wings: '#354a66', back: '#202c4a', breast: '#d93629', bib: '#ff8f36', mark: '#70879d' },
  { wings: '#574032', back: '#39232c', breast: '#ac2b33', bib: '#ff6236', mark: '#b07447' },
  { wings: '#34625e', back: '#1c3340', breast: '#cf3829', bib: '#ffa633', mark: '#7ba993' },
];

function flightFeathers(b: Sculpt, side: Side, n: number) {
  const { wings, back, mark } = colours[n];
  b.bead(back, [0, -0.009, 0.011], [0.013, 0.031, 0.029], 9, -side * 0.069);
  for (let i = 0; i < 3; i++) {
    b.place([0.003 * side, -0.017 + i * 0.009, 0.018], [-0.453 - i * 0.231, 0, 0], () => {
      b.bead(i === 1 ? back : wings, [0.0038 * i * side, -0.021, 0.002], [0.009, 0.032, 0.008], 8);
      b.bead(mark, [0.007 * side, -0.031, 0.005], [0.004, 0.008, 0.005], 6);
    });
  }
  b.bead(wings, [side * 0.004, -0.007, 0.004], [0.012, 0.026, 0.021], 8, side * 0.065);
}

function beak(b: Sculpt, bottom = false) {
  const k = bottom ? -0.74 : 1;
  b.place([0, 0, 0], [-PI / 2, 0, 0], () => {
    b.loft(
      bottom ? '#d47729' : '#ffbe45',
      [
        [-0.004, 0.011, 0.007],
        [0.002, 0.014, 0.009],
        [0.012, 0.01, 0.007],
        [0.021, 0.004, 0.0025],
        [0.023, 0, 0],
      ],
      10,
      (p, _, i) => {
        if (bottom) p[0] *= -1;
        p[2] = k * (Math.max(-0.001, p[2] + 0.003) * 0.96 - 0.00051 * i);
        if (i > 2) p[3] = 0.815;
        if (p[2] * k < 0) p[4] = '#70341e';
      },
    );
  });
}

const callPitch = [0.917, 1.13, 1.26, 1.04];
// Three small actors share the coat's draw call. The sound is cued by
// simulation time, never by wall-clock callbacks which outlive a visit.
export class Robin {
  private body: T.Bone;
  private head: T.Bone;
  private lower: T.Bone;
  private eyes: T.Bone;
  private wings: T.Bone[];
  readonly foot: T.Bone;
  private elapsed = 11;
  private queued = false;
  private rest = 1;
  private attending = 0;
  private call: BirdCall = 'peep';
  private snooze = 0;
  private hush = false;
  private peek = 0;
  private scale: number;
  constructor(
    b: Sculpt,
    hat: T.Bone,
    readonly n: number,
  ) {
    const { wings, back, breast, bib, mark } = colours[n];
    const x = [-0.112, 0.115, -0.008][n],
      z = [-0.041, 0.012, 0.032][n];
    const root = (this.foot = joint(hat, x, n === 2 ? 0.144 : n === 0 ? 0.143 : 0.138, z));
    this.scale = [1, 0.932, 0.901][n];
    b.on(root, () => {
      b.bead('#4d2731', [0, -0.013, 0], [0.052, 0.018, 0.05], 11);
      b.bead('#431e2d', [0, -0.004, 0], [0.043, 0.009, 0.037], 10);
      b.bead(ink, [0, 0.002, -0.002], [0.031, 0.004, 0.026], 9);
    });
    this.body = joint(root, 0, 0.012);
    this.head = joint(this.body, 0, 0.061, -0.008);
    this.eyes = joint(this.head, 0, 0.004, -0.027);
    this.lower = joint(this.head, 0, -0.0066, -0.041);
    this.wings = sides.map((side) => joint(this.body, side * 0.032, 0.046, -0.005));
    b.on(this.body, () => {
      for (const d of sides) {
        b.bead('#814231', [0.015 * d, -0.011, 0.002], [0.0032, 0.009, 0.0032], 6);
        for (const j of [-1, 0, 1]) {
          b.stroke(
            '#da8335',
            [
              [0.015 * d, -0.016, 0, 0.0032],
              [0.015 * d + j * 0.004, -0.013, -0.013, 0.0026],
              [0.015 * d + j * 0.007, -0.017, -0.025 + Math.abs(j) * 0.004, 0.0007],
            ],
            4,
            4,
          );
        }
      }
      b.bead(back, [0, 0.025, 0.001], [0.041, 0.044, 0.04], 11);
      b.bead(wings, [0, 0.021, 0.003], [0.041, 0.037, 0.043], 10);
      b.bead(light, [0, 0.016, -0.015], [0.037, 0.031, 0.034], 10);
      b.bead(breast, [0, 0.036, -0.022], [0.037, 0.029, 0.032], 10);
      b.bead(bib, [0, 0.03, -0.027], [0.031, 0.021, 0.0285], 10);
      for (const d of sides) {
        b.place([d * 0.008, 0.005, 0.063], [-0.22, d * 0.135, -d * 0.17], () => {
          b.bead(back, [0, 0, 0], [0.012, 0.004, 0.042], 8);
          b.bead(mark, [0, 0.001, 0.027], [0.009, 0.004, 0.011], 6);
        });
      }
    });
    this.wings.forEach((wing, i) => b.on(wing, () => flightFeathers(b, sides[i], n)));
    b.on(this.head, () => {
      b.bead(back, [0, 0.004, 0.002], [0.046, 0.042, 0.044], 13);
      b.bead(wings, [0, 0.016, 0], [0.045, 0.033, 0.044], 11);
      b.bead(breast, [0, -0.01, -0.021], [0.043, 0.03, 0.025], 12);
      b.bead(bib, [0, -0.017, -0.029], [0.034, 0.024, 0.021], 10);
      for (const d of sides) {
        b.bead(mark, [0.029 * d, 0.028, -0.027], [0.011, 0.004, 0.007], 8, -d * 0.27);
        b.bead(light, [0.036 * d, -0.009, -0.033], [0.006, 0.004, 0.005], 8, d * 0.216);
        b.bead(ink, [0.025 * d, 0.002, -0.039], [0.011, 0.0016, 0.0027], 8, -d * 0.052);
      }
      for (let i = 0; i <= 2; i++)
        b.place([0.008 * (i - 1), 0.047, 0.008], [0.76 + 0.124 * i, -0.29, -0.059 * (i - 1)], () => {
          b.bead(i === 1 ? mark : wings, [0, 0, 0], [0.006, 0.016 + 0.003 * (1 - i), 0.004], 7);
        });
      b.place([0, -0.006, -0.041], [0, 0, 0], () => beak(b));
    });
    b.on(this.lower, () => beak(b, true));
    b.on(this.eyes, () => {
      for (const d of sides) {
        b.bead(light, [d * 0.025, 0.002, -0.007], [0.0118, 0.0126, 0.0079], 9);
        b.surface(0.128, 0.019, () => b.bead('#151325', [d * 0.024, 0.002, -0.009], [0.0109, 0.0121, 0.0087], 10));
        b.light(0.61, () => b.bead('#fffbed', [d * 0.022, 0.007, -0.016], 0.0038, 7));
      }
    });
  }
  sing(lag = 0, sneeze = false) {
    this.queued = true;
    this.elapsed = -lag;
    this.call = sneeze ? 'sneeze' : this.n === 0 ? 'peep' : this.n === 1 ? 'doublet' : 'trill';
    this.hush = false;
  }
  quiet() {
    this.hush = true;
    this.elapsed = 11;
    this.queued = false;
  }
  get calling() {
    return (
      !this.hush && this.elapsed >= 0 && this.elapsed < (this.call === 'trill' ? 0.914 : this.n === 1 ? 0.49 : 0.333)
    );
  }
  get singing() {
    return !this.hush && this.elapsed < 1.3;
  }
  update(t: number, dt: number, watching: number, reduced: boolean, fx?: (kind: Effect, pitch?: number) => void) {
    const { n } = this;
    this.elapsed += dt;
    const playing = !this.hush && this.elapsed >= 0;
    if (playing && this.queued) {
      this.queued = false;
      fx?.(this.call, callPitch[this.call === 'sneeze' ? 3 : n]);
    }
    const age = this.elapsed;
    const action = (at: number, l = 0.083) => smooth(at - 0.033, at, age) * (1 - smooth(at + 0.035, at + l, age));
    const sneeze = this.call === 'sneeze';
    // The beak opens a frame before the attack. Bobbin's single
    // note is the last one the audience hears in each full chorus.
    const song = sneeze
      ? action(0.148, 0.271)
      : n === 0
        ? action(0.057, 0.107)
        : n === 1
          ? Math.max(action(0.053), action(0.364, 0.094))
          : smooth(0.033, 0.118, age) * (1 - smooth(0.724, 0.897, age)) * (0.67 + 0.239 * sin(age * 66));
    const start = smooth(-0.27, -0.023, age),
      end = smooth(2.18, 3.1, age);
    const show = this.hush ? 0 : start * (1 - end);
    const twitch = Math.max(0, cos(t * (1.67 + n * 0.143) + n * 8.17)) ** 8;
    const hop = Math.max(action(0.042, 0.361), n === 1 ? action(0.376, 0.38) : 0);
    const pleased = smooth(0.408, 0.86, age) * (1 - smooth(1.321, 1.846, age));
    this.attending = damp(this.attending, Math.max(show, watching), 6.7, dt);
    this.rest = damp(this.rest, 1 - this.attending, 12, dt);
    const sleep = this.rest,
      active = this.attending,
      move = reduced ? 0.17 : 1;
    const tick = t + 1.974 * n;
    const pulse = sin(4.726 * tick);
    const blink = 1 - smooth(0.01, 0.052, Math.abs((tick % 3.12) - 0.615));
    this.peek = damp(this.peek, Math.max(blink, sleep, sneeze ? song : 0), 32, dt);
    this.snooze = damp(this.snooze, hop, 19, dt);
    const lift = this.snooze * move;
    this.body.position.y = 0.008 + 0.0021 * pulse * move + active * 0.012 + lift * 0.027;
    this.body.rotation.set(-0.249 * sleep + 0.085 * lift, 0.133 * active * move * cos(4 * tick), 0.026 * pulse * move);
    this.foot.scale.setScalar(this.scale);
    this.foot.rotation.y = [-1.363, -0.459, -0.822][n];
    this.head.rotation.set(
      -0.103 * sleep +
        0.093 +
        0.173 * active +
        0.197 * song * (sneeze ? -1.65 : 1) * move -
        0.179 * pleased * move +
        0.042 * move * twitch,
      -0.046 + 0.059 * n - 0.19 * show * move + 0.238 * twitch * move * active + 0.401 * sleep,
      0.233 * sleep + 0.197 * move * pleased + 0.131 * twitch * active * move,
      'YXZ',
    );
    this.eyes.scale.y = clamp(1.09 - 1.19 * this.peek, 0.004, 1);
    this.eyes.position.z = -0.027 + 0.009 * this.peek;
    this.lower.rotation.x = -0.052 - 0.654 * song;
    for (let i = 0; i < 2; i++)
      this.wings[i].rotation.z = sides[i] * (0.069 + 0.099 * twitch + lift * (1.081 + 0.553 * sin(age * 45)));
  }
}
