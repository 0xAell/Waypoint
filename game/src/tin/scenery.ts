import { ConeGeometry } from 'three';
import { Builder } from '../core/builder';
import { ease, plate } from '../core/joinery';
import { Rng } from '../core/math';
import { Paint, PI, half, beam, type XYZ } from '../inside/art';
import { sign } from './routes';

const { sin, cos } = Math;
export const brass = '#dd9544',
  sun = '#ffdb81',
  shine = '#fff4bb',
  putty = '#f6ca85',
  walnut = '#653332',
  red = '#c63b2d',
  dark = '#202331',
  petrol = '#17475a',
  turquoise = '#41a592';
const across: XYZ = [0, 0, half];
const upright: XYZ = [half, 0, 0];
const sides = [-1, 1] as const;
const tau = 2 * PI;

// The rolled lid, nested under the base, leaves two narrow lines of gold
// round the dark green enamel. Wear spots on all four brass corner guards.
export function shell(p: Paint) {
  const b = p.b;
  for (const [y, w, h, d, c, r] of [
    [-0.58, 11.24, 0.104, 7.55, walnut, 0.44],
    [-0.487, 11.52, 0.147, 7.79, brass, 0.546],
    [-0.448, 11.55, 0.069, 7.82, sun, 0.566],
    [-0.299, 11.426, 0.332, 7.71, petrol, 0.497],
    [-0.222, 11.445, 0.031, 7.724, brass, 0.481],
    [-0.116, 11.55, 0.115, 7.82, sun, 0.56],
    [-0.065, 11.494, 0.098, 7.746, brass, 0.532],
    [-0.026, 11.355, 0.055, 7.614, walnut, 0.496],
  ] as const)
    plate(b, w, d, h, r, c, [0, y, 0], upright, 0.027);
  for (const s of sides) {
    for (let i = 0; i < 7; i++) {
      const x = (i + 1) * 0.697;
      for (const d of sides) b.box(0.065, 0.09, 0.017, brass, [s * x, -0.327, d * 3.857], [0, 0, PI * 0.25]);
    }
    for (const t of sides) {
      b.cyl(0.171, 0.186, 0.052, brass, [s * 5.313, 0.037, t * 3.448], undefined, 12);
      b.cyl(0.129, 0.147, 0.052, sun, [s * 5.313, 0.081, t * 3.448], undefined, 12);
      b.box(0.168, 0.013, 0.034, walnut, [s * 5.313, 0.108, t * 3.448], [0, t * s * 0.714, 0]);
    }
  }
  ease(b, 0.988, 0.48, 0.078, 0.04, brass, [0, -0.284, 3.921]);
  ease(b, 0.886, 0.295, 0.044, 0.024, walnut, [0, -0.239, 3.979]);
  b.cyl(0.056, 0.051, 0.928, sun, [0, -0.267, 4.01], across);
}

function house(b: Builder, l: Builder, x: number, z: number, c: string, roof: string, h = 0.323, w = 0.446) {
  b.box(w + 0.036, 0.061, 0.385, walnut, [x, 0.047, z]);
  b.box(w, h, 0.368, c, [x, h * 0.5 + 0.054, z]);
  b.box(w * 0.723, w * 0.723, 0.371, c, [x, h + 0.056, z], [0, 0, PI / 4]);
  for (const d of sides) {
    b.box(
      w * 0.818,
      0.068,
      0.463,
      roof,
      [x + d * w * 0.258, h + 0.178 * w + 0.192 * w + 0.047, z],
      [0, 0, (-d * PI) / 4],
    );
    b.box(0.088, 0.112, 0.028, walnut, [x + d * w * 0.305, h * 0.592, z + 0.201]);
    l.box(0.056, 0.079, 0.022, sun, [x + d * w * 0.305, h * 0.592, z + 0.216], undefined, 2.08);
  }
  b.box(0.111, 0.214, 0.033, petrol, [x, 0.142, z + 0.201]);
  b.cyl(0.04, 0.04, 0.464, roof, [x, h + w * 0.556 + 0.04, z], upright, 7);
  b.box(0.066, 0.188, 0.083, walnut, [x - w * 0.319, h + w * 0.406 + 0.08, z - 0.105]);
  b.box(0.1, 0.035, 0.104, c, [x - w * 0.319, h + w * 0.406 + 0.16, z - 0.105]);
}

