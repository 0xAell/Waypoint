import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import { spectacles } from '../../passengers/portrait';
import { sides, tau, type Point, type Sculpt } from '../../passengers/sculpt';
import { band, gold, glint } from '../../passengers/tailor';
import { curl } from './acting';
import { burst, pleats, turnback } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const wine = '#642e42', cabernet = '#412435', lacquer = '#c05732', persimmon = '#ed8734';
const honey = '#ffa727', straw = '#d7a65e', bark = '#69372b', cream = '#fff2ba';
const light = (t: number) =>
  smooth(43.77, 59.57, t) * (1 - smooth(77.31, 99.29, t)) +
  smooth(124.37, 143.53, t) * (1 - .63 * smooth(189.79, 203.37, t)) + .63 * smooth(206.04, 215.31, t);
const high = (t: number) => smooth(175.26, 179.88, t) * (1 - smooth(189.4, 197.44, t));

function willow(b: Sculpt) {
  // The warm and cool cane strips exchange places at each upright.
  b.grid(bark, 96, 18, (u, v, _i, j) => {
    const a = tau * u;
    const strand = cos(a * 12 + PI * Math.floor(j / 3));
    const r = .83 + .17 * v ** .72 + .021 * strand + .009 * sin(v * PI * 6);
    return [r * .104 * sin(a), -.061 + .069 * v, -r * .073 * cos(a),
      .81 + .18 * v + .13 * strand, j % 3 === 0 ? bark : j % 6 < 3 ? straw : '#ae6a3d'];
  }, true);
  for (let i = 0; i < 24; i++) {
    const a = tau * i / 24;
    b.stroke('#ce8744', Array.from({ length: 9 }, (_, j) => {
      const r = .83 + .168 * (j / 8) ** .77 - .018 * cos(j * PI * .75 + i * PI);
      return [r * .104 * sin(a), -.058 + .0086 * j, -r * .073 * cos(a), .0022];
    }), 12, 4);
  }
  band(b, '#814627', .005, .108, .076, .014, 0, .005, 39);
  band(b, '#e5ac64', .008, .109, .077, .003, 0, .003, 39);
  band(b, '#ae6131', -.059, .089, .064, .008, 0, .007, 26);
  b.bead(bark, [0, -.054, 0], [.088, .011, .064], 19);
  b.bead('#633527', [0, -.001, 0], [.102, .01, .071], 21);
}

function sun(b: Sculpt) {
  b.light(2.12, () => b.grid('#ffa711', 36, 24, (u, v) => {
    const a = tau * u, h = PI * (v - .5);
    const swirl = sin(a * 4.61 + h * 6.93) + .46 * cos(a * 12 - h * 23 + .67 * sin(5 * a + h * 3));
    const r = .043 + .0008 * swirl;
    const tint = swirl < -.09 ? '#ff8219' : swirl > .83 ? '#ffdb5d' : '#ffb326';
    return [r * sin(a) * cos(h), r * sin(h), -r * cos(a) * cos(h), .82 + .17 * swirl, tint];
  }, true));
}

function reedFan(b: Sculpt, phase: number) {
  // Two ranks, front and back, with different curves as the light rises.
  for (let i = 0; i < 20; i++) {
    const a = PI * (i + .5) / 20 + phase;
    const x = .088 * cos(a), z = .061 * sin(a);
    const height = .026 + .047 * (.54 + .46 * cos(2.56 * i)) * (.48 + .52 * Math.abs(cos(a)));
    b.stroke(i % 4 ? straw : '#996137', [[x, -.004, z, .0015], [x * .984, height * .46, z * .99, .0012],
      [x * 1.036, height, z * 1.06, .0008]], 4, 4);
    b.light(.88, () => {
      b.bead(i % 3 ? honey : cream, [x * 1.036, height, z * 1.06], [.0029, .0068, .0026], 6, -.074 * cos(a));
      b.bead(cream, [x * 1.036, height + .0063, z * 1.06], .0014, 5);
    });
  }
}

