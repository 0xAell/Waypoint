import * as T from 'three';
import { beam, curve, half, PI, type XYZ } from './art';
import { plate } from '../core/joinery';
import { plume } from './pinions';
import { tailor } from './tailoring';
import {
  Bench,
  edge,
  gilt,
  patina,
  petrol,
  river,
  burgundy,
  vermilion,
  soot,
  biscuit,
  tau,
  oval,
  rule,
  type,
  type Pen,
} from './goldsmith';

const { sin, cos, sqrt } = Math;
const umber = '#8a3821',
  alder = '#bc6830',
  honey = '#ecad63',
  lace = '#ffe5a1',
  berry = '#b5283d',
  blue = '#123c65';

export function spoon(p: Bench) {
  const b = p.base;
  // Cross-sections grow from the end of the handle into the neck.
  b.lathe(
    [
      [0, -12],
      [0.61, -11.955],
      [0.964, -11.637],
      [1.127, -11.12],
      [0.961, -10.621],
      [0.727, -10.528],
      [0.658, -9.694],
      [0.67, -8.386],
      [0.532, -5.683],
      [0.467, -2.216],
      [0.531, 0.488],
      [0.663, 2.369],
      [0.818, 3.116],
      [1.047, 3.683],
      [0.736, 4.081],
      [0, 4.162],
    ],
    alder,
    undefined,
    undefined,
    32,
  );
  for (const [y, r, size, c] of [
    [-10.392, 0.752, 0.117, umber],
    [-10.142, 0.734, 0.081, biscuit],
    [-9.182, 0.705, 0.819, river],
    [-8.699, 0.741, 0.144, berry],
    [-8.537, 0.68, 0.111, honey],
    [-7.975, 0.599, 0.117, umber],
    [0.598, 0.559, 0.115, honey],
    [0.811, 0.591, 0.085, umber],
    [1.113, 0.628, 0.292, berry],
    [1.533, 0.677, 0.119, honey],
    [1.818, 0.688, 0.332, river],
    [2.076, 0.696, 0.094, biscuit],
  ] as const) {
    b.cyl(r, r + 0.018, size, c, [0, y, 0], undefined, 31);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9;
    b.ball(0.108, lace, [sin(a) * 0.689, -9.21, cos(a) * 0.689], 1, 10);
    curve(
      b,
      [
        [sin(a) * 0.612, -7.698, cos(a) * 0.612],
        [sin(a + 0.326) * 0.528, -5.548, cos(a + 0.326) * 0.528],
        [sin(a + 0.11) * 0.475, -2.515, cos(a + 0.11) * 0.475],
        [sin(a) * 0.512, 0.07, cos(a) * 0.512],
      ],
      0.022,
      i % 3 === 1 ? umber : honey,
    );
  }
  // A hollow turned bowl. The painted map follows the back of the bowl.
  const g = new T.LatheGeometry(
    [
      [0, -1.324],
      [0.665, -1.278],
      [1.623, -1.03],
      [2.528, -0.477],
      [2.987, 0.053],
      [3.183, 0.562],
      [3.144, 0.67],
      [3.047, 0.748],
      [2.949, 0.711],
      [2.79, 0.437],
      [2.611, 0.091],
      [2.168, -0.321],
      [1.487, -0.744],
      [0.784, -0.967],
      [0, -1.027],
    ].map((v) => new T.Vector2(...v)),
    64,
  );
  g.rotateX(half);
  g.scale(1, 1.343, 1);
  b.add(g, alder, [0, 7.211, 0]);
  for (const [r, h, t, c] of [
    [3.092, 0.697, 0.092, honey],
    [2.78, 0.394, 0.047, umber],
    [2.637, 0.199, 0.051, lace],
    [2.471, 0.004, 0.034, umber],
    [1.647, -0.622, 0.031, honey],
  ] as const) {
    b.add(new T.TorusGeometry(r, t, 8, 71), c, [0, 7.211, h], undefined, [1, 1.345, 1]);
  }
  for (let i = 0; i < 26; i++) {
    const a = (i * tau) / 26;
    b.add(
      new T.SphereGeometry(0.193, 13, 8),
      i % 2 ? berry : biscuit,
      [sin(a) * 2.911, 7.211 + 3.899 * cos(a), 0.671],
      [0, 0, -a],
      [0.51, 0.92, 0.312],
    );
  }
  const back = p.ink(
    5.07,
    6.744,
    [0, 7.211, 0],
    (c) => {
      c.fillStyle = river;
      c.beginPath();
      c.moveTo(0, 1000);
      c.bezierCurveTo(250, 565, 511, 911, 1000, 431);
      c.lineTo(1000, 1000);
      c.fill();
      c.beginPath();
      c.moveTo(236, 815);
      c.bezierCurveTo(394, 292, 704, 974, 636, 337);
      c.lineWidth = 34;
      c.strokeStyle = lace;
      c.setLineDash([74, 61]);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = biscuit;
      c.fillRect(441, 283, 394, 214);
      c.fillStyle = umber;
      c.fillRect(608, 351, 75, 146);
      c.fillRect(497, 361, 67, 76);
      c.fillRect(706, 361, 67, 76);
      c.fillStyle = berry;
      c.beginPath();
      c.moveTo(371, 302);
      c.lineTo(649, 98);
      c.lineTo(903, 302);
      c.fill();
      c.beginPath();
      c.moveTo(759, 101);
      c.lineTo(759, 218);
      c.strokeStyle = soot;
      c.lineWidth = 52;
      c.stroke();
      for (let i = 0; i < 3; i++) oval(c, 294 + i * 34, 531 - i * 85, 61, 31, petrol, -0.44);
      type(c, '13', 581, 829, 144, 244, biscuit);
    },
    [0, PI, 0],
  );

  const geo = new T.RingGeometry(0.0001, 1, 72, 16);
  const band = [
    [0, 1.324],
    [0.665, 1.278],
    [1.623, 1.03],
    [2.528, 0.477],
  ];
  const v = geo.getAttribute('position'),
    uv = geo.getAttribute('uv');
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      r = sqrt(x * x + y * y);
    const rad = r * 2.519,
      k = rad < 0.665 ? 0 : rad < 1.623 ? 1 : 2;
    const [r1, h1] = band[k],
      [r2, h2] = band[k + 1];
    v.setXYZ(i, x * 2.519, y * 3.372, h1 + ((h2 - h1) * (rad - r1)) / (r2 - r1) + 0.034);
    uv.setXY(i, x * 0.5 + 0.5, y * 0.5 + 0.5);
  }
  geo.computeVertexNormals();
  back.geometry.dispose();
  (back as T.Mesh).geometry = geo;
}

