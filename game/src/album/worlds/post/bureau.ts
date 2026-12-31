import { Builder } from '../../../core/builder';
import { Rng, smooth } from '../../../core/math';
import { rod, stem } from '../forms';
import { across, tilt, up, type World } from '../world';
import { type Fixtures, pigeon, writing } from './items';
import {
  brass,
  cream,
  fir,
  forest,
  gold,
  pearl,
  pitch,
  plum,
  postPin,
  rust,
  tea,
} from './paint';

const oak = 0xa15d39,
  berry = 0x9d2526,
  shade = 0x492327;
const both = [-1, 1];

function handles(b: Builder, x: number, y: number, z: number) {
  b.box(0.209, 0.072, 0.02, brass, [x, y, z]);
  b.box(0.174, 0.045, 0.024, cream, [x, y, z]);
  b.box(0.127, 0.006, 0.028, pitch, [x, y + 0.006, z]);
  for (const side of both)
    b.cyl(
      0.012,
      0.018,
      0.061,
      gold,
      [x + side * 0.079, y - 0.056, z + 0.011],
      up,
      8,
    );
  b.cyl(0.022, 0.022, 0.179, brass, [x, y - 0.056, z + 0.04], across, 10);
}

function lid(b: Builder, x: number, y: number, z: number, w: number) {
  b.box(w, 0.185, 0.071, tea, [x, y, z]);
  b.box(w - 0.089, 0.15, 0.022, oak, [x, y, z + 0.036]);
  b.box(w - 0.121, 0.134, 0.023, 0x7a412a, [x, y, z + 0.04]);
  handles(b, x, y + 0.015, z + 0.057);
}

function letters(b: Builder, x: number, y: number, z: number, seed: number) {
  const r = new Rng(seed);
  for (let j = 0; j < 6; j++) {
    const ink = [0xe5cea2, 0xbd9775, 0xe6b89d, cream][r.int(0, 3)];
    b.box(
      0.277,
      0.007,
      0.194,
      ink,
      [x + r.range(-0.013, 0.013), y + j * 0.008, z],
      [0, r.range(-0.19, 0.19), 0],
    );
  }
  b.box(0.287, 0.052, 0.019, plum, [x, y + 0.022, z]);
  b.box(0.019, 0.056, 0.202, plum, [x, y + 0.022, z]);
  b.cyl(0.023, 0.02, 0.007, berry, [x + 0.006, y + 0.053, z], undefined, 11);
}

function sorter(b: Builder) {
  const w = pigeon.width;
  b.box(w, 0.986, 0.538, shade, [0, 0.5, 0]);
  b.box(w + 0.076, 0.089, 0.647, tea, [0, 0.963, 0]);
  b.box(w + 0.109, 0.021, 0.654, brass, [0, 1.004, 0]);
  b.box(w, 1.864, 0.097, pitch, [0, 1.882, -0.21]);
  for (const dir of both) {
    b.box(0.089, 1.921, 0.416, tea, [dir * (w - 0.094) * 0.5, 1.918, -0.063]);
    b.box(0.044, 1.912, 0.054, brass, [dir * (w - 0.094) * 0.5, 1.918, 0.152]);
    b.box(0.141, 2.923, 0.247, forest, [dir * w * 0.5, 1.457, 0.038]);
  }
  for (const [y, h, s, d, c] of [
    [0.113, 0.11, 0.069, 0.592, tea],
    [2.773, 0.146, 0.12, 0.512, plum],
    [2.849, 0.074, 0.185, 0.549, brass],
    [2.913, 0.099, 0.258, 0.596, forest],
  ]) {
    b.box(w + s, h, d, c, [0, y, 0]);
  }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++) {
      lid(b, (i - 2) * 0.612, 0.296 + 0.204 * j, 0.291, 0.59);
    }
  const r = new Rng(2820);
  for (let j = 0; j < 6; j++) {
    const y = 1.116 + j * 0.264;
    b.box(3.104, 0.041, 0.393, tea, [0, y, -0.034]);
    b.box(3.11, 0.024, 0.019, brass, [0, y, 0.165]);
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 0.383;
      b.box(0.034, 0.264, 0.373, oak, [x + 0.1915, y + 0.133, -0.043]);
      const h = r.range(0.034, 0.201);
      if (i % 2 === 1 && j % 2 === 0) continue;
      b.box(
        0.311,
        h,
        0.313,
        [0xd4af7f, 0x917058, cream, 0x91624d][r.int(0, 3)],
        [x, y + h / 2 + 0.021, -0.013],
      );
      b.box(0.027, h + 0.009, 0.328, r.next() < 0.5 ? plum : fir, [
        x + 0.054,
        y + h / 2 + 0.021,
        -0.013,
      ]);
      b.box(0.092, 0.026, 0.019, cream, [x - 0.041, y + h * 0.54 + 0.024, 0.15]);
    }
  }
  for (const x of [-1.22, 0.58, 0.95, 1.34])
    letters(b, x, 1.026, 0.196, 926 + ((x * 43) | 0));
}

