import type { Material } from 'three';
import type { Builder } from '../../../core/builder';
import { Rng } from '../../../core/math';
import { rod, surface, triangle, twig } from '../forms';
import { pigment } from '../pigment';
import { tau, tilt, up, type World } from '../world';
import { apron, bay, desk, front, point, rear, sill } from './grounds';
import {
  brass,
  cream,
  fir,
  forest,
  gold,
  ice,
  pearl,
  pitch,
  plum,
  postPin,
  rust,
  slate,
  tea,
  warm,
} from './paint';

const extent = bay + 0.56,
  rise = 0.49,
  peak = 6.17,
  gable = front - apron + 0.06,
  edge = gable + 0.68;
const angle = Math.atan(rise),
  depth = rear - front + 0.8;
const y = (x: number) => peak - Math.abs(x) * rise;

function joinery(b: Builder) {
  for (const dir of [-1, 1]) {
    const z = dir === 1 ? gable : -depth + 0.738;
    // Warm tongue and groove, with a separate outer frame on either face.
    for (let i = -33; i <= 33; i++) {
      const x = i * 0.177,
        h = y(x) - 3.14;
      if (h > 0)
        b.box(0.174, h, 0.091, [0x953238, rust, plum, 0x9c3936][(i + 34) % 4], [
          x,
          3.14 + h / 2,
          z,
        ]);
    }
    triangle(
      b,
      tea,
      [-6.13, 3.14, z - 0.055 * dir],
      [6.13, 3.14, z - 0.055 * dir],
      [0, peak, z - 0.055 * dir],
    );
    for (const side of [-1, 1]) {
      const x = side * 3.021;
      b.box(
        6.08 / Math.cos(angle),
        0.213,
        0.152,
        cream,
        [x, y(x) - 0.169, z + dir * 0.08],
        tilt(-side * angle),
      );
      for (const a of [1.23, 2.67, 4.096, 5.41]) {
        const h = Math.max(0.04, y(a) - 3.32);
        b.box(0.144, h, 0.111, fir, [a * side, 3.22 + h / 2, z + 0.086 * dir]);
        b.box(0.032, h, 0.048, brass, [a * side, 3.22 + h / 2, z + 0.155 * dir]);
      }
      rod(
        b,
        [1.301 * side, 3.291, z + 0.114 * dir],
        [2.66 * side, 4.536, z + 0.11 * dir],
        0.092,
        forest,
        7,
      );
      rod(
        b,
        [2.679 * side, 4.536, z + 0.11 * dir],
        [4.04 * side, 3.25, z + 0.113 * dir],
        0.093,
        forest,
        7,
      );
      rod(
        b,
        [4.26 * side, 3.246, z + 0.128 * dir],
        [4.89 * side, 3.769, z + 0.128 * dir],
        0.063,
        cream,
        7,
      );
    }
    b.box(0.229, 2.716, 0.24, forest, [0, 4.572, z + 0.123 * dir]);
    b.box(0.061, 2.586, 0.163, gold, [0, 4.68, z + 0.174 * dir]);
    b.box(12.32, 0.218, 0.283, forest, [0, 3.206, z]);
    b.box(12.37, 0.038, 0.306, brass, [0, 3.296, z]);
  }
  for (const s of [1, -1]) {
    const x = s * extent * 0.5;
    const rot = tilt(-s * angle);
    const w = extent / Math.cos(angle);
    b.box(w, 0.204, depth + edge, tea, [x, y(x), (edge - depth) * 0.5], rot);
    b.box(
      w,
      0.178,
      depth + edge + 0.084,
      slate,
      [x, y(x) + 0.144, (edge - depth) * 0.5],
      rot,
    );
    for (let j = 0; j <= 11; j++) {
      const z = edge - 0.061 - (j * (depth + edge - 0.142)) / 11;
      b.box(w, 0.16, 0.143, forest, [x, y(x) - 0.139, z], rot);
    }
    for (const z of [edge, -depth]) {
      b.box(w + 0.226, 0.382, 0.183, forest, [x, y(x) + 0.048, z], rot);
      b.box(w + 0.323, 0.073, 0.214, cream, [x, y(x) + 0.028, z], rot);
      b.box(w + 0.289, 0.052, 0.224, gold, [x, y(x) - 0.132, z], rot);
    }
    b.box(0.18, 0.275, depth + edge + 0.1, fir, [
      s * extent,
      y(extent) - 0.032,
      (edge - depth) / 2,
    ]);
    for (const z of [3.41, 0, -2.89, -5.96]) {
      rod(
        b,
        [s * (z > 0 ? 5.934 : 5.028), 2.62, z],
        [s * 6.12, y(6.12) - 0.03, z],
        0.113,
        forest,
      );
    }
    // Gutters run into two copper downpipes, clear of the entrance.
    rod(
      b,
      [s * 6.568, y(extent), edge],
      [s * 6.568, y(extent), -depth],
      0.088,
      brass,
      9,
    );
    for (const z of [3.22, -6.11]) {
      const x = s * (z > 0 ? 5.992 : 5.138);
      rod(b, [x, 2.36, z], [s * 6.57, y(extent), z], 0.061, brass);
      rod(b, [x, 2.36, z], [x, -0.34, z], 0.061, brass);
    }
  }
  // Pitched green porch ceiling and narrow rafters.
  b.box(bay * 2 + 0.18, 0.176, gable, 0xac7356, [0, 3.282, gable / 2]);
  for (let x = -5.8; x < 5.92; x += 0.72)
    b.box(0.08, 0.093, gable, tea, [x, 3.18, gable / 2]);
}

