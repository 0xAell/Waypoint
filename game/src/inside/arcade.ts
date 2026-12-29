import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng, smooth } from '../core/math';
import { sweep, moulding } from '../core/sweep';
import { carpet } from '../bus/runner';
import { Paint, type XYZ, PI, half, ink, curve, brass } from './art';
import { aisleX, boardingEdge } from './layout';

// Flat maroon aisle on a transit coach. As the passage bends, the seam
// lines in the luggage racks become shop cornices, the cross-beams curve
// up into ribs and the ribbed floor turns to oiled planks.
export const bendStart = 15.14;
const harbourEnd = 8.04,
  pine = '#154954',
  peach = '#d38c51',
  frame = '#683a2a',
  dark = '#3b2422',
  walnut = '#864937';
const width = (z: number) => 0.411 + 0.233 * smooth(bendStart, 8.539, z);
const lift = (z: number) => 2.421 + 0.52 * smooth(bendStart, 8.1, z);
const spacing = (z: number) => 0.564 + 0.344 * smooth(bendStart, 10.38, z);
const arch = (z: number, x: number) =>
  lift(z) - (0.09 + 0.26 * smooth(bendStart, 8.2, z)) * Math.pow(Math.abs(x) / 1.37, 2.83);

function wood() {
  const map = canvasTexture(1024, 1024, (c, w, h) => {
    const rng = new Rng(10253);
    c.fillStyle = '#341d21';
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 16; j++) {
      const u = j * 64,
        shade = rng.pick(['#a36746', '#8f5636', '#9d5c3b', '#a7623e', '#a4643e', '#945138']);
      c.fillStyle = shade;
      c.fillRect(u + 1, 0, 62, h);
      const knothole = rng.int(167, 850);
      c.save();
      c.beginPath();
      c.rect(u + 1, 0, 62, h);
      c.clip();
      for (let i = -4; i < 46; i++) {
        const shift = rng.range(2.5, 5),
          phase = rng.range(0, 2 * PI),
          span = rng.range(18, 29);
        const x = u + i * 1.51;
        c.strokeStyle = rng.pick(['#f3b26953', '#501f173f', '#491f1c56', '#dd805954']);
        c.lineWidth = rng.range(0.42, 1.83);
        c.beginPath();
        for (let k = -1; k <= 64; k++) {
          const y = k * 16;
          const d = (y - knothole) / span;
          const g = (u + 31 - x) * Math.exp(-d * d) * -0.51;
          c.lineTo(x + g + Math.cos(2 * PI * (y / 1024) + phase) * shift + Math.sin((y * PI) / 64) * 0.52, y);
        }
        c.stroke();
      }
      for (let i = 0; i < 3; i++) {
        c.strokeStyle = i === 0 ? '#5a2c21' : '#511f1756';
        c.beginPath();
        c.ellipse(u + 31, knothole, 2 + i * 1.85, 5.3 + i * 6, 0.08, 0, 2 * PI);
        c.stroke();
      }
      const end = rng.int(26, 1015);
      for (const d of [0, 1]) {
        c.fillStyle = d ? '#eab073af' : '#311a15';
        c.fillRect(u, end + d * 2, 64, 2);
        c.fillRect(u + 1, 0, 1.5, h);
      }
      for (const s of [-1, 1]) {
        c.fillStyle = '#462820';
        c.beginPath();
        c.arc(u + 13, end + s * 11, 1.75, 0, PI * 2);
        c.fill();
      }
      c.restore();
    }
    for (let i = 0; i < 18000; i++) {
      c.fillStyle = i % 2 ? '#5b2b1c40' : '#e6a96730';
      c.fillRect(rng.next() * w, rng.next() * h, rng.range(0.41, 1.666), rng.range(0.85, 4.2));
    }
  });
  map.wrapT = T.RepeatWrapping;
  return new T.MeshStandardMaterial({ map, roughness: 0.608, vertexColors: true });
}

