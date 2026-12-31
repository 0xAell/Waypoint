import * as T from 'three';
import { ease } from '../core/joinery';
import { localFrame } from './broadsides';
import { Rng } from '../core/math';
import { Paint, PI, half, beam, curve, brass, ink, pool, type XYZ } from './art';
import { Panels } from './panels';
import { serviceAt, cabinetry, top } from './cabinet';
import { Catalogue } from './catalogue';
import { aisleX } from './layout';

const ceramic = '#f5e2bb',
  blue = '#21546d',
  gum = '#795343',
  copper = '#cf7a3e',
  teal = '#2e6965';
const horizontal: XYZ = [half, 0, 0];

// An unbroken rolled lip, foot and well. The transfer pattern repeats
// on the jug and the little saucer the player sets out for the reader.
export function porcelain(p: Paint, x: number, y: number, z: number, w = 1, water = false) {
  const { b } = p;
  const colors = water ? ['#dedfcf', blue] : [ceramic, teal];
  const profile: [number, number][] = [
    [0.001, 0.004],
    [0.032, 0.004],
    [0.034, 0],
    [0.038, 0],
    [0.041, 0.004],
    [0.052, 0.006],
    [0.067, 0.012],
    [0.088, 0.021],
    [0.09, 0.025],
    [0.077, 0.024],
    [0.066, 0.019],
    [0.051, 0.013],
    [0.039, 0.01],
    [0.001, 0.01],
  ];
  b.lathe(
    profile.map(([r, h]) => [r * w, h * w]),
    colors[0],
    [x, y, z],
    undefined,
    28,
  );
  for (const [r, h] of [
    [0.087, 0.025],
    [0.078, 0.024],
    [0.05, 0.013],
  ])
    b.torus(r * w, 0.0017 * w, r < 0.08 ? colors[1] : brass, [x, y + h * w, z], horizontal);
  if (water) {
    b.cyl(0.064 * w, 0.051 * w, 0.005 * w, '#9dc5c9', [x, y + 0.015 * w, z], undefined, 29);
    const glints: XYZ[] = [];
    for (let j = 0; j < 6; j++) {
      const a = j * 0.107 + 0.45;
      glints.push([x - 0.056 * w * Math.sin(a), y + 0.018 * w, z + 0.056 * w * Math.cos(a)]);
    }
    curve(b, glints, 0.0011, '#f5f4e2', 7);
  }
}
export function teaCup(p: Paint, x: number, y: number, z: number, d: number) {
  const { b } = p;
  porcelain(p, x, y, z);
  b.lathe(
    [
      [0.027, 0.011],
      [0.036, 0.011],
      [0.033, 0.022],
      [0.047, 0.032],
      [0.055, 0.046],
      [0.06, 0.063],
      [0.061, 0.089],
      [0.064, 0.099],
      [0.064, 0.102],
      [0.058, 0.101],
      [0.057, 0.093],
      [0.054, 0.067],
      [0.047, 0.044],
      [0.026, 0.029],
      [0.001, 0.029],
    ],
    ceramic,
    [x, y, z],
    undefined,
    32,
  );
  b.cyl(0.056, 0.052, 0.004, '#572114', [x, y + 0.089, z], undefined, 32);
  for (const [r, dy, k] of [
    [0.061, 0.097, 0],
    [0.061, 0.084, 1],
    [0.057, 0.055, 1],
    [0.034, 0.015, 0],
  ])
    b.torus(r, 0.0019, k === 0 ? brass : teal, [x, y + dy, z], horizontal);
  for (let j = 0; j < 14; j++) {
    const a = (j * PI) / 7,
      dx = Math.sin(a),
      dz = Math.cos(a);
    b.box(0.009, 0.009, 0.0026, teal, [x + 0.06 * dx, y + 0.069, z + 0.06 * dz], [0, a, PI / 4]);
  }
  // Thin curved highlight on tea. The handle loops clear of the saucer rim.
  curve(
    b,
    [
      [x - 0.039, y + 0.0911, z - 0.021],
      [x - 0.03, y + 0.0914, z - 0.033],
      [x - 0.011, y + 0.0916, z - 0.041],
    ],
    0.0018,
    '#b16230',
    5,
  );
  curve(
    b,
    [
      [x + d * 0.054, y + 0.089, z],
      [x + d * 0.087, y + 0.094, z],
      [x + d * 0.096, y + 0.079, z],
      [x + d * 0.084, y + 0.051, z],
      [x + d * 0.052, y + 0.041, z],
    ],
    0.0062,
    ceramic,
    14,
  );
}

