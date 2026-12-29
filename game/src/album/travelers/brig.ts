import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import { lock } from '../../passengers/portrait';
import { sides, tau, type Point, type Sculpt, type Side } from '../../passengers/sculpt';
import { band, glint, gold } from '../../passengers/tailor';
import { curl, depth } from './acting';
import { pleats, turnback } from './needles';
import type { Part } from './part';

const { PI, cos, sin } = Math;
const plum = '#342943', black = '#19182c', blue = '#225766', silk = '#38aaa5';
const salt = '#cbfff1', pearl = '#f8e6de', violet = '#b998dd', oak = '#754338';
// Depth of each scale at its position on Mara's sculpted cheek.
const cheek = [.164, .152, .136, .114, .154, .144, .13, .1074];
const haunting = (t: number) => smooth(66.47, 78.19, t) * (1 - smooth(98, 118, t)) + smooth(146, 167.41, t);
const sinking = (t: number) => smooth(163.65, 189.64, t);

function hull(b: Sculpt) {
  b.loft(oak, [[-.014, .042, .009], [-.01, .054, .017], [.002, .068, .023],
    [.011, .071, .022], [.014, .068, .021], [.014, 0, 0]], 18);
  band(b, gold, .009, .072, .024, .003, 0, .002, 24);
  b.box(black, [-.047, .019, 0], [.025, .013, .021]);
  for (const d of sides) {
    for (let j = 0; j < 8; j++) {
      const x = j * .014 - .049;
      b.light(.84, () => b.bead('#ffbf74', [x, .002, d * .023 * Math.sqrt(1 - (x / .068) ** 2)], .0019, 5));
    }
    b.stroke('#a17446', [[.026 * d, .088, 0, .0009], [.045 * d, .048, .012, .0008],
      [.062 * d, .015, .01, .00065]], 5, 4);
    b.stroke(black, [[.023 * d, .096, 0, .0006], [.013 * d, .066, -.009, .00055],
      [.012 * d, .013, -.015, .00071]], 5, 4);
  }
  b.stroke(oak, [[.051, .012, 0, .0021], [.066, .016, 0, .0017], [.087, .023, 0, .0012]], 4, 6);
  b.grid(black, 3, 5, (u, v) => [.026 + .055 * u * (1 - v), .021 + .047 * v, sin(u * PI) * .006], false, true);
}

function canvas(b: Sculpt, d: Side) {
  const height = d > 0 ? .102 : .091;
  b.loft(oak, [[0, .0027, .0027], [height, .0012, .0012]], 6);
  b.bead(glint, [0, height, 0], .0021, 6);
  for (let j = 0; j < 2; j++) {
    const w = j ? .016 : .021;
    const y = height * (.54 + j * .343);
    const h = height * (.34 - j * .068);
    b.box(oak, [0, y, 0], [2.39 * w, .0018, .0018]);
    for (const k of sides) b.grid(j ? plum : black, 11, 7, (u, v) => [
      (u - .5) * w * (2.37 - .43 * v), y - h * (1 - v) + .004 * sin(PI * u) * (1 - v),
      .0024 + .011 * sin(PI * v) + .0021 * cos(PI * 3 * u) + k * .00048,
      .71 + .49 * v + .21 * cos(tau * 3 * u),
    ], false, k > 0);
    b.stroke(gold, [[-w, y, .004, .0008], [-w * 1.09, y - h * .5, .016, .00071],
      [-w * 1.14, y - h, .004, .00041]], 5, 4);
    if (!j) b.light(.65, () => {
      b.rim(salt, [0, y - .014, .016], .0068, .0068, .001, 16);
      b.bead(silk, [0, y - .014, .016], .0027, 7);
    });
  }
  b.grid(d > 0 ? silk : violet, 7, 2, (u, v) => [u * -.026, height - .002 - (1 - v) * .006 + .003 * sin(u * 6),
    -.002 + .002 * cos(u * 8)], false, false);
}

/** Loose threads, lit from within. The same split fan appears in the
 * crest of sea glass and the trailing edge of her rain sleeves. */
