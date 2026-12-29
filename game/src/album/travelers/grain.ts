import type { Bone } from 'three';
import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import type { Figure } from '../../passengers/figure';
import { sides, tau, type Sculpt } from '../../passengers/sculpt';
import { band, glint, gold, hand } from '../../passengers/tailor';
import { curl, depth } from './acting';
import { pleats, turnback } from './needles';
import type { Part } from './part';

const { sin, cos } = Math;
const brass = '#c78a4a', sand = '#f7ae42', bone = '#ebe1c6', ivory = '#ffe4b3', ink = '#1e1830';
const rust = '#af282d', wine = '#631e2b', ash = '#4a3341', claret = '#892839';
const radius = .0519, throat = .00139, h = .0793, neck = .00413, rim = h + neck;
const dance = (t: number) => smooth(31.97, 44.61, t) * (1 - smooth(76.83, 84.79, t)) +
  smooth(104.93, 113.31, t) * (1 - smooth(141.81, 154.13, t));
const nod = (t: number) => smooth(96.91, 100.97, t) * (1 - smooth(104.91, 109.31, t));

function chamber(b: Sculpt, f: Figure, item: Bone, high: boolean) {
  const top = high ? rim : -neck, bottom = high ? neck : -rim;
  const outer = high ? radius : throat, inner = high ? throat : radius;
  const level = f.extra(b, high ? 'upper' : 'lower', item, [0, 0, 0], () => {
    b.light(.67, () => b.grid(ivory, 34, 1, (u, v) =>
      [outer * v * sin(u * tau), top, -outer * v * cos(u * tau), 1.21 - .25 * v], true, true));
  });
  // Only two rings are needed. The free surface and the top ring of the
  // sand belong to one joint. The base of each frustum never changes.
  b.flex(level, bottom, top, () => b.light(.41, () => {
    b.grid(sand, 34, 1, (u, v, i) => {
      const a = u * tau, r = inner + v * (outer - inner);
      return [r * sin(a), bottom + (top - bottom) * v, -r * cos(a),
        .79 + .24 * v + .08 * sin(i * 1.731)];
    }, true);
  }));
}

function sandglass(b: Sculpt) {
  for (const d of sides) {
    const y = .0873 * d;
    b.loft(ink, [[y - .0036, 0, 0], [y - .0036, .069, .069], [y, .071, .071],
      [y + .0036, .069, .069], [y + .0036, 0, 0]], 33);
    for (const s of sides) band(b, brass, y + s * .003, .071, .071, .0033, 0, .0037, 33);
    band(b, gold, .083 * d, .054, .054, .0019, 0, .0023, 31);
    for (let i = 0; i < 13; i++) {
      const a = i * tau / 13, x = cos(a), z = sin(a);
      b.stroke(brass, [[.0031 * x, .0031 * d, .0031 * z, .00051],
        [.0543 * x, d * .0838, .0543 * z, .00089]], 3, 5);
      b.bead(brass, [.064 * x, .0929 * d, .064 * z], .0041, 7);
    }
    b.box(ink, [.071 * d, y, 0], [.037, .011, .031]);
    for (const s of sides) b.stroke(brass, [[.045 * d, -.083, .049 * s, .0019],
      [.045 * d, .083, .049 * s, .0019]], 4, 6);
    b.place([d * .076, 0, 0], [0, 0, 0], () => {
      b.loft(ash, [[-.089, .011, .011], [-.081, .017, .017], [.081, .017, .017],
        [.089, .011, .011]], 13);
      for (const s of sides) {
        band(b, brass, .073 * s, .018, .018, .011, 0, .002, 17);
        band(b, rust, .063 * s, .017, .017, .0041, 0, .002, 17);
      }
    });
  }
}

function fan(b: Sculpt) {
  for (let i = -6; i <= 6; i++) {
    const a = .189 * i, r = .191 - .009 * Math.abs(i);
    b.place([0, 0, 0], [-.021, 0, a], () => {
      b.stroke(gold, [[0, 0, 0, .005], [0, r, 0, .0013]], 4, 6);
      b.bead(i % 2 === 0 ? ivory : rust, [0, r * .69, 0], [.0123, r * .293, .007], 9);
      b.bead(glint, [0, r * .95, .006], .0051, 6);
      b.bead(ink, [0, r * .79, -.006], [.0061, .013, .0022], 7);
    });
  }
}

