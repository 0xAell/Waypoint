import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import { sides, tau, type Point, type Sculpt } from '../../passengers/sculpt';
import { band, glint } from '../../passengers/tailor';
import { curl } from './acting';
import { shawl, turnback } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const rust = '#b94734', brick = '#893435', dark = '#292238', blue = '#344f7c', indigo = '#233653';
const snow = '#f9ebd1', silver = '#afe0ff', amber = '#ffac45', gold = '#ffcf65';
const fire = (t: number) => smooth(32.95, 42.84, t) * (1 - smooth(65.72, 80.64, t)) +
  smooth(81.61, 91.31, t) * (1 - smooth(111.66, 125.42, t)) +
  smooth(143.64, 156.44, t) * (1 - smooth(168.65, 185.96, t));
const alone = (t: number) => smooth(140.61, 154.7, t);

function tree(b: Sculpt, color: string, h: number) {
  for (const d of sides) {
    for (let j = 0; j < 3; j++) {
      const x = d * (.321 - j * .067) * h;
      const y = j * .21 * h;
      b.stroke(color, [[0, y + .49 * h, 0, .051 * h], [x * .37, y + .341 * h, 0, .102 * h],
        [x, y + .061 * h, .001, .018 * h]], 4, 4);
    }
  }
  b.box(color, [0, .31 * h, 0], [.123 * h, .71 * h, .057 * h]);
}

function mug(b: Sculpt, d: number) {
  const enamel = d > 0 ? rust : blue;
  const flash = d > 0 ? amber : silver;
  b.loft(enamel, [[-.052, 0, 0], [-.052, .041, .041], [-.046, .044, .044],
    [.048, .057, .057], [.052, .056, .056], [.052, .052, .052], [.011, .048, .048]], 31);
  band(b, snow, .041, .057, .057, .005);
  band(b, dark, .051, .058, .058, .006);
  band(b, dark, -.049, .044, .044, .004);
  b.rim(enamel, [d * .047, 0, 0], .037, .034, .0064, 19);
  b.bead('#411e20', [0, .036, 0], [.053, .005, .053], 22);
  b.light(.61, () => {
    b.bead(d > 0 ? '#d67531' : '#606c99', [0, .039, 0], [.047, .003, .047], 23);
    b.stroke(flash, [[-.021, .042, .021, .0005], [.002, .043, .029, .0013], [.029, .042, .013, .0006]], 7, 4);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.446;
      b.bead(snow, [.023 * sin(a), .042, .017 * cos(a)], i ? .0011 : .002, 5);
    }
  });
  for (let i = 0; i < 5; i++) {
    const a = .263 + i * (tau - .526) / 4;
    b.place([0, 0, 0], [0, -d * PI * .5 + a, 0], () => {
      b.place([0, -.024, -.046], [-.14, 0, 0], () => tree(b, snow, .038));
      b.bead(flash, [.009, .018, -.051], .0034, 6);
    });
  }
}

// A spiral of sparks from each camp cup. The two strands lean towards
// one another before a chair turns and one column of steam dwindles.
function vapor(b: Sculpt, d: number) {
  const glow = d < 0 ? silver : gold;
  for (let i = 0; i < 2; i++) {
    const twist = (v: number): Point => {
      const a = d * (v * 6.19 + PI * i);
      const r = .018 * (.86 + .51 * cos(v * 5.11)) * (1 - v ** 2);
      return [r * sin(a), .127 * v, r * cos(a)];
    };
    b.light(.82, () => b.stroke(i ? snow : glow, Array.from({ length: 18 }, (_, j) => {
      const v = j / 17;
      return [...twist(v), .0003 + .0011 * sin(PI * v) ** 1.78];
    }), 27, 4));
    b.light(1.19, () => {
      for (let j = 0; j < 7; j++) {
        const [x, y, z] = twist(.158 + j * .117);
        b.bead(j % 3 ? glow : snow, [x + .007 * sin(j * 4.71), y, z + .007],
          j === 3 ? [.0033, .0051, .0033] : .0017, 6);
      }
    });
  }
}

