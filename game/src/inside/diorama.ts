import * as T from 'three';
import { Rng } from '../core/math';
import { Paint, brass, gold, half, halo, ink, iron, milk, PI, rust, star, type XYZ } from './art';

const sides = [-1, 1];
const bronze = '#ad622e', pine = '#11565b', charcoal = '#102c35', ivory = '#ffe6b3';
const tau = 2 * PI;

function cut(points: [number, number][]) {
  const s = new T.Shape();
  points.forEach(([x, y], k) => k ? s.lineTo(x, y) : s.moveTo(x, y));
  s.closePath();
  return s;
}

/** Flat brass wheel with a milled recess and open spokes. A pair that
 * share pitch can be turned by the same shaft at inverse tooth ratios. */
export function cog(teeth: number, radius: number, paint = brass) {
  const p = new Paint(), b = p.b;
  const ring = new T.Shape();
  const root = 1 - 1.48 / teeth;
  for (let j = 0; j < teeth; j++) {
    for (const [u, r] of [[0, root], [0.091, 1], [0.48, 1], [0.574, root]]) {
      const a = (j + u) * tau / teeth;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (j || u) ring.lineTo(x, y);
      else ring.moveTo(x, y);
    }
  }
  const hole = new T.Path();
  hole.absarc(0, 0, 0.68, 0, tau, true);
  ring.holes.push(hole);
  b.extrude(ring, 0.123, paint, [0, 0, -0.061], undefined, 0, 12);
  for (let k = 0; k < 3; k++) b.box(1.537, 0.124, 0.1, paint, [0, 0, 0], [0, 0, k * PI / 3]);
  b.cyl(0.245, 0.274, 0.199, bronze, [0, 0, 0.067], [half, 0, 0], 12);
  b.cyl(0.176, 0.181, 0.087, gold, [0, 0, 0.183], [half, 0, 0], 7);
  b.box(0.229, 0.048, 0.013, charcoal, [0, 0, 0.228], [0, 0, 0.31]);
  const body = p.finish();
  body.scale.setScalar(radius);
  return body;
}

/** Two scalloped strips pass each other in the slot below the boats. */
function waves(root: T.Group, k: number) {
  const p = new Paint(), b = p.b;
  const a = new T.Shape(), trim = new T.Shape();
  const n = k ? 7 : 9, step = 4.318 / n;
  for (const shape of [a, trim]) {
    shape.moveTo(-2.159, -0.268);
    shape.lineTo(-2.159, -0.082);
    for (let i = 0; i < n; i++) {
      const x = i * step - 2.159;
      shape.quadraticCurveTo(x + 0.41 * step, -0.087, x + 0.71 * step, 0.084);
      shape.quadraticCurveTo(x + 0.746 * step, -0.048, x + step, -0.082);
    }
    shape.lineTo(2.159, -0.268);
    shape.closePath();
  }
  b.extrude(trim, 0.028, k ? '#b5d6a4' : '#f6ca74', [0, 0.026, -0.011], undefined, 0, 6);
  b.extrude(a, 0.039, k ? '#196477' : '#3ba092', undefined, undefined, 0, 6);
  for (let i = 0; i < n; i++) {
    const x = i * step - 2.159 + step * 0.564;
    b.box(step * 0.279, 0.015, 0.026, k ? '#74ac9a' : ivory, [x, -0.049, 0.036], [0, 0, 0.331]);
  }
  const row = p.finish();
  row.position.z = k ? 0.433 : 0.353;
  root.add(row);
  return row;
}

export function crankcase(root: T.Group, p: Paint) {
  const { b, l } = p;
  b.box(4.576, 0.374, 0.282, charcoal, [0, 0.199, 0.206]);
  b.box(4.176, 0.348, 0.087, '#133d45', [0, 0.175, 0.526]);
  b.box(4.181, 0.042, 0.136, bronze, [0, 0.327, 0.541]);
  b.box(4.161, 0.068, 0.149, brass, [0, 0.073, 0.543]);
  for (let j = -6; j <= 6; j++) {
    b.box(0.146, 0.146, 0.043, '#754531', [j * 0.296, 0.208, 0.577], [0, 0, PI / 4]);
    l.cyl(0.029, 0.029, 0.036, j % 3 ? '#ffc35a' : '#ffefb7', [j * 0.296, 0.211, 0.605], [half, 0, 0], 8, 1.46);
  }
  const left = cog(18, 0.316), small = cog(10, 0.179, '#c87a3f');
  const wheels = sides.map(s => {
    const big = s < 0 ? left : left.clone(), pinion = s < 0 ? small : small.clone();
    big.position.set(s * 1.719, 0.453, 0.529);
    pinion.position.set(s * 1.252, 0.429, 0.533);
    root.add(big, pinion);
    b.box(0.184, 0.659, 0.348, charcoal, [s * 2.031, 0.334, 0.382]);
    b.box(0.178, 0.056, 0.361, bronze, [s * 2.031, 0.673, 0.389]);
    return { big, pinion };
  });
  const rear = waves(root, 0), front = waves(root, 1);
  return (t: number) => {
    const a = 1.267 * t;
    rear.position.set(0.136 * Math.cos(a), 0.658 + 0.051 * Math.sin(a), 0.353);
    front.position.set(-0.107 * Math.cos(a), 0.543 - 0.032 * Math.sin(a), 0.433);
    for (const { big, pinion } of wheels) {
      big.rotation.z = a;
      pinion.rotation.z = -a * 1.8 + 0.192;
    }
  };
}