export const waltzer: Part = {
  name: 'Nera Voss',
  seed: 1568,
  lamp: sand,
  glass: {
    name: 'Minute glass',
    profile: [[.0541, -rim], [.0539, -.081], [.0051, -.0061], [.0031, -.0021],
      [.0031, .0021], [.0051, .0061], [.0539, .081], [.0541, rim]],
  },
  style: {
    scale: .97, head: [.757, .816, .783], breadth: .894, hunch: .037, seed: 4.701,
    skin: {
      base: '#edb395', flush: '#cd6b59', crease: '#8e4c45', lips: '#a62e33', hair: '#2a1927',
      iris: '#658c83', jaw: .943, aperture: .472, slant: .091, arch: -.217,
      nose: .031, noseTip: -.033, brow: .0086, detail: true,
    },
    cut: 'sweep', shine: '#84413c', outfit: 'blazer',
    wool: claret, trim: ink, cloth: gold, trousers: ink, leather: wine,
  },
  score: [
    [0, 'road'], [4.37, 'screen', .13], [8.21, 'window', .24], [11.71, 'neighbor', .38],
    [13.86, 'hands', .51], [16.01, 'screen', .39], [19.81, 'hands', .64], [22.17, 'window', .45],
    [26.31, 'road', .27], [29.11, 'screen', .41], [31.97, 'hands', .67],
    [35.13, 'neighbor', .81], [37.17, 'window', .64], [40.63, 'hands', .86],
    [44.61, 'window', .81], [48.73, 'screen', .54], [52.31, 'road', .31],
    [56.48, 'hands', .55], [59.17, 'window', .73], [63.06, 'neighbor', .81],
    [65.31, 'screen', .51], [69.51, 'road', .39], [72.81, 'window', .59],
    [76.83, 'hands', .67], [79.31, 'screen', .48], [82.47, 'rest', .24],
    [84.79, 'window', .33], [88.49, 'hands', .49], [91.18, 'road', .36],
    [94.19, 'screen', .49], [96.91, 'hands', .63], [100.97, 'neighbor', .88],
    [103.17, 'window', .77], [106.49, 'hands', .91], [109.31, 'road', .47],
    [113.31, 'screen', .53], [117.69, 'window', .71], [121.66, 'neighbor', .81],
    [123.91, 'hands', .87], [127.71, 'screen', .59], [132.23, 'window', .73],
    [135.97, 'hands', .93], [139.11, 'road', .84], [141.83, 'hands', .81],
    [144.91, 'rest', .49], [147.81, 'window', .35], [151.33, 'screen', .29],
    [154.13, 'neighbor', .36], [156.47, 'road', .29], [160.13, 'hands', .26],
    [163.19, 'window', .21], [168.17, 'screen', .13], [172.31, 'rest'],
  ],
  expression(m, at) {
    const t = m.time, hold = nod(t), turn = dance(t) * m.motion;
    return {
      pitch: at === 'hands' ? .09 * m.lift : -.143 * hold, tilt: .113 * sin(.917 * t) * turn,
      lean: -.029 * hold, lids: .137 * hold, brow: .214 * turn, smile: .131 * turn - .119 * smooth(141.83, 154.13, t),
    };
  },
  garment(b, m) {
    m.panel(ink, [[-.071, -.161, .161], [.169, -.141, .141], [.423, -.147, .147], [.516, -.111, .111]]);
    for (const d of sides) {
      m.seam(wine, [[d * .121, .071], [d * .061, .27], [d * .13, .477]], .031, .011);
      m.seam(gold, [[d * .121, .071], [d * .061, .27], [d * .13, .477]], .0024, .043);
      for (let i = 0; i < 7; i++) {
        const x = .034 * d, y = .14 + .041 * i;
        m.stud(x, y, .0067, brass);
        m.seam(i % 2 ? gold : rust, [[x, y], [0, y + .015], [-x, y + .029]], .0021, .024);
      }
      b.place([d * .141, .489, -.069], [.21, -.49 * d, 0], () => {
        b.bead(wine, [0, .039, 0], [.067, .031, .069], 13);
        for (let i = 0; i < 7; i++) {
          const a = i * .341;
          const x = .057 * sin(a) * d, z = -.066 * cos(a);
          b.stroke(brass, [[x, .037, z, .003], [x, -.021, z, .002]], 3, 5);
          b.bead(ivory, [x, -.021, z], [.005, .011, .005], 7);
        }
      });
    }
    b.loft(ink, [[.461, .126, .129], [.517, .132, .131], [.563, .097, .097]], 19);
    band(b, rust, .531, .129, .124, .026);
    band(b, brass, .546, .117, .119, .006);
    b.bead(sand, [0, .533, -.128], [.0111, .017, .009], 8);
  },
  drape(b, f) {
    pleats(b, f, [ink, wine, claret, gold], .678);
  },
  crown(b) {
    b.place([0, .171, .054], [-.541, -.237, .099], () => fan(b));
    for (const d of sides) {
      b.rim(brass, [d * .172, -.063, .017], .014, .031, .003, 17);
      b.bead(glint, [d * .172, -.093, .017], .0089, 7);
    }
  },
  glove(b, _f, a) {
    hand(b, a.side, bone, false, a.palmScale, false, a.thumb, a.fingers, undefined, a.index);
  },
  cuff(b, a) {
    turnback(b, a, ivory, gold);
    b.on(a.elbow, () => {
      band(b, bone, -.122, .063, .063, .069);
      band(b, rust, -.141, .065, .065, .011);
    });
    b.on(a.wrist, () => b.loft(bone, [
      [-.016, .026, .031], [-.011, .038, .041], [-.006, .042, .043],
      [.011, .043, .044], [.023, .041, .041], [.034, .026, .027], [.034, 0, 0],
    ], 17));
  },
  build(b, f, item) {
    sandglass(b);
    f.extra(b, 'leftHold', f.torso, [0, 0, 0], () => {});
    f.extra(b, 'rightHold', f.torso, [0, 0, 0], () => {});
    chamber(b, f, item, true);
    chamber(b, f, item, false);
    for (let j = 0; j < 51; j++) {
      f.extra(b, 'grain' + j, item, [0, 0, 0], () => b.light(1.31, () => b.bead(ivory, [0, 0, 0], .00087, 5)));
    }
  },
  animate(f, m) {
    const { item, upper, lower } = f.extras;
    const t = m.time, waltz = dance(t), sway = waltz * m.motion, bow = nod(t);
    const turn = sin(.917 * t) * sway;
    m.emission = .239 + .307 * waltz + .178 * bow;
    item.position.set(.011 * m.turn * m.ride + .018 * turn, .249 + .131 * m.lift, depth(m, .269, .347, .36));
    item.rotation.set(-.051 - .033 * m.lift, -.537 * m.turn * m.ride + .173 * turn, .041 * turn);
    // As the glass turns towards the window, each glove slides partway
    // round its cylindrical post instead of wrenching the wrist.
    for (const d of sides) {
      const hold = d < 0 ? f.extras.leftHold : f.extras.rightHold;
      hold.position.set(.076 * d, 0, 0).applyQuaternion(item.quaternion).add(item.position);
      hold.quaternion.copy(item.quaternion);
      hold.rotateY(-.91 * item.rotation.y);
    }
    // Two complementary frusta with a nonzero throat. Evaluate the radius
    // from volume, so a seek neither creates nor removes sand.
    const portion = 1 - Math.max(0, Math.min(1, (t - 16.01) / (141.83 - 16.01)));
    const line = Math.cbrt(throat ** 3 + portion * (radius ** 3 - throat ** 3));
    const height = h * (line - throat) / (radius - throat);
    upper.scale.set(line / radius, 1, line / radius);
    lower.scale.set(line / throat, 1, line / throat);
    upper.position.y = height - h;
    lower.position.y = -height;
    const flow = smooth(15.91, 16.63, t) * (1 - smooth(141.41, 142.31, t));
    for (let j = 0; j < 51; j++) {
      const grain = f.extras['grain' + j];
      const q = (t * 1.171 + j / 51) % 1;
      const d = .00103 + .0011 * q * q;
      grain.position.set(d * cos(j * 7.913), neck - (2 * neck + height) * q * q, d * sin(j * 7.913));
      grain.scale.setScalar(Math.max(.001, flow));
    }
  },
  hand(a, _item, m, { leftHold, rightHold }) {
    const d = a.side, size = a.palmScale ?? 1;
    const passing = .019 * (1 - 2 * nod(m.time)) + .0081 * dance(m.time) * sin(1.31 * m.time) * m.motion;
    reach(a, d < 0 ? leftHold : rightHold, [d * .021, -.013 + d * passing, .009],
      [-.033 * d * size, -.054 * size, 0], [1.598 + .027 * m.lift, d * .431, d * .137], .091);
    curl(a, .79, .79, -.61);
  },
};
