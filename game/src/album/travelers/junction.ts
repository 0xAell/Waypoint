import { Vector3 } from 'three';
import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import type { Figure } from '../../passengers/figure';
import { sides, tau, type Sculpt } from '../../passengers/sculpt';
import { band, gold, glint } from '../../passengers/tailor';
import { curl } from './acting';
import { turnback } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const iron = '#25313e', enamel = '#346750', olive = '#4d745b', felt = '#273847', piping = '#adc1a9';
const brick = '#a83d29', coral = '#ce5032', hide = '#6c3b2a', runner = '#462d25', maize = '#ffc65c';
const cream = '#f6dfad', brass = '#aa6734';
const inStation = (t: number) => smooth(39.93, 48.36, t) * (1 - smooth(55.41, 62.31, t)) +
  smooth(106.46, 112.31, t) * (1 - smooth(119.13, 136.27, t));
const express = (t: number) => smooth(159.41, 164.11, t) * (1 - smooth(189.32, 197.1, t));

function wings(b: Sculpt) {
  for (const d of sides) {
    for (let j = 0; j < 3; j++) {
      const y = -.012 + .011 * j;
      const x = d * (.047 + .006 * j);
      b.stroke(j % 2 ? gold : glint, [[0, y - .003, 0, .0044], [d * .03, y, 0, .0041], [x, y + .013, .004, .0006]], 7, 5);
    }
  }
  b.bead(enamel, [0, 0, -.002], [.022, .022, .007], 13);
  b.rim(gold, [0, 0, -.008], .02, .02, .0027, 16);
  b.bead(glint, [0, 0, -.011], [.008, .011, .004], 9);
}

function backpack(b: Sculpt) {
  // Soft-sided red case with a stitched fold where each strap bends
  // round the corners. The reverse catches the light from the window.
  const corner = (x: number) => Math.sign(x) * Math.abs(x) ** .54;
  b.grid(coral, 32, 24, (u, v, i, j) => {
    const a = tau * u;
    const r = (1 - (1 - v) ** 27) * (1 - v ** 11);
    const w = .116 + .003 * sin(7 * a + 3.47 * v);
    return [w * r * corner(sin(a)), -.121 + .258 * v,
      -.064 * r * corner(cos(a)), .85 + .14 * v + .041 * sin(a * 9 + 6.26 * v),
      (j === 2 || j === 21 || i % 8 === 4) ? brick : coral];
  }, true);
  b.box(brick, [0, -.04, -.066], [.179, .107, .033]);
  b.box(coral, [0, -.047, -.071], [.175, .087, .031]);
  b.box(hide, [0, .002, -.078], [.179, .026, .019]);
  b.box(gold, [0, -.009, -.092], [.029, .019, .009]);
  for (const d of sides) {
    const x = .075 * d;
    for (const z of [.056, -.056]) {
      b.box(hide, [x, -.016, z], [.022, .187, .017]);
      const row = Math.sign(z) * .066;
      b.stroke(cream, [[x - .006, -.107, row, .0007], [x - .006, .077, row, .0008]], 2, 4);
    }
    b.stroke(runner, [[x, .064, .061, .01], [x, .102, .046, .012], [x, .13, 0, .012],
      [x, .106, -.047, .012], [x, .074, -.061, .01]], 13, 6);
    b.metal(() => {
      b.box(brass, [x, .069, -.07], [.032, .018, .009]);
      b.box(glint, [x, .069, -.077], [.021, .009, .006]);
      b.bead(gold, [x, .06, .068], .005, 7);
    });
  }
  b.stroke(runner, [[-.047, .124, .007, .009], [-.035, .16, .009, .008],
    [.032, .164, .007, .008], [.047, .12, .009, .009]], 13, 7);
  b.metal(() => b.rim(gold, [.047, .116, .048], .009, .011, .0022, 12));
}