// Folded heart-shaped leaves. Each half has a separate normal across
// the midrib, and the stem reaches the crease rather than the leaf tip.
function leaves(f: Panels, x: number, y: number, z: number, a: number, r: number, pitch: number, colour: string) {
  const u = Math.sin(a),
    v = Math.cos(a),
    t = Math.sin(pitch),
    h = Math.cos(pitch);
  const tip = (s: number, m: number, k: number): XYZ => {
    const bend = (0.21 * Math.sin(s * PI) - 0.143 * s * s) * r;
    const o = t * r * s + k * h * r,
      rise = h * s * r - t * k * r + bend;
    return [x + u * o + v * m * r, y + rise, z + v * o - u * m * r];
  };
  const path = [
    [0, 0, 0],
    [0.043, 0.192, -0.023],
    [0.195, 0.326, 0.034],
    [0.37, 0.321, 0.057],
    [0.68, 0.208, 0.109],
    [1.01, 0.01, 0.013],
  ];
  for (const d of [-1, 1]) {
    for (let k = 1; k < path.length; k++) {
      const [s, m, c] = path[k - 1],
        [s1, m1, c1] = path[k];
      const A = tip(s, 0, 0),
        B = tip(s, m * d, c),
        C = tip(s1, m1 * d, c1),
        D = tip(s1, 0, 0);
      f.quad(A, B, C, D, colour, undefined, d > 0 ? 0.9 : 1.19);
      f.quad(D, C, B, A, colour, undefined, d > 0 ? 1.075 : 0.78);
    }
  }
}
function pot(p: Paint, fronds: Panels, x: number, y: number, z: number, rng: Rng, style: number) {
  const { b } = p;
  b.lathe(
    [
      [0.056, 0.003],
      [0.084, 0.003],
      [0.089, 0.013],
      [0.095, 0.039],
      [0.113, 0.158],
      [0.125, 0.159],
      [0.128, 0.167],
      [0.127, 0.184],
      [0.115, 0.191],
      [0.11, 0.171],
    ],
    style % 3 ? '#9f4636' : '#316064',
    [x, y, z],
    undefined,
    16,
  );
  b.cyl(0.112, 0.109, 0.014, '#392222', [x, y + 0.173, z], undefined, 18);
  for (let n = 0; n < 12; n++) {
    const a = n * 2.36,
      u = (0.52 + 0.14 * (n % 3)) * 0.104;
    b.ball(
      0.009,
      n % 2 ? '#6b4327' : '#835430',
      [x + u * Math.cos(a), y + 0.18, z + u * Math.sin(a)],
      [1, 0.53, 0.66],
      5,
    );
  }
  for (const [h, r] of [
    [0.014, 0.085],
    [0.161, 0.123],
    [0.179, 0.126],
  ])
    b.torus(r, 0.0033, style % 3 ? '#d98747' : '#c78e54', [x, y + h, z], horizontal);
  for (let j = 0; j < 11; j++) {
    const a = j * 2.4,
      u = Math.sin(a),
      v = Math.cos(a);
    const height = (style % 2 ? 0.212 : 0.247) + rng.range(0.03, 0.225);
    const radius = rng.range(0.031, 0.124);
    const tx = x + u * radius,
      tz = z + v * radius;
    const pos: XYZ = [tx, y + height, tz];
    const leaf = rng.pick(['#287058', '#527e39', '#38834b', '#3c6339', '#46704b']);
    curve(
      b,
      [
        [x + u * 0.026, y + 0.174, z + v * 0.026],
        [x + u * radius * 0.43, y + 0.192 + 0.55 * (height - 0.171), z + v * radius * 0.47],
        pos,
      ],
      0.0037,
      '#587340',
      5,
    );
    leaves(fronds, tx, y + height, tz, a, rng.range(0.094, 0.172), rng.range(0.37, 1.89), leaf);
    if (style % 2 === 1 && j % 4 === 0) {
      const xx = tx + 0.01,
        yy = y + height + 0.017;
      for (let k = 0; k < 6; k++) {
        const theta = (k * PI) / 3;
        b.ball(0.014, '#eb9953', [xx + 0.019 * Math.cos(theta), yy + 0.018 * Math.sin(theta), tz], [1, 1, 0.7], 6);
      }
      b.ball(0.012, '#eee085', [xx, yy, tz + 0.009], 1, 7);
    }
  }
  // One vine has escaped the glazed jars.
  if (style === 2 || style === 4 || style === 7) {
    const vine: XYZ[] = [];
    for (let k = 0; k < 14; k++) {
      const u = k / 13,
        d = style === 4 ? -1 : 1;
      const q: XYZ = [
        x + d * (0.062 + 0.364 * (1 - (1 - u) ** 3)),
        y + 0.199 + 0.091 * Math.sin(u * PI * 1.27) - 0.49 * u ** 2,
        z + 0.042 * Math.sin(u * 3.4),
      ];
      vine.push(q);
      if (k % 2)
        leaves(
          fronds,
          ...q,
          1.414 * d + ((k % 4) - 2) * 0.921,
          0.082 - 0.024 * u,
          2.122,
          k % 4 === 3 ? '#88a044' : '#497e46',
        );
    }
    curve(b, vine, 0.0036, '#58713a', 14);
  }
}