function ballroom(c: Pen) {
  c.fillStyle = '#f3d4a7';
  c.fillRect(0, 0, 1000, 1000);
  rule(c, 19, 17, 962, 966, 41, berry, 9);
  rule(c, 39, 34, 922, 932, 39, berry, 3);
  rule(c, 69, 56, 862, 888, 321, petrol, 4);
  type(c, 'ALDERWICK', 500, 162, 56, 468, blue);
  type(c, 'WINTER', 500, 249, 99, 815, burgundy);
  type(c, 'BALL', 500, 341, 125, 741, burgundy);
  for (const d of [-1, 1]) {
    c.save();
    c.translate(500 + d * 139, 591);
    c.rotate(-0.486 * d);
    oval(c, 0, -93, 104, 104, blue);
    oval(c, 0, 0, 76, 87, blue);
    oval(c, 0, 97, 74, 40, blue);
    oval(c, -16, -99, 72, 86, petrol);
    c.beginPath();
    c.moveTo(-42, 61);
    c.lineTo(42, 61);
    c.strokeStyle = lace;
    c.lineWidth = 12;
    c.stroke();
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(-41, -49 + i * 27);
      c.lineTo(41, -36 + i * 27);
      c.stroke();
    }
    c.restore();
  }
  type(c, 'TUESDAY', 500, 821, 76, 563, petrol);
  type(c, 'NINE O’CLOCK', 500, 887, 54, 517, burgundy);
  for (const d of [1, -1])
    for (const s of [1, -1]) {
      const x = 500 + d * 346,
        y = 500 + s * 374;
      oval(c, x, y, 24, 18, berry);
      oval(c, x - d * 46, y - s * 3, 14, 25, river, d * s * 0.89);
      oval(c, x + d * 28, y - s * 44, 14, 24, river, d * s * 0.27);
    }
}
export function dance(p: Bench) {
  const b = p.base;
  plate(b, 8.61, 11.792, 0.435, 0.579, burgundy, [0, 0, 0], undefined, 0.079);
  for (let i = 0; i < 4; i++) {
    plate(b, 8.424, 11.503, 0.057, 0.489, i % 2 ? biscuit : patina, [0.146, 0, i * 0.065 - 0.128], undefined, 0.008);
  }
  p.ink(8.518, 11.671, [0, 0, 0.231], ballroom, undefined, 586, 0.119);
  p.ink(
    8.516,
    11.674,
    [0, 0, -0.228],
    (c) => {
      c.fillStyle = biscuit;
      c.fillRect(0, 0, 1000, 1000);
      rule(c, 22, 23, 956, 954, 28, river, 11);
      rule(c, 41, 39, 918, 922, 23, petrol, 3);
      type(c, 'DANCES', 500, 143, 114, 673, berry);
      for (let i = 0; i < 4; i++) {
        const y = 237 + i * 147;
        type(c, ['I     Waltz', 'II     Two-step', 'III     Reel', 'IV     Last waltz'][i], 351, y, 55, 465, blue);
        c.fillStyle = patina;
        c.fillRect(128, y + 89, 748, 3);
      }
      c.save();
      c.translate(637, 278);
      c.rotate(-0.103);
      c.font = 'italic bold 105px Georgia,serif';
      c.fillStyle = burgundy;
      c.fillText('Pip', 0, 0);
      c.restore();
      type(c, 'A pair of shoes each, please', 500, 871, 57, 763, petrol);
    },
    [0, PI, 0],
    586,
    0.134,
  );
  p.ring(-3.611, 5.194, 0.427, 0.246, 0, 0.56, gilt, 0.04);
  p.circle(-3.611, 5.194, 0.043, 0.229, 0.576, soot);
  for (let i = 0; i < 2; i++) {
    curve(
      b,
      [
        [-3.61, 5.214, 0.331],
        [-5.298 + i * 0.235, 5.537, 0.621],
        [-5.735 + i * 0.412, 4.036, 0.249],
        [-5.016 + i * 0.241, 3.654, -0.357],
        [-4.963, 5.072, -0.522],
        [-3.61, 5.214, -0.321],
      ],
      0.067,
      i ? edge : gilt,
      29,
    );
  }
  for (let j = -3; j <= 3; j++) {
    curve(
      b,
      [
        [-5.247, 3.682, 0],
        [-5.313 + j * 0.077, 2.924, 0.053 * sin(j)],
        [-5.392 + j * 0.101, 2.096 + 0.124 * cos(4 * j), 0.03 * j],
      ],
      0.077,
      j % 2 ? berry : burgundy,
    );
  }
  b.ball(0.274, gilt, [-5.221, 3.58, 0]);
}

