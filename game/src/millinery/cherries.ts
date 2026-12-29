import { type Sculpt, type Knot, type Point, type Ring, sides, tau } from '../passengers/sculpt';
import { band, biscuit, gold, glint, parchment } from '../passengers/tailor';

const { cos, sin } = Math;
const dark = '#74343a',
  wine = '#a92d3d',
  silk = '#e54b40',
  russet = '#ae6135',
  pine = '#145453',
  fern = '#339064';

function hem(b: Sculpt, radius: Point, r: number, colour: string, wave = 0) {
  const [w, y, d] = radius;
  b.grid(
    colour,
    42,
    5,
    (u, v) => {
      const a = u * tau,
        q = v * tau,
        r0 = r * Math.cos(q);
      return [(w + r0) * sin(a), y + r * sin(q) + wave * cos(2 * a + 0.248), -(d + r0) * cos(a), 0.89 + 0.136 * sin(q)];
    },
    true,
  );
}
function leaf(b: Sculpt, at: Point, angles: Point, s: number, shade: string) {
  b.place(at, angles, () => {
    const w = 0.018 * s,
      len = 0.071 * s;
    b.grid(shade, 4, 7, (u, v) => {
      const x = (u - 0.5) * 2,
        veer = Math.sin(v * Math.PI),
        t = x * x;
      return [
        x * w * veer,
        v * len,
        0.009 * t - 0.014 * veer + 0.023 * v,
        0.921 + 0.15 * v + Math.sign(x) * 0.111,
        u === 0.5 ? '#8dbc57' : shade,
      ];
    });
    b.grid(pine, 2, 5, (u, v) => {
      const x = (0.5 - u) * 2,
        veer = Math.sin(v * Math.PI),
        t = x * x;
      return [x * w * veer, v * len, 0.002 + 0.009 * t - 0.014 * veer + 0.023 * v, 0.637 + 0.21 * v];
    });
  });
}
function cherry(b: Sculpt, at: Point, r: number, pic: number) {
  const [x, y, z] = at;
  b.surface(0.225, 0.234, () => {
    b.loft(
      pic % 2 ? '#a81933' : '#be1936',
      [
        [-1, 0, 0],
        [-0.93, 0.377, 0.381],
        [-0.66, 0.773, 0.759],
        [-0.276, 0.955, 0.981],
        [0.199, 1, 1],
        [0.526, 0.944, 0.951],
        [0.82, 0.683, 0.69],
        [0.901, 0.384, 0.38],
        [0.789, 0.22, 0.214],
        [0.718, 0, 0],
      ],
      13,
      (p, a, i) => {
        p[0] = x + p[0] * r;
        p[1] = y + r * (p[1] - 0.1 * sin(a));
        p[2] = z + p[2] * r;
        p[3] = 0.547 + 0.376 * Math.sin((i - 2) * 0.49) + 0.153 * cos(a - 1);
        if (i === 4) p[4] = pic % 2 ? '#c82344' : '#dc2842';
      },
    );
  });
  b.bead('#ff9981', [x + r * 0.426, y + r * 0.51, z - r * 0.694], [r * 0.196, r * 0.101, r * 0.157], 7, -0.36);
  // A single pale stitch on the skin distinguishes the real silk fruit.
  b.stroke(
    '#f58b6e',
    [
      [x + r * 0.84, y - r * 0.416, z - r * 0.41, 0.0013],
      [x + r * 0.918, y - r * 0.237, z - r * 0.402, 0.0011],
    ],
    2,
    4,
  );
}
function bunch(b: Sculpt, x: number, z: number, a: number, n: number) {
  b.place([x, 0.158, z], [0, a, 0], () => {
    for (const i of sides) {
      b.stroke(
        pine,
        [
          [i * 0.024, 0.006, -0.006, 0.0027],
          [i * 0.015, 0.034, 0.007, 0.002],
          [0.004, 0.041, 0.006, 0.0024],
        ],
        6,
        5,
      );
      cherry(b, [i * 0.021, i * 0.005, -0.013], 0.021, n + (i === 1 ? 1 : 0));
      leaf(
        b,
        [0, 0.034, 0.006],
        [-0.183, -i * 0.218, -i * (1.39 + n * 0.039)],
        0.76 + 0.215 * i,
        i === 1 ? pine : fern,
      );
    }
    b.bead(gold, [0, 0.034, 0.009], 0.008, 8);
  });
}

