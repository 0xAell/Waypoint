import { Figure } from './figure';
import { face, lock, palettes } from './portrait';
import { Sculpt, sides, type Knot } from './sculpt';
import { band, belt, boots, button, coat, copper, glint, gold, ink, parchment, sleeve } from './tailor';

const { sin, cos, PI } = Math;
const sun = '#f3b654',
  honey = '#d6853a',
  blue = '#193a63',
  night = '#172743';
const stitch = '#efb164',
  moss = '#149074',
  pine = '#12534a',
  mint = '#a6df9e',
  print = '#344db0';
const hair = '#8a3023',
  red = '#bd4223',
  saffron = '#f48142';

const skin = palettes.nina;

// Pin curls behind the ear, short flyaways in front. Pencil always on
// her right, far enough back to be clear of the eyelids on a blink.
function copperCurls(b: Sculpt) {
  b.bead(hair, [0.006, 0.061, 0.083], [0.21, 0.193, 0.162], 19);
  const curl = (path: Knot[], n: number) =>
    lock(b, [hair, red, '#a0301b', '#ae3519'][n % 4], n % 2 ? saffron : '#da562b', path);
  for (let i = 0; i < 15; i++) {
    const a = (2 * PI * i) / 15;
    if (cos(a) > 0.42) continue;
    const p = (h: number, dist: number, o: number, r: number): Knot => [
      dist * sin(a + o),
      h,
      0.021 - dist * cos(a + o),
      r,
    ];
    const low = -0.14 + 0.064 * cos(a) + 0.016 * sin(i * 3);
    curl(
      [
        p(0.192, 0.099, -0.147, 0.026),
        p(0.1, 0.17, -0.12, 0.052),
        p(-0.017, 0.177, -0.067, 0.059),
        p(low + 0.051, 0.197, 0.003, 0.061),
        p(low, 0.202, 0.139, 0.044),
        p(low + 0.017, 0.188, 0.261, 0.02),
        p(low + 0.053, 0.176, 0.195, 0.001),
      ],
      i,
    );
  }
  // A bias-cut green ribbon, the spare wool from the school scarf.
  // A rolled band following a tilted section of the head, bound at the knot.
  const bandPoint = (a: number, k: number): Knot => {
    const c = cos(a),
      t = sin(a),
      h = 1 - c * c;
    return [0.221 * t, 0.07 + 0.179 * c + k * 0.026, 0.012 - 0.117 * c + 0.035 * k, 0.031 - 0.004 * h];
  };
  const cord = (k: number) => Array.from({ length: 26 }, (_, i) => bandPoint(-2.24 + (4.48 * i) / 25, k));
  b.stroke(pine, cord(0), 45, 10);
  b.stroke(moss, cord(-0.39), 45, 10);
  b.stroke(
    mint,
    cord(-0.42).map(([x, y, z]) => [x * 1.122, y + (y - 0.07) * 0.156, z * 1.135, 0.0024]),
    50,
    5,
  );
  // A small crown of waves swept out from the parting.
  for (let i = 0; i < 6; i++) {
    const k = i * 0.021;
    curl(
      [
        [-0.146, 0.147, 0.033 - k, 0.02],
        [-0.082, 0.213, 0.05 - k * 1.48, 0.059],
        [0.033, 0.219 - 0.535 * k, 0.058 - k * 1.9, 0.057],
        [0.113, 0.193 - 0.62 * k, 0.043 - k * 1.76, 0.045],
        [0.163, 0.142 - 0.47 * k, 0.008 - k * 1.091, 0.023],
        [0.173, 0.078, -0.018 - k * 0.79, 0.002],
      ],
      i,
    );
  }
  curl(
    [
      [-0.133, 0.183, -0.092, 0.014],
      [-0.1, 0.155, -0.165, 0.029],
      [-0.033, 0.142, -0.17, 0.028],
      [0.044, 0.127, -0.169, 0.022],
      [0.066, 0.147, -0.166, 0.018],
      [0.04, 0.151, -0.179, 0.002],
    ],
    2,
  );
  for (const d of sides) {
    curl(
      [
        [d * 0.122, 0.145, -0.102, 0.03],
        [d * 0.164, 0.082, -0.089, 0.035],
        [d * 0.163, 0.028, -0.068, 0.026],
        [d * 0.176, -0.014, -0.059, 0.018],
        [d * 0.155, -0.051, -0.056, 0.009],
        [d * 0.15, -0.051, -0.076, 0.001],
      ],
      d + 1,
    );
    curl(
      [
        [d * 0.142, 0.162, -0.121, 0.021],
        [d * 0.119, 0.127, -0.147, 0.023],
        [d * 0.137, 0.096, -0.116, 0.016],
        [d * 0.129, 0.076, -0.105, 0.002],
      ],
      d + 2,
    );
  }
  b.place([-0.147, 0.177, -0.116], [0.11, 0.25, -0.39], () => {
    for (const d of sides) {
      b.bead(pine, [d * 0.051, 0.029, 0.003], [0.043, 0.025, 0.017], 11, -d * 0.58);
      b.bead(moss, [d * 0.05, 0.034, -0.006], [0.035, 0.017, 0.023], 12, -d * 0.5);
      b.stroke(
        mint,
        [
          [0, 0, -0.02, 0.001],
          [d * 0.041, 0.037, -0.03, 0.003],
          [d * 0.077, 0.038, -0.019, 0.001],
        ],
        6,
        6,
      );
    }
    b.bead(moss, [0, 0, -0.012], [0.023, 0.025, 0.022], 11);
    b.metal(() => b.bead(glint, [0, 0, -0.034], 0.009, 8));
  });
  b.place([0.218, 0.086, -0.012], [0.707, 0, -0.166], () => {
    b.loft(
      '#ffb53b',
      [
        [-0.102, 0, 0],
        [-0.096, 0.009, 0.009],
        [0.147, 0.009, 0.009],
        [0.148, 0.004, 0.004],
      ],
      6,
    );
    b.loft(
      '#ffdb98',
      [
        [0.147, 0.009, 0.009],
        [0.176, 0.002, 0.002],
      ],
      7,
    );
    b.bead(ink, [0, 0.177, 0], [0.0026, 0.004, 0.0026], 6);
    band(b, gold, -0.083, 0.01, 0.01, 0.019, 0, 0.0006, 8);
    b.bead('#f06354', [0, -0.099, 0], [0.009, 0.014, 0.009], 9);
  });
}

