import * as T from 'three';
import { Builder } from '../core/builder';
import type { Place } from '../elsewhere/atlas';
import type { Kind } from '../manhattan/flow';

export type Street = Exclude<Place, 'alpine'>;
const cream = 0xf3e2bc,
  iron = 0x21323d,
  chrome = 0xa6aba6,
  rubber = 0x192127,
  brass = 0xcc8643;
const cherry = 0x9a3a31,
  orange = 0xea6b36,
  teal = 0x236570;
const round: [number, number, number] = [Math.PI / 2, 0, 0];
const axle: [number, number, number] = [0, 0, Math.PI / 2];
// Side elevations in vehicle space, +z pointing aft. Small bevels catch
// light at the seams without subdivision of the whole passenger cell.
function coach(b: Builder, color: number, radius: number, pts: [number, number][], bevel = 0.023) {
  const section = new T.Shape(pts.map(([z, y]) => new T.Vector2(-z, y)));
  b.extrude(section, 2 * radius, color, [-radius, 0, 0], [0, Math.PI / 2, 0], bevel);
}
function sidelight(b: Builder, x: number, y: number, z: number, w: number, h: number) {
  const pane = Math.sign(x);
  b.box(0.021, h, w, iron, [x, y, z]);
  b.box(0.013, h * 0.87, w - 0.055, 0x344d57, [x + 0.013 * pane, y, z]);
  b.box(0.017, h * 0.24, w - 0.054, 0x4c6970, [x + 0.013 * pane, y + h * 0.285, z]);
  b.box(0.012, 0.022, w, chrome, [x, y - h * 0.5, z]);
}
function saloon(b: Builder, kind: Kind) {
  const taxi = kind === 'taxi',
    van = kind === 'van';
  const coat = taxi ? 0xd78a29 : van ? 0x476a5d : 0x793635;
  const roof = van ? 1.98 : 1.77,
    nose = van ? -0.85 : -0.62,
    tail = van ? 1.92 : 1.334;
  coach(b, coat, 0.713, [
    [-2.014, 0.477],
    [-2.008, 1.041],
    [nose - 0.12, 1.12],
    [nose, roof - 0.066],
    [nose + 0.113, roof],
    [tail - 0.13, roof],
    [tail, roof - 0.095],
    [tail + 0.1, 1.17],
    [2.032, 0.93],
    [2.023, 0.48],
  ]);
  b.box(1.49, 0.087, tail - nose + 0.108, taxi ? inkRoof : iron, [0, roof, (nose + tail) * 0.5]);
  b.box(1.39, 0.042, tail - nose - 0.166, 0x3d4345, [0, roof + 0.054, (nose + tail) * 0.5]);
  b.box(1.299, 0.475, 0.048, 0x273f49, [0, 1.444, nose - 0.056], [-0.16, 0, 0]);
  b.box(0.048, 0.544, 0.071, chrome, [0, 1.438, nose - 0.074], [-0.16, 0, 0]);
  b.box(0.313, 0.762, 0.112, iron, [0, 0.816, -2.046]);
  for (let j = -3; j <= 3; j++) b.box(0.013, 0.64, 0.035, chrome, [j * 0.041, 0.81, -2.114]);
  b.ball(0.05, brass, [0, 1.205, -2.054], 1, 8);
  for (const s of [-1, 1]) {
    for (const end of [-1, 1]) {
      const z = end * 1.386;
      b.ball(1, iron, [s * 0.69, 0.64, z], [0.219, 0.264, 0.62], 9);
      b.box(0.328, 0.16, 0.61, iron, [s * 0.725, 0.528, z]);
    }
    b.box(0.24, 0.072, 1.911, rubber, [s * 0.785, 0.424, 0.005]);
    b.box(0.058, 0.031, 1.92, chrome, [s * 0.898, 0.446, 0.01]);
    b.box(0.048, 0.056, 3.77, taxi ? inkRoof : brass, [s * 0.735, 1.138, -0.052]);
    b.box(0.048, 0.029, 1.947, chrome, [s * 0.735, 0.571, 0.108]);
    sidelight(b, s * 0.743, 1.439, nose + 0.465, 0.789, 0.494);
    b.box(0.035, 0.043, 0.137, chrome, [s * 0.772, 1.026, nose + 0.745]);
    if (!van) sidelight(b, s * 0.743, 1.439, 0.838, 0.737, 0.494);
    else {
      b.box(0.018, 0.44, 1.29, cream, [s * 0.745, 1.457, 1.09]);
      b.cyl(0.167, 0.167, 0.031, cherry, [s * 0.767, 1.46, 1.09], axle, 12);
      b.box(0.037, 0.041, 1.04, iron, [s * 0.777, 1.452, 1.09]);
    }
    if (taxi)
      for (let j = 0; j < 15; j++)
        b.box(0.042, 0.068, 0.079, iron, [s * 0.725, 1.079 - (j % 2) * 0.069, -0.56 + j * 0.119]);
    for (let j = 0; j < 6; j++) b.box(0.029, 0.183, 0.044, inkRoof, [s * 0.745, 0.928, -1.572 + 0.091 * j]);
    b.box(0.535, 0.349, 0.027, 0x324953, [s * 0.315, 1.459, tail + 0.043], [0.12, 0, 0]);
  }
  b.box(1.36, 0.317, 0.189, iron, [0, 0.62, 2.024]);
  for (const s of [-1, 1]) b.box(1.78, 0.093, 0.102, chrome, [0, 0.434, s * 2.148]);
  if (taxi) {
    b.box(0.61, 0.162, 0.177, cream, [0, roof + 0.138, 0.229]);
    for (let j = -2; j < 3; j++) b.box(0.048, 0.088, 0.188, inkRoof, [j * 0.076, roof + 0.136, 0.229]);
  }
}
const inkRoof = 0x252627;
function ship(b: Builder, kind: Kind) {
  const taxi = kind === 'taxi',
    van = kind === 'van',
    paint = taxi ? 0xffb345 : van ? 0x388d91 : 0xc4543a;
  coach(b, iron, 0.836, [
    [-2.169, 0.872],
    [-0.97, 0.232],
    [1.84, 0.25],
    [2.08, 0.681],
    [2.08, 0.842],
  ]);
  coach(b, cream, 0.844, [
    [-2.083, 0.816],
    [-1.42, 0.562],
    [2.045, 0.556],
    [2.135, 0.894],
    [-2.134, 0.959],
  ]);
  coach(b, paint, 0.748, [
    [-1.783, 0.911],
    [-0.994, 1.413],
    [-0.53, 1.696],
    [1.21, 1.696],
    [1.59, 1.077],
    [1.82, 0.899],
  ]);
  b.box(1.42, 0.971, 0.049, 0x3d6772, [0, 1.33, -1.136], [1.0, 0, 0]);
  b.box(0.049, 0.981, 0.057, cream, [0, 1.331, -1.176], [1, 0, 0]);
  b.box(1.604, 0.122, 2.06, cream, [0, 1.752, 0.329]);
  b.box(1.219, 0.121, 0.511, iron, [0, 1.823, 0.574]);
  b.cyl(0.076, 0.089, 0.37, cream, [0.258, 2.021, 0.71]);
  b.cyl(0.103, 0.087, 0.062, orange, [0.258, 2.221, 0.71]);
  b.box(1.216, 0.392, 0.053, 0x365765, [0, 1.389, 1.427], [-0.526, 0, 0]);
  b.box(0.57, 0.532, 0.34, iron, [0, 0.48, 1.995]);
  for (const side of [-1, 1]) {
    const x = side * 0.802;
    b.box(0.216, 0.164, 3.857, rubber, [x, 0.774, -0.042]);
    b.box(0.076, 0.037, 3.88, paint, [side * 0.921, 0.795, -0.041]);
    for (let j = 0; j < (van ? 1 : 3); j++) sidelight(b, side * 0.779, 1.407, -0.492 + j * 0.578, 0.521, 0.51);
    for (let j = -1; j <= 1; j++) {
      b.cyl(0.061, 0.054, 0.324, iron, [side * 0.845, 0.617, 0.448 + j * 0.962], [0.19, 0, 0], 7);
      b.box(0.029, 0.054, 0.14, cream, [side * 0.905, 0.666, 0.448 + j * 0.962]);
    }
    b.torus(0.158, 0.044, orange, [side * 0.585, 1.063, 1.795]);
    b.box(0.52, 0.027, 0.051, chrome, [side * 0.497, 1.009, 1.803]);
    if (van) b.box(0.38, 0.284, 0.8, brass, [side * 0.31, 1.967, 0.151]);
  }
}
function lift(b: Builder, kind: Kind, moon: boolean) {
  const taxi = kind === 'taxi',
    van = kind === 'van';
  const paint = taxi ? (moon ? orange : 0xf0af3c) : van ? 0x55787a : moon ? 0xd9b985 : cream;
  const f = moon ? 1.847 : 1.53;
  coach(
    b,
    paint,
    0.796,
    [
      [-2.095, 0.527],
      [-1.989, 0.932],
      [-0.899, f],
      [van ? 1.876 : 0.923, f],
      [2.063, 0.928],
      [2.081, 0.464],
      [-1.62, 0.31],
    ],
    0.067,
  );
  coach(
    b,
    moon ? 0x503a32 : 0x1f4551,
    0.796,
    [
      [-2, 0.958],
      [-0.892, f + 0.019],
      [van ? 0.542 : 1.019, f + 0.019],
      [1.79, 0.972],
    ],
    0.081,
  );
  b.box(1.73, 0.095, 2.11, paint, [0, f + 0.068, 0.098]);
  b.box(1.827, 0.149, 4.218, iron, [0, 0.578, 0.011]);
  b.box(1.619, 0.079, 3.967, moon ? chrome : teal, [0, 0.469, 0.007]);
  for (const s of [-1, 1]) {
    b.box(0.147, 0.074, 3.846, chrome, [s * 0.842, 0.873, 0.009]);
    b.box(0.086, f - 0.941, 0.069, paint, [s * 0.877, (f + 0.981) / 2, 0.083]);
    b.box(0.106, 0.145, 0.175, paint, [s * 0.907, 1.051, -1.211]);
    b.box(0.038, 0.043, 0.194, iron, [s * 0.894, 0.808, -0.176]);
    if (moon) {
      for (const z of [-1.36, 1.312]) b.box(0.337, 0.108, 1.147, iron, [s * 0.808, 0.883, z]);
      b.box(0.345, 0.164, 1.9, iron, [s * 0.822, 0.446, 0.03]);
      b.cyl(0.099, 0.101, 1.17, chrome, [s * 0.611, 1.098, 1.934]);
      b.cyl(0.131, 0.131, 0.171, iron, [s * 0.611, 1.654, 1.934]);
      for (let j = 0; j < 5; j++)
        b.box(0.042, 0.176, 0.087, cream, [s * 0.876, 0.764, -0.391 + 0.196 * j], [0.4, 0, 0]);
    } else {
      for (const z of [-1.38, 1.38]) b.ball(1, teal, [s * 0.79, 0.442, z], [0.133, 0.287, 0.574], 9);
      b.box(0.048, 0.011, 2.984, cream, [s * 0.928, 0.623, -0.16], undefined, 1.47);
    }
  }
  b.box(1.628, 0.163, 0.104, iron, [0, 0.823, -2.106]);
  b.box(1.625, 0.244, 0.058, iron, [0, 0.843, 2.141]);
  if (moon) {
    b.box(1.368, 0.128, 1.604, iron, [0, f + 0.166, 0.249]);
    for (let j = -1; j <= 1; j++) b.box(0.361, 0.231, 1.286, paint, [j * 0.439, f + 0.314, 0.281]);
    b.cyl(0.022, 0.018, 0.742, chrome, [0.58, 2.447, 0.554]);
    b.ball(0.051, orange, [0.58, 2.832, 0.554], 1, 8);
    for (let i = -4; i <= 4; i++) b.box(0.082, 0.15, 0.098, rubber, [0.113 * i, 0.796, -2.152]);
  }
}
export function carriage(place: Street, kind: Kind) {
  const b = new Builder('indexed');
  if (place === 'past') saloon(b, kind);
  else if (place === 'tide') ship(b, kind);
  else lift(b, kind, place === 'ember');
  b.box(0.3, 0.131, 0.063, cream, [0, 0.626, 2.143]);
  for (let i = 0; i < 5; i++) b.box(0.032, 0.06, 0.069, iron, [-0.101 + i * 0.052, 0.636, 2.15]);
  return b.geometry();
}
export function marks(place: Street, back: boolean) {
  const b = new Builder('indexed');
  for (const side of [-1, 1]) {
    const light = back ? 0xff2c17 : place === 'future' ? 0xaaf6f6 : 0xffe4ac;
    const p: [number, number, number] = [side * 0.622, 0.825, back ? 2.184 : -2.172];
    if (place === 'past') {
      b.cyl(back ? 0.077 : 0.137, back ? 0.077 : 0.143, 0.135, light, p, round, 12, 1.6);
    } else b.box(place === 'ember' ? 0.224 : 0.341, 0.092, 0.049, light, p, undefined, 1.65);
  }
  if (!back && place === 'tide') {
    for (const k of [-1, 1])
      b.box(0.092, 0.071, 0.12, k > 0 ? 0x66ffad : 0xf74138, [k * 0.718, 1.818, -0.581], undefined, 1.85);
  }
  return b.geometry();
}
export function tyre(place: Street) {
  const wheel = new Builder('indexed');
  const radius = place === 'ember' ? 0.401 : 0.329;
  wheel.cyl(radius, radius, 0.199, rubber, undefined, axle, 16);
  wheel.cyl(radius * 0.801, radius * 0.801, 0.223, place === 'past' ? cream : iron, undefined, axle, 12);
  wheel.cyl(radius * 0.657, radius * 0.657, 0.239, chrome, undefined, axle, 10);
  wheel.cyl(radius * 0.462, radius * 0.462, 0.249, iron, undefined, axle, 9);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    wheel.box(0.251, 0.064, 0.032, chrome, [0, 0.13 * Math.sin(a), 0.13 * Math.cos(a)], [-a, 0, 0]);
  }
  return wheel.geometry();
}