function watch(b: Sculpt) {
  b.bead(brass, [0, 0, -.003], [.051, .051, .012], 28);
  b.bead(enamel, [0, 0, -.007], [.046, .046, .011], 22);
  b.bead(gold, [0, 0, -.011], [.038, .038, .009], 18);
  b.metal(() => {
    for (const d of sides) b.rim(gold, [0, 0, .006 * d], .048, .048, .0031, 32);
    b.rim(glint, [0, 0, .009], .045, .045, .0017, 32);
    b.rim(gold, [.043, -.027, 0], .006, .007, .0019, 9);
    b.bead(gold, [0, .053, 0], [.007, .004, .005], 9);
  });
  b.light(.48, () => b.bead(cream, [0, 0, .006], [.045, .045, .0033], 24));
  for (let i = 0; i < 60; i++) {
    const a = tau * i / 60;
    b.place([.0383 * sin(a), .0383 * cos(a), .0096], [0, 0, -a], () => {
      b.box(i % 5 ? brass : i % 15 ? iron : enamel, [0, 0, 0], [i % 5 ? .0008 : .0023, i % 5 ? .0034 : .0087, .0012]);
    });
  }
  b.bead(coral, [0, 0, .015], .0034, 7);
}

// The watch and the rucksack move in separate hands. Fit a fixed length of
// chain between the two clasps, bowed outwards over the leather straps.
const links = 16, length = .253;
const from = new Vector3(), to = new Vector3(), across = new Vector3(), down = new Vector3();
const up = new Vector3(0, 1, 0), last = new Vector3(), point = new Vector3(), delta = new Vector3();
function chain(f: Figure) {
  const { item, rucksack } = f.extras;
  from.set(.043, -.027, 0).applyQuaternion(item.quaternion).add(item.position);
  to.set(.047, .116, .048).applyQuaternion(rucksack.quaternion).add(rucksack.position);
  const span = across.subVectors(to, from).length();
  across.normalize();
  down.set(0, -1, .37);
  down.addScaledVector(across, -down.dot(across)).normalize();
  let lo = .0001, hi = PI;
  for (let n = 0; n < 13; n++) {
    const angle = .5 * (lo + hi);
    if (sin(angle) * length < span * angle) hi = angle;
    else lo = angle;
  }
  const radius = .5 * span / sin(hi);
  last.copy(from);
  for (let i = 0; i < links; i++) {
    const a = hi * (2 * (i + 1) / links - 1);
    point.copy(from).addScaledVector(across, span * .5 + radius * sin(a))
      .addScaledVector(down, radius * (cos(a) - cos(hi)));
    const link = f.extras['link' + i];
    link.position.copy(point).lerp(last, .5);
    link.scale.y = delta.subVectors(point, last).length() / .016;
    link.quaternion.setFromUnitVectors(up, delta.normalize());
    last.copy(point);
  }
}