function fin(b: Sculpt, side: Side, torn: boolean) {
  const wing = (u: number, v: number): Point => {
    const edge = sin(PI * .923 * u);
    return [side * (.068 * u + .005 * edge), .051 * u + .013 * sin(u * 3.68) + (v - .5) * edge * .048,
      .004 * sin(u * 4.83) + edge * .006 * sin(v * 6.33)];
  };
  for (const d of sides) b.grid(blue, 17, 8, (u, v, _i, j) => {
    const [x, y, z] = wing(u, v);
    return [x, y, z + .00021 * d, .76 + .3 * u + .31 * v, j === 0 ? violet : u < .36 ? blue : silk];
  }, false, side === d);
  b.light(.87, () => {
    for (let k = 0; k <= 5; k++) b.stroke(k % 2 ? violet : salt,
      Array.from({ length: 7 }, (_, j) => {
        const [x, y, z] = wing(j / 6, k / 5);
        return [x, y, z + .00081, .00121 - .00011 * j];
      }), 8, 4);
    if (torn) for (let j = 0; j < 5; j++) {
      const [x, y, z] = wing(.41 + j * .1, .046);
      b.stroke(pearl, [[x, y, z, .001], [x + .003 * side, y - .011, z - .002, .00065],
        [x + .005 * side, y - .019 - .008 * cos(3.7 * j), z + .001, .00021]], 5, 4);
    }
  });
}

