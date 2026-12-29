import * as T from 'three';
import { plate, ease } from '../core/joinery';
import { waypoint } from '../bus/waypoint';
import { Paint, PI, half, pool, halo, beam as inlay, type XYZ } from '../inside/art';
import { brass, sun, shine, walnut, red, dark, petrol, turquoise, putty } from './scenery';
import { hinge, type Lever } from './routes';

const { sin, cos } = Math;
const down: XYZ = [-half, 0, 0];
const across: XYZ = [0, 0, half];
const pair = [-1, 1] as const;
function cog(p: Paint, x: number, z: number, y: number, r: number, n: number, c: string) {
  const { b } = p;
  b.cyl(0.727 * r, r * 0.811, 0.06, walnut, [x, y - 0.03, z], undefined, n);
  b.cyl(0.876 * r, r * 0.866, 0.033, c, [x, y, z], undefined, n);
  b.cyl(0.612 * r, 0.693 * r, 0.024, dark, [x, y + 0.014, z], undefined, n);
  for (let i = 0; i < n; i++) {
    const a = (i * PI * 2) / n;
    b.box(
      (PI * 1.117 * r) / n,
      0.044,
      r * 0.187,
      c,
      [x + sin(a) * r * 0.91, y - 0.009, z + cos(a) * r * 0.91],
      [0, a, 0],
    );
    if (i % 3 === 0)
      b.box(r * 0.106, 0.015, r * 0.648, c, [x + sin(a) * r * 0.351, y + 0.028, z + cos(a) * r * 0.351], [0, a, 0]);
  }
  b.cyl(r * 0.221, r * 0.335, 0.059, sun, [x, y + 0.046, z], undefined, 12);
}
export function windingKey(floor: Paint) {
  const { b } = floor,
    z = -1.924;
  b.cyl(0.878, 0.967, 0.068, brass, [0, 0.042, z], undefined, 40);
  b.cyl(0.851, 0.887, 0.036, dark, [0, 0.076, z], undefined, 40);
  b.torus(0.827, 0.018, sun, [0, 0.091, z], down);
  for (let i = 0; i < 8; i++) {
    const a = i * PI * 0.25;
    b.cyl(0.041, 0.062, 0.061, brass, [sin(a) * 0.765, 0.093, z + cos(a) * 0.765], undefined, 8);
  }
  cog(floor, -0.394, z + 0.29, 0.132, 0.262, 15, red);
  cog(floor, 0.418, z - 0.251, 0.132, 0.24, 12, turquoise);
  const p = new Paint();
  cog(p, 0, 0, 0.154, 0.467, 27, sun);
  p.b.cyl(0.119, 0.177, 0.299, brass, [0, 0.293, 0], undefined, 14);
  p.b.cyl(0.167, 0.167, 0.033, sun, [0, 0.427, 0], undefined, 14);
  // One red enamel key with a rolled brass bead on each lobe.
  for (const d of pair) {
    const t: XYZ = [0.232 * d, 0.614, 0];
    const tilt: XYZ = [-1.161, 0, 0];
    p.b.torus(0.251, 0.124, brass, t, tilt);
    p.b.torus(0.251, 0.091, red, [t[0], 0.667, 0.035], tilt);
    p.b.torus(0.289, 0.02, sun, [t[0], 0.726, 0.065], tilt);
  }
  p.b.cyl(0.149, 0.156, 0.069, brass, [0, 0.732, 0.037], undefined, 16);
  p.l.cyl(0.076, 0.139, 0.043, sun, [0, 0.791, 0.037], undefined, 16, 1.063);
  const key = p.finish();
  key.position.z = z;
  floor.group.add(key);
  return key;
}

export function bearing(i: Lever, on: boolean) {
  const left = Math.atan2(-1.076, -1.043);
  if (i === 0) return on ? -left : left;
  const angle = on ? 2.508 : half;
  return i === 1 ? -angle : angle;
}
export function switchPoint(floor: Paint, i: Lever) {
  const [x, z] = hinge[i];
  const { b } = floor;
  for (const [y, r, c] of [
    [0.022, 0.665, walnut],
    [0.037, 0.638, brass],
    [0.052, 0.579, dark],
    [0.067, 0.507, petrol],
  ] as const)
    b.cyl(r, r + 0.012, 0.021, c, [x, y, z], undefined, 28);
  for (let k = 0; k < 16; k++) {
    const a = (k * PI) / 8;
    b.box(0.02, 0.013, k % 4 ? 0.031 : 0.047, sun, [x + 0.542 * sin(a), 0.067, z + 0.542 * cos(a)], [0, a, 0]);
  }
  const hand = new Paint();
  const s = new T.Shape();
  s.moveTo(0, -0.531);
  s.lineTo(0.334, -0.064);
  s.lineTo(0.129, -0.064);
  s.lineTo(0.129, 0.37);
  s.lineTo(-0.129, 0.37);
  s.lineTo(-0.129, -0.064);
  s.lineTo(-0.334, -0.064);
  s.closePath();
  hand.b.extrude(s, 0.022, walnut, [0, 0.077, 0], down, 0.035);
  hand.l.extrude(s, 0.021, sun, [0, 0.116, 0], down, 0.012);
  hand.b.cyl(0.068, 0.078, 0.026, red, [0, 0.164, 0.143], undefined, 12);
  const arm = hand.finish();
  arm.position.set(x, 0, z);
  const nail = new Paint();
  nail.b.cyl(0.118, 0.153, 0.184, walnut, [0, 0.103, 0], undefined, 10);
  nail.b.cyl(0.201, 0.198, 0.081, brass, [0, 0.236, 0], undefined, 14);
  nail.b.cyl(0.187, 0.191, 0.051, red, [0, 0.302, 0], undefined, 14);
  nail.l.box(0.213, 0.013, 0.049, shine, [0, 0.334, 0], undefined, 1.2);
  const peg = nail.finish();
  peg.position.set(x + 0.555 * Math.sign(x || 1), 0, z + 0.371);
  peg.visible = false;
  floor.group.add(arm, peg);
  return { arm, peg };
}