function desk(b: Builder) {
  const w = writing.width;
  for (const dir of both) {
    const x = (w / 2 - 0.389) * dir;
    b.box(0.702, 0.788, 0.909, shade, [x, 0.449, 0]);
    for (const end of both)
      for (const k of both) {
        b.box(0.113, 0.872, 0.118, tea, [x + k * 0.302, 0.433, end * 0.421]);
        b.box(0.128, 0.096, 0.13, brass, [x + k * 0.302, 0.067, end * 0.421]);
      }
    for (let j = 0; j < 3; j++) lid(b, x, 0.243 + j * 0.221, 0.454, 0.528);
    b.box(0.102, 0.716, 0.917, tea, [x - dir * 0.325, 0.503, 0.011]);
    b.box(0.102, 0.716, 0.917, tea, [x + dir * 0.325, 0.503, 0.011]);
  }
  b.box(w - 0.138, 0.123, writing.length - 0.024, tea, [0, 0.767, 0]);
  b.box(w, 0.151, writing.length, oak, [0, 0.846, 0]);
  b.box(w + 0.024, 0.032, writing.length + 0.021, brass, [0, 0.88, 0]);
  b.box(w - 0.056, 0.041, writing.length - 0.016, tea, [0, 0.918, 0]);
  b.box(1.896, 0.011, 0.784, gold, [0, 0.941, 0]);
  b.box(1.884, 0.012, 0.771, forest, [0, 0.942, 0]);
  b.box(1.768, 0.012, 0.702, brass, [0, 0.943, 0]);
  b.box(1.76, 0.013, 0.694, fir, [0, 0.944, 0]);
  for (const x of [-1.206, 0.844]) letters(b, x, 0.946, 0.23, 82);
  for (let i = 0; i < 4; i++) {
    const x = -0.719 + i * 0.027;
    b.cyl(
      0.011,
      0.011,
      0.182,
      i % 2 ? brass : berry,
      [x, 1.047, 0.082],
      tilt(0.412 - i * 0.239),
      7,
    );
  }
  b.cyl(0.076, 0.061, 0.129, brass, [-0.679, 1.011, 0.081]);
  b.cyl(0.068, 0.069, 0.078, plum, [-0.679, 1.033, 0.081]);
  // Rolled writing ledge just beyond the pedestal handles.
  b.box(w - 0.052, 0.063, 0.099, tea, [0, 0.908, writing.length / 2 - 0.017]);
  b.box(w - 0.087, 0.014, 0.071, brass, [0, 0.939, writing.length / 2 - 0.003]);
  // Parcel scales sit on a brass foot and a dull green casting.
  b.box(0.558, 0.072, 0.371, forest, [0.96, 0.977, -0.206]);
  b.box(0.56, 0.02, 0.393, gold, [0.96, 1.006, -0.206]);
  b.cyl(0.142, 0.154, 0.216, fir, [0.96, 1.107, -0.206]);
  b.cyl(0.118, 0.118, 0.038, brass, [0.96, 1.099, -0.044], up, 16);
  b.cyl(0.098, 0.098, 0.044, cream, [0.96, 1.099, -0.04], up, 16);
  for (let j = -4; j <= 4; j++) {
    const a = j * 0.419;
    b.box(
      0.008,
      0.026,
      0.013,
      tea,
      [0.96 + Math.sin(a) * 0.076, 1.099 + Math.cos(a) * 0.076, -0.014],
      tilt(-a),
    );
  }
  b.box(0.044, 0.046, 0.315, tea, [0.96, 1.233, -0.206]);
  b.box(0.547, 0.029, 0.372, brass, [0.96, 1.269, -0.206]);
  b.box(0.537, 0.016, 0.364, shade, [0.96, 1.283, -0.206]);
}

