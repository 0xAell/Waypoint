import { Vector3 } from 'three';
import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import { sides, tau, type Knot, type Point, type Sculpt } from '../../passengers/sculpt';
import { band, glint, gold } from '../../passengers/tailor';
import { curl } from './acting';
import { turnback } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const white = '#d0eff9', cyan = '#91dffb', iron = '#28283d', rose = '#be334d', wood = '#794841';
const flint = '#605469', ash = '#413344', amber = '#ff962e', silver = '#acb8c4', coal = '#202234';
const scratch = new Vector3();
const burn = (t: number) => smooth(12.61, 17.31, t) * (1 - smooth(24.93, 31.47, t));
const loss = (t: number) => smooth(36.73, 43.21, t) * (1 - smooth(58.71, 67.37, t)) +
  smooth(112.79, 122.13, t) * (1 - smooth(137.73, 149.31, t));
const blanket = (t: number) => smooth(61.37, 78.37, t) * (1 - smooth(91.93, 101.1, t)) + smooth(141.97, 161.11, t);

function post(b: Sculpt) {
  b.loft(wood, [[-.063, .018, .018], [-.057, .022, .022], [.052, .022, .022], [.063, .017, .017]], 12);
  for (let i = 0; i < 12; i++) {
    const a = i * tau / 12;
    b.stroke(i % 2 ? ash : flint, [[.021 * sin(a), -.051, .021 * cos(a), .0013],
      [.021 * sin(a), .051, .021 * cos(a), .0014]], 3, 5);
  }
  for (const d of sides) {
    band(b, iron, .059 * d, .024, .024, .017, 0, .002, 17);
    band(b, silver, .062 * d, .0241, .0241, .004, 0, .002, 17);
    b.box(iron, [0, d * .068, 0], [.031, .009, .029]);
  }
  b.box(flint, [0, .077, 0], [.047, .01, .041]);
  b.box(iron, [0, .084, 0], [.043, .007, .039]);
  b.box(rose, [0, .09, 0], [.027, .009, .024]);
}

function thorn(b: Sculpt) {
  const curve = (y: number) => .006 * sin(tau * y / .11);
  const stem: Knot[] = [];
  for (let j = 0; j <= 16; j++) {
    const y = .11 * j / 16;
    stem.push([curve(y), y, 0, .004 - .001 * j / 16]);
  }
  b.stroke(iron, stem, 23, 6);
  for (let i = 1; i <= 4; i++) {
    const d = i % 2 ? 1 : -1, y = .017 * i;
    b.stroke(white, [[curve(y), y, 0, .0021], [d * .021, y + .017, 0, .0004]], 5, 6);
  }
}

function aster(b: Sculpt) {
  for (let j = 0; j < 6; j++) {
    const a = j * tau / 6, x = cos(a), y = sin(a);
    const ray = (v: number, offset = 0): Point => [x * v + y * offset, y * v - x * offset, .231 * v];
    for (const d of sides) {
      for (const back of [false, true]) b.grid(j % 2 ? '#739cce' : '#92b2d1', 2, 7, (u, v) =>
        ray(.005 + .034 * v, .011 * u * sin(PI * v) * d), false, back);
      for (let i = 0; i < 4; i++) {
        const r = .015 + i * .0089;
        b.light(.96, () => b.stroke(cyan, [[...ray(r), .00131],
          [...ray(r + .0097, d * .0076), .00044]], 2, 5));
      }
    }
    b.stroke(white, [[...ray(.003), .0034], [...ray(.062), .00091]], 4, 6);
    b.light(1.81, () => b.bead(cyan, ray(.062), [.0024, .0024, .0037], 6));
  }
  b.light(1.47, () => b.bead(white, [0, 0, 0], [.0089, .0087, .0071], 8));
  b.rim(cyan, [0, 0, 0], .011, .011, .0016, 17);
}

function crossing(b: Sculpt) {
  b.box(wood, [0, 0, 0], [.0081, .0031, .056]);
  for (const d of sides) {
    b.box(iron, [0, .0079, d * .0247], [.008, .018, .0013], .0001);
    b.box(silver, [0, .0183, d * .0247], [.0086, .0017, .0017], .0002);
    b.box(rose, [0, .0093, d * .0251], [.0067, .0017, .0016], .0001);
  }
}

function blaze(b: Sculpt) {
  for (let i = -7; i <= 7; i++) {
    const x = i * .0106, y = .047 + .021 * sin(i * 3.47);
    b.light(1.14, () => b.stroke(rose, [[x, 0, 0, .008], [x + .007, .021, 0, .007],
      [x - .004, y * .74, .004, .005], [x, y, -.003, .00017]], 9, 5));
    b.light(2.07, () => b.stroke(amber, [[x, 0, .006, .007], [x + .004, .011, .007, .006],
      [x - .004, y * .76, .007, .00021]], 8, 6));
  }
}

