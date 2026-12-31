import type * as T from 'three';
import { setEye, type Eye, type EyeType } from './eyes';
import type { LipSync } from './speech';
import { ear, model } from './modelling';
import type { Reading } from './direction';
import { Mouth } from './diction';
import { clamp01, damp, smooth } from '../core/math';
import { joint, Sculpt, sides, tau, type Point, type Ring, type Side } from './sculpt';

const { cos, sin, PI } = Math;
export type Human = 'tock' | 'gus' | 'jac' | 'driver' | 'yaga' | 'count' | 'local' | 'nina' | 'moss' | 'linnet';
export interface Skin {
  base: string;
  flush: string;
  crease: string;
  lips: string;
  hair: string;
  iris: string;
  jaw?: number;
  nose?: number;
  arch?: number;
  smile?: number;
  mature?: boolean;
  aperture?: number;
  slant?: number;
  /** Optional individual features of the through-service portrait. */
  detail?: boolean;
  noseTip?: number;
  brow?: number;
  beard?: number;
  freckles?: boolean;
}
export const palettes: Record<Human, Skin> = {
  tock: { base: '#efb587', flush: '#e78966', crease: '#9b4d3d', lips: '#b0594a', hair: '#f4e1c2', iris: '#329884' },
  gus: { base: '#cf906c', flush: '#cf6848', crease: '#814330', lips: '#983b2f', hair: '#7c3423', iris: '#c47525' },
  moss: {
    base: '#da986c', flush: '#d56551', crease: '#883934', lips: '#a7353c', hair: '#bab0ad', iris: '#2d8172',
    mature: true, jaw: .943, nose: .0276, smile: .0073,
  },
  linnet: {
    base: '#d18c68', flush: '#bf5443', crease: '#722737', lips: '#95273e', hair: '#3c2732', iris: '#3a7567',
    jaw: .93, mature: true, arch: -.057, nose: .026, smile: .007,
  },
  nina: {
    base: '#f4b986',
    flush: '#f0815a',
    lips: '#b83e3c',
    crease: '#963927',
    hair: '#8a3023',
    iris: '#329884',
    jaw: 0.943,
    nose: 0.027,
    arch: -0.073,
    smile: 0.007,
  },
  jac: { base: '#ad674a', flush: '#b64d41', crease: '#692a29', lips: '#972c39', hair: '#361b28', iris: '#cb7851' },
  driver: { base: '#cd885f', flush: '#cb6748', crease: '#7b3c33', lips: '#9d534c', hair: '#f4e2c9', iris: '#5ea3b9' },
  yaga: { base: '#db987c', flush: '#de6c59', crease: '#8e4337', lips: '#a7353c', hair: '#e2d3c3', iris: '#779f5e' },
  count: { base: '#e5d5cf', flush: '#cc9795', crease: '#8e626f', lips: '#a43551', hair: '#231b31', iris: '#ca304c' },
  local: { base: '#eeb98e', flush: '#dd8561', crease: '#733629', lips: '#a35243', hair: '#562732', iris: '#5f9b88' },
};

/** A shared performance rig with a different natural resting pose for each face. */
export class Portrait {
  private eyes: Eye[] = [];
  private lips?: Mouth;
  private convergence = 0.2;
  private jaw?: T.Bone;
  private lowerFace?: T.Bone;
  private cheeks?: T.Bone;
  private gazeX = 0;
  private gazeY = 0;
  private open = 0;
  private opening = 0.86;
  private browAngle = 0;
  private fixedEyes = false;
  private commuter = false;
  private emotion = 0;
  private smile = 0;
  private emphasis = 0;
  private ask = 0;

  eye(b: Sculpt, head: T.Bone, side: Side, at: Point, r: number, skin: Skin, type: EyeType) {
    const { rig, opening, browAngle, convergence, wick } = setEye(b, head, side, at, r, skin, type);
    this.eyes.push(rig);
    this.opening = opening;
    this.browAngle = browAngle;
    this.convergence = convergence;
    this.fixedEyes = wick;
    this.commuter = type === 'local';
  }

  mouth(b: Sculpt, head: T.Bone, at: Point, w: number, tone: string, smile = 0.009, type?: Human, base?: string) {
    this.lips = new Mouth(b, head, at, w, tone, smile, type, base);
  }