function post(c: Pen) {
  c.fillStyle = biscuit;
  c.fillRect(0, 0, 1000, 1000);
  for (let i = 0; i < 28; i++) {
    const x = i * 52 - 230;
    c.fillStyle = i % 2 ? burgundy : blue;
    for (const y of [0, 935]) {
      c.beginPath();
      c.moveTo(x, y + 65);
      c.lineTo(x + 25, y);
      c.lineTo(x + 55, y);
      c.lineTo(x + 32, y + 65);
      c.fill();
    }
  }
  type(c, 'ALDERWICK  /  NIGHT POST', 265, 159, 61, 403, petrol);
  type(c, '1st', 122, 287, 97, 148, burgundy);
  c.fillStyle = blue;
  for (const y of [539, 689, 832]) c.fillRect(176, y, 657, 3.5);
  c.font = 'italic bold 126px Georgia,serif';
  c.fillText('Pip', 349, 486);
  type(c, 'Behind the very last seat', 498, 643, 87, 585, blue);
  type(c, 'Line 13', 379, 789, 81, 365, blue);
  // Hand-inked perforations frame the night porter's portrait.
  c.save();
  c.translate(847, 274);
  c.rotate(0.045);
  c.fillStyle = river;
  c.fillRect(-101, -164, 202, 328);
  rule(c, -87, -142, 174, 284, 5, biscuit, 4);
  for (const d of [-1, 1]) {
    for (let j = 0; j < 12; j++) oval(c, d * 101, j * 28 - 153, 6, 9, biscuit);
    for (let j = 0; j < 10; j++) oval(c, j * 21 - 94, d * 164, 6, 9, biscuit);
  }
  // The winged clock is set to 10:08 on the night post stamp.
  const cut = (path: string, tone: string) => {
    c.fillStyle = tone;
    c.fill(new Path2D(path));
  };
  cut('M-58 76L-28 56H28L58 76L69 116H-69Z', blue);
  cut('M-56 49L44 43L54 74L-47 89ZM26 61L62 96L49 119L9 70Z', berry);
  cut('M-47 -55H47Q73 -55 73 -29V31Q73 59 47 59H-47Q-73 59 -73 31V-29Q-73 -55 -47 -55Z', edge);
  cut('M-43 -44H43Q64 -44 64 -24V26Q64 49 43 49H-43Q-64 49 -64 26V-24Q-64 -44 -43 -44Z', petrol);
  for (const d of [-1, 1]) {
    oval(c, 27 * d, 4, 13, 18, '#ffc45a');
    oval(c, 27 * d - 2, 1, 8, 11, biscuit);
    oval(c, 53 * d, 32, 4, 4, edge);
    oval(c, 53 * d, -26, 4, 4, edge);
  }
  cut('M-52 -46L-67 -92Q-25 -125 59 -93L52 -44Z', blue);
  cut('M-56 -69L54 -64L52 -53H-55Z', edge);
  oval(c, 0, -47, 62, 11, soot);
  cut('M-18 25Q0 33 18 25Q0 43 -18 25Z', biscuit);
  cut('M-43 -89H43L35 -83H-35ZM-33 -79H33L26 -74H-26Z', edge);
  oval(c, 0, -82, 18, 18, edge);
  oval(c, 0, -82, 13, 13, biscuit);
  cut('M-9 -89L0 -84L9 -91L2 -79H-2Z', blue);
  c.restore();
  c.save();
  c.translate(654, 268);
  c.rotate(0.117);
  c.globalAlpha = 0.819;
  for (const size of [134, 146]) {
    c.beginPath();
    c.ellipse(0, 0, size, size * 1.53, 0, 0, tau);
    c.strokeStyle = burgundy;
    c.lineWidth = 4;
    c.stroke();
  }
  c.fillStyle = burgundy;
  c.fillRect(-139, -44, 278, 88);
  type(c, 'TOMORROW', 0, 4, 64, 255, biscuit);
  type(c, 'LINE 13', 0, -89, 54, 201, burgundy);
  type(c, '00.01', 0, 97, 63, 133, burgundy);
  c.restore();
}