export const brig: Part = {
  closeup: { lift: .044 },
  name: 'Mara Kest',
  seed: 10149,
  lamp: '#58f9df',
  style: {
    scale: .954, head: [.747, .784, .739], breadth: .836, hunch: .061, seed: 3.697,
    skin: {
      base: '#bc968c', flush: '#be6172', crease: '#683a53', lips: '#853457', hair: '#241e36',
      iris: '#25877b', jaw: .893, aperture: .409, slant: .092, arch: -.141, smile: -.002,
      nose: .031, noseTip: -.031, brow: .0071, detail: true,
    },
    cut: 'bun', shine: '#716391', outfit: 'blazer',
    wool: '#202139', trim: '#325967', cloth: '#3d989b', trousers: '#2c2d48', leather: '#29213a',
  },
  score: [
    [0, 'road'], [5.36, 'screen'], [11.23, 'window', .19], [15.77, 'hands', .48, .42],
    [19.04, 'screen', .28], [24.26, 'window', .14], [28.91, 'road', .33], [32.39, 'hands', .74, .53],
    [37.7, 'screen', .48], [42.34, 'window', .38], [47.29, 'neighbor', .54], [49.28, 'screen', .4],
    [53.13, 'hands', .64, .61], [57.24, 'window', .6], [62.78, 'screen', .51],
    [66.41, 'hands', .89, .81], [70.66, 'window', .83], [74.63, 'hands', .98, .86],
    [78.17, 'neighbor', .99, .57], [80.46, 'window', .95], [85.78, 'screen', .8],
    [90.41, 'hands', .77, .62], [93.66, 'rest', .48], [95.22, 'screen', .4], [100.46, 'window'],
    [104.8, 'hands', .54], [108.62, 'road', .27], [112.17, 'screen'], [119.3, 'window', .43, .19],
    [124.94, 'hands', .68, .39], [128.64, 'road', .47], [131.46, 'screen', .31],
    [137.33, 'window', .39], [141.42, 'screen', .62], [146.09, 'hands', .81, .59],
    [150.06, 'window', .8], [154.89, 'screen', .58], [160.26, 'hands', .88, .92],
    [163.64, 'road', .71], [165.15, 'window', .97], [169.57, 'hands', 1, .71],
    [173.16, 'neighbor', .94, .81], [175.92, 'screen', .74], [179.82, 'window', .91],
    [185.37, 'hands', 1, .83], [189.59, 'window', .97], [192.81, 'hands', 1, .92],
    [196.91, 'rest', .98], [199.01, 'neighbor', .95], [201.06, 'screen', .45],
    [206.81, 'window', .38], [211.46, 'hands', .57, .48], [215.69, 'road', .19], [218.98, 'window'],
  ],
  expression(m, at) {
    const haunt = haunting(m.time), sink = sinking(m.time);
    const rocking = sin(m.time * .86) * m.motion;
    return { tilt: .054 * rocking + .061 * sink, pitch: at === 'hands' ? .093 * haunt : .038 * haunt,
      lids: .16 * sink, smile: -.226 - .15 * sink, brow: .207 * haunt, lean: .024 * sink };
  },
  garment(b, m, s) {
    m.panel(plum, [[.014, -.068, .068], [.24, -.09, .09], [.427, -.124, .124], [.537, -.085, .085]]);
    // A salt-stained sailor collar and a loose, irregular string of pearls.
    for (const d of sides) {
      m.panel(s.trim, [[.212, 0, 0], [.292, d * .023, d * .054],
        [.443, d * .067, d * .135], [.516, d * .058, d * .157], [.551, d * .071, d * .117]], .014);
      for (const i of [0, 1]) m.seam(i ? violet : silk,
        [[d * .007, .232 + .026 * i], [d * .046, .312 + .026 * i],
          [d * (.109 - .013 * i), .425], [d * (.148 - .02 * i), .513]], .0026, .023);
      for (let i = 0; i < 12; i++) {
        const v = i / 11, x = d * (.007 + .067 * v), y = .39 + .158 * v ** 1.46;
        b.bead(i % 4 ? pearl : salt, [x, y, m.front(x, y, .027)], .0068 + .0013 * sin(i * 3.89), 8);
      }
      m.seam('#9d95a9', [[0, .389], [.033 * d, .43], [.054 * d, .481], [.073 * d, .55]], .0015, .026);
      m.seam('#414969', [[.134 * d, -.031], [.085 * d, .079], [.059 * d, .221]], .005);
    }
    for (let i = 0; i < 4; i++) m.stud(0, .028 + .058 * i, .0093, '#a894a9');
    b.place([0, .361, m.front(0, .361, .026)], [.059, 0, 0], () => b.metal(() => {
      b.rim('#b1949b', [0, 0, 0], .021, .026, .0032, 16);
      b.bead(silk, [0, 0, 0], [.018, .021, .008], 14);
      b.bead(glint, [-.006, .009, -.007], .0028, 7);
    }));
    band(b, black, .593, .097, .092, .046, 0, .012);
    band(b, s.cloth, .604, .098, .093, .006, 0, .007);
  },
  drape(b, f) {
    pleats(b, f, [black, plum, '#2a3853', '#58979a'], .693);
  },
  cuff(b, a, s) {
    turnback(b, a, s.trim, '#ddc6cd');
    b.on(a.elbow, () => {
      b.place([a.side * .044, -.158, .018], [.17, -a.side * .87, -.16 * a.side], () => fin(b, a.side, false),
        [.71, .71, .71]);
      for (let j = 0; j < 4; j++) band(b, j % 2 ? s.trim : plum, -.081 - j * .017, .061, .062, .006, .004);
    });
  },
  crown(b, f, s) {
    for (const d of sides) {
      const h = s.skin.hair;
      lock(b, h, s.shine, [[.041 * d, .158, -.149, .012], [.122 * d, .137, -.117, .032],
        [.168 * d, .058, -.074, .021], [.145 * d, -.035, -.109, .014],
        [.171 * d, -.081, -.059, .009], [.168 * d, -.047, -.043, .001]]);
      // Flat scales follow the curve of the cheekbone. A thread of
      // pearl comes loose from the fan whenever she looks out to sea.
      for (let i = 0; i < 8; i++) {
        const x = .098 + .012 * (i % 4), y = -.038 - .013 * (i >> 2) + .005 * sin(i * 1.28);
        b.place([x * d, y, -cheek[i]], [.123, -.923 * d, .372], () =>
          b.bead(i % 3 ? silk : violet, [0, 0, 0], [.0068, .0045, .0023], 7));
      }
      b.place([.181 * d, -.014, .019], [0, -d * .77, -.11 * d], () =>
        fin(b, d, false), [.93, 1.29, 1]);
      f.extra(b, d < 0 ? 'dropL' : 'dropR', f.head, [.185 * d, -.05, .001], () => {
        b.rim('#c4acbd', [0, -.021, 0], .011, .026, .002, 14);
        for (let j = 0; j < 3; j++) b.bead(j === 2 ? pearl : salt, [0, -.046 - .012 * j, 0], .006 + .0018 * j);
      });
    }
    b.place([-.151, .144, -.104], [.13, 1.08, .151], () => {
      for (let j = 0; j < 9; j++) {
        const v = j / 8;
        const angle = (v - .5) * 1.84;
        b.place([0, 0, 0], [-.33, 0, angle], () => {
          const h = .073 + .017 * cos(3.6 * v + .617);
          b.bead(j % 2 ? '#3f778f' : '#56537b', [0, h * .57, 0], [.009, h * .58, .006], 9);
          b.bead(j % 2 ? salt : violet, [0, h, -.005], .0048, 8);
        });
      }
      b.rim('#bd95ac', [0, 0, -.008], .026, .026, .003, 19);
      b.bead(pearl, [0, 0, -.012], [.015, .015, .009], 12);
    });
  },
  build(b, f, item) {
    // Dark enamel tide pool with a copper foot.
    b.loft(black, [[-.029, 0, 0], [-.027, .091, .053], [-.018, .105, .063], [.019, .106, .064],
      [.026, .099, .059], [.024, 0, 0]], 36);
    for (const d of sides) band(b, gold, .019 * d, .106, .065, .005, 0, .002, 36);
    b.bead(blue, [0, .023, 0], [.099, .004, .059], 31);
    b.light(.78, () => {
      for (let i = 0; i < 7; i++) {
        const z = .014 * (i - 3);
        b.stroke(i % 2 ? silk : '#7597ae', Array.from({ length: 11 }, (_, j) =>
          [(j - 5) * (.017 - .00053 * Math.abs(i - 3)), .026 + .001 * sin(j + i),
            z + .003 * sin(j * 2.41 + i), .00089]), 15, 4);
      }
    });
    const boat = f.extra(b, 'brig', item, [0, .038, .014], () => hull(b));
    const tail = f.extra(b, 'silk', item, [-.007, .026, -.022], () => {
      b.loft('#288b88', [[0, .029, .022], [.025, .022, .014, .006, -.012], [.052, .016, .012, .009, -.004],
        [.076, .011, .009, .004, .011], [.095, .007, .007, 0, .015]], 13);
      for (let i = 0; i < 4; i++) b.stroke(i % 2 ? salt : silk, [
        [(i - 1.5) * .007, 0, .021, .00082], [-.012 + .006 * (i - 1.5), .025, .02, .0011],
        [.003 * i, .063, .019, .00089], [.015, .094, .005, .00061]], 13, 4);
    });
    for (const d of sides) {
      f.extra(b, d > 0 ? 'sailF' : 'sailB', boat, [d * .022, .013, 0], () => canvas(b, d));
      f.extra(b, d > 0 ? 'silkR' : 'silkL', tail, [.015, .093, 0], () => fin(b, d, true));
    }
    f.extra(b, 'spark', tail, [.011, .083, .024], () => {});
  },
  animate(f, m) {
    const { item, brig, silk, silkL, silkR, sailF, sailB, dropL, dropR } = f.extras;
    const t = m.time;
    const haunt = haunting(t), fall = sinking(t);
    const swell = .11 + .64 * haunt + .27 * smooth(186.75, 190.43, t);
    const pitch = m.motion * sin(t * .886), roll = m.motion * cos(t * .577);
    m.emission = .11 + .74 * haunt + .13 * fall;
    dropL.rotation.set(-f.head.rotation.x + .06 * pitch, 0, .057 + f.swayZ);
    dropR.rotation.set(-f.head.rotation.x - .06 * pitch, 0, -.057 + f.swayZ);
    brig.position.y = .04 + .0021 * pitch - .026 * fall;
    brig.rotation.set(.047 * pitch + .274 * fall, .031 * roll, .057 * roll - .268 * fall);
    sailF.rotation.y = -.071 + .067 * pitch;
    sailB.rotation.y = -.076 + .08 * roll;
    silk.scale.set(swell, swell, .81 + .16 * swell);
    silk.rotation.set(-.16 * fall + .031 * pitch, -.058 - .071 * roll, .091 + .071 * pitch);
    silkL.rotation.y = -.14 + .19 * roll;
    silkR.rotation.y = .19 - .26 * pitch;
    item.position.set(-m.turn * (.006 + .017 * m.lift), .219 + .154 * m.lift - .006 * m.ride,
      depth(m, .263, .301, .348));
    item.rotation.set(-.048 - .148 * m.lift, -.037 - .521 * m.turn * m.lift, -.043 * m.turn + .017 * roll);
  },
  hand(a, item, m) {
    const d = a.side, s = a.palmScale ?? 1;
    const trace = d > 0 ? m.touch : 0;
    reach(a, item, [d * (.1254 + .002 * m.lift), -.013 + .014 * trace, .005 + .01 * trace],
      [-d * .029 * s, -.055 * s, 0], [1.59 + .43 * m.lift, d * .344, d * .136], .083);
    curl(a, .564 - .116 * trace, .491 - .252 * trace, .18);
  },
};