function point(p: Paint) {
  const { b, l } = p;
  // A steep cut of slate. Each ledge is backed by an irregular darker
  // cutout, and the turf seats the tower and keeper's cottage.
  b.extrude(cut([[-2.284, 1.633], [-2.214, 2.129], [-1.927, 2.316], [-1.169, 2.319],
    [-0.988, 2.161], [-0.572, 2.162], [-0.397, 1.967], [-0.228, 1.742], [-0.468, 1.656],
    [-1.061, 1.596]]), 0.199, '#183840', [0, 0, 0.076]);
  const rng = new Rng(34);
  for (let j = 0; j < 12; j++) {
    const x = -2.133 + j * 0.142, high = -0.004 + 0.056 * Math.sin(j * 0.47);
    const bottom = 1.63 + high + rng.range(-0.077, 0.07);
    const top = (j < 7 ? 2.266 : 2.06) + high;
    const h = top - bottom;
    const rock = cut([[-0.087, 0], [-0.124, h * 0.716], [-0.003, h], [0.131, h * 0.924], [0.108, h * 0.57], [0.066, 0]]);
    b.extrude(rock, 0.061, rng.pick(['#246065', '#244552', '#2c5961', '#153c4b']), [x, bottom, 0.215 + (j % 3) * 0.047]);
    b.add(new T.IcosahedronGeometry(0.11), rng.pick(['#388676', '#65945c', '#386b52']),
      [x - 0.002, top - 0.017, 0.323], undefined, [1.54, 0.703, 0.786]);
    if (j % 2) l.box(0.241, 0.014, 0.02, '#7dd8b7', [x, bottom - 0.015, 0.391], undefined, 0.97);
  }
  b.box(0.567, 0.311, 0.275, ivory, [-0.862, 2.264, 0.175]);
  b.extrude(cut([[-0.352, 0], [-0.171, 0.186], [0.239, 0.186], [0.351, 0]]), 0.294, rust, [-0.856, 2.411, 0.041]);
  b.box(0.078, 0.22, 0.091, bronze, [-0.714, 2.571, 0.219]);
  b.box(0.126, 0.231, 0.017, pine, [-0.965, 2.232, 0.316]);
  b.box(0.161, 0.142, 0.017, charcoal, [-0.741, 2.279, 0.318]);
  for (const s of sides) l.box(0.052, 0.099, 0.021, gold, [-0.742 + s * 0.035, 2.279, 0.324], undefined, 1.91);
  for (let j = 0; j < 7; j++) b.box(0.101, 0.057, 0.064, '#ac9565', [-0.941 + j * 0.081, 2.112 - j * 0.048, 0.381]);
  b.box(0.643, 0.059, 0.091, '#9d5534', [-0.246, 1.803, 0.365]);
  for (let j = 0; j < 3; j++) b.box(0.039, 0.281, 0.061, '#5e3731', [-0.434 + 0.218 * j, 1.737, 0.361]);
}