export function carriage() {
  const p = new Paint();
  const { b, l } = p;
  pool(p.group, 0, 0, 0.902, 1.374, '#170916', 0.956, 0.019);
  ease(b, 0.438, 0.124, 0.923, 0.041, walnut, [0, 0.142, 0]);
  ease(b, 0.486, 0.264, 0.936, 0.067, red, [0, 0.236, 0]);
  ease(b, 0.465, 0.219, 0.91, 0.076, shine, [0, 0.451, 0]);
  ease(b, 0.406, 0.163, 0.043, 0.02, dark, [0, 0.425, 0.451]);
  ease(b, 0.398, 0.127, 0.032, 0.015, petrol, [0, 0.421, 0.475]);
  b.box(0.034, 0.202, 0.021, shine, [0.042, 0.443, 0.493]);
  b.box(0.245, 0.071, 0.021, walnut, [0, 0.187, 0.468]);
  for (const d of pair) {
    b.box(0.027, 0.037, 0.818, brass, [d * 0.241, 0.322, 0]);
    b.box(0.023, 0.021, 0.875, sun, [d * 0.242, 0.288, 0]);
    for (let i = 0; i < 4; i++) {
      b.box(0.031, 0.132, 0.175, petrol, [d * 0.224, 0.439, i * 0.213 - 0.321]);
      l.box(0.035, 0.081, 0.134, i === 3 ? '#bee9dc' : sun, [d * 0.23, 0.445, i * 0.213 - 0.321], undefined, 1.088);
    }
    b.cyl(0.054, 0.049, 0.067, brass, [d * 0.17, 0.247, 0.47], [half, 0, 0], 8);
    l.cyl(0.035, 0.039, 0.011, shine, [d * 0.17, 0.247, 0.506], [half, 0, 0], 8, 3);
    b.box(0.461, 0.047, 0.048, putty, [0, 0.144, d * 0.486]);
    b.box(0.035, 0.073, 0.097, red, [d * 0.277, 0.449, 0.448]);
  }
  const wheels = pair.map((k) => {
    const w = new Paint();
    for (const d of pair) {
      w.b.cyl(0.105, 0.105, 0.069, dark, [d * 0.228, 0, 0], across, 12);
      w.b.cyl(0.057, 0.057, 0.017, brass, [d * 0.266, 0, 0], across, 10);
      w.b.box(0.011, 0.024, 0.069, walnut, [d * 0.278, 0, 0]);
    }
    const axle = w.finish();
    axle.position.set(0, 0.116, 0.302 * k);
    p.group.add(axle);
    return axle;
  });
  ease(b, 0.495, 0.111, 0.956, 0.053, red, [0, 0.575, 0]);
  ease(b, 0.417, 0.067, 0.846, 0.032, '#eb5030', [0, 0.636, 0]);
  plate(b, 0.319, 0.26, 0.034, 0.047, brass, [0, 0.664, -0.22], down);
  plate(b, 0.259, 0.211, 0.029, 0.039, petrol, [0, 0.679, -0.22], down);
  for (let i = 0; i < 4; i++) b.box(0.21, 0.018, 0.012, sun, [0, 0.693, -0.294 + i * 0.051]);
  // An enamel route map, visible from the overhead eaves camera.
  plate(b, 0.37, 0.258, 0.018, 0.035, brass, [0, 0.674, 0.179], down);
  plate(b, 0.354, 0.242, 0.013, 0.028, petrol, [0, 0.683, 0.179], down);
  const track = waypoint.line.map(([x, y]): XYZ => [(x - 50) * 0.0035, 0.696, 0.067 + y * 0.0035]);
  for (let i = 1; i < track.length; i++) inlay(b, track[i - 1], track[i], 0.011, sun);
  for (const stop of [track[0], track[4]]) l.ball(0.021, shine, stop, [1, 0.65, 1], 7, 1.28);
  b.box(0.051, 0.013, 0.051, shine, track[2], [0, PI * 0.25, 0]);
  b.box(0.038, 0.012, 0.038, red, [0, 0.704, track[2][2]], [0, PI * 0.25, 0]);
  const beam = halo(p.group, [0, 0.331, 0.581], 0.687, sun, 0.31);
  return { coach: p.finish(), wheels, beam };
}