function thermos(p: Paint, x: number, y: number, z: number) {
  const { b } = p;
  b.lathe(
    [
      [0.058, 0],
      [0.088, 0.005],
      [0.095, 0.014],
      [0.096, 0.182],
      [0.094, 0.208],
      [0.078, 0.23],
      [0.06, 0.235],
      [0.06, 0.244],
    ],
    teal,
    [x, y, z],
    undefined,
    24,
  );
  b.cyl(0.076, 0.075, 0.036, gum, [x, y + 0.249, z], undefined, 20);
  for (const v of [0.017, 0.04, 0.187, 0.202]) b.cyl(0.097, 0.097, 0.004, brass, [x, y + v, z], undefined, 24);
  b.ball(0.028, ink, [x, y + 0.279, z], [1, 0.691, 1], 10);
  b.cyl(0.075, 0.08, 0.005, copper, [x, y + 0.232, z], undefined, 18);
  curve(
    b,
    [
      [x - 0.083, y + 0.191, z],
      [x - 0.134, y + 0.205, z],
      [x - 0.142, y + 0.145, z],
      [x - 0.127, y + 0.084, z],
      [x - 0.092, y + 0.079, z],
    ],
    0.009,
    brass,
    11,
  );
}

/** The bent needle and the tiny brass weights are a little uneven. The
 * oranges are on the pan. Their runaway companion rolls on the carpet. */