  get speechSource() {
    return this.lips?.centre;
  }

  hingedJaw(bone: T.Bone) {
    this.jaw = bone;
  }

  chin(b: Sculpt, head: T.Bone, build: () => void) {
    this.lowerFace ??= joint(head);
    b.flex(this.lowerFace, -0.081, -0.142, build);
  }

  expression(b: Sculpt, head: T.Bone, build: () => void) {
    this.cheeks = joint(head);
    b.accent(
      this.cheeks,
      (x, y, z) => {
        if (z > -0.098 || y < -0.112 || y > 0.006) return 0;
        const w = Math.abs(x);
        return smooth(0.025, 0.072, w) * smooth(0.151, 0.107, w) * smooth(-0.112, -0.062, y) * smooth(0.006, -0.031, y);
      },
      () => this.chin(b, head, build),
    );
  }

  animate(
    t: number,
    dt: number,
    seed: number,
    focus: number,
    voice: number,
    speech: number,
    turn: number,
    reduced: boolean,
    sync?: LipSync,
    act?: Reading,
  ) {
    const quiet = reduced ? 0.27 : 1;
    const T = t + 3.337 * seed;
    const beat = Math.floor(T * 0.71 + 0.172 * sin(T * 1.18 + seed));
    // Brief, held looks precede the head turn. They settle on the listener
    // during conversation. The near eye converges slightly more than the far.
    const trace = Math.floor(T * 1.86 + 0.16 * sin(T * 0.921));
    const sideways = sin(beat * 2.289 + seed) * 0.169 * (1 - 0.929 * focus) + sin(4.551 * trace + seed) * 0.021;
    const rise = cos(beat * 4.17) * 0.069 * (1 - 0.792 * focus) + 0.009 * cos(1.712 * trace);
    this.gazeX = damp(this.gazeX, (act?.gaze ?? 0) + quiet * sideways + turn * 0.12, 29, dt);
    this.gazeY = damp(this.gazeY, (act?.focus ?? 0) + quiet * rise + (this.fixedEyes ? 0.025 : 0.088), 23, dt);
    this.open = damp(this.open, clamp01(voice * 1.21), this.open < voice ? 41 : 24, dt);
    // The interval wanders, but is independent of refresh rate and is
    // exactly repeatable when a player replays a line. Occasionally the
    // first blink is followed by a shallower one.
    const period = 3.23 + 0.84 * sin(seed * 5.64),
      cycle = Math.floor(T / period);
    const tick = T - period * cycle - 0.909 - 0.583 * sin(17.107 * cycle + seed);
    const second = sin(cycle * 4.131 + seed * 0.719) > 0.762;
    this.smile = damp(this.smile, act?.smile ?? 0.071 * focus, 13, dt);
    this.emphasis = damp(this.emphasis, act?.raise ?? 0, 15, dt);
    this.ask = damp(this.ask, act?.arch ?? 0, 13, dt);
    const emph = (1 - cos(T * 3.15)) * 0.5;
    this.emotion = damp(this.emotion, (0.23 + 0.72 * emph) * speech + 0.42 * this.open, 7, dt);
    for (const { gaze, top, bottom, brow, height, side } of this.eyes) {
      gaze.rotation.set(this.gazeY, this.gazeX + side * (this.convergence * 1.016 + 0.013 * focus), 0);
      if (this.fixedEyes) continue;
      const at = tick + 0.0053 * side;
      const blink = Math.max(
        act?.lids ?? 0,
        smooth(0, 0.055, at) * (1 - smooth(0.083, 0.211, at)),
        second ? 0.89 * smooth(0.239, 0.307, at) * (1 - smooth(0.333, 0.452, at)) : 0,
      );
      const lift =
        this.emotion * (0.709 + side * sin(T * 2.43) * 0.298) + 0.64 * this.emphasis + side * 0.76 * this.ask;
      const warm = Math.max(0, this.smile);
      const aperture = this.opening + lift * 0.083 + this.emphasis * 0.143 - 0.058 * warm + 0.31 * (this.gazeY - 0.073);
      const soft = 0.056 * smooth(0.24, 1, -sin(T * 1.74)) + 0.017 * side * sin(T * 0.619 + seed);
      top.rotation.x = (aperture - soft) * (1 - blink) - 0.247 * blink;
      const shelf = (this.commuter ? -0.308 : -0.352) + 0.056 * lift + 0.346 * (this.gazeY - 0.091) + 0.114 * warm;
      bottom.rotation.x = shelf * (1 - blink) - 0.118 * blink;
      brow.position.y =
        height + lift * 0.0118 - 0.005 * blink + 0.002 * sin(T * 1.23 + side * 0.68) + 0.0026 * side * this.ask;
      brow.rotation.z =
        side * (this.browAngle - lift * 0.159 + 0.118 * this.smile) - 0.052 * this.ask + 0.061 * sin(T * 2.2) * speech;
    }
    if (this.cheeks) {
      this.cheeks.position.y = 0.0058 * this.smile + 0.0015 * this.emotion;
      this.cheeks.position.z = -0.0016 * Math.max(0, this.smile) + 0.0022 * this.open;
      this.cheeks.scale.x = 1 + 0.017 * this.smile;
    }
    this.lips?.move(t, dt, seed, this.open, speech, this.smile, sync);
    if (this.lowerFace) this.lowerFace.rotation.x = -0.085 * this.open;
    if (this.jaw) this.jaw.rotation.x = -0.075 - this.open * 0.258;
  }
}