export const sunKeeper: Part = {
  closeup: { lift: .069 },
  name: 'Ona Rye',
  seed: 4252,
  lamp: '#ffac3d',
  style: {
    scale: .938, head: [.796, .799, .797], breadth: .973, hunch: .08, seed: 6.788,
    skin: {
      base: '#9a5735', flush: '#be6036', crease: '#67312c', lips: '#9e4639', hair: '#ccac8d',
      iris: '#78452a', jaw: 1.028, aperture: .364, slant: .018, arch: -.106, smile: .008,
      nose: .041, noseTip: -.027, brow: .0086, detail: true, mature: true,
    },
    cut: 'wave', shine: '#ffe8c4', outfit: 'cardigan',
    wool: '#843c44', trim: '#b2643b', cloth: '#ed9937', trousers: '#4c3849', leather: '#502f32',
  },
  score: [
    [0, 'window'], [5.31, 'screen'], [10.49, 'hands', .37, .46], [13.39, 'neighbor', .32],
    [15.67, 'window', .24], [19.47, 'screen'], [23.94, 'road', .11], [26.74, 'window', .45],
    [31.93, 'screen', .21], [36.7, 'hands', .44, .66], [40.42, 'screen', .33],
    [43.74, 'window', .59], [48.64, 'hands', .76, .71], [52.28, 'screen', .64],
    [56.31, 'hands', .94, .77], [59.58, 'neighbor', 1, .21], [61.84, 'window', .94],
    [66.01, 'hands', .99, .4], [69.22, 'screen', .72], [73.96, 'window', .82],
    [77.33, 'road', .54], [80.12, 'screen', .29], [86.74, 'window', .36],
    [91.16, 'hands', .6, .77], [95.42, 'screen', .47], [99.39, 'rest', .18],
    [101.72, 'window'], [107.19, 'screen'], [111.24, 'hands', .37, .48],
    [115.73, 'neighbor', .43], [117.86, 'road', .34], [120.37, 'screen', .25],
    [124.32, 'window', .41], [128.21, 'hands', .75, .55], [132.36, 'screen', .51],
    [137.53, 'window', .81], [141.38, 'hands', .91, .52], [145.27, 'window', .95],
    [150.17, 'screen', .59], [155.21, 'hands', .94, .81], [158.67, 'neighbor', .89],
    [160.88, 'road', .36], [164.14, 'screen', .34], [169.57, 'window', .58],
    [173.42, 'hands', .74, .91], [177.46, 'window', .77, .51], [180.1, 'hands', .98, .57],
    [184.19, 'neighbor', .91, .43], [186.62, 'window', .86], [190.43, 'screen', .58],
    [194.72, 'hands', .73, .78], [198.48, 'window', .57], [203.38, 'screen', .33],
    [206.04, 'road', .4], [208.32, 'hands', .69, .58], [211.91, 'screen', .53],
    [215.31, 'window', .86], [220.45, 'hands', .8, .77], [224.26, 'rest', .56],
    [226.12, 'window', .53],
  ],
  expression(m, at) {
    const day = light(m.time), praise = high(m.time);
    return { smile: .071 + .228 * day, lids: .119 * day, brow: .154 * day + .113 * praise,
      pitch: at === 'hands' ? .122 * day : .058 * praise, tilt: -.063 * day, lean: .056 * praise };
  },
  garment(b, m, s) {
    m.panel(wine, [[-.064, -.072, .072], [.112, -.121, .121], [.335, -.137, .137], [.536, -.143, .143]]);
    for (const d of sides) {
      m.panel(s.trim, [[.183, d * .018, d * .021], [.298, d * .056, d * .109],
        [.442, d * .071, d * .172], [.529, d * .097, d * .156]]);
      m.seam(straw, [[.018 * d, .189], [.082 * d, .273], [.144 * d, .394], [.162 * d, .49]], .004, .019);
      for (let j = 0; j < 8; j++) {
        const x = d * (.061 + j * .0097), y = .259 + j * .0271;
        b.bead(j % 2 ? persimmon : straw, [x, y, m.front(x, y, .021)], [.008, .012, .004], 7, d * .64);
      }
      for (let j = 0; j < 4; j++) m.stud(d * .024, .024 + j * .052, .0068, gold);
    }
    b.place([0, .415, m.front(0, .415, .023)], [0, 0, 0], () => {
      burst(b, straw, .054, 22);
      b.bead(persimmon, [0, 0, -.006], [.024, .024, .007], 11);
      b.bead(cream, [-.007, .009, -.011], .0043, 6);
    });
    // An ochre roll neck is knitted on the bias and edged in wine.
    b.grid(persimmon, 48, 14, (u, v, i, j) => {
      const a = u * tau, w = .174 - .078 * v + .009 * cos(4 * a - 3.1 * v);
      return [w * sin(a), .492 + .135 * v + .013 * cos(3 * a), -w * .96 * cos(a),
        .79 + .28 * v + .067 * sin(tau * 7 * u - .41 * v), j === 2 || j === 11 ? wine : i % 2 === 0 ? '#d56629' : persimmon];
    }, true);
  },
  drape(b, f) {
    pleats(b, f, [wine, cabernet, '#814147', straw], .62);
  },
  cuff(b, a, s) {
    turnback(b, a, cabernet, glint);
    b.on(a.elbow, () => b.metal(() => {
      for (let i = 0; i < 5; i++) band(b, i % 2 ? gold : s.cloth, -.12 + .012 * i, .073, .074, .009, .005, .004, 18);
    }));
    b.on(a.upper, () => b.place([a.side * .069, -.144, 0], [0, -.5 * PI * a.side, -.16 * a.side], () => {
      burst(b, straw, .037, 18);
      b.bead(lacquer, [0, 0, -.004], [.017, .017, .005], 9);
    }));
  },
  crown(b, f, s) {
    for (const d of sides) {
      spectacles(b, d, .071, -.019, .05);
      f.extra(b, d < 0 ? 'amberL' : 'amberR', f.head, [.19 * d, -.057, -.002], () => {
        b.metal(() => b.rim(gold, [0, -.023, 0], .018, .026, .0027, 16));
        b.bead(honey, [0, -.045, -.002], [.011, .015, .011], 10);
      });
      // Braided wheat. Kernels alternate on the two sides of each stem.
      const grain = (v: number): Point => {
        const a = .451 + v * 1.37;
        return [d * .221 * sin(a), .196 - .049 * v + .013 * sin(PI * v), -.209 * cos(a)];
      };
      b.stroke(bark, Array.from({ length: 10 }, (_, j) => [...grain(j / 9), .008]), 15, 5);
      for (let j = 0; j < 15; j++) {
        const [x, y, z] = grain(j / 14);
        b.place([x, y + (j % 2 ? .009 : -.011), z], [0, -.5 * d, .77 * d * (j % 2 ? 1 : -1)], () => {
          b.bead(j % 3 ? straw : s.cloth, [0, 0, 0], [.008, .021, .012], 9);
          b.bead(glint, [0, .007, -.009], [.0036, .008, .0032], 6);
        });
      }
    }
  },
  build(b, f, item) {
    willow(b);
    for (const d of sides) f.extra(b, d > 0 ? 'nearReeds' : 'farReeds', item, [0, .005, 0], () => reedFan(b, d > 0 ? 0 : PI));
    const spark = f.extra(b, 'spark', item, [0, .05, 0], () => sun(b));
    for (let j = 0; j < 3; j++) {
      const radius = .051 + .0074 * j;
      f.extra(b, 'corona' + j, spark, [0, 0, 0], () => b.light(1.28, () => {
        b.rim(j === 1 ? persimmon : cream, [0, 0, 0], radius, radius, .00094, 39);
        for (let i = 0; i < 7; i++) b.bead(i % 2 ? glint : honey,
          [radius * sin(tau * i / 7), radius * cos(tau * i / 7), 0], i ? .0011 : .0037, 6);
      }));
    }
  },
  animate(f, m) {
    const { item, spark, nearReeds, farReeds, amberR, amberL } = f.extras;
    const t = m.time, glow = light(t), praise = high(t);
    const day = glow * m.ride, lift = praise * m.ride;
    const sway = m.motion * sin(t * 1.49);
    amberL.rotation.set(-f.head.rotation.x + .065 * sway, -.72, -.074 + f.swayZ);
    amberR.rotation.set(-f.head.rotation.x - .065 * sway, .72, .074 + f.swayZ);
    m.emission = .174 + .72 * day + .19 * lift;
    item.position.set(-m.turn * (.013 + .019 * m.lift), .228 + .131 * m.lift, -.265 - .076 * m.lift);
    item.rotation.set(-.061 - .082 * m.lift, -.068 - .35 * m.turn * m.lift, -.039 + .017 * sway);
    spark.position.set(.008 * sway, .052 + .096 * day + .021 * lift, -.009);
    spark.scale.setScalar(.647 + .334 * day + .079 * lift);
    spark.rotation.y = .22 * m.motion * sin(t * .573);
    for (let i = 0; i < 3; i++) {
      const beat = t * (.44 + .103 * i);
      f.extras['corona' + i].rotation.set(-.29 + .14 * i + .16 * m.motion * sin(beat),
        -.14 + .071 * i + .31 * m.motion * cos(beat), .17 * t * m.motion * (i === 1 ? -1 : 1));
    }
    nearReeds.scale.y = .76 + .81 * day + .19 * lift;
    farReeds.scale.y = .77 + .84 * day + .14 * lift;
    nearReeds.rotation.z = .023 * sway;
    farReeds.rotation.z = -.029 * sway;
  },
  hand(a, item, m) {
    const d = a.side, size = a.palmScale ?? 1;
    const follow = d > 0 ? m.ride * (.97 * light(m.time) + .13 * high(m.time)) : 0;
    const touch = d > 0 ? .009 * m.touch : 0;
    reach(a, item, [d * .128 + .005 * follow, -.034 + .143 * follow + touch, .001 + .019 * follow],
      [-d * .03 * size, -.055 * size, 0], [1.731 + .301 * m.lift + .831 * follow, d * .33, d * .146], .091);
    curl(a, .548 - .324 * follow, .497 - .497 * follow, .162 - .083 * follow);
  },
};