export const welder: Part = {
  name: 'Vika Coal',
  seed: 2712,
  lamp: amber,
  secondLamp: ['starL', cyan],
  style: {
    scale: .984, head: [.764, .817, .782], breadth: .916, hunch: .089, seed: 7.22,
    skin: {
      base: '#ce9a84', flush: '#bd7266', crease: '#874c47', lips: '#984748', hair: '#5d4a5a',
      iris: '#4f8291', jaw: .951, aperture: .427, slant: -.061, arch: -.159, smile: .004,
      nose: .032, noseTip: -.037, brow: .011, detail: true,
    },
    cut: 'bob', shine: '#baa39f', outfit: 'quilt',
    wool: flint, trim: coal, cloth: rose, trousers: '#302b3e', leather: ash,
  },
  score: [
    [0, 'road'], [3.21, 'screen', .31], [7.41, 'window', .39], [10.47, 'hands', .56],
    [12.61, 'road', .61], [15.73, 'window', .81], [18.31, 'hands', .93],
    [21.67, 'screen', .67], [24.93, 'window', .59], [27.61, 'hands', .37],
    [31.47, 'rest', .16], [33.97, 'road', .31], [36.73, 'hands', .56],
    [39.11, 'window', .71], [43.21, 'hands', .86], [46.13, 'neighbor', .87],
    [48.41, 'screen', .59], [52.71, 'window', .54], [56.77, 'hands', .49],
    [58.71, 'road', .39], [61.37, 'screen', .44], [65.71, 'window', .29],
    [69.84, 'hands', .39], [73.13, 'rest', .17], [75.97, 'screen', .26],
    [79.71, 'road', .22], [84.47, 'window', .39], [88.77, 'neighbor', .51],
    [90.81, 'hands', .63], [94.73, 'screen', .31], [99.31, 'window', .49],
    [103.17, 'hands', .39], [106.47, 'road', .21], [109.73, 'screen', .36],
    [112.79, 'hands', .53], [115.64, 'window', .77], [119.11, 'screen', .66],
    [122.13, 'hands', .91], [125.03, 'neighbor', .93], [127.31, 'window', .75],
    [131.77, 'road', .63], [134.71, 'screen', .51], [137.73, 'hands', .74],
    [141.97, 'window', .81], [145.71, 'road', .39], [149.31, 'hands', .28],
    [153.11, 'rest', .17], [156.31, 'screen', .29], [161.11, 'window', .39],
    [165.73, 'neighbor', .47], [167.96, 'hands', .39], [171.13, 'screen', .29],
    [175.61, 'road', .17], [179.32, 'window', .25], [183.43, 'hands', .41],
    [187.11, 'screen', .24], [191.67, 'window', .33], [196.03, 'road', .22],
    [200.17, 'rest', .13], [202.81, 'window', .19],
  ],
  expression(m, at) {
    const low = blanket(m.time), fire = burn(m.time), up = loss(m.time);
    return {
      smile: -.19 - .311 * fire + .041 * up, lids: .18 * low + .13 * fire,
      brow: .261 * up - .24 * fire, lean: -.039 * low + .041 * fire, tilt: .08 * m.turn * low,
      pitch: at === 'hands' ? .06 + .1 * m.lift + .07 * up : -.061 * low,
    };
  },
  garment(b, m) {
    m.panel(ash, [[-.066, -.161, .161], [.22, -.149, .149], [.479, -.127, .127], [.55, -.076, .076]]);
    m.panel(coal, [[.073, -.123, .123], [.307, -.119, .119], [.394, -.091, .091]], .011);
    for (const d of sides) {
      m.seam(iron, [[d * .137, .141], [d * .112, .374], [d * .113, .533]], .023, .013);
      m.seam(white, [[d * .137, .141], [d * .112, .374], [d * .113, .533]], .0031, .037);
      m.seam(silver, [[d * .014, .201], [d * .147, .187]], .011, .031);
      m.seam(rose, [[d * .014, .23], [d * .147, .216]], .014, .031);
      for (let i = 0; i < 5; i++) m.stud(d * .112, .079 + i * .079, .0091, silver);
      b.place([d * .073, .357, m.front(d * .073, .357, .042)], [.12, -.291 * d, 0], () => {
        b.box(iron, [0, 0, 0], [.061, .072, .013]);
        for (const s of sides) b.box(silver, [s * .019, 0, -.006], [.006, .068, .004]);
        b.box(rose, [0, -.023, -.008], [.057, .009, .004]);
        b.bead(gold, [0, -.013, -.009], .0051, 8);
      });
    }
    m.seam(rose, [[0, .061], [0, .261], [0, .51]], .006, .043);
    b.loft(iron, [[.473, .117, .121], [.521, .139, .136], [.569, .119, .119],
      [.579, .099, .107]], 22);
    band(b, rose, .536, .14, .139, .031);
    band(b, silver, .561, .128, .129, .006);
  },
  crown(b) {
    b.place([0, .112, .013], [.117, 0, .033], () => {
      band(b, iron, 0, .209, .214, .044, 0, .023, 27);
      band(b, rose, .003, .21, .215, .012, 0, .006, 27);
      b.box(iron, [0, .007, -.214], [.033, .021, .017]);
      for (const d of sides) b.place([d * .074, .002, -.209], [-.23, -.21 * d, .03 * d], () => {
        b.bead(coal, [0, 0, 0], [.079, .066, .036], 13);
        b.bead('#275168', [0, 0, -.029], [.067, .049, .016], 13);
        b.rim(silver, [0, 0, -.031], .068, .053, .007, 23);
        b.stroke(white, [[-.043, .016, -.04, .0002], [-.021, .032, -.043, .004],
          [.017, .031, -.041, .0011]], 9, 5);
        b.bead(glint, [.041, -.011, -.041], .004, 6);
      });
    });
    for (const d of sides) b.bead(silver, [d * .179, -.043, 0], .009, 7);
  },
  cuff(b, a) {
    turnback(b, a, ash, silver);
    b.on(a.upper, () => {
      band(b, iron, -.144, .077, .081, .061, 0, .003, 17);
      band(b, rose, -.144, .078, .082, .024, 0, .003, 17);
      for (const d of sides) band(b, silver, -.144 + .021 * d, .078, .081, .007, 0, .003, 17);
    });
  },
  build(b, f, item) {
    for (const d of sides) {
      const side = d < 0 ? 'L' : 'R';
      const support = f.extra(b, 'post' + side, f.torso, [.111 * d, .264, -.26], () => post(b));
      f.extra(b, 'briar' + side, support, [0, .088, 0], () => thorn(b));
      f.extra(b, 'star' + side, support, [0, .137, 0], () => aster(b));
    }
    for (let j = -11; j <= 11; j++) f.extra(b, 'plank' + j, item, [j * .00851, .081, 0], () => crossing(b));
    f.extra(b, 'spark', item, [0, .083, 0], () => blaze(b));
    f.extra(b, 'snow', item, [0, .093, 0], () => {
      for (const d of sides) {
        for (let j = 0; j < 12; j++) {
          const a = tau * j / 12;
          b.bead(j % 3 ? white : cyan, [d * .111 + .011 * sin(a), -.003, .011 * cos(a)],
            [.0071, .006 + .006 * sin(17.13 * j) ** 2, .0081], 6);
        }
      }
    });
  },
  animate(f, m) {
    const { item, spark, snow } = f.extras;
    const t = m.time, k = loss(t), light = burn(t), frost = blanket(t), lift = m.lift;
    const swish = cos(1.731 * t) * m.motion;
    m.emission = .023 + .738 * light;
    m.secondEmission = .049 + .648 * k + .147 * frost;
    // Move the focus between the two blossoms as the stalks rise.
    const focus = .069 + .069 * k;
    item.position.set(-.013 * m.turn * m.ride, .218 + .121 * lift, -.271 - .036 * lift + m.tuck);
    item.rotation.set(-.071 - .071 * lift, -.167 * m.turn * m.ride, .023 * swish);
    item.position.add(scratch.set(0, focus, 0).applyQuaternion(item.quaternion));
    for (const d of sides) {
      const side = d < 0 ? 'L' : 'R';
      const post = f.extras['post' + side], stem = f.extras['briar' + side], star = f.extras['star' + side];
      post.position.copy(scratch.set(.111 * d, -focus, 0).applyQuaternion(item.quaternion)).add(item.position);
      post.quaternion.copy(item.quaternion);
      stem.scale.y = .431 + .567 * k;
      star.position.y = .088 + .11 * stem.scale.y;
      star.scale.setScalar(.17 + .89 * k);
      star.rotation.set(-.517 * (1 - k) - .239, -.887 * m.turn * m.ride + .291 * cos(.39 * t + d) * m.motion,
        .161 * m.motion * t + d);
    }
    // Each plank begins to fall at the instant its larger counterpart
    // outside leaves the structure. Keep all positions seekable.
    for (let j = -11; j <= 11; j++) {
      const p = f.extras['plank' + j];
      const start = 18.311 + .847 * Math.abs(j) + .147 * sin(3.317 * j);
      const q = Math.max(0, Math.min(1, (t - start) / 1.73));
      p.position.set(j * .00851 + q * q * .00311 * sin(j), .081 - focus - .1468 * q * q, .0141 * q * cos(7.91 * j));
      p.rotation.set(3.67 * q * sin(1.71 * j) * m.motion, .431 * q, 2.41 * q * cos(2.73 * j) * m.motion);
      p.scale.setScalar(Math.max(.001, 1 - smooth(.79, 1, q)));
    }
    spark.position.y = .083 - focus;
    spark.scale.set(Math.max(.001, light), Math.max(.001, light * (.93 + .13 * swish)), Math.max(.001, light));
    snow.position.y = .093 - focus;
    snow.scale.y = Math.max(.001, frost);
  },
  hand(a, _item, m, { postL, postR }) {
    const d = a.side, size = a.palmScale ?? 1;
    reach(a, d < 0 ? postL : postR, [d * .027, -.013, .0105],
      [-d * .033 * size, -.054 * size, 0], [1.598 + .041 * m.lift, d * .431, d * .137], .091);
    curl(a, .65, .65, -.61);
  },
};