function oak(p: Paint, coach: Paint) {
  const base = harbourEnd - 0.018;
  const floor = sweep(
    base,
    bendStart + 0.019,
    74,
    (z) => {
      const x = aisleX(z);
      return [
        [x - 1.55, 0.003, 0, 0.58],
        [x - 0.89, 0.003, 0.213, 0.79],
        [x - 0.63, 0.003, 0.297],
        [x + 0.63, 0.003, 0.703],
        [x + 0.89, 0.003, 0.787, 0.79],
        [x + 1.55, 0.003, 1, 0.5],
      ];
    },
    3.11,
  );
  const m = new T.Mesh(floor, wood());
  m.receiveShadow = true;
  m.name = 'Quarter sawn workshop floor';
  p.group.add(m);
  moulding(p.b, base, bendStart, 46, (z) => [aisleX(z), -0.053, 3.11, 0.101], dark);
  carpet(coach.group, base, boardingEdge + 0.022, aisleX, width, 0.013);
  for (const d of [-1, 1]) {
    moulding(p.b, base, bendStart, 64, (z) => [aisleX(z) + d * (width(z) + 0.021), 0.009, 0.016, 0.013], peach);
    for (const u of [0, 1]) {
      moulding(
        p.b,
        base,
        bendStart,
        64,
        (z) => [aisleX(z) + d * (width(z) + 0.036 + u * 0.016), 0.006, 0.005, 0.004],
        u ? brass : dark,
      );
    }
  }
  for (const z of [base, bendStart, boardingEdge]) {
    const threshold = z === boardingEdge ? coach.b : p.b;
    threshold.box(width(z) * 2 + 0.035, 0.013, 0.043, '#c38b4c', [aisleX(z), 0.017, z]);
    for (let j = -1; j <= 1; j++)
      threshold.cyl(0.008, 0.007, 0.006, '#514336', [aisleX(z) + j * width(z) * 0.908, 0.024, z], undefined, 7);
  }
}
function pendant(p: Paint, z: number) {
  const { b, l } = p;
  const x = aisleX(z),
    h = lift(z),
    drop = 0.109 + smooth(15.1, 8.55, z) * 0.167;
  // Porcelain fitting, brass cup, fluted shade and an opal diffuser.
  b.cyl(0.096, 0.073, 0.056, frame, [x, h - 0.05, z], undefined, 18);
  b.cyl(0.072, 0.069, 0.014, brass, [x, h - 0.081, z], undefined, 18);
  b.cyl(0.014, 0.014, drop, ink, [x, h - drop * 0.5 - 0.042, z], undefined, 9);
  const y = h - drop - 0.056;
  b.cyl(0.051, 0.079, 0.046, brass, [x, y + 0.012, z], undefined, 16);
  b.lathe(
    [
      [0.18, -0.124],
      [0.186, -0.113],
      [0.186, -0.102],
      [0.17, -0.076],
      [0.14, -0.056],
      [0.079, -0.031],
      [0.065, 0.012],
    ],
    pine,
    [x, y, z],
    undefined,
    32,
  );
  b.torus(0.179, 0.008, brass, [x, y - 0.117, z], [half, 0, 0]);
  b.torus(0.069, 0.008, '#ab6941', [x, y - 0.016, z], [half, 0, 0]);
  for (let k = 0; k < 12; k++) {
    const a = (k * PI) / 6,
      dx = Math.cos(a),
      dz = Math.sin(a);
    const pt = (r: number, dh: number): XYZ => [x + dx * r, y - dh, z + dz * r];
    curve(
      b,
      [pt(0.072, 0.006), pt(0.093, 0.029), pt(0.143, 0.055), pt(0.168, 0.076), pt(0.184, 0.109)],
      0.0043,
      k % 3 === 0 ? peach : '#35615e',
      5,
    );
  }
  l.ball(0.157, '#ffe1af', [x, y - 0.112, z], [1, 0.32, 1], 20, 1.67);
  b.torus(0.071, 0.0029, '#ffda83', [x, y - 0.161, z], [half, 0, 0]);
  l.cyl(0.025, 0.019, 0.014, '#fff3d3', [x, y - 0.166, z], undefined, 10, 2.2);
}