function groceries(p: Paint, x: number, y: number, z: number, yaw: number) {
  const { b } = p,
    rot: XYZ = [0, yaw, 0],
    at = localFrame([x, y, z], rot);
  const ox = '#9a3e24',
    red = '#b54e31',
    butter = '#e4c496',
    bone = '#ebd9ab';
  ease(b, 0.337, 0.041, 0.229, 0.013, ox, at(0, 0.021, 0), rot);
  b.box(0.308, 0.006, 0.219, brass, at(0, 0.041, 0), rot);
  b.lathe(
    [
      [0.088, 0],
      [0.093, 0.024],
      [0.057, 0.045],
      [0.053, 0.198],
      [0.086, 0.209],
      [0.076, 0.223],
    ],
    red,
    at(0, 0.043, -0.03),
    undefined,
    16,
  );
  b.cyl(0.032, 0.032, 0.062, brass, at(0, 0.283, -0.03), undefined, 13);
  const side: XYZ = [half, 0, -yaw];

  const centre = at(0, 0.162, 0.044);
  const c = b.cyl(0.104, 0.096, 0.053, ox, centre, side, 32);
  c.cyl(0.095, 0.095, 0.007, brass, at(0, 0.162, 0.072), side, 36);
  c.cyl(0.087, 0.087, 0.008, bone, at(0, 0.162, 0.073), side, 40);
  for (let i = -10; i <= 10; i++) {
    const a = i * 0.237,
      s = Math.sin(a),
      u = Math.cos(a),
      q = i % 5 ? 0.068 : 0.058;
    beam(b, at(0.078 * s, 0.162 + 0.078 * u, 0.078), at(q * s, 0.162 + q * u, 0.078), i % 5 ? 0.0015 : 0.0023, ink);
  }
  const v = at(0.047, 0.207, 0.082);
  beam(b, at(-0.018, 0.145, 0.082), v, 0.0041, red);
  b.ball(0.0098, brass, at(0, 0.162, 0.082));
  b.lathe(
    [
      [0.002, 0],
      [0.061, 0.002],
      [0.099, 0.013],
      [0.143, 0.046],
      [0.15, 0.061],
      [0.145, 0.064],
      [0.108, 0.028],
      [0.078, 0.019],
      [0.001, 0.006],
    ],
    butter,
    at(0, 0.29, -0.034),
    undefined,
    24,
  );
  b.torus(0.147, 0.0038, brass, at(0, 0.351, -0.034), horizontal);
  for (let j = 0; j < 3; j++) {
    const theta = j * 2.094,
      dx = Math.sin(theta) * 0.066,
      dz = Math.cos(theta) * 0.063 - 0.038;
    b.ball(0.056, ['#e59931', '#d85822', '#f29126'][j], at(dx, 0.362, dz), [1, 0.913, 1], 14);
    const n = at(dx, 0.413, dz);
    b.ball(0.009, '#427450', n, [1.51, 0.44, 0.87], 6);
    beam(b, n, at(dx + 0.004, 0.422, dz), 0.0037, '#70422d');
  }
  for (let j = 0; j < 3; j++) {
    const pos = at(0.202 + 0.064 * j, 0.002, 0.016 + 0.049 * (j % 2)),
      s = 0.031 - 0.005 * j;
    b.lathe(
      [
        [0.001, 0],
        [s, 0],
        [s, 0.049],
        [s * 0.46, 0.054],
        [s * 0.47, 0.068],
        [s * 0.69, 0.071],
        [s * 0.71, 0.079],
        [0.001, 0.079],
      ],
      brass,
      pos,
      undefined,
      13,
    );
  }
}
function clementine(group: T.Group) {
  const orange = new Paint(),
    { b } = orange;
  const skin = new T.SphereGeometry(0.071, 22, 13);
  const v = skin.attributes.position;
  for (let j = 0; j < v.count; j++) {
    const x = v.getX(j),
      y = v.getY(j),
      z = v.getZ(j),
      a = Math.atan2(x, z);
    const q = 1 + 0.017 * Math.cos(a * 9);
    v.setXYZ(j, x * q, y * (0.93 - 0.056 * (y / 0.071) ** 12), z * q);
  }
  skin.computeVertexNormals();
  b.add(skin, '#db6417');
  b.cyl(0.004, 0.009, 0.024, '#5c4223', [0, 0.071, 0]);
  for (let j = 0; j < 5; j++) {
    const a = j * PI * 0.4;
    b.ball(
      0.008,
      j % 2 === 1 ? '#6b6b21' : '#355336',
      [0.011 * Math.cos(a), 0.063, 0.011 * Math.sin(a)],
      [1.13, 0.38, 1.27],
      7,
    );
  }
  const leaf = new Panels();
  leaves(leaf, 0.002, 0.072, 0, 1.67, 0.066, 1.57, '#447839');
  leaf.hang(orange.group);
  const fruit = orange.finish(),
    shade = pool(group, 0, 15, 0.211, 0.2, '#361a17', 0.842, 0.026);
  fruit.name = 'Clementine';
  group.add(fruit);
  return (t: number) => {
    const progress = 0.5 + 0.5 * Math.sin(t * 0.58),
      z = 14.11 + progress * 1.118;
    const x = aisleX(z) - 0.296 - 0.23 * (1 - progress);
    fruit.position.set(x, 0.081, z);
    shade.position.set(x, 0.026, z);
    fruit.rotation.set(z / 0.071, 0, -progress * 1.13);
  };
}
export function sundries(p: Paint, rng: Rng, booth = false) {
  const cat = new Catalogue(p),
    ivy = new Panels();
  cabinetry(p, cat, booth);
  for (const d of [-1, 1]) {
    for (let i = booth && d < 0 ? 2 : 0; i < 6; i++) {
      const z = serviceAt(i),
        x = aisleX(z) + d * 1.037;
      if ((d === -1 && i === 2) || (d === 1 && i === 4)) continue;
      if (i === 0 || i === 3 || (i === 5 && d === 1)) {
        pot(p, ivy, x, top, z, rng, i + (d > 0 ? 2 : 0));
      } else if (d === 1) {
        const near = z - 0.123,
          u = z + 0.217;
        cat.stack(
          aisleX(near) + 1.008,
          top,
          near,
          -half + Math.atan2(aisleX(near + 0.4) - aisleX(near - 0.4), 0.8),
          i,
        );
        if (i === 1) pot(p, ivy, aisleX(u) + 1.04, top, u, rng, 4);
        else cat.tin(aisleX(u) + 1.069, top, u, -1.119, 0.174);
      } else if (i === 4) {
        const u = z + 0.164;
        groceries(p, aisleX(u) - 0.987, top, u, half + Math.atan2(aisleX(u + 0.4) - aisleX(u - 0.4), 0.8));
      } else {
        const q = z - 0.172,
          u = z + 0.137;
        thermos(p, aisleX(q) - 0.968, top, q);
        teaCup(p, aisleX(u) - 1.019, top, u, -1);
      }
    }
    pot(p, ivy, aisleX(9.094) + 1.185 * d, 0.005, 9.094, rng, 5);
  }
  ivy.hang(p.group).name = 'Leaf by leaf';
  cat.finish();
  return booth ? () => {} : clementine(p.group);
}
