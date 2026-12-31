import type { Material } from 'three';
import type { Builder } from '../../../core/builder';
import { smooth } from '../../../core/math';
import { halos } from '../air';
import { loft, rod, stem } from '../forms';
import { flame } from '../hearth';
import { across, tilt, up, type World } from '../world';
import { type Fixtures, seats, stove } from './items';
import {
  brass,
  cream,
  fir,
  forest,
  gold,
  pearl,
  pitch,
  postPin,
  slate,
  tea,
  warm,
} from './paint';

const iron = 0x262839,
  blue = 0x1b494a,
  cherry = 0x83422c;
const sides = [-1, 1];

function casting(b: Builder, l: Builder) {
  // The ashpan clears the tiled hearth even when fully extended.
  b.box(1.17, 0.053, 1.209, iron, [0, 0.026, 0.055]);
  for (let j = -2; j <= 2; j++)
    for (let i = -2; i <= 2; i++) {
      b.box(0.226, 0.023, 0.229, (j + i) % 2 ? 0xa3563c : 0x623032, [
        i * 0.23,
        0.058,
        j * 0.234 + 0.055,
      ]);
    }
  for (const s of sides) {
    b.box(1.18, 0.019, 0.038, brass, [0, 0.069, 0.055 + s * 0.59]);
    for (const n of sides) {
      rod(
        b,
        [s * 0.255, 0.076, n * 0.263],
        [s * 0.209, 0.259, n * 0.214],
        0.053,
        pitch,
      );
      b.cyl(0.082, 0.101, 0.057, iron, [s * 0.255, 0.093, n * 0.263]);
    }
  }
  for (const [h, w, t, c] of [
    [0.233, 0.729, 0.119, iron],
    [0.291, 0.749, 0.032, brass],
    [0.377, 0.646, 0.149, forest],
    [0.48, 0.692, 0.064, iron],
    [0.506, 0.722, 0.029, brass],
    [1.003, 0.714, 0.079, iron],
    [1.076, 0.783, 0.063, brass],
    [1.133, 0.808, 0.063, iron],
    [1.186, 0.72, 0.048, slate],
  ]) {
    b.box(w, t, w, c, [0, h, 0]);
  }
  b.box(0.621, 0.531, 0.092, pitch, [0, 0.753, -0.274]);
  for (const s of sides) {
    b.box(0.093, 0.484, 0.638, blue, [s * 0.274, 0.742, 0]);
    b.box(0.043, 0.444, 0.022, gold, [s * 0.298, 0.737, 0.323]);
    for (let j = 0; j < 6; j++) {
      b.cyl(
        0.027,
        0.041,
        0.413,
        iron,
        [s * 0.333, 0.763, j * 0.097 - 0.244],
        undefined,
        7,
      );
    }
    for (const y of [0.543, 0.924])
      b.box(0.058, 0.097, 0.071, brass, [s * 0.274, y, 0.352]);
  }
  for (let j = -3; j <= 3; j++) {
    b.cyl(0.009, 0.013, 0.432, iron, [j * 0.072, 0.73, 0.31], undefined, 8);
    b.box(
      0.041,
      0.041,
      0.025,
      brass,
      [j * 0.072, 0.824, 0.315],
      tilt(Math.PI / 4),
    );
  }
  b.box(0.521, 0.036, 0.049, iron, [0, 0.578, 0.311]);
  for (let j = 0; j < 3; j++)
    rod(
      b,
      [-0.231, 0.557 + 0.039 * j, 0.183 - 0.066 * j],
      [0.223, 0.591, 0.13 - 0.106 * j],
      0.042,
      0x492223,
      7,
    );
  for (let j = 0; j < 4; j++)
    l.ball(
      1,
      0xff5118,
      [j * 0.102 - 0.172, 0.592, 0.193],
      [0.057, 0.017, 0.027],
      6,
      1.76,
    );
  b.cyl(0.13, 0.133, 2.143, iron, [0, 2.244, -0.112], undefined, 15);
  for (const y of [1.28, 1.53, 2.31, 3.09])
    b.cyl(0.153, 0.156, 0.061, brass, [0, y, -0.112], undefined, 15);
  b.cyl(0.219, 0.183, 0.124, iron, [0, 3.188, -0.112]);
  const x = 0.108,
    z = 0.174;
  b.cyl(0.11, 0.096, 0.156, 0xa83421, [x, 1.298, z]);
  b.cyl(0.079, 0.124, 0.035, cream, [x, 1.388, z]);
  b.ball(0.034, iron, [x, 1.425, z], 1, 9);
  stem(
    b,
    iron,
    t => [
      x,
      1.302 + 0.247 * Math.sin(t * Math.PI),
      z + 0.106 * Math.cos(t * Math.PI),
    ],
    0.013,
    15,
    6,
  );
  rod(b, [x - 0.053, 1.266, z], [x - 0.219, 1.406, z], 0.03, cream, 9);
}

