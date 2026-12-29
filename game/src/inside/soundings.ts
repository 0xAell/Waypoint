import * as T from 'three';
import { clamp, lerp, smooth, Rng } from '../core/math';
import { Sculpt, tau, type Point, type Sample, type Side } from '../passengers/sculpt';

const { abs, cos, sin, pow, PI } = Math;
export const liveries = [
  // Ridge, flank, glint, returning wave, belly, fold, iris.
  ['#123872', '#166596', '#5dd8d6', '#97e8ee', '#fff2d4', '#b99383', '#e49a3c'],
  ['#431f5a', '#9a4c7e', '#e69aae', '#ffd3af', '#ffe1bd', '#b57d7a', '#65cab1'],
  ['#075060', '#11947f', '#9fe4c3', '#fec957', '#ffedba', '#c88858', '#de791f'],
].map(([deep, side, surf, trim, cream, seam, eye]) => ({
  deep: new T.Color(deep),
  side: new T.Color(side),
  surf: new T.Color(surf),
  trim: new T.Color(trim),
  cream: new T.Color(cream),
  seam: new T.Color(seam),
  star: trim,
  pale: cream,
  eye,
}));
export type Swatch = (typeof liveries)[number];

/** +X swims forward. Each station gives the centre-line height and the
 * vertical and transverse radii. The last two stations round off the nose. */
const stations = [
  [-3.52, 0.071, 0.071, 0.176],
  [-3.39, 0.073, 0.122, 0.199],
  [-3.26, 0.08, 0.163, 0.201],
  [-3.04, 0.088, 0.204, 0.184],
  [-2.72, 0.113, 0.269, 0.201],
  [-2.28, 0.154, 0.395, 0.282],
  [-1.86, 0.162, 0.514, 0.388],
  [-1.4, 0.126, 0.701, 0.539],
  [-0.75, 0.134, 0.931, 0.72],
  [-0.14, 0.137, 1.063, 0.851],
  [0.511, 0.128, 1.14, 0.979],
  [1.092, 0.134, 1.18, 1.05],
  [1.636, 0.146, 1.166, 1.036],
  [2.06, 0.14, 1.117, 0.981],
  [2.542, 0.104, 1.013, 0.873],
  [2.819, 0.081, 0.86, 0.751],
  [3.08, 0.061, 0.644, 0.584],
  [3.279, 0.014, 0.361, 0.382],
  [3.366, -0.012, 0.149, 0.207],
  [3.394, -0.03, 0.002, 0.012],
];
const interpolate = (index: number, k: number) => {
  const i = Math.min(stations.length - 2, Math.max(0, index | 0)),
    f = clamp(index - i, 0, 1);
  const a = stations[Math.max(0, i - 1)][k],
    b = stations[i][k],
    c = stations[i + 1][k],
    d = stations[Math.min(stations.length - 1, i + 2)][k];
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
};
function station(x: number) {
  let n = 0,
    high = stations.length - 1;
  while (high - n > 1) {
    const mid = (n + high) >> 1;
    if (stations[mid][0] < x) n = mid;
    else high = mid;
  }
  for (let j = 0; j < 10; j++) {
    const m = (n + high) / 2;
    if (interpolate(m, 0) < x) n = m;
    else high = m;
  }
  return (n + high) / 2;
}