/** Keep the crown continuous as its rings close, with a deeper value at
 * the temple and a broken sweep of light following the comb at mid-height. */
export function crownTone(a: number, v: number, direction = 1) {
  const turn = sin(PI * v);
  const grain = 0.068 * sin(a * 9 + 2.3 * direction * v) + 0.04 * cos(a * 5 - direction * v);
  return 0.671 + 0.269 * v + turn * (0.145 + grain);
}

/** The jaw, temples, brow and cheek planes are one continuous painted mesh. */
export function face(b: Sculpt, head: T.Bone, f: Portrait, who: Human, colour = palettes[who]) {
  const { base, lips, hair } = colour;
  const old = who === 'tock' || who === 'driver' || who === 'yaga' || colour.mature;
  const sharp = who === 'count',
    young = who === 'jac' || who === 'nina',
    gus = who === 'gus',
    yaga = who === 'yaga';
  const broad = gus ? 1.087 : who === 'tock' ? 1.03 : sharp ? 0.931 : 1;
  const jaw = colour.jaw ?? (sharp ? 0.77 : young ? 0.86 : gus ? 1.072 : yaga ? 0.897 : 1);
  const rows: Ring[] = [
    [-0.187, 0, 0, -0.066, 0, 0.62],
    [-0.18, 0.061 * jaw, 0.081, -0.06, 0, 0.8],
    [-0.156, 0.107 * jaw, 0.124, -0.035, 0, 0.91],
    [-0.13, 0.133 * jaw, 0.143, -0.022, 0, 0.99],
    [-0.098, 0.145 * (0.18 + 0.82 * jaw), 0.16, -0.011, 0, 0.97],
    [-0.071, 0.151 * (0.44 + 0.56 * jaw), 0.169, -0.007],
    [-0.047, 0.162, 0.175, -0.002],
    [-0.027, 0.172, 0.177, 0.001],
    [-0.007, 0.172, 0.179, 0.006],
    [0.019, 0.17, 0.18, 0.009],
    [0.044, 0.171, 0.185, 0.009],
    [0.066, 0.174, 0.193, 0.008],
    [0.094, 0.176, 0.192, 0.013],
    [0.122, 0.171, 0.184, 0.017],
    [0.153, 0.16, 0.17, 0.019],
    [0.186, 0.136, 0.148, 0.02],
    [0.207, 0.084, 0.11, 0.018],
    [0.218, 0, 0, 0.017],
  ];
  f.expression(b, head, () => model(b, rows, who, colour, broad, !!old));
  const spread = (sharp ? 0.069 : young ? 0.073 : 0.071) * broad;
  const radius = young ? 0.046 : gus ? 0.042 : sharp ? 0.041 : who === 'local' ? 0.0416 : 0.045;
  for (const d of sides) {
    const x = d * broad * 0.171;
    ear(b, d, x, who, colour);
    f.eye(b, head, d, [spread * d, 0.013, who === 'local' ? -0.143 : -0.141], radius, colour, who);
    if (who === 'jac' || sharp)
      b.metal(() => {
        b.rim('#ffc467', [x + d * 0.005, -0.079, -0.015], 0.019, 0.024, 0.0049, 16);
        b.bead('#ffd697', [x + d * 0.004, -0.056, -0.015], 0.009, 8);
      });
  }
  const my = old || gus ? -0.095 : -0.084;
  const wide = sharp ? 0.049 : who === 'nina' ? 0.048 : young ? 0.053 : 0.045;
  // Set the lip line just clear of the muzzle, inside the beard if present.
  const setBack = gus || who === 'driver' ? -0.191 : yaga ? -0.18 : old ? -0.177 : -0.179;
  f.mouth(b, head, [0, my, setBack], wide, lips, colour.smile ?? (sharp ? 0.012 : 0.006), who, base);
  if (who === 'local') return;
  // A continuous hair cap shaped to follow the temples, kept clear of the brows.
  b.grid(
    hair,
    26,
    9,
    (u, v) => {
      const a = tau * u,
        w = (1 + cos(a)) * 0.5;
      // Shape the hairline behind the ears. A low spherical cap leaves
      // triangular corners in the air at the temple on a three-quarter view.
      const angle =
        -0.79 +
        w ** 3.1 * (sharp ? 1.342 - 0.218 * w ** 48 : 1.372) +
        sin(a) ** 2 * (who === 'tock' ? 0.519 : sharp ? 0.306 : 0.373);
      const t = angle + v * (PI / 2 - angle);
      const side = broad * (0.194 - 0.026 * sin(a) ** 4 * (1 - smooth(0, 0.242, v)));
      return [
        side * sin(a) * cos(t),
        0.018 + 0.225 * sin(t),
        0.017 - (sharp ? 0.225 : 0.22) * cos(a) * cos(t),
        crownTone(a, v, sharp ? -1 : 1),
      ];
    },
    true,
  );
}