export function letter(p: Bench) {
  const b = p.base;
  plate(b, 15.464, 9.79, 0.322, 0.229, '#ce965e', [0, 0, 0], undefined, 0.038);
  p.ink(15.348, 9.692, [0, 0, 0.166], post, undefined, 864, 0.179);
  const a = new T.Shape();
  a.moveTo(-7.632, -4.8);
  a.lineTo(0, 0.717);
  a.lineTo(7.632, -4.8);
  a.closePath();
  b.extrude(a, 0.05, '#f0c988', [0, 0, -0.238], undefined, 0.036);
  const flap = a.clone();
  b.extrude(flap, 0.077, biscuit, [0, 0, -0.336], [0, 0, PI], 0.045);
  const h = new T.Shape();
  for (let i = 0; i < 33; i++) {
    const t = (tau * i) / 33,
      r = 1.784 + 0.147 * cos(t * 5) + 0.17 * sin(t * 7);
    if (!i) h.moveTo(0, r);
    else h.lineTo(sin(t) * r, cos(t) * r);
  }
  h.closePath();
  b.extrude(h, 0.192, burgundy, [0, -0.518, -0.64], undefined, 0.107);
  b.add(new T.TorusGeometry(1.338, 0.116, 9, 41), vermilion, [0, -0.518, -0.777]);
  p.type(1.796, 1.773, [0, -0.488, -0.807], '13', lace, [0, PI, -0.168]);
}