function drift(b: Builder) {
  const random = new Rng(912);
  const length = edge + depth + 0.29,
    half = extent + 0.21;
  surface(b, ice, 48, 28, (u, v) => {
    const x = (u * 2 - 1) * half;
    const z = edge + 0.145 - length * v;
    const snow =
      0.45 +
      0.061 * Math.cos(x * 2.06 + 0.78 * z) +
      0.073 * Math.sin(4 * u + z * 1.93);
    const border = 1 - Math.min(1, u * 48, (1 - u) * 48, v * 28, (1 - v) * 28);
    return [x, y(x) + snow + random.range(-0.031, 0.031) - border * 0.09, z];
  });
  // Round the roll at the eaves in one continuous sweep. Separate
  // scallops read like identical ceramic tiles seen from the yard.
  for (const s of [-1, 1]) {
    surface(b, ice, 52, 6, (u, v) => {
      const z = edge + 0.143 - length * u,
        t = (v - 0.34) * Math.PI;
      const x = s * (extent + 0.083 + 0.158 * Math.cos(t) + 0.03 * Math.sin(5 * z));
      return [
        x,
        y(extent) + 0.267 + 0.155 * Math.sin(t) + 0.046 * Math.cos(z * 1.41),
        z,
      ];
    });
    for (const end of [-depth, edge]) {
      surface(b, ice, 32, 6, (u, v) => {
        const x = s * extent * u;
        const t = (v - 0.29) * Math.PI;
        return [
          x,
          y(x) + 0.351 + 0.169 * Math.sin(t) + 0.039 * Math.sin(3.3 * x),
          end + Math.sign(end) * (0.123 * Math.cos(t) + 0.066),
        ];
      });
      for (let i = 0; i < 19; i++) {
        const x = s * random.range(0.16, extent - 0.07);
        const a = random.range(0.117, 0.478);
        b.cyl(
          random.range(0.024, 0.051),
          0.004,
          a,
          0xb3cce0,
          [x, y(x) + 0.281 - a * 0.5, end + Math.sign(end) * 0.147],
          undefined,
          6,
        );
      }
    }
  }
}