// A few remnants from the workroom line the crown. A dark velvet
// bolster under each bird keeps the soles in contact with the lining.
function lining(b: Sculpt) {
  b.bead('#61303c', [0, 0.107, 0], [0.146, 0.016, 0.084], 18);
  for (let i = 0; i < 11; i++) {
    const twist = 2.649 * i;
    const base = i < 5;
    const curve: Knot[] = Array.from({ length: 11 }, (_, j) => {
      const a = twist + (0.387 + i * 0.052) * j;
      return [
        (0.114 + 0.018 * sin(a * 3 + i)) * sin(a) + 0.004 * cos(twist),
        0.122 + 0.007 * sin(a * 3 + i) + 0.0011 * i,
        -(0.057 + 0.019 * cos(a * 2 + i)) * cos(a),
        0.0023 + 0.0014 * sin(0.314 * j),
      ];
    });
    b.stroke(base ? '#854044' : i % 3 === 0 ? '#308577' : i % 3 === 1 ? '#de943e' : '#c05742', curve, 27, 4);
  }
}

// The crown is upside down on her knees. A turn in the brim creates
// the hollows for the three fledglings. All six cherries are sewn on.
export function weddingHat(b: Sculpt) {
  const rings: Ring[] = [
    [0.002, 0, 0],
    [0.001, 0.101, 0.073, 0, 0, 0.58],
    [0.008, 0.126, 0.084],
    [0.033, 0.142, 0.091],
    [0.068, 0.147, 0.096],
    [0.102, 0.161, 0.106],
    [0.124, 0.165, 0.111],
    [0.133, 0.17, 0.114],
    [0.133, 0.202, 0.117],
    [0.14, 0.227, 0.128],
    [0.155, 0.239, 0.131],
    [0.16, 0.238, 0.132],
    [0.175, 0.237, 0.131],
    [0.175, 0.231, 0.126],
    [0.156, 0.204, 0.115],
    [0.151, 0.174, 0.097],
    [0.138, 0.152, 0.096],
    [0.109, 0.147, 0.09],
    [0.094, 0.097, 0.058],
    [0.09, 0, 0],
  ];
  b.loft('#e4af62', rings, 48, (p, a, j) => {
    if (j >= 8 && j <= 15) p[1] += 0.0091 * cos(2 * a + 0.248) * Math.min(1, 0.38 * (j - 7), 0.396 * (16 - j));
    if (j > 13) p[4] = j > 15 ? '#66404a' : biscuit;
    if (j === 13) p[4] = parchment;
    p[3] = 0.913 + 0.091 * sin(a * 4) + 0.017 * cos(a * 16) - (j === 5 ? 0.22 : 0);
  });
  for (const i of [0, 1, 2])
    hem(b, [0.144 + 0.004 * i, 0.042 + 0.012 * i, 0.093 + 0.003 * i], 0.0026, i === 1 ? russet : glint);
  hem(b, [0.238, 0.164, 0.132], 0.0077, wine, 0.0091);
  hem(b, [0.237, 0.173, 0.132], 0.0037, parchment, 0.0091);
  band(b, wine, 0.101, 0.17, 0.113, 0.057);
  hem(b, [0.169, 0.123, 0.112], 0.003, silk);
  hem(b, [0.169, 0.081, 0.112], 0.003, silk);
  for (let i = 0; i < 33; i++) {
    const a = (i * tau) / 33;
    b.bead('#fc9869', [0.17 * sin(a), 0.103, -0.113 * cos(a)], 0.00278, 5);
  }
  // Front knot and double-faced ribbon tails.
  b.place([0.013, 0.104, -0.109], [0, -0.221, 0.052], () => {
    for (const d of sides) {
      b.stroke(
        dark,
        [
          [d * 0.003, 0.01, 0, 0.009],
          [d * 0.019, -0.028, 0.002, 0.016],
          [d * 0.048, -0.058, -0.004, 0.018],
        ],
        7,
        6,
      );
      b.bead(wine, [0.034 * d, 0.008, -0.003], [0.036, 0.029, 0.014], 10, 0.23 * d);
      b.bead(silk, [0.032 * d, 0.012, -0.007], [0.03, 0.019, 0.012], 9, 0.28 * d);
      b.stroke(
        dark,
        [
          [0.008 * d, 0.002, -0.022, 0.0024],
          [0.034 * d, 0.007, -0.02, 0.002],
          [0.043 * d, 0.014, -0.014, 0.001],
        ],
        6,
        5,
      );
    }
    b.bead(silk, [0, 0.001, -0.011], [0.014, 0.022, 0.018], 8, 0.095);
    b.metal(() => b.bead(gold, [0.003, 0.004, -0.028], 0.0068, 7));
  });
  lining(b);
  bunch(b, -0.173, -0.092, 0.498, 0);
  bunch(b, 0.04, -0.113, -0.117, 1);
  bunch(b, 0.213, 0.018, -1.679, 2);
}