export class Pattern {
  readonly palette: Swatch;
  private size: number;
  constructor(readonly id: number, readonly distant = false) {
    this.palette = liveries[id];
    this.size = [1, 0.94, 1.041][id];
  }
  // The lower jaw narrows at the lip. Shallow longitudinal grooves catch
  // the moving sky light, converging at the chin and at the tail stock.
  private shape(x: number, a: number, t: number, margin = 0): Point {
    const y = interpolate(t, 1),
      h = interpolate(t, 2) * this.size,
      z = interpolate(t, 3);
    const u = cos(a),
      v = sin(a),
      throat = smooth(-1.62, 0.57, x) * smooth(-0.156, -0.571, u);
    const rib = pow(0.5 + 0.5 * cos(28 * a + 0.239 * x * sin(2 * a)), 2.81);
    const r = 1 + throat * (0.008 - (this.distant ? 0.019 : 0.027) * rib);
    const cheek = smooth(2.2, 2.91, x) * smooth(3.4, 3.05, x);
    const lip = throat * 0.024 + (1 - 0.18 * abs(v)) * 0.11 * cheek;
    return [
      x,
      y + (r * h + margin) * u + 0.065 * h * v * v * smooth(0.57, -0.69, x) - 0.038 * cheek * v * v,
      v * (r * z * (1 + lip * (1 - u * u)) + margin),
    ];
  }
  point(x: number, a: number, side: Side = 1, offset = 0): Point {
    return this.shape(x, a * side, station(x), offset);
  }
  crest(x: number) {
    return this.point(x, 0)[1];
  }
  get bladeSpan() {
    return [1.973, 1.82, 1.586][this.id];
  }
  get finX() {
    return -0.016;
  }
  private dye = new T.Color();
  private colour(x: number, a: number): T.Color {
    const p = this.palette,
      u = cos(a),
      v = sin(a),
      ca = abs(v);
    const undulation = 0.091 * sin(1.06 * x + 0.42) + 0.026 * sin(3 * x + a) * ca;
    const sweep = 0.016 * sin(x * 2.43 + a * 0.56) + undulation - 0.052;
    const edge = lerp(-0.32, sweep, smooth(-2.69, -0.18, x));
    const chin = smooth(1.43, 2.78, x);
    const light = edge - 0.11 + 0.1 * chin;
    const c = this.dye;
    c.copy(p.deep).lerp(p.side, smooth(0.981, 0.065, u + 0.082 * sin(x * 2.33 + a)));
    c.lerp(p.surf, 0.36 * smooth(0.51, -0.012, u - edge));
    c.lerp(p.trim, 0.87 * smooth(0.117, 0.017, abs(u - edge - 0.009)) * (1 - 0.77 * chin));
    c.lerp(p.cream, smooth(light + 0.061, light - 0.033, u));
    const fade = smooth(-2.7, 0.39, x) * smooth(edge - 0.114, -0.57, u);
    const fold = pow(0.5 + 0.5 * cos(28 * a + 0.239 * x * sin(2 * a)), 2.69);
    c.lerp(p.seam, fade * (0.086 + 0.517 * fold));
    return c;
  }
  paint(b: Sculpt) {
    b.surface(0.134, 0.342, () => {
      b.grid(
        this.palette.pale,
        this.distant ? 84 : 136,
        this.distant ? 45 : 95,
        (u, v): Sample => {
          const t = (stations.length - 1) * v,
            x = interpolate(t, 0),
            a = tau * u;
          const wave =
            0.032 * sin(5.3 * x + sin(13 * a * 2)) * cos(2.8 * x + 5 * a) + 0.024 * sin(23.1 * x + 3 * sin(8 * a));
          const tint = 0.992 + wave + 0.023 * cos(a * 9 + 1.512 * x);
          return [...this.shape(x, a, t), tint, this.colour(x, a)];
        },
        true,
        true,
      );
    });
  }
}

/** A short curved sail rising from the back. Its leading edge is round,
 * the trailing edge folds under. */
export function dorsal(b: Sculpt, body: Pattern) {
  const p = body.palette;
  const tip = [0.433, 0.336, 0.222][body.id];
  b.grid(
    p.star,
    body.distant ? 13 : 24,
    body.distant ? 11 : 19,
    (u, v) => {
      const w = 0.504 * pow(1 - v, 0.79),
        q = sin(u * tau);
      const x = -1.39 - 0.821 * v + w * cos(u * tau);
      const height = body.crest(-1.51);
      const y = lerp(0.562 + 0.057 * q, height + tip, v) + 0.185 * (1 - v) * cos(u * tau);
      const z = w * q * (0.297 + 0.093 * (1 - v));
      return [
        x,
        y,
        z,
        0.938 + 0.104 * v,
        p.deep
          .clone()
          .lerp(p.side, 0.39 * v)
          .lerp(p.surf, 0.54 * smooth(0.86, 0.979, v)),
      ];
    },
    true,
  );
}

function ridge(x: number, fall: number) {
  return pow(0.5 - 0.5 * cos(x * tau), 1.39) * (1 - fall * 0.341);
}

type Foil = (a: number, v: number) => Point;

// Continue the same constellations out over the fins. Follow the
// curvature of each foil and share its skin weights on every stroke.
function flecks(b: Sculpt, body: Pattern, d: Side, surface: Foil, tail: boolean) {
  const p = body.palette;
  const r = new Rng(2123 + 113 * body.id + 21 * d + (tail ? 67 : 0));
  for (let i = 0; i < (tail ? 28 : 14); i++) {
    const large = i % 6 === 0;
    const span = r.range(0.184, tail ? 0.834 : 0.723);
    const curve = sin(span * 9.318 + body.id * 1.37);
    const a = 1.611 + curve * 0.392 + r.range(-0.52, 0.484);
    const length = large ? 0.022 : r.range(0.004, 0.012);
    const width = (large ? 0.079 : r.range(0.017, 0.047)) * (tail ? 1 : 0.834);
    if (body.distant && !large) continue;
    b.grid(i % 5 ? p.star : p.pale, large ? 9 : 6, 1, (u, v) => {
      const x = (1 - v) * cos(u * tau), y = (1 - v) * sin(u * tau);
      const q = surface(a + width * (x - 0.8 * y), span + length * y);
      q[1] += 0.0023;
      return [...q, 0.812 + 0.197 * v];
    }, true, d > 0);
  }
}

/** The centre of the tail stock flows into a pair of cambered blades.
 * Both chord and thickness taper to zero. Concentrate the last few
 * sections near the tips so the edge stays round against the sky. */