export const camper: Part = {
  name: 'Nell Lark',
  seed: 91138,
  lamp: '#fdb76e',
  style: {
    scale: .977, head: [.743, .791, .764], breadth: .856, hunch: .048, seed: 4.899,
    skin: {
      base: '#e7a478', flush: '#d9664d', crease: '#753729', lips: '#a94543', hair: '#673622',
      iris: '#3b6476', jaw: .936, aperture: .434, slant: .082, arch: -.104, smile: .009,
      nose: .033, noseTip: -.024, brow: .0084, detail: true, freckles: true,
    },
    cut: 'knit', shine: '#d69045', outfit: 'parka',
    wool: '#8f393b', trim: blue, cloth: rust, trousers: '#2a394e', leather: '#633828',
  },
  score: [
    [0, 'window'], [4.12, 'road'], [6.39, 'screen', .22], [9.08, 'hands', .56, .54],
    [12.63, 'neighbor', .51, .4], [14.43, 'window', .39, .11], [19.39, 'screen', .18],
    [23.03, 'road', .11], [25.76, 'window', .16], [29.32, 'hands', .62, .47],
    [32.95, 'screen', .44, .26], [37.65, 'window', .63, .46], [41.01, 'hands', .91, .83],
    [43.65, 'screen', .79, .47], [47.04, 'window', .72, .59], [49.06, 'hands', 1, 1],
    [52.79, 'neighbor', .96, .94], [54.98, 'road', .66, .47], [58.14, 'screen', .41, .39],
    [61.48, 'hands', .77, .86], [65.76, 'window', .64, .41], [70.53, 'screen', .23],
    [74.85, 'rest', .13], [77.38, 'window'], [81.59, 'road', .16], [83.72, 'screen', .52, .33],
    [87.19, 'hands', .78, .74], [90.76, 'window', .84, .82], [94.19, 'hands', .95, 1],
    [97.52, 'neighbor', .88, .89], [99.12, 'screen', .54, .48], [104.31, 'window', .68, .33],
    [108.18, 'hands', .96, .92], [111.71, 'road', .76, .38], [114.31, 'window', .48, .21],
    [118.98, 'screen', .27], [123.37, 'rest', .04], [125.39, 'hands', .46, .51],
    [128.41, 'window', .31, .17], [132.76, 'screen', .22], [137.28, 'neighbor', .49, .71],
    [139.15, 'hands', .77, .97], [142.73, 'window', .66, .63], [146.21, 'screen', .39, .31],
    [149.63, 'window', .63, .22], [154.71, 'hands', .89, .12], [157.68, 'rest', .68, .08],
    [159.04, 'screen', .47], [163.61, 'hands', .95, .29], [166.83, 'neighbor', .84],
    [168.61, 'window', .71], [173.51, 'screen', .45], [177.56, 'road', .21],
    [179.44, 'hands', .52, .31], [182.57, 'window', .21], [186.01, 'screen', .16],
    [189.81, 'rest'], [191.41, 'window'],
  ],
  expression(m, at) {
    const coals = fire(m.time), last = alone(m.time);
    return { pitch: at === 'hands' ? .124 * m.lift : -.062 * last,
      tilt: -.079 * coals + .113 * last, yaw: at === 'hands' ? -.19 * last : 0,
      smile: .23 * coals - .419 * last, brow: .176 * last, lids: .156 * last + .073 * m.touch };
  },
  garment(b, m) {
    m.panel(indigo, [[-.062, -.158, .158], [.068, -.112, .112], [.243, -.073, .073],
      [.358, -.104, .104], [.528, -.126, .126]]);
    for (const d of sides) {
      const welt = [[.155, -.062], [.116, .061], [.073, .242], [.104, .359], [.118, .51]];
      m.seam(brick, welt.map(([x, y]) => [d * x, y]), .011, .015);
      m.seam(d < 0 ? silver : amber, welt.map(([x, y]) => [d * x, y]), .0023, .025);
      for (let i = 0; i < 4; i++) {
        const h = .048 + .104 * i;
        for (const j of [0, 1]) m.seam(j ? indigo : blue, [[d * .114, h + .007 * j],
          [d * .134, h + .007 * j], [d * .15, h + .007 * j]], .003 + .002 * j, .011);
      }
      m.stud(d * .128, .246, .008, glint);
      b.place([d * .047, .331, m.front(d * .047, .331, .017)], [0, -.35 * d, 0],
        () => tree(b, d < 0 ? silver : gold, .093));
    }
    for (let i = 0; i < 8; i++) {
      const x = .038 * cos(i * 2.981), y = .309 + .014 * i;
      b.bead(i % 2 ? amber : snow, [x, y, m.front(x, y, .013)], .0022 + .001 * (i % 3), 5);
    }
    shawl(b, [blue, indigo, silver], .194);
  },
  cuff(b, a) {
    const d = a.side;
    turnback(b, a, indigo, d < 0 ? silver : amber);
    b.on(a.upper, () => {
      for (const [i, dye] of [indigo, blue, brick, blue].entries()) {
        band(b, dye, -.144 + .011 * i, .068, .07, .0093, 0, .0038, 16);
      }
      b.place([d * .068, -.097, 0], [0, -d * .5 * PI, 0], () => tree(b, snow, .053));
    });
  },
  crown(b, f, s) {
    for (let i = 0; i < 36; i++) {
      const a = tau * i / 36;
      const leaf = i % 3 === 0;
      const color = leaf ? snow : i % 3 === 1 ? silver : amber;
      b.bead(color, [.233 * sin(a), .122 + (leaf ? 0 : .006), -.239 * cos(a)],
        [.0054, leaf ? .018 : .006, .0054], 6, leaf ? .18 : .04);
    }
    f.extra(b, 'pompom', f.head, [0, .281, .057], () => {
      b.bead(brick, [0, .046, .012], .052, 11);
      for (let j = 0; j < 57; j++) {
        const a = j * 2.39996, t = Math.acos(1 - 2 * (j + .5) / 57);
        b.bead(j % 11 ? s.cloth : amber, [.047 * sin(a) * sin(t), .046 + .047 * cos(t), .012 + .047 * cos(a) * sin(t)],
          [.014, .019, .014], 6, j * .584);
      }
    });
    for (const d of sides) {
      f.extra(b, d < 0 ? 'strayL' : 'strayR', f.head, [d * .15, .022, .107], () => {
        for (let i = 0; i < 4; i++) {
          const lock = (t: number): Point => [d * (.027 * sin(t * 6.47 + i) + .009 * i),
            -.261 * t - .017 * sin(t * PI + .016 * i), .034 * cos(t * 6.47 + .81 * i)];
          b.stroke(i % 2 ? s.skin.hair : '#864024', Array.from({ length: 10 }, (_, j) => {
            const t = j / 9;
            return [...lock(t), .019 - .018 * t ** 3];
          }), 16, 6, 1, s.shine);
        }
      });
    }
  },
  build(b, f) {
    for (const d of sides) {
      const cup = f.extra(b, d > 0 ? 'red' : 'blue', f.torso, [d * .087, .227, -.287], () => mug(b, d));
      f.extra(b, d > 0 ? 'steamRed' : 'steamBlue', cup, [0, .043, 0], () => vapor(b, d));
    }
  },
  animate(f, m) {
    const { item, red, blue, steamRed, steamBlue, pompom, strayL, strayR } = f.extras;
    const t = m.time, late = alone(t) * m.ride, heat = fire(t);
    const sway = m.motion * sin(t * .989);
    const x = .089 - .029 * m.touch;
    const y = .252 + .166 * m.lift;
    const z = -.287 - .071 * m.lift;
    red.position.set(x + .013 * late, y, z + .009 * late);
    blue.position.set(-x - .014 * late, y - .129 * late * m.lift, z + .047 * late * m.lift);
    item.position.copy(red.position).lerp(blue.position, .5);
    m.emission = .111 + .52 * heat - .061 * late;
    for (const d of sides) {
      const cup = d > 0 ? red : blue, steam = d > 0 ? steamRed : steamBlue;
      cup.rotation.set(-.044 + .019 * sway, -.081 * d, .016 * sway * d);
      steam.scale.setScalar((.103 + .89 * heat) * (d < 0 ? 1 - .974 * late : 1));
      steam.rotation.set(.043 * sway, .96 * t * d * m.motion, d * .421 * m.touch + .022 * sway, 'ZXY');
    }
    pompom.rotation.set(.093 - .42 * f.head.rotation.x, 0, -.161 + .081 * sway + f.swayZ);
    strayL.rotation.set(-.84 * f.head.rotation.x - .047 * sway, -.091, -.023 + f.swayZ);
    strayR.rotation.set(-.81 * f.head.rotation.x + .064 * sway, .103, .035 + f.swayZ);
  },
  hand(a, _item, m, { red, blue }) {
    const d = a.side, size = a.palmScale ?? 1;
    reach(a, d > 0 ? red : blue, [d * .091, -.013, .017], [-d * .03 * size, -.057 * size, 0],
      [1.983 + .086 * m.lift, d * .274, d * .101], .074);
    curl(a, .611, .516 - .04 * m.touch, .168);
  },
};
