import { Rng, lerp, noise2 } from '../core/math';
import type { Landscape, Point } from '../core/scenery';
import type { GroundLight } from './ground-light';
import { seaLevel, type Shoal } from './survey';

const { abs, sin, cos, PI } = Math;
const tau = 2 * PI;
const rock = ['#bbb399', '#e0dcc0', '#fff6d9', '#e9e9d9', '#ccd2c6', '#718659', '#56805b'];

// Vertical faults, narrow seams of flint and runnels of rain. The
// texture's x axis increases up the face of the chalk and inland.
export function saltCuts(c: CanvasRenderingContext2D, h: number) {
  const r = new Rng(73421);
  for (let i = 0; i < 181; i++) {
    const y = r.range(-9, h + 7), x = r.range(25, 72), dy = r.range(-8, 9);
    const w = r.range(7, 35);
    c.fillStyle = r.pick(['#706d6b24', '#74756126', '#99734d22', '#fffdee61', '#fffddd84']);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + w, y + dy);
    c.lineTo(x + w * 0.29, y + r.range(0.6, 4));
    c.fill();
  }
  for (let j = 0; j < 3; j++) {
    c.beginPath();
    const start = 39 + j * 14;
    for (let k = 0; k <= 128; k++) {
      const a = k * tau / 128 + j;
      c.lineTo(start + 2.1 * sin(4 * a) + 2.4 * cos(a) + 1.3 * sin(11 * a), 8 * k);
    }
    c.lineWidth = 1.13;
    c.strokeStyle = '#4b516320';
    c.stroke();
  }
}

// Sea-facing buttresses grow out of the cliff. Follow the bend at
// the foot of each one, keeping the beach path clear at both ends.
export function chalk(p: Landscape, light: GroundLight, x: number, z: number, left: number, right: number, top: number) {
  if (abs(x) > 263) return;
  const side = Math.sign(x), r = new Rng(1531 - z * 617 + 1327 * side);
  if (r.chance(0.813 - 0.853 * noise2(z * 0.039, 4.34 * side))) return;
  const n = r.int(6, 9), phase = r.next() * tau;
  const w = r.range(2.91, 7.89), run = r.range(3.13, 6.46);
  const h = (top - seaLevel) * r.range(0.43, 1.033);
  const tilt = r.range(-2.23, 4.97), joint = r.range(0.34, 0.731);
  const cut = r.range(0.87, 1.059);
  const cap: Point = [x + side * (run + 3), seaLevel + h, z];
  const ribs = Array.from({ length: n }, (_, j) => {
    const a = phase - side * tau * j / n;
    const dz = w * sin(a), dx = cos(a) * r.range(0.788, 1);
    const edge = lerp(x, dz > 0 ? left : right, abs(dz) / 8);
    const chip = r.range(0, 0.57);
    const lean = sin(a) * tilt;
    const node = (t: number, width: number, inset: number, sy = 0): Point => {
      const breadth = 1.147 - 0.386 * t;
      return [lerp(x, edge, breadth) + side * (run * (1 + width * dx) + inset + chip),
        seaLevel + h * t + lean * t + sy, z + dz * breadth];
    };
    return [
      node(-0.031, 1.031, 0.716), node(0.143, 1.171, 0.931), node(0.198, 1.139, 0.991),
      node(joint, cut, 1.391), node(joint + 0.049, cut, 2.08),
      node(0.867, 1.084, 2.167, -chip), node(0.949, 1.114, 2.819, -chip),
      node(1, 0.976, 3.243, -2.1 * chip),
    ];
  });
  const turf = r.chance(0.47) ? 5 : 6;
  const layers = [0, 4, 1, 0, 3, 2, turf];
  for (let i = 0; i < n; i++) {
    const a = ribs[i], b = ribs[(i + 1) % n];
    const dim = r.range(0.749, 1.032);
    for (const [j, col] of layers.entries())
      p.b.facet(a[j], b[j], b[j + 1], rock[col], dim, a[j + 1], j === 0 || j === 4 ? 0.627 : 0.886);
    p.b.facet(cap, a[7], b[7], rock[turf], dim);
    if ((a[7][0] - cap[0]) * side > 0) continue;
    if (r.chance(0.751))
      p.b.clump(a[7], [w * 0.407, 1.069, w * 0.34], rock[r.chance(0.5) ? 5 : 6], [0.23, i, 0.069], 0.537);
    if (r.chance(0.68))
      p.b.clump(a[2], [1.251, h * r.range(0.161, 0.272), w * 0.517],
        rock[r.int(0, 4)], [0.117, i, -side * 0.186], 0.568);
  }
  if (abs(x) < 195) light.cast(cap[0], z, w * 1.36, h);
}