export function fluke(b: Sculpt, body: Pattern, d: Side) {
  const p = body.palette, span = body.bladeSpan;
  const colour = new T.Color();
  const surface = (a: number, v: number): Point => {
    const front = cos(a), h = sin(a);
    const profile = pow(Math.max(0.00001, 1 - pow(v, 1.661)), 0.728);
    const chord = profile * (0.518 + 0.071 * sin(v * PI * 1.81));
    const notch = 0.318 * smooth(0.153, 0, v) * (0.693 - 0.307 * front);
    const scallop = smooth(-0.161, -0.939, front);
    const lip = profile * scallop * (0.037 * ridge(12.284 * v, v) + 0.079 * sin(v * 6.863));
    const x = -3.629 - 0.572 * v - 0.683 * v * v + chord * front + notch + lip;
    const z = d * v * (span + 0.184 * front * (1 - v));
    const arch = 0.071 + 0.192 * v * v - 0.262 * pow(sin(v * PI), 1.523);
    const y = arch + profile * (0.159 * v * v * front + (0.159 - 0.079 * v) * h * (1 + 0.167 * front));
    return [x, y, z];
  };
  b.surface(0.163, 0.324, () => {
    b.grid(p.star, body.distant ? 18 : 32, body.distant ? 31 : 56, (u, t): Sample => {
      const a = u * tau, v = 1 - pow(1 - t, 1.184);
      const across = cos(a), h = sin(a);
      const seam = smooth(-0.301, -0.964, across);
      const wave = sin(15.161 * v + 1.73 * across + body.id);
      const ink = sin(28.138 * v - 2.739 * across + wave);
      const tips = smooth(0.477, 0.97, v);
      const vein = pow(0.5 + 0.5 * sin(39.175 * v - 2.127 * across + 1.235 * wave), 2.316);
      const underside = smooth(-0.11, -0.687, h + 0.062 * wave + 0.096 * ink);
      const root = smooth(0.309, 0.027, v);
      colour.copy(p.deep)
        .lerp(p.side, smooth(-0.811, 0.647, across) * (0.897 - 0.596 * root))
        .lerp(p.surf, 0.482 * tips + 0.147 * smooth(0.368, 0.785, across - 0.23 * wave))
        .lerp(p.surf, (0.043 + 0.064 * vein) * (1 - root));
      colour.lerp(p.cream, underside * (0.941 - 0.263 * root));
      colour.lerp(p.side, underside * (0.477 + 0.232 * wave) * smooth(0.466, 0.927, across + 0.167 * ink));
      colour.lerp(p.trim, (0.731 + 0.157 * tips) * smooth(0.727, 0.979, seam - 0.104 * wave) * (1 - root));
      colour.lerp(p.deep, root * smooth(-0.077, 0.649, h) * smooth(-0.572, 0.697, across));
      const relief = 0.981 + 0.043 * ink + 0.064 * vein;
      return [...surface(a, v), relief * (0.924 + 0.116 * h), colour];
    }, true, d > 0);
    flecks(b, body, d, surface, true);
  });
}

/** The first third of the fin is thick where it bears the load. The
 * individual knuckles run out along the pale, narrowing leading edge. */
export function flipper(b: Sculpt, body: Pattern, d: Side) {
  const p = body.palette, length = [1.951, 1.79, 1.465][body.id];
  const colour = new T.Color();
  const surface = (a: number, v: number): Point => {
    const front = cos(a), h = sin(a);
    const chord = pow(Math.max(0.00001, 1 - pow(v, 1.876)), 0.62) *
      (0.277 + 0.183 * sin(pow(v, 0.729) * PI) + 0.151 * (1 - v));
    const knuckles = smooth(-0.051, 0.935, front) * 0.123 * ridge(8.731 * v, 0.2);
    const x = -1.327 * v - 0.466 * v * v + chord * (front + knuckles);
    const y = -0.211 * sin(PI * v) + 0.144 * v * v + chord * (0.192 * v * front + 0.32 * h);
    const z = d * (length * v - 0.101 + 0.098 * v * front * (1 - v));
    return [x, y, z];
  };
  b.surface(0.172, 0.313, () => {
    b.grid(p.star, body.distant ? 16 : 28, body.distant ? 27 : 48, (u, t): Sample => {
      const a = tau * u, v = 1 - pow(1 - t, 1.116);
      const front = cos(a), h = sin(a);
      const knuckle = sin(v * 54.843 + 0.271 * h);
      const mottling = 0.091 * sin(v * 12.314 - front * 1.691) + 0.079 * knuckle;
      const pale = smooth(0.0, -0.641, h + mottling);
      colour.copy(p.side)
        .lerp(p.deep, smooth(-0.036, 0.86, h) * 0.779)
        .lerp(p.surf, 0.407 * smooth(0.138, 0.969, v + 0.46 * mottling));
      colour.lerp(p.cream, pale * (0.781 + 0.18 * smooth(0.965, 0.366, front + 0.168 * knuckle)));
      colour.lerp(p.trim, 0.867 * smooth(0.737, 0.962, front + 0.086 * knuckle));
      const wash = smooth(0.96, 0.42, v + 0.119 * sin(a));
      return [...surface(a, v), 0.913 + wash * 0.151 + 0.361 * mottling, colour];
    }, true, d > 0);
    flecks(b, body, d, surface, false);
  });
}