/** Hand-combed locks, with a separate lighter filament along the turn. */
export function lock(b: Sculpt, c: string, highlight: string, points: [number, number, number, number][]) {
  const width = Math.max(...points.map((p) => p[3]));
  const large = width > 0.019;
  b.stroke(c, points, (points.length - 1) * (large ? 4 : 3), large ? 16 : 9, 0.89, highlight);
}

export function spectacles(b: Sculpt, side: Side, x = 0.071, y = 0.008, r = 0.053, monocle = false) {
  const d = side,
    z = -0.194;
  b.metal(() => {
    b.rim('#734837', [d * x, y, z], r, r, monocle ? 0.009 : 0.005, 22);
    b.rim('#ffc866', [d * x, y, z - 0.006], r, r, monocle ? 0.005 : 0.003, 22);
    if (!monocle)
      b.stroke(
        '#dfa054',
        [
          [d * (x + r), y, z, 0.004],
          [d * 0.148, 0.014, -0.197, 0.004],
          [d * 0.18, 0.016, -0.065, 0.0035],
          [d * 0.182, 0, 0.018, 0.002],
        ],
        10,
        6,
      );
    if (!monocle && side > 0) {
      b.stroke(
        '#b77839',
        [
          [-x + r, y + 0.003, z - 0.006, 0.0041],
          [-0.015, y + 0.013, -0.212, 0.004],
          [0, y + 0.016, -0.218, 0.004],
          [0.015, y + 0.013, -0.212, 0.004],
          [x - r, y + 0.003, z - 0.006, 0.0041],
        ],
        12,
        8,
      );
      b.stroke(
        '#ffdd91',
        [
          [-x + r, y + 0.005, z - 0.009, 0.001],
          [-0.014, y + 0.015, -0.215, 0.0015],
          [0, y + 0.018, -0.221, 0.0015],
          [0.014, y + 0.015, -0.215, 0.0015],
          [x - r, y + 0.005, z - 0.009, 0.001],
        ],
        12,
        5,
      );
      for (const d of sides)
        b.bead('#b36d39', [d * (x - r), y - 0.002, z + 0.004], [0.004, 0.014, 0.007], 8, -0.26 * d);
    }
    b.stroke(
      '#feefd4',
      [
        [d * x - r * 0.84, y + 0.18 * r, z - 0.009, 0.0004],
        [d * x - r * 0.66, y + 0.51 * r, z - 0.009, 0.0022],
        [d * x - r * 0.43, y + 0.69 * r, z - 0.009, 0.0004],
      ],
      5,
      5,
    );
  });
}