function settle(b: Builder) {
  // Carved castings with a slatted seat and tulip armrests.
  for (const s of sides) {
    const x = 1.211 * s;
    for (const z of [-0.283, 0.283]) {
      rod(b, [x, 0.02, z], [x, 0.426, z * 0.79], 0.047, forest, 8);
      b.box(0.174, 0.054, 0.147, brass, [x, 0.027, z]);
      b.cyl(0.063, 0.055, 0.051, brass, [x, 0.309, z * 0.83], undefined, 8);
    }
    b.box(0.109, 0.108, 0.654, forest, [x, 0.393, 0]);
    rod(b, [x, 0.37, -0.238], [x, 1.159, -0.343], 0.052, forest);
    stem(
      b,
      forest,
      t => [x, 0.346 + 0.361 * Math.sin(Math.PI * t), 0.288 - 0.518 * t * t],
      0.046,
      14,
      8,
    );
    b.box(0.138, 0.074, 0.622, cherry, [x, 0.742, 0.018], [0.079, 0, 0]);
    b.cyl(0.076, 0.074, 0.089, brass, [x, 0.72, 0.282], across, 10);
    b.ball(0.083, brass, [x, 1.161, -0.343], 1, 8);
  }
  b.box(2.522, 0.062, 0.366, forest, [0, 0.394, 0.0]);
  for (let i = -2; i <= 2; i++) {
    b.box(2.58, 0.053, 0.111, i % 2 ? tea : cherry, [
      0,
      0.454,
      i * 0.117 + 0.025,
    ]);
    b.box(
      2.56,
      0.112,
      0.067,
      [tea, 0x974b35, cherry, 0x8c4e34, tea][i + 2],
      [0, 0.808 + 0.122 * i, -0.268 - 0.0128 * i],
      [-0.108, 0, 0],
    );
    for (const s of sides)
      b.cyl(
        0.012,
        0.013,
        0.022,
        brass,
        [s * 1.187, 0.808 + 0.122 * i, -0.232 - 0.0128 * i],
        up,
        7,
      );
  }
  b.box(2.622, 0.096, 0.102, forest, [0, 1.148, -0.306]);
  b.box(2.644, 0.024, 0.119, brass, [0, 1.19, -0.306]);
  b.box(0.438, 0.152, 0.082, brass, [0, 0.893, -0.238], [-0.104, 0, 0]);
  b.box(0.377, 0.113, 0.092, forest, [0, 0.893, -0.234], [-0.104, 0, 0]);
  for (const x of [-0.095, 0, 0.095])
    b.box(0.043, 0.043, 0.037, gold, [x, 0.893, -0.194], tilt(Math.PI * 0.25));
}

function pendant(b: Builder, l: Builder) {
  b.cyl(0.102, 0.12, 0.079, forest, [0, 0.58, 0]);
  b.cyl(0.018, 0.018, 0.409, brass, [0, 0.348, 0]);
  for (const a of [0, 0.5, 1, 1.5]) {
    const c = Math.cos(a * Math.PI),
      s = Math.sin(a * Math.PI);
    rod(b, [0, 0.366, 0], [0.231 * c, 0.021, 0.231 * s], 0.011, brass, 6);
  }
  loft(
    b,
    fir,
    [
      [0.002, 0.288],
      [0.041, 0.297],
      [0.132, 0.138],
      [0.182, 0.087],
      [0.198, 0.031],
    ],
    16,
  );
  b.cyl(0.296, 0.302, 0.031, brass, [0, 0.008, 0], undefined, 16);
  l.cyl(0.275, 0.275, 0.026, pearl, [0, -0.013, 0], undefined, 16, 1.15);
  l.ball(0.159, warm, [0, -0.043, 0], [1.37, 1, 1.37], 12, 1.37);
  b.cyl(0.047, 0.022, 0.082, brass, [0, -0.209, 0]);
}

export function warmth(w: World, items: Fixtures, wood: Material) {
  const poi = seats.map(p => postPin(p.x, 0, p.z, p.angle));
  w.piece('Post · benches', poi, settle, { far: 72, pigment: wood });
  const mount = [postPin(stove.x, 0, stove.z, 0.711)];
  w.piece('Post · firebox', mount, casting, { far: 51, pigment: wood });
  w.piece(
    'Post · damper',
    mount,
    b => {
      b.box(0.5, 0.112, 0.276, pitch, [0, 0.371, 0.204]);
      b.box(0.517, 0.119, 0.032, brass, [0, 0.371, 0.352]);
      for (let i = -4; i <= 4; i++)
        b.box(0.017, 0.062, 0.036, iron, [0.05 * i, 0.381, 0.357]);
      b.cyl(0.033, 0.045, 0.087, brass, [0, 0.356, 0.411], up, 10);
      b.cyl(0.04, 0.04, 0.142, tea, [0, 0.356, 0.45], across, 10);
    },
    {
      far: 47,
      pigment: wood,
      motion: (_w, t) => {
        t.position.z = 0.122 * smooth(0, 1, items.drawer);
      },
    },
  );
  const sparks = [-0.12, 0, 0.117].map(
    (x, i) => w.offset(mount, x, 0.593, 0.096, i === 1 ? 0.108 : 0.083)[0],
  );
  flame(w, sparks, () => 0.54 + 0.52 * items.ember, false, 44);
  w.glow(
    w.offset(mount, 0, 0.713, 0.48),
    0xff7c3b,
    4.14,
    w => items.ember * (1.06 + 0.094 * Math.sin(w.t * 6.42)),
  );
  const pins = [
    postPin(-2.44, 2.594, -2.7),
    postPin(2.44, 2.594, -2.7),
    postPin(-2.8, 2.594, 2.84),
    postPin(1.82, 2.594, 2.84),
  ];
  w.piece('Post · milk glass', pins, pendant, { far: 111, pigment: wood });
  halos(
    w,
    w.offset(pins, 0, -0.107, 0),
    0xffaf6c,
    1.89,
    1.991,
    0.25,
    undefined,
    99,
  );
}