// The bib, straps and pocket follow the same curved garment as the shirt.
// Render the actual little registration marks the apprentice left behind.
function apron(b: Sculpt) {
  const m = coat(b, sun, skin.base, 0.197, 0.154, 0.148, 0.108);
  const corners: [number, number, number][] = [
    [-0.085, -0.188, 0.188],
    [0, -0.184, 0.184],
    [0.071, -0.17, 0.17],
    [0.147, -0.15, 0.15],
    [0.24, -0.139, 0.139],
    [0.33, -0.134, 0.134],
    [0.421, -0.136, 0.136],
    [0.455, -0.142, 0.142],
  ];
  m.panel(blue, corners, 0.012);
  m.seam(
    stitch,
    [
      [-0.143, 0.446],
      [-0.072, 0.445],
      [0, 0.445],
      [0.072, 0.445],
      [0.143, 0.446],
    ],
    0.003,
    0.021,
  );
  for (const d of sides) {
    m.seam(
      '#5174a0',
      corners.map(([y, , x]) => [(x - 0.009) * d, y]),
      0.005,
      0.019,
    );
    const rows = [0.43, 0.485, 0.526, 0.55, 0.565].map(
      (y) => [y, 0.11 * d - 0.022, 0.11 * d + 0.022] as [number, number, number],
    );
    m.panel(blue, rows, 0.016);
    b.stroke(
      blue,
      [
        [d * 0.112, 0.552, m.front(0.11, 0.552, 0.011), 0.024],
        [d * 0.121, 0.576, -0.024, 0.021],
        [d * 0.132, 0.565, 0.071, 0.022],
        [d * 0.081, 0.423, 0.135, 0.021],
        [-d * 0.045, 0.276, 0.157, 0.021],
        [-d * 0.148, 0.146, 0.082, 0.023],
      ],
      13,
      8,
      0.48,
    );
    b.metal(() => b.rim(gold, [d * 0.108, 0.427, m.front(d * 0.108, 0.427, 0.027)], 0.017, 0.022, 0.004, 16));
    for (const y of [0.396, 0.093]) button(b, d * 0.113, y, m.front(0.113, y, 0.027), 0.009);
  }
  belt(b, 0.17, 0.151, 0.121, '#723628');
  b.stroke(
    '#96472b',
    [
      [-0.114, 0.125, -0.121, 0.016],
      [0, 0.122, -0.161, 0.017],
      [0.115, 0.12, -0.123, 0.015],
    ],
    13,
    6,
  );
  button(b, 0.002, 0.12, -0.177, 0.021, gold);
  // A pencil and two printer's sorts poking out of the bib.
  m.panel(
    '#254e76',
    [
      [0.183, -0.091, 0.059],
      [0.203, -0.109, 0.081],
      [0.263, -0.112, 0.082],
      [0.289, -0.115, 0.084],
    ],
    0.024,
  );
  m.seam(
    '#ffce78',
    [
      [-0.108, 0.276],
      [-0.071, 0.277],
      [-0.006, 0.276],
      [0.076, 0.274],
    ],
    0.0025,
    0.033,
  );
  for (let i = 0; i < 3; i++)
    b.place([-0.076 + 0.03 * i, 0.299, m.front(-0.076 + 0.03 * i, 0.299, 0.02)], [0.11, 0, 0.185 - 0.193 * i], () => {
      b.box([copper, '#cc3938', '#5ba58f'][i], [0, 0.009, 0], [0.019, 0.044 + i * 0.008, 0.012], 0.002);
      b.box(glint, [0, 0.028 + 0.004 * i, -0.001], [0.019, 0.004, 0.012], 0.001);
    });
  for (let n = 0; n < 15; n++) {
    const x = 0.088 + 0.033 * sin(1.65 * n),
      y = 0.183 + 0.046 * cos(0.861 * n);
    b.bead(
      [print, '#61ade1', '#fa8550'][n % 3],
      [x, y, m.front(x, y, y > 0.185 && x < 0.081 ? 0.029 : 0.015)],
      [0.0021 + 0.0025 * (n % 3), 0.0038 * (1 + (n % 3)), 0.0023],
      7,
      0.39,
    );
  }
  band(b, pine, 0.56, 0.115, 0.109, 0.059);
  band(b, moss, 0.569, 0.115, 0.112, 0.039);
  for (let i = 0; i < 2; i++) {
    const cx = i === 0 ? -0.022 : 0.071;
    b.place([0.03, 0.552, -0.122], [0.31, -0.12, 0.25], () => {
      b.bead(moss, [cx, -0.006, 0], [0.056, 0.031, 0.022], 13, cx > 0 ? 0.12 : -0.32);
      b.stroke(
        mint,
        [
          [0.02, -0.01, -0.02, 0.003],
          [cx, -0.014, -0.021, 0.003],
          [cx * 1.24, 0.006, -0.023, 0.001],
        ],
        5,
        5,
      );
    });
  }
  b.bead(pine, [0.052, 0.545, -0.136], [0.019, 0.027, 0.022], 13);
}