export function cap(p: Bench) {
  const b = p.base,
    m = p.brass;
  const leather = '#49242a',
    cord = '#f4bf5a',
    navy = '#11233f',
    sea = '#215968';
  // Tailor the outside from the hatband up, leaving the opening unsealed.
  tailor(
    b,
    [
      [-4.35, 11.426, 12.439],
      [-3.987, 11.768, 12.594],
      [-0.178, 11.898, 12.591, 0, 0.172],
      [0.431, 12.712, 13.336, 0, 0.553],
      [3.061, 14.384, 15.66, 0.943, 1.367],
      [4.512, 14.728, 15.96, 1.127, 1.876],
      [4.979, 14.539, 15.72, 1.155, 2.001],
      [5.483, 13.74, 15.088, 1.126, 1.951],
      [5.831, 12.531, 13.849, 1.035, 1.854],
      [5.757, 9.558, 10.618, 1.523, 1.652],
      [5.441, 4.316, 4.877, 0.869, 0.66],
      [5.36, 0.001, 0.001],
    ],
    sea,
    undefined,
    undefined,
    80,
  );
  tailor(
    b,
    [
      [4.446, 0.001, 0.001],
      [4.261, 5.122, 4.816, 0, 0.379],
      [4.074, 9.321, 9.827, 0, 1.356],
      [3.651, 12.819, 13.841, 0.891, 1.695],
      [2.721, 13.211, 14.037, 0.861, 1.861],
      [0.217, 11.577, 12.011, 0, 0.312],
      [-0.3, 10.478, 11.647],
      [-3.989, 10.631, 11.611],
      [-4.354, 10.827, 11.813],
      [-4.441, 11.1, 12.199],
      [-4.323, 11.533, 12.497],
    ],
    '#803339',
    undefined,
    undefined,
    66,
  );
  tailor(
    b,
    [
      [-4.383, 11.64, 12.673],
      [-4.118, 11.921, 12.832],
      [-0.017, 12.2, 12.901, 0, 0.176],
      [0.646, 12.898, 13.512, 0, 0.538],
    ],
    navy,
    undefined,
    undefined,
    70,
  );
  const wave = (
    builder: typeof b,
    y: number,
    r: number,
    d: number,
    z: number,
    lean: number,
    t: number,
    c: string,
    k = PI,
  ) => {
    const path: XYZ[] = Array.from({ length: 49 }, (_, j) => {
      const a = k * (j / 24 - 1);
      return [r * sin(a), y + lean * cos(a), d * cos(a) + z];
    });
    curve(builder, path, t, c, 101);
  };
  wave(b, 4.97, 14.568, 15.855, 1.146, 1.971, 0.151, '#448c88');
  wave(b, 0.541, 12.914, 13.52, 0.029, 0.516, 0.133, cord);
  wave(b, -4.176, 11.876, 12.861, 0, 0.044, 0.176, leather);
  wave(b, -3.714, 10.594, 11.519, 0, 0, 0.114, gilt);
  // The curved peak and the under-peak share the same outline.
  const brim = new T.Shape();
  brim.moveTo(-10.84, 4.39);
  brim.bezierCurveTo(-11.71, 14.691, -6.96, 18.22, 0, 18.22);
  brim.bezierCurveTo(6.96, 18.22, 11.71, 14.691, 10.84, 4.39);
  brim.bezierCurveTo(8.196, 14.989, -8.196, 14.989, -10.84, 4.39);
  brim.closePath();
  const visor = new T.ExtrudeGeometry(brim, {
    depth: 0.417,
    bevelThickness: 0.263,
    bevelSize: 0.241,
    bevelSegments: 3,
    curveSegments: 32,
  });
  visor.rotateX(half);
  const v = visor.getAttribute('position');
  for (let i = 0; i < v.count; ++i)
    v.setY(i, v.getY(i) - 3.708 - 0.23 * (v.getZ(i) - 12.2) - 0.0236 * v.getX(i) ** 2);
  visor.computeVertexNormals();
  b.add(visor, leather);
  for (const d of [-1, 1]) {
    curve(
      b,
      [
        [d * 10.681, -5.573, 6.461],
        [d * 10.422, -6.513, 12.671],
        [d * 7.781, -6.314, 16.16],
        [d * 3.71, -5.681, 18.023],
        [0, -5.463, 18.373],
      ],
      0.134,
      patina,
      42,
    );
  }
  for (let n = 0; n < 18; n++) {
    const a = (n - 8.5) * 0.125;
    beam(
      b,
      [
        9.07 * sin(a),
        -3.453 - 0.23 * (11.387 + 6.283 * cos(a) - 12.2) - 0.0236 * (9.07 * sin(a)) ** 2,
        11.387 + 6.283 * cos(a),
      ],
      [
        9.07 * sin(a + 0.061),
        -3.453 - 0.23 * (11.387 + 6.283 * cos(a + 0.061) - 12.2) - 0.0236 * (9.07 * sin(a + 0.061)) ** 2,
        11.387 + 6.283 * cos(a + 0.061),
      ],
      0.062,
      alder,
    );
  }
  for (const d of [-1, 1]) {
    m.ball(0.899, gilt, [d * 11.439, -1.689, 4.85], [0.612, 1, 1.153]);
    m.ball(0.49, edge, [d * 11.776, -1.683, 5.152]);
  }
  wave(m, -1.731, 12.253, 13.529, 0, -0.752, 0.299, patina, 1.234);
  wave(m, -1.611, 12.312, 13.588, 0, -0.685, 0.184, cord, 1.234);
  p.circle(0, 0.407, 13.387, 2.761, 1.259, patina);
  p.circle(0, 0.407, 13.988, 2.526, 0.496, gilt);
  p.circle(0, 0.407, 14.281, 2.244, 0.457, burgundy);
  p.roll(0, 0.407, 14.518, 2.252, 0.166, cord);
  p.type(3.285, 2.978, [0, 0.269, 14.53], '13', biscuit);
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = d * (3.871 + i * 0.431);
      plate(
        m,
        3.756 + i * 0.558,
        0.693,
        0.342,
        0.309,
        i % 2 === 0 ? edge : gilt,
        [x, 0.081 + i * 0.862, 13.071 - 0.183 * i],
        [0, 0.304 * d, 0.189 * d],
        0.069,
      );
    }
  }
  // Owner's tab and a hand sewn pocket on the satin lining.
  b.add(new T.SphereGeometry(1, 42, 17), '#592334', [0, 3.786, 0], [-0.081, 0, 0], [7.69, 0.664, 7.296]);
  plate(b, 10.974, 4.053, 0.196, 0.219, '#e4b36c', [0, 2.715, -1.643], [half, 0, 0]);
  p.ink(
    10.662,
    3.899,
    [0, 2.597, -1.643],
    (c) => {
      rule(c, 16, 47, 968, 906, 54, burgundy, 22);
      type(c, 'NIGHT LINE', 500, 292, 292, 792, burgundy);
      type(c, 'DRIVER   001', 500, 691, 389, 833, soot);
    },
    [half, 0, 0],
  );
  plume(b, [-6.691, 2.685, 6.125], [7.121, 2.758, 3.088], [0.097, 0, 1], 1.789, 0.346, '#e18447', 0.135, -0.042, 21);
  plume(b, [1.482, 2.494, 4.464], [6.812, 2.656, 3.181], [0, 0, 1], 0.928, 0.228, lace, 0.023, 0.043, 14);
  curve(
    b,
    [
      [-6.831, 2.594, 6.157],
      [-2.543, 2.298, 5.243],
      [2.062, 2.296, 4.146],
      [6.929, 2.503, 3.122],
    ],
    0.077,
    lace,
  );
  for (let i = 0; i < 2; i++)
    curve(
      b,
      [
        [-4 + i * 0.57, 2.825, 3.992],
        [-3.951 + i * 0.57, 2.14, 5.169],
        [-3.528 + i * 0.57, 2.81, 6.941],
      ],
      0.095,
      biscuit,
    );
}