export function beacon(p: Paint) {
  point(p);
  const { b, l } = p;
  const x = -1.543;
  b.cyl(0.349, 0.391, 0.161, '#634437', [x, 2.361, 0.154], undefined, 12);
  for (let j = 0; j < 5; j++) {
    const top = 0.293 - j * 0.027, y = 2.627 + j * 0.362;
    b.cyl(top, top + 0.027, 0.364, j % 2 ? rust : milk, [x, y, 0.167], undefined, 16);
    b.cyl(top + 0.009, top + 0.014, 0.018, j % 2 ? bronze : '#cbbd96', [x, y + 0.177, 0.167], undefined, 16);
    if (j % 2 === 0) {
      b.box(0.113, 0.186, 0.042, '#8e522e', [x, y, 0.179 + top]);
      b.box(0.085, 0.151, 0.03, ink, [x, y, 0.191 + top]);
      l.box(0.055, 0.089, 0.031, gold, [x, y + 0.02, 0.196 + top], undefined, 1.573);
    }
  }
  b.cyl(0.341, 0.218, 0.086, iron, [x, 4.314, 0.16], undefined, 16);
  b.cyl(0.362, 0.361, 0.033, brass, [x, 4.371, 0.16], undefined, 16);
  l.cyl(0.179, 0.179, 0.379, '#ffd562', [x, 4.576, 0.17], undefined, 12, 2.3);
  b.cone(0.367, 0.292, rust, [x, 4.902, 0.17], undefined, 12);
  b.cyl(0.299, 0.342, 0.036, bronze, [x, 4.768, 0.169], undefined, 12);
  b.cyl(0.018, 0.018, 0.264, brass, [x, 5.096, 0.17], undefined, 6);
  b.extrude(cut([[0, 0], [0.269, 0.086], [0, 0.163]]), 0.026, '#c54129', [x, 5.062, 0.161]);
  for (let j = 0; j < 12; j++) {
    const a = j * tau / 12;
    const at = (r: number, y: number): XYZ => [x + r * Math.sin(a), y, 0.161 + r * Math.cos(a)];
    b.cyl(0.013, 0.013, 0.183, iron, at(0.321, 4.474), undefined, 4);
    if (j % 2) b.box(0.033, 0.397, 0.024, ink, at(0.193, 4.579), [0, a, 0]);
  }
  b.add(new T.TorusGeometry(0.324, 0.016, 4, 12), brass, [x, 4.541, 0.161], [half, 0, 0]);
  halo(p.group, [x, 4.561, 0.448], 1.653, gold, 0.454);
  const rng = new Rng(417);
  for (let j = 0; j < 17; j++)
    star(l, [rng.range(-1.611, 1.611), rng.range(5.46, 6.01), 0.02], rng.range(0.018, 0.063), milk, 1.33);
}

export function yacht(j: number) {
  const boat = new Paint(), { b, l } = boat;
  const sailTint = ['#ed4f27', '#fc9b29', '#db5236'][j];
  b.extrude(cut([[-0.413, 0.066], [0.412, 0.086], [0.262, -0.106], [-0.297, -0.106]]), 0.141, charcoal, [0, 0, -0.053]);
  b.box(0.842, 0.047, 0.183, '#b1432e', [0, 0.081, 0.009], [0, 0, 0.023]);
  b.box(0.793, 0.024, 0.194, brass, [0, 0.113, 0.016], [0, 0, 0.023]);
  for (let i = -2; i <= 2; i++) l.cyl(0.017, 0.017, 0.019, gold, [i * 0.107, -0.012, 0.095], [half, 0, 0], 6, 1.69);
  b.box(0.022, 0.979, 0.027, bronze, [0, 0.583, 0.008]);
  b.extrude(cut([[0, 0], [0.178, 0.072], [0, 0.121]]), 0.011, sailTint, [0, 0.944, 0.001]);
  for (const s of sides) {
    const h = s > 0 ? 0.936 : 0.861;
    const sail = new T.Shape();
    sail.moveTo(s * 0.023, 0.184);
    sail.lineTo(s * 0.341, 0.147);
    sail.quadraticCurveTo(s * 0.303, 0.45, s * 0.024, h);
    sail.closePath();
    l.add(new T.ExtrudeGeometry(sail, { depth: 0.023, bevelEnabled: false, curveSegments: 7 }),
      s > 0 ? ivory : sailTint, [0, 0, 0.028], undefined, 1, 0.981);
    b.box(0.335, 0.018, 0.023, bronze, [s * 0.18, 0.147, 0.055], [0, 0, -0.104 * s]);
    for (let k = 0; k < 2; k++) b.box(0.239 - k * 0.014, 0.031, 0.013, s > 0 ? '#d6ae73' : ivory,
      [s * 0.148, 0.316 + k * 0.061, 0.053], [0, 0, -0.111 * s]);
  }
  for (const s of sides) {
    l.box(0.283, 0.018, 0.021, '#ffedcd', [s * 0.295, -0.126, 0.065], undefined, 0.821);
    l.box(0.151, 0.014, 0.021, '#8bcfbe', [s * 0.253, -0.181, 0.064], undefined, 0.891);
  }
  if (j === 0) {
    b.box(0.038, 0.592, 0.037, bronze, [0, -0.394, 0]);
    b.cyl(0.049, 0.049, 0.034, brass, [0, -0.006, 0.097], [half, 0, 0], 8);
  }
  const m = boat.finish();
  m.scale.setScalar([0.904, 0.5, 0.326][j]);
  return m;
}