function vault(p: Paint) {
  const { b, l } = p;
  const start = harbourEnd - 0.04,
    end = bendStart + 0.017;
  const shape = sweep(start, end, 51, (z) => {
    const row: [number, number, number][] = [];
    for (let i = 0; i <= 24; i++) {
      const x = (12 - i) * 0.12;
      row.push([aisleX(z) + x, arch(z, x), i / 24]);
    }
    return row;
  });
  b.add(shape, '#a67b59');
  moulding(b, start, end, 28, (z) => [aisleX(z), lift(z) + 0.061, 3.095, 0.117], dark);
  for (const d of [-1, 1]) {
    // The curved returns have a single, unbroken top, with panels at
    // intervals below. The handrail never crosses a service counter.
    moulding(b, start, end, 48, (z) => [aisleX(z) + d * 1.396, 1.235, 0.118, 2.47], d < 0 ? '#274747' : '#563328');
    for (const [h, w, q, c] of [
      [0.023, 0.257, 0.306, dark],
      [0.14, 0.174, 0.192, walnut],
      [0.225, 0.182, 0.018, brass],
      [0.293, 0.235, 0.076, frame],
    ] as const) {
      moulding(b, start, end, 50, (z) => [aisleX(z) + d * 1.272, arch(z, 1.269) - h, w, q], c);
    }
    for (const u of [0.394, 0.755, 1.035]) {
      moulding(
        b,
        start,
        end,
        46,
        (z) => [aisleX(z) + d * u, arch(z, u) - 0.007, u === 0.755 ? 0.067 : 0.036, 0.033],
        frame,
      );
    }
    moulding(b, start, end, 46, (z) => [aisleX(z) + d * 0.755, arch(z, 0.755) - 0.026, 0.014, 0.009], peach);
    // Ceiling rails slide from the coach sockets to the two shop fronts.
    const path: XYZ[] = [];
    for (let j = 0; j <= 32; j++) {
      const z = start + ((end - start) * j) / 32,
        dx = spacing(z);
      path.push([aisleX(z) + d * dx, arch(z, dx) - 0.298, z]);
      if (j % 4 === 0) {
        const [x, y] = path[j];
        b.cyl(0.012, 0.014, 0.269, brass, [x, y + 0.124, z], undefined, 8);
        b.cyl(0.039, 0.036, 0.028, dark, [x, y + 0.263, z]);
        b.cyl(0.028, 0.028, 0.026, brass, [x, y, z], [half, 0, 0]);
      }
    }
    curve(b, path, 0.017, '#be9150', 55);
    for (const u of [0.28, 0.513]) {
      moulding(b, start, end, 48, (z) => [aisleX(z) + d * u, arch(z, u) - 0.003, 0.005, 0.007], '#ecd39b');
    }
    for (let k = 0; k <= 8; k++) {
      const z = start + ((end - start) * k) / 8,
        x = aisleX(z) + d * 1.297,
        h = arch(z, 1.294);
      b.box(0.097, h, 0.077, frame, [x, h * 0.5, z]);
      b.box(0.106, 0.043, 0.096, peach, [x, h - 0.363, z]);
      if (k < 1 || k > 7) continue;
      const pitch = spacing(z),
        a = x - d * (1.297 - pitch);
      const base = arch(z, pitch);
      curve(
        b,
        [
          [a, base - 0.063, z],
          [a + d * 0.124, base - 0.141, z],
          [a + d * 0.274, base - 0.163, z],
          [x, base - 0.38, z],
        ],
        0.016,
        dark,
        8,
      );
    }
  }
  for (let i = 0; i <= 8; i++) {
    const z = start + ((end - start) * i) / 8;
    const rib: XYZ[] = [];
    for (let k = 0; k <= 22; k++) {
      const x = ((k - 11) * 1.282) / 11;
      rib.push([aisleX(z) + x, arch(z, x) - 0.017, z]);
    }
    curve(b, rib, i % 2 ? 0.029 : 0.039, frame, 26);
    if (i % 2 === 0)
      curve(
        b,
        rib.map(([x, y, z]) => [x, y - 0.035, z] as XYZ),
        0.008,
        peach,
        24,
      );
    if (i % 2 === 1) pendant(p, z);
    else {
      const x = aisleX(z),
        y = lift(z) - 0.042;
      b.cyl(0.109, 0.102, 0.033, dark, [x, y, z], undefined, 12);
      b.cyl(0.079, 0.083, 0.014, brass, [x, y - 0.021, z], undefined, 12);
      b.cyl(0.069, 0.069, 0.014, pine, [x, y - 0.024, z], undefined, 12);
      for (let j = 0; j < 8; j++) {
        const a = (j * PI) / 4;
        b.box(0.011, 0.008, 0.046, peach, [x + Math.sin(a) * 0.033, y - 0.034, z + Math.cos(a) * 0.033], [0, a, 0]);
      }
      l.cyl(0.016, 0.018, 0.007, '#ffd188', [x, y - 0.036, z], undefined, 10, 1.2);
    }
  }
}
export function gallery(p: Paint, coach: Paint) {
  oak(p, coach);
  vault(p);
}