function trees(b: Builder, x: number, z: number, h: number, c: string) {
  const at: XYZ = [x, h * 0.256, z];
  b.cyl(h * 0.065, h * 0.081, h * 0.449, walnut, at, undefined, 5);
  b.cyl(h * 0.114, h * 0.32, h * 0.37, c, [x, 0.448 * h, z], undefined, 7);
  b.cone(h * 0.282, h * 0.598, h >= 0.512 ? '#3a8b59' : '#84ab52', [x, 0.701 * h, z], undefined, 7);
}
function fence(b: Builder, x: number, z: number, n: number) {
  b.box(0.111 * n, 0.062, 0.041, putty, [x, 0.129, z]);
  for (let j = 0; j < n; j++) b.box(0.055, 0.206, 0.068, shine, [x + (j - (n - 1) * 0.5) * 0.111, 0.102, z]);
}
export function village(p: Paint) {
  const { b, l } = p;
  const rng = new Rng(51088);
  for (const d of sides) {
    const suburb = new Paint();
    let x = 1.591;
    for (let i = 0; i < 5; i++) {
      const roof = rng.pick([red, '#cd5824', petrol, '#8b2f42']);
      house(
        suburb.b,
        suburb.l,
        x * d,
        1.628 + 0.104 * sin(3 * x),
        rng.pick([putty, shine, '#fa997e', turquoise]),
        roof,
        rng.range(0.197, 0.37),
        rng.range(0.32, 0.47),
      );
      x += rng.range(0.51, 0.537);
    }
    b.merge(suburb.b);
    l.merge(suburb.l);
    for (const [u, v, h] of [
      [4.2, 1.568, 0.629],
      [4.013, 1.733, 0.356],
      [4.113, 0.921, 0.642],
      [2.52, 1.981, 0.369],
      [1.09, 1.376, 0.683],
      [1.243, 1.597, 0.438],
      [3.11, 0.991, 0.551],
      [2.901, 1.146, 0.436],
      [4.346, -2.677, 0.511],
      [4.145, -2.939, 0.846],
      [2.715, -3.131, 0.526],
      [2.484, -3.246, 0.361],
      [2.121, -1.883, 0.429],
      [1.61, -1.347, 0.556],
      [1.805, -1.047, 0.337],
      [1.318, -1.101, 0.32],
      [0.813, 2.12, 0.215],
    ])
      trees(b, u * d, v, h, '#1b604e');
    fence(b, d * 3.471, 2.035, 7);
    fence(b, d * 1.79, 1.996, 6);
    fence(b, d * 2.125, -1.457, 5);
    for (let n = 0; n < 28; n++) {
      const x = d * rng.range(1.121, 4.122),
        z = rng.range(0.866, 1.31);
      b.cyl(rng.range(0.018, 0.044), 0.027, 0.081, rng.pick([sun, red, shine, '#ea6d6a']), [x, 0.055, z], undefined, 5);
    }
    for (const [x, z] of [
      [4.14, -1.211],
      [2.859, -0.831],
      [4.041, -3.149],
      [1.39, 0.559],
      [4.061, 1.992],
      [0.77, 1.758],
    ]) {
      b.cyl(0.026, 0.046, 0.35, petrol, [x * d, 0.174, z], undefined, 7);
      l.cyl(0.066, 0.037, 0.1, shine, [x * d, 0.39, z], undefined, 6, 2.1);
      b.cone(0.086, 0.077, red, [x * d, 0.493, z], undefined, 6);
    }
  }
}
export function mill(p: Paint) {
  const { b, l } = p;
  const [x, track] = sign.Mill,
    z = track - 0.989;
  b.cyl(0.414, 0.518, 0.168, walnut, [x, 0.092, z]);
  b.cyl(0.359, 0.397, 0.112, brass, [x, 0.211, z]);
  b.cyl(0.223, 0.341, 0.821, shine, [x, 0.637, z], undefined, 18);
  b.cyl(0.237, 0.25, 0.111, red, [x, 0.981, z], undefined, 18);
  b.cone(0.305, 0.422, petrol, [x, 1.248, z], undefined, 12);
  b.ball(0.076, sun, [x, 1.479, z]);
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7;
    b.box(0.114, 0.195, 0.026, red, [x + 0.322 * sin(a), 0.38, z + 0.322 * cos(a)], [0, a, 0]);
    l.box(0.064, 0.087, 0.026, sun, [x + 0.343 * sin(a), 0.425, z + 0.343 * cos(a)], [0, a, 0], 2.06);
  }
  b.cyl(0.07, 0.069, 0.427, walnut, [x, 0.896, z + 0.19], upright);
  const sails = new Paint();
  for (let i = 0; i < 4; i++) {
    const a = half * i;
    const at = (v: number, d = 0, f = 0): XYZ => [v * cos(a) - d * sin(a), v * sin(a) + d * cos(a), f];
    sails.b.box(0.811, 0.043, 0.055, walnut, at(0.414), [0, 0, a]);
    sails.b.box(0.557, 0.161, 0.04, shine, at(0.512, 0.088), [0, 0, a]);
    sails.b.box(0.113, 0.17, 0.047, red, at(0.746, 0.088, 0.004), [0, 0, a]);
    for (let j = 0; j < 6; j++) sails.b.box(0.013, 0.185, 0.015, brass, at(0.235 + j * 0.077, 0.086, 0.021), [0, 0, a]);
  }
  sails.b.cyl(0.115, 0.127, 0.114, red, [0, 0, 0], upright);
  sails.b.cyl(0.06, 0.081, 0.056, sun, [0, 0, 0.081], upright);
  const wheel = sails.finish();
  wheel.position.set(x, 0.916, z + 0.416);
  wheel.rotation.x = -0.383;
  p.group.add(wheel);
  return wheel;
}