export const junction: Part = {
  name: 'Ivo Beech',
  seed: 4283,
  lamp: '#f4bd7c',
  style: {
    scale: 1.011, head: [.756, .786, .794], breadth: .964, hunch: .069, seed: 2.199,
    skin: {
      base: '#b16e43', flush: '#a94a34', crease: '#682f23', lips: '#914030', hair: '#291f21',
      iris: '#328478', jaw: 1.069, aperture: .407, slant: -.052, arch: -.088, smile: .003,
      nose: .044, noseTip: -.042, brow: .013, detail: true, beard: .67, freckles: true,
    },
    cut: 'fade', shine: '#86452d', outfit: 'pea',
    wool: '#324456', trim: enamel, cloth: maize, trousers: '#453d3e', leather: runner,
  },
  score: [
    [0, 'road'], [4.4, 'hands', .18], [7.46, 'window', .15], [11.47, 'hands', .66, .42],
    [14.53, 'window', .63], [18.45, 'screen', .09], [23.26, 'road'], [26.33, 'window', .25],
    [31.75, 'screen'], [35.32, 'hands', .62, .11], [37.93, 'window', .55], [41.14, 'screen', .47],
    [44.46, 'hands', .8, .28], [47.57, 'window', .86], [49.24, 'hands', 1, .55],
    [52.73, 'neighbor', .94, .81], [54.53, 'window', .68], [58.64, 'road', .18],
    [61.72, 'screen'], [66.01, 'hands', .73, .23], [68.31, 'window', .41],
    [71.41, 'screen', .16], [76.64, 'rest'], [78.84, 'window'], [83.48, 'screen'],
    [88.21, 'hands', .69, .47], [91.91, 'neighbor', .64], [93.61, 'road', .13],
    [96.24, 'window', .37], [100.13, 'screen', .24], [105.59, 'window', .44],
    [109.61, 'hands', 1, .79], [113.44, 'window', .84], [117.26, 'hands', .87, .43],
    [119.35, 'screen', .54], [123.92, 'road', .07], [127.47, 'window'], [131.73, 'screen'],
    [137.24, 'hands', .67, .14], [140.13, 'neighbor', .54], [142.03, 'screen', .23],
    [146.24, 'window', .19], [150.48, 'hands', .56, .47], [153.08, 'rest'], [155.09, 'screen'],
    [159.76, 'window', .55], [163.18, 'hands', .86, .67], [165.78, 'road', .61],
    [168.36, 'window', .48], [172.81, 'hands', .93, .61], [175.84, 'neighbor', .81, .85],
    [177.96, 'window', .77], [182.11, 'screen', .43], [185.78, 'hands', .68, .28],
    [188.06, 'window', .58], [191.36, 'road', .37], [193.46, 'screen', .13], [197.11, 'rest'],
  ],
  expression(m, at) {
    const platform = inStation(m.time), rush = express(m.time);
    return { tilt: -.035 * platform, smile: -.16 + .14 * platform + .54 * rush,
      pitch: at === 'hands' ? .113 * m.lift : .049 * rush, yaw: at === 'hands' ? .168 : 0,
      brow: .086 + (at === 'hands' ? .24 * platform : .093 * rush), lean: .107 * rush - .023 * m.lift };
  },
  garment(b, m) {
    m.panel(cream, [[.262, -.007, .007], [.483, -.098, .098], [.535, -.114, .114]]);
    m.panel(coral, [[.273, -.003, .003], [.413, -.024, .024], [.51, -.014, .014]], .017);
    b.bead(brick, [0, .489, m.front(0, .489, .022)], [.022, .028, .013], 9);
    for (const d of sides) {
      m.panel(felt, [[.156, d * .012, d * .022], [.379, d * .042, d * .143],
        [.458, d * .061, d * .104], [.507, d * .057, d * .154], [.546, d * .087, d * .123]], .019);
      m.seam(olive, [[d * .082, .539], [d * .153, .506], [d * .104, .456], [d * .143, .38], [d * .026, .159]], .004, .022);
      for (let j = 0; j < 4; j++) m.stud(d * .043, .176 - .058 * j, .0098, gold);
      const x = d * .123;
      for (let j = 0; j < 2; j++) {
        const y = .218 + .011 * j;
        m.seam(j ? piping : felt, [[x - .048, y], [x, y + .009], [x + .043, y + .012]], .0041, .013);
      }
    }
    b.place([-.081, .413, m.front(-.081, .413, .036)], [.03, .41, -.054], () => wings(b), [.79, .79, .79]);
    b.loft(enamel, [[.519, .125, .108], [.539, .161, .141], [.57, .153, .113], [.606, .104, .098],
      [.608, .085, .087], [.602, .067, .061]], 24);
    band(b, olive, .575, .151, .113, .014);
    band(b, gold, .601, .115, .104, .005);
  },
  cuff(b, a) {
    turnback(b, a, felt, gold);
    b.on(a.upper, () => {
      for (let i = 0; i < 3; i++) band(b, i === 1 ? olive : maize, -.143 + .017 * i,
        .074, .078, i === 1 ? .022 : .006, .001, .004, 17);
    });
  },
  crown(b) {
    b.place([0, .006, .006], [.014, -.084, .032], () => {
      b.loft(enamel, [[.084, .119, .117], [.094, .193, .207], [.148, .207, .221], [.172, .219, .238],
        [.218, .244, .263, -.009], [.237, .24, .25, -.009], [.25, .201, .206], [.254, .041, .037],
        [.253, 0, 0]], 32, (p, a, j) => {
          if (j > 2) p[1] += .017 * Math.cos(a) * Math.sin(j * .391);
        });
      band(b, felt, .13, .211, .224, .047);
      band(b, olive, .153, .214, .233, .012);
      for (const side of [true, false]) b.grid(felt, 28, 6, (u, v) => {
        const a = (u - .5) * 2.96;
        const edge = .145 - .029 * v - .021 * sin(a) ** 2;
        return [.198 * sin(a) + .009 * v * sin(2 * a), edge - (side ? .006 : 0),
          -.014 - (.15 + .139 * v) * cos(a), .74 + .16 * v, side ? iron : v === 1 ? olive : felt];
      }, false, side);
      b.stroke(olive, Array.from({ length: 19 }, (_, i) => {
        const a = (i / 18 - .5) * 2.96;
        return [.198 * sin(a) + .009 * sin(2 * a), .113 - .021 * sin(a) ** 2, -.014 - .289 * cos(a), .0036];
      }), 37, 5);
      b.place([0, .201, -.255], [.578, 0, 0], () => wings(b), [1.26, 1.26, 1.26]);
      for (const d of sides) {
        b.stroke(gold, [[0, .135, -.228, .003], [d * .088, .127, -.209, .003],
          [d * .169, .116, -.137, .004], [d * .204, .135, -.064, .004]], 13, 5);
        b.bead(glint, [d * .204, .135, -.064], [.006, .014, .014], 9);
      }
    });
  },
  build(b, f, item) {
    watch(b);
    f.extra(b, 'hour', item, [0, 0, .011], () => b.box(iron, [0, .009, 0], [.0038, .027, .0016]));
    f.extra(b, 'minute', item, [0, 0, .013], () => b.box(iron, [0, .013, 0], [.0027, .038, .0017]));
    f.extra(b, 'sweep', item, [0, 0, .014], () => {
      b.box(coral, [0, .014, 0], [.0015, .048, .0013]);
      b.rim(coral, [0, .029, 0], .0034, .0034, .001, 8);
    });
    const rucksack = f.extra(b, 'rucksack', f.torso, [.046, .239, -.294], () => backpack(b));
    f.extra(b, 'tag', rucksack, [-.076, .065, -.084], () => {
      // An oiled instrument case in miniature, on a brass tag loop.
      b.rim(gold, [0, -.009, 0], .005, .012, .0017, 10);
      b.loft(runner, [[-.091, .009, .005], [-.087, .016, .005], [-.076, .019, .006],
        [-.064, .013, .006], [-.051, .015, .006], [-.043, .009, .006], [-.021, .005, .005]], 12);
      b.bead(gold, [0, -.069, -.006], .003, 7);
      for (const d of sides) b.stroke(gold, [[0, -.092, -.004, .0014], [d * .017, -.079, -.004, .0014],
        [d * .011, -.064, -.004, .0014], [d * .014, -.053, -.004, .0014], [d * .004, -.023, -.004, .0014]], 14, 4);
    });
    for (let i = 0; i < links; i++) f.extra(b, 'link' + i, f.torso, [0, 0, 0], () =>
      b.place([0, 0, 0], [0, i * .5 * PI, 0], () => b.rim(i % 2 ? glint : gold, [0, 0, 0], .0036, .0089, .0012, 9)));
  },
  animate(f, m) {
    const { item, rucksack, hour, minute, sweep, tag } = f.extras;
    const l = m.lift, t = m.time;
    m.emission = .18 + .28 * inStation(t) + .14 * express(t);
    rucksack.position.set(.046, .238 + .014 * m.touch, -.294 - .018 * l + m.tuck);
    rucksack.rotation.set(-.093, -.081, -.036 + .028 * m.touch);
    tag.rotation.set(.124 + .064 * m.motion * sin(1.193 * t), -.074,
      -.184 + f.swayZ + .074 * m.motion * sin(t * 1.51));
    item.position.set(-.12 + .031 * l, .311 + .178 * l, -.223 - .089 * l);
    item.rotation.set(-.524 - .34 * l, -.267 - .42 * m.turn * l, .086 + .116 * m.touch);
    minute.rotation.z = -.06171 * t;
    hour.rotation.z = 1.713 - .06171 * t / 12;
    sweep.rotation.z = -tau * t / 60;
    chain(f);
  },
  hand(a, item, m, { rucksack }) {
    const size = a.palmScale ?? 1;
    if (a.side > 0) {
      reach(a, rucksack, [.143, .01, .041], [-.03 * size, -.055 * size, 0], [1.707, .27, .16], .093);
      curl(a, .48, .32, .14);
    } else {
      reach(a, item, [-.061, -.044, -.017], [.029 * size, -.055 * size, 0],
        [2.71 + .04 * m.lift, -.226, -.131], .084);
      curl(a, .52, .37 + .023 * m.touch, .128);
    }
  },
};