function taskLamp(b: Builder, l: Builder) {
  b.cyl(0.094, 0.163, 0.049, forest, [0, 0.03, 0]);
  b.cyl(0.108, 0.112, 0.028, gold, [0, 0.062, 0]);
  b.cyl(0.028, 0.038, 0.395, brass, [0, 0.254, 0]);
  for (const y of [0.124, 0.277, 0.418])
    b.cyl(0.052, 0.049, 0.036, gold, [0, y, 0]);
  for (const s of both) {
    const x = 0.224 * s;
    rod(b, [0, 0.386, 0], [x, 0.431, 0], 0.013, brass, 8);
    rod(b, [x, 0.431, 0], [x, 0.538, 0], 0.014, brass, 8);
    b.cyl(0.043, 0.033, 0.061, gold, [x, 0.54, 0], across, 9);
  }
  b.cyl(0.097, 0.147, 0.412, 0x126457, [0, 0.55, 0], across, 16);
  b.box(0.433, 0.076, 0.289, fir, [0, 0.494, 0]);
  b.box(0.44, 0.017, 0.294, brass, [0, 0.459, 0]);
  l.box(0.412, 0.054, 0.271, pearl, [0, 0.432, 0], undefined, 1.15);
  l.cyl(0.086, 0.121, 0.427, 0x287762, [0, 0.573, 0], across, 16, 0.77);
  rod(b, [0.127, 0.416, 0.043], [0.127, 0.23, 0.043], 0.004, brass, 5);
  b.ball(0.012, gold, [0.127, 0.222, 0.043], 1, 7);
}

// Two sizes of leather make the heel, cuff and rounded toecap distinct
// even at shelf distance. The scale needle settles on the last leaf.
function boot(b: Builder) {
  b.ball(0.103, 0x34211e, [0, 0.021, 0.023], [0.62, 0.218, 1.11], 10);
  b.ball(0.1, 0xc28d4a, [0, 0.032, 0.023], [0.65, 0.212, 1.11], 11);
  b.ball(0.1, berry, [0, 0.062, 0.033], [0.653, 0.418, 1.06], 12);
  b.cyl(0.062, 0.056, 0.102, berry, [0, 0.118, -0.008], undefined, 12);
  b.cyl(0.065, 0.056, 0.046, plum, [0, 0.158, -0.008], undefined, 12);
  b.cyl(0.066, 0.066, 0.023, cream, [0, 0.174, -0.008], undefined, 12);
  b.cyl(0.053, 0.049, 0.004, pitch, [0, 0.185, -0.008], undefined, 12);
  b.ball(0.066, 0xa12020, [0, 0.064, 0.11], [0.859, 0.498, 0.612], 10);
  for (let i = 0; i < 3; i++) {
    const y = 0.091 + i * 0.023,
      z = 0.056 - i * 0.006;
    for (const s of both) {
      b.ball(0.007, brass, [0.032 * s, y, z], 1, 7);
      rod(
        b,
        [0.032 * s, y, z],
        [-0.032 * s, y + 0.014, z - 0.002],
        0.004,
        cream,
        6,
      );
    }
  }
  for (const s of both)
    stem(
      b,
      cream,
      t => [
        s * Math.sin(Math.PI * t) * 0.041,
        0.158 + Math.sin(t * Math.PI * 2) * 0.016,
        0.056 + t * 0.009,
      ],
      0.0038,
      9,
      5,
    );
  b.ball(0.011, cream, [0, 0.154, 0.057], 1, 7);
}

export function parcels(
  w: World,
  items: Fixtures,
  wood: import('three').Material,
) {
  w.piece('Post · sorting frame', [postPin(pigeon.x, 0, pigeon.z)], sorter, {
    far: 54,
    pigment: wood,
  });
  w.piece('Post · dispatch desk', [postPin(writing.x, 0, writing.z)], desk, {
    far: 61,
    pigment: wood,
  });
  const shade = [postPin(writing.x - 1.093, 0.95, writing.z - 0.212, -0.11)];
  w.piece('Post · green shades', shade, taskLamp, { far: 54, pigment: wood });
  w.piece(
    'Post · return parcel',
    both.map(s =>
      postPin(
        writing.x + 0.96 + s * 0.106,
        1.292,
        writing.z - 0.212,
        s * 0.23 - 0.45,
      ),
    ),
    boot,
    { far: 28, pigment: wood },
  );
  w.piece(
    'Post · scale needle',
    [postPin(writing.x + 0.96, 1.099, writing.z - 0.002)],
    b => {
      b.box(0.012, 0.091, 0.009, rust, [0, 0.033, 0]);
      b.cyl(0.016, 0.016, 0.018, tea, [0, 0, 0], up, 11);
    },
    {
      far: 23,
      motion: (_w, o) => {
        const end = items.day === 31;
        const turn =
          items.day === 30
            ? smooth(0.06, 0.79, items.flip)
            : end
              ? 1 - smooth(0.1, 0.59, items.flip)
              : 0;
        o.rotation.z = 0.88 - 0.41 * turn;
      },
    },
  );
}