export function tower(p: Paint) {
  const { b, l } = p;
  const [x, track] = sign.Lighthouse,
    z = track - 0.879;
  b.cyl(0.381, 0.485, 0.159, dark, [x, 0.085, z]);
  b.cyl(0.329, 0.352, 0.191, brass, [x, 0.183, z]);
  for (let i = 0; i < 5; i++) {
    const radius = 0.299 - 0.024 * i;
    b.cyl(radius - 0.024, radius, 0.183, i % 2 ? red : shine, [x, 0.359 + i * 0.183, z], undefined, 14);
    b.box(0.066, 0.093, 0.028, petrol, [x, 0.376 + i * 0.183, z + radius - 0.015]);
  }
  b.cyl(0.295, 0.176, 0.114, petrol, [x, 1.225, z]);
  b.cyl(0.294, 0.294, 0.048, brass, [x, 1.292, z]);
  b.torus(0.258, 0.017, walnut, [x, 1.412, z], upright);
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10;
    b.cyl(0.012, 0.012, 0.139, walnut, [x + 0.259 * sin(a), 1.35, z + 0.259 * cos(a)], undefined, 5);
    if (i % 2) b.cyl(0.018, 0.019, 0.335, brass, [x + 0.146 * sin(a), 1.445, z + 0.146 * cos(a)], undefined, 5);
  }
  l.cyl(0.131, 0.142, 0.293, shine, [x, 1.45, z], undefined, 9, 2.65);
  b.cone(0.213, 0.174, red, [x, 1.681, z], undefined, 9);
  b.cyl(0.015, 0.034, 0.149, sun, [x, 1.784, z], undefined, 7);
  const beacon = new Paint();
  beacon.l.box(0.062, 0.073, 0.086, sun, [0, 0, 0.18], undefined, 2.38);
  beacon.l.cyl(0.044, 0.05, 0.043, shine, [0, 0, 0.248], upright, 7, 3.5);
  const pivot = beacon.finish();
  pivot.position.set(x, 1.46, z);
  p.group.add(pivot);
  return pivot;
}

