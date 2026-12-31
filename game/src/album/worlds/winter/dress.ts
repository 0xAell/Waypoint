import { Figure } from '../../../passengers/figure';
import { crownTone, face, lock, palettes, type Skin } from '../../../passengers/portrait';
import { sides, tau, type Sculpt } from '../../../passengers/sculpt';
import {
  band,
  belt,
  biscuit,
  boots,
  button,
  coat,
  gold,
  ink,
  lapels,
  scarf,
  sleeve,
} from '../../../passengers/tailor';
import { scale, socket, steel, type Partner } from './sweep';

const { cos, sin } = Math;
const wine = '#781d30',
  lake = '#126574',
  cream = '#fff1d2',
  pepper = '#341c27',
  yarn = '#f2a644';
const wool = ['#cc2935', lake] as const;
const muffs: Skin = {
  ...palettes.local,
  detail: true,
  jaw: 0.937,
  smile: 0.013,
  hair: '#7e3726',
  arch: -0.061,
  freckles: true,
};
const cap: Skin = {
  ...palettes.jac,
  detail: true,
  jaw: 1.04,
  mature: true,
  smile: 0.01,
  hair: '#271d26',
  beard: 0.41,
};

// Two different silhouettes behind the rail. A sweep of chestnut curls
// under wool ear pads, and a ribbed watch cap with a folded, striped edge.
function headwear(b: Sculpt, inner: boolean, skin: Skin) {
  const colour = skin.hair;
  b.grid(
    colour,
    22,
    9,
    (u, v) => {
      const a = u * tau,
        front = ((1 + cos(a)) * 0.5) ** 3.5;
      const base = -0.802 + front * 1.393;
      const theta = base + v * (Math.PI / 2 - base);
      const r = 0.199 + 0.005 * cos(11 * a + 4 * v);
      return [
        r * sin(a) * cos(theta),
        0.021 + 0.224 * sin(theta),
        0.014 - (r + 0.011) * cos(a) * cos(theta),
        crownTone(a, v),
      ];
    },
    true,
  );
  for (const d of sides)
    lock(b, colour, inner ? '#bf6436' : '#523738', [
      [d * 0.082, 0.157, -0.118, 0.018],
      [d * 0.144, 0.116, -0.124, 0.034],
      [d * 0.179, 0.048, -0.06, 0.034],
      [d * 0.161, -0.041, -0.036, 0.003],
    ]);
  if (!inner) {
    b.place([0, 0.006, 0.012], [0.134, 0, 0.026], () => {
      b.loft(
        '#ce6819',
        [
          [0.075, 0.17, 0.175],
          [0.108, 0.209, 0.221],
          [0.173, 0.208, 0.214],
          [0.25, 0.159, 0.175],
          [0.304, 0.036, 0.051, 0.038],
          [0.306, 0, 0, 0.037],
        ],
        28,
        (p, a, j) => {
          const pleat = 0.0047 * sin(a * 13 + j * 0.3);
          p[0] += pleat * sin(a);
          p[2] -= pleat * cos(a);
        },
      );
      band(b, yarn, 0.119, 0.219, 0.229, 0.077);
      band(b, ink, 0.132, 0.226, 0.236, 0.011);
      band(b, cream, 0.152, 0.225, 0.235, 0.006);
      b.box('#fff1d6', [0.117, 0.115, -0.193], [0.046, 0.066, 0.017], 0.006);
    });
    return;
  }
  b.stroke(
    wine,
    [
      [-0.208, 0.018, 0.01, 0.019],
      [-0.159, 0.191, 0.032, 0.019],
      [0, 0.252, 0.047, 0.017],
      [0.159, 0.191, 0.032, 0.019],
      [0.209, 0.012, 0.01, 0.019],
    ],
    20,
    7,
  );
  for (const d of sides) {
    b.bead(biscuit, [d * 0.196, 0.003, 0.004], [0.054, 0.098, 0.091], 16);
    b.bead(cream, [d * 0.218, 0.002, 0.004], [0.043, 0.081, 0.077], 12);
    b.bead(gold, [d * 0.256, 0.002, 0.004], [0.009, 0.022, 0.022], 8);
    button(b, d * 0.166, -0.08, -0.039, 0.009, gold);
  }
  b.bead(colour, [0, 0.111, 0.199], [0.126, 0.097, 0.104], 18);
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.031;
    lock(b, colour, '#b66135', [
      [-0.155, 0.106 + a, 0.107, 0.014],
      [-0.089, 0.151 + a, 0.209, 0.041],
      [0.045, 0.128 + a, 0.274, 0.037],
      [0.134, 0.063 + a, 0.159, 0.008],
    ]);
  }
  lock(b, colour, '#bc6034', [
    [-0.165, 0.129, -0.056, 0.014],
    [-0.069, 0.113, -0.164, 0.039],
    [0.088, 0.144, -0.158, 0.044],
    [0.156, 0.068, -0.088, 0.002],
  ]);
}