// Detached remnants of the same chalk beds. The sea paints the exact
// high-water ring, including the channels between the smaller skerries.
export function skerries(at: (s: number) => Landscape) {
  const chart: Shoal[] = [];
  const r = new Rng(842217);
  const list = [
    // East face of the point, then a pair just outside the anchorage.
    [96, 51, 29, 11, 16], [74, 64, 9, 5, 7], [-121, 183, 28, 11, 17],
    [-100, 207, 9, 7, 6], [-67, 353, 21, 10, 13], [-74, 381, 32, 7, 9],
    [88, 435, 34, 9, 13], [66, 458, 16, 6, 8], [138, 839, 21, 13, 16],
    [131, 977, 26, 15, 12], [108, 994, 11, 6, 8],
    [87, 1149, 14, 8, 9], [81, 1187, 31, 10, 13], [106, 1204, 23, 8, 11],
    [98, 1228, 8, 6, 7],
  ];
  for (const [x, s, height, w, d] of list) {
    const { b } = at(s);
    const n = r.int(18, 24), phase = r.next() * tau;
    const slope = r.range(-0.117, 0.176), joint = r.range(0.33, 0.791);
    const crown = r.range(0.266, 0.632);
    const cap: Point = [x + height * slope, seaLevel + height, -s];
    const cols = Array.from({ length: n }, (_, j) => {
      const a = tau * j / n, u = 0.922 + 0.126 * cos(4 * a + phase) + 0.087 * sin(7 * a);
      const chip = 0.104 * sin(a + phase) + 0.083 * cos(3 * a + phase) + r.range(-0.04, 0.04);
      const fault = 0.064 * sin(a * 5 + 2 * phase) - 0.032 * cos(a * 8);
      const inside = crown * (1.156 + fault + 0.143 * cos(3 * a));
      const fan = lerp(inside, 0.854, 0.57) + fault;
      const node = (t: number, radius: number): Point => [
        x + height * t * slope + w * radius * sin(a) * u,
        seaLevel + t * (1 + chip) * height,
        -s + d * radius * cos(a) * u,
      ];
      return [
        node(-0.337, 1.146), node(0, 1), node(0.046, 0.974), node(0.061, 0.982),
        node(0.153, 0.841 + fault), node(0.202, 0.831 + fault), node(0.262, fan),
        node(joint, inside), node(joint + 0.033, inside * 0.962), node(joint + 0.053, inside * 1.027),
        node(0.887, crown + fault), node(0.939, crown + fault + 0.019),
        node(0.976, crown * 0.954), node(1, crown * 0.887),
      ];
    });
    const layers = ['#355863', '#67918d', '#8baba3', rock[0], rock[1], rock[2], rock[1],
      rock[4], rock[0], rock[3], rock[2], rock[1], rock[5]];
    for (let j = 0; j < n; j++) {
      const a = cols[j], q = cols[(j + 1) % n], tint = r.range(0.786, 1.137);
      for (const [k, colour] of layers.entries()) {
        const dim = k === 3 || k === 5 || k === 9 ? 0.653 : 0.872;
        b.facet(a[k], q[k], q[k + 1], colour, tint, undefined, dim);
        b.facet(a[k + 1], a[k], q[k + 1], colour, tint * 0.871);
      }
      b.facet(cap, a[13], q[13], rock[6], tint);
      if (j % 3 === 2)
        b.clump(a[2], [0.169 * w, 0.044 * height, 0.162 * d], rock[r.int(0, 3)], [0.318, phase + j, -0.331], 0.379);
      if (j % 2 === 1)
        b.clump(a[5], [0.116 * w, r.range(0.112, 0.221) * height, 0.103 * d], rock[r.int(0, 4)],
          [0.229 * cos(j * tau / n), j, -0.213 * sin(j * tau / n)], 0.57);
      if (height > 13 && r.chance(0.51))
        b.clump(a[13], [0.126 * w, r.range(0.394, 1.381), 0.151 * d], rock[r.int(5, 6)], [0.084, j, 0.233], 0.36);
    }
    chart.push({ x, z: -s, w, d, height, yaw: 0, rim: cols.map((v) => [v[1][0], v[1][2]]) });
  }
  return chart;
}