export function ovens(p: Paint) {
  const { b, l } = p;
  const [x, track] = sign.Bakery,
    z = track - 0.977;
  b.box(0.968, 0.061, 0.544, walnut, [x, 0.044, z]);
  b.box(0.93, 0.459, 0.457, putty, [x, 0.271, z]);
  b.box(1.017, 0.094, 0.537, red, [x, 0.482, z]);
  b.box(0.897, 0.164, 0.389, red, [x, 0.572, z]);
  b.box(1.028, 0.076, 0.369, '#ed6e39', [x, 0.648, z]);
  b.box(0.141, 0.355, 0.138, walnut, [x - 0.349, 0.623, z - 0.077]);
  b.box(0.176, 0.05, 0.163, shine, [x - 0.349, 0.821, z - 0.077]);
  b.box(0.903, 0.256, 0.038, walnut, [x, 0.216, z + 0.251]);
  b.box(0.151, 0.29, 0.033, red, [x, 0.183, z + 0.259]);
  for (const d of sides) {
    l.box(0.324, 0.185, 0.011, sun, [x + 0.256 * d, 0.225, z + 0.272], undefined, 1.76);
    b.box(0.018, 0.198, 0.019, walnut, [x + 0.256 * d, 0.225, z + 0.282]);
  }
  for (let k = 0; k < 9; k++) {
    const c = k % 2 ? red : shine;
    b.box(0.106, 0.057, 0.166, c, [x + 0.106 * (k - 4), 0.375, z + 0.306], [0.311, 0, 0]);
    b.cyl(0.054, 0.054, 0.05, c, [x + 0.106 * (k - 4), 0.336, z + 0.372], upright, 8);
  }
  // Full-size loaves this big would fill the oven.
  for (const d of sides) {
    b.ball(0.168, sun, [x + d * 0.158, 0.747, z], [1.141, 0.513, 0.673], 10);
    for (let j = -1; j <= 1; j++)
      b.box(0.015, 0.033, 0.132, walnut, [x + d * 0.155 + 0.078 * j, 0.804, z], [0, 0.307, 0]);
  }
}
export function clock(p: Paint) {
  const { b, l } = p;
  const [x, track] = sign.Clock,
    z = track - 1.041;
  b.box(0.763, 0.105, 0.572, walnut, [x, 0.062, z]);
  b.box(0.481, 0.734, 0.408, red, [x, 0.451, z]);
  for (const s of sides) {
    b.box(0.123, 0.768, 0.091, putty, [x + 0.238 * s, 0.418, z + 0.18]);
    b.box(0.363, 0.447, 0.389, petrol, [x + 0.398 * s, 0.222, z]);
    b.box(0.397, 0.066, 0.402, brass, [x + 0.407 * s, 0.431, z]);
    l.box(0.124, 0.205, 0.043, sun, [x + 0.422 * s, 0.238, z + 0.189], undefined, 1.84);
  }
  b.box(0.656, 0.073, 0.47, brass, [x, 0.814, z]);
  b.add(new ConeGeometry(0.483, 0.431, 4), petrol, [x, 1.022, z], [0, PI / 4, 0], [1, 1, 0.849]);
  b.ball(0.069, sun, [x, 1.269, z]);
  const dial = new Paint();
  dial.b.cyl(0.317, 0.328, 0.114, brass, [0, 0, 0], upright, 20);
  dial.l.cyl(0.277, 0.282, 0.011, shine, [0, 0, 0.063], upright, 24, 1.031);
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    dial.b.box(0.023, i % 3 ? 0.033 : 0.058, 0.011, walnut, [0.225 * sin(a), 0.225 * cos(a), 0.076], [0, 0, -a]);
  }
  beam(dial.b, [0, 0, 0.082], [0.138, 0.066, 0.084], 0.021, petrol);
  beam(dial.b, [0, 0, 0.082], [-0.094, 0.149, 0.084], 0.021, petrol);
  const ring = dial.finish();
  ring.position.set(x, 0.556, z + 0.228);
  ring.rotation.x = -0.768;
  p.group.add(ring);
}