export function printer() {
  return new Figure({
    role: 'nina',
    habit: 'hands',
    seed: 13,
    scale: 1.035,
    shoulder: 0.19,
    head: [0, 0.804, -0.018],
    dress(b, f) {
      b.on(f.torso, () => apron(b));
      b.on(f.head, () => {
        face(b, f.head, f.portrait, 'nina', skin);
        copperCurls(b);
      });
      for (const arm of f.sleeves) {
        sleeve(b, arm, { cloth: sun, glove: skin.base, bare: true, tapered: true, stain: print });
        b.on(arm.upper, () => {
          band(b, honey, -0.253, 0.081, 0.079, 0.057);
          band(b, parchment, -0.25, 0.081, 0.08, 0.042);
          band(b, '#df5a37', -0.256, 0.083, 0.081, 0.009);
        });
        b.on(arm.elbow, () => {
          const d = arm.side;
          for (let i = 0; i < 8; i++) {
            const a = i * 1.6;
            b.bead(
              i % 2 ? print : '#3a6aad',
              [d * (0.035 + 0.006 * sin(a)), -0.097 + 0.029 * cos(a * 1.4), -0.027 + 0.008 * sin(a)],
              [0.005, 0.003 * ((i % 3) + 1), 0.004],
              6,
              0.32,
            );
          }
          if (d === 1) {
            band(b, pine, -0.2, 0.047, 0.046, 0.022);
            b.metal(() => b.bead(gold, [0.028, -0.2, -0.039], [0.02, 0.019, 0.013], 11));
            b.bead(parchment, [0.029, -0.2, -0.048], [0.013, 0.013, 0.007], 9);
            b.stroke(
              ink,
              [
                [0.029, -0.19, -0.053, 0.002],
                [0.029, -0.2, -0.056, 0.002],
                [0.023, -0.204, -0.055, 0.002],
              ],
              5,
              4,
            );
          }
        });
      }
      boots(b, f, night, '#7a3026', 0.971);
      for (const leg of f.legs)
        b.on(leg.shin, () => {
          band(b, moss, -0.235, 0.075, 0.076, 0.057);
          band(b, mint, -0.237, 0.077, 0.078, 0.009);
        });
    },
  });
}