function chimney(b: Builder) {
  const x = -4.231,
    z = -4.98;
  b.box(0.859, 3.18, 0.813, pitch, [x, 4.61, z]);
  for (let i = 0; i < 17; i++) {
    const y = 3.76 + 0.138 * i;
    b.box(0.881, 0.13, 0.841, [plum, tea, 0x833a2b, rust][i % 4], [x, y, z]);
    b.box(
      0.434,
      0.124,
      0.856,
      [rust, plum, tea][i % 3],
      [x - 0.224 * Math.cos(Math.PI * i), y, z],
      undefined,
      0.836,
    );
  }
  for (const [h, y, r, c] of [
    [0.104, 5.89, 0.95, brass],
    [0.127, 6.01, 0.974, cream],
    [0.203, 6.163, 1.07, tea],
    [0.119, 6.296, 1.104, ice],
  ]) {
    b.box(r, h, r, c, [x, y, z]);
  }
  for (const side of [1, -1]) {
    const a = x + side * 0.225;
    b.cyl(0.128, 0.17, 0.509, plum, [a, 6.49, z]);
    b.cyl(0.148, 0.148, 0.125, rust, [a, 6.726, z]);
    b.cyl(0.144, 0.144, 0.011, pitch, [a, 6.793, z]);
  }
}

const centre = 4.443;
function clock(b: Builder, l: Builder) {
  const z = gable + 0.32;
  for (const [r, d, z0, c] of [
    [0.922, 0.134, 0.015, forest],
    [0.843, 0.164, 0.04, brass],
    [0.804, 0.176, 0.06, pitch],
  ]) {
    b.cyl(r, r, d, c, [0, centre, z + z0], up, 36);
  }
  l.cyl(0.764, 0.764, 0.024, warm, [0, centre, z + 0.146], up, 42, 0.89);
  b.torus(0.729, 0.013, brass, [0, centre, z + 0.166]);
  for (let j = 0; j < 60; j++) {
    const a = (tau * j) / 60;
    const mark = (r: number): [number, number, number] => [
      Math.sin(a) * r,
      centre + Math.cos(a) * r,
      z + 0.163,
    ];
    if (j % 5 === 0) {
      b.box(0.056, 0.143, 0.017, pitch, mark(0.613), tilt(-a));
      b.box(0.041, 0.041, 0.012, pitch, mark(0.463), tilt(Math.PI / 4 - a));
    } else b.box(0.015, 0.052, 0.016, tea, mark(0.671), tilt(-a));
  }
  b.cyl(0.081, 0.081, 0.038, pitch, [0, centre, z + 0.253], up);
  l.ball(0.042, pearl, [0, centre, z + 0.29], 1, 7);
}

export function gableRoof(w: World, wood: Material) {
  const middle = point(desk, front + 0.5 * (depth - edge));
  w.brush.officeCover.value.set(middle.x, middle.z, (depth + edge) / 2, extent);
  w.brush.roofHeight.value = sill + peak + 0.36;
  w.piece(
    'Post · gables',
    [postPin()],
    b => {
      joinery(b);
      chimney(b);
    },
    { far: 194, pigment: wood },
  );
  w.piece('Post · fall', [postPin()], drift, {
    far: 199,
    pigment: pigment(w, 'snow'),
  });
  w.piece('Post · station clock', [postPin()], clock, { far: 145, pigment: wood });
  for (const minute of [false, true]) {
    const radius = minute ? 0.623 : 0.417;
    const pin = postPin(0, centre, gable + (minute ? 0.553 : 0.517));
    w.piece(
      'Post · ' + (minute ? 'minutes' : 'hours'),
      [pin],
      b => {
        twig(
          b,
          pitch,
          [0, -0.136, 0],
          [0, radius, 0],
          minute ? 0.039 : 0.062,
          0.017,
          8,
        );
      },
      {
        far: 107,
        pigment: wood,
        cast: false,
        motion: (w, t) => {
          const minutes = 11 * 60 + 48 + w.t / 60;
          t.rotation.z = (-tau * minutes) / (minute ? 60 : 720);
        },
      },
    );
  }
}