function irons(b: Sculpt, f: Figure, leather: string) {
  for (const { shoe } of f.legs)
    b.on(shoe, () => {
      b.surface(0.48, 0.73, () => {
        const edge = '#c8e1eb';
        for (const z of [-0.103, 0.027]) {
          b.box('#777d83', [0, -0.098, z], [0.084, 0.014, 0.074], 0.004);
          b.box(edge, [0, -0.119, z], [0.016, 0.043, 0.048], 0.005);
        }
        b.box(edge, [0, 0.007 - steel, -0.038], [0.012, 0.014, 0.266], 0.003);
        b.stroke(
          edge,
          [
            [0, -0.14, -0.159, 0.007],
            [0, -0.132, -0.181, 0.009],
            [0, -0.112, -0.196, 0.006],
          ],
          7,
          6,
        );
        b.box('#ffffff', [0, 0.003 - steel, -0.036], [0.0123, 0.006, 0.238], 0.002);
      });
      // Split tongue and crossed laces.
      b.bead(leather, [0, 0.021, -0.073], [0.043, 0.065, 0.031], 9);
      for (let j = 0; j < 3; j++)
        for (const d of sides) {
          const z = -0.123 + j * 0.018,
            y = -0.004 + j * 0.022;
          b.stroke(
            biscuit,
            [
              [d * 0.04, y, z + 0.016, 0.003],
              [0, y + 0.013, z, 0.004],
              [-d * 0.035, y + 0.019, z + 0.019, 0.003],
            ],
            4,
            4,
          );
        }
    });
}

function tail(b: Sculpt, base: string, edge: string) {
  b.place([0, 0, 0], [-1.29, 0, 0], () => {
    b.loft(
      base,
      [
        [-0.479, 0.057, 0.01],
        [-0.409, 0.059, 0.016, 0.014],
        [-0.26, 0.056, 0.018, 0.018],
        [-0.132, 0.061, 0.016, -0.011],
        [0.034, 0.057, 0.015],
      ],
      12,
    );
    for (const y of [-0.442, -0.415]) band(b, edge, y, 0.061, 0.015, 0.011, 0.011, 0.003, 14);
    for (let j = -3; j <= 3; j++) {
      const u = j * 0.015;
      b.stroke(
        base,
        [
          [u, -0.477, 0, 0.005],
          [u, -0.511, 0.009, 0.004],
          [u - 0.003, -0.525 - 0.019 * cos(j * 2), 0.024, 0.003],
        ],
        5,
        5,
      );
    }
  });
}

export function skater(side: Partner) {
  const inside = side < 0,
    skin = inside ? muffs : cap,
    cloth = wool[inside ? 0 : 1],
    trim = inside ? wine : '#10324b';
  const braid = inside ? cream : yarn;
  const leather = inside ? '#e7d7b3' : pepper;
  const width = inside ? 0.194 : 0.211,
    waist = inside ? 0.159 : 0.184;
  const f = new Figure({
    role: 'local',
    scale: scale(side),
    seed: inside ? 431 : 92,
    shoulder: width - 0.007,
    hipWidth: socket,
    dress(b, f) {
      b.on(f.torso, () => {
        const m = coat(b, cloth, skin.base, width, waist, 0.147, inside ? 0.158 : 0.092);
        if (inside) {
          lapels(m, wine, gold, cream);
          belt(b, waist + 0.014, 0.14, 0.127, wine);
          m.seam(
            trim,
            [
              [0.0, -0.124],
              [0.0, 0.022],
              [0.0, 0.117],
              [0.0, 0.289],
            ],
            0.004,
          );
        } else {
          m.seam(
            trim,
            [
              [0.065, -0.053],
              [0.065, 0.011],
              [0.065, 0.211],
              [0.065, 0.381],
              [0.065, 0.501],
            ],
            0.006,
          );
          band(b, trim, -0.066, width + 0.012, 0.161, 0.031);
        }
        for (const s of sides) {
          m.seam(
            trim,
            [
              [s * 0.141, 0.186],
              [s * 0.104, 0.126],
              [s * 0.099, 0.083],
            ],
            0.009,
          );
          for (let j = 0; j < 4; j++)
            if (!(j === 0 && inside)) m.stud(s * 0.053, 0.082 + j * 0.111, 0.012, gold);
        }
        scarf(b, braid, inside ? biscuit : '#e5892f', 0.195);
      });
      f.extra(b, 'mufflerTail', f.torso, [side * 0.097, 0.562, 0.132], () =>
        tail(b, braid, inside ? wine : trim),
      );
      b.on(f.head, () => {
        face(b, f.head, f.portrait, 'local', skin);
        headwear(b, inside, skin);
      });
      for (const arm of f.sleeves)
        sleeve(b, arm, { cloth, glove: inside ? cream : pepper, cuff: trim, braid, holds: -side as Partner });
      boots(b, f, inside ? '#472239' : '#182d42', leather, inside ? 0.913 : 0.979, false, trim);
      irons(b, f, leather);
    },
  });
  f.root.name = inside ? 'Ice garden · muffs' : 'Ice garden · watch cap';
  return f;
}
