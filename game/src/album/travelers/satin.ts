import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import { sides, tau, type Knot, type Sculpt } from '../../passengers/sculpt';
import { band, gold, glint } from '../../passengers/tailor';
import { curl } from './acting';
import { turnback } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const paint = '#301f2e', walnut = '#8d4235', black = '#191124', pearl = '#ffe9c1', rose = '#da3062';
const honey = '#f2a34c', groove = '#563347', violet = '#6b3e7a', berry = '#812246', sea = '#36676c';
const dance = (t: number) => smooth(28.9, 40.7, t) * (1 - smooth(154.91, 162.31, t)) + .67 * smooth(166.61, 174.9, t);
const surf = (t: number) => smooth(78.71, 84.17, t) * (1 - smooth(92.71, 102.47, t)) +
  smooth(129.71, 135.89, t) * (1 - smooth(144, 159.61, t));

// The integral of a four-second smoothstep leaves the needle in the same
// groove on either side of the pause, including when seeking backwards.
function ramp(t: number) {
  return t < 0 ? 0 : t > 4 ? t - 2 : t ** 3 * (8 - t) / 128;
}
function turn(t: number) {
  return (t - ramp(t - 53.11) + ramp(t - 65.93)) * .491;
}

function satin(b: Sculpt, color: string) {
  const point = (q: number, v: number): [number, number, number] => {
    const a = q * tau * 1.059 - .579;
    const width = sin(q * PI);
    const r = .0067 + .048 * width * width + v * .0077 * sin(q * 8.71);
    return [r * cos(a), .129 * q + v * (.0027 + .011 * width), r * sin(a)];
  };
  for (const flip of [false, true]) b.grid(color, 57, 5, (u, v) => {
    const [x, y, z] = point(u, v * 2 - 1);
    return [x, y, z, .81 + .27 * sin(PI * v) + .157 * sin(5.71 * u + 7.13 * v),
      flip ? color === rose ? berry : walnut : color];
  }, false, flip);
  for (const edge of sides) {
    const path: Knot[] = [];
    for (let j = 0; j <= 36; j++) path.push([...point(j / 36, edge), edge < 0 ? .001 : .0013]);
    b.light(edge < 0 ? .62 : 1.51, () => b.stroke(edge < 0 ? pearl : color, path, 51, 5));
  }
  for (let j = 0; j < 21; j++) b.bead(glint, point((j + .5) / 21, .69), .0012, 5);
  b.light(1.17, () => b.bead(pearl, point(1, 0), .0059, 9));
}

function portable(b: Sculpt) {
  b.loft(paint, [[-.018, 0, 0], [-.018, .079, .079], [-.011, .092, .092],
    [.011, .093, .093], [.018, .086, .086], [.018, 0, 0]], 39);
  band(b, walnut, -.002, .093, .093, .021, 0, 0, 39);
  for (const d of sides) band(b, honey, d * .009, .0934, .0934, .0021, 0, 0, 39);
  for (let j = 0; j < 39; j++) {
    const a = j * tau / 39;
    if (Math.abs(sin(a)) > .92) continue;
    b.place([.092 * sin(a), 0, -.092 * cos(a)], [0, -a, 0], () => {
      b.box(black, [0, 0, -.0012], [.007, .012, .002], .0004);
      b.box(gold, [0, 0, -.0021], [.0023, .011, .0011], .0004);
    });
  }
  b.bead(honey, [.078, .023, -.031], [.0074, .011, .0074], 10);
  band(b, black, .0172, .076, .076, .005, 0, 0, 39);
}

function disc(b: Sculpt) {
  b.loft(black, [[-.002, .072, .072], [-.001, .074, .074], [.001, .074, .074], [.002, 0, 0]], 44);
  b.loft(rose, [[.0019, .021, .021], [.0024, .021, .021], [.0024, 0, 0]], 25);
  b.loft(honey, [[.002, .004, .004], [.006, .004, .004], [.007, 0, 0]], 12);
  b.place([0, .002, 0], [PI / 2, 0, 0], () => {
    for (let j = 0; j < 11; j++) b.rim(groove, [0, 0, 0], .024 + .0044 * j, .024 + .0044 * j, .00039, 39);
  });
  for (let j = 0; j < 41; j++) {
    const a = tau * j / 41;
    b.light(.53, () => b.bead(pearl, [.072 * sin(a), 0, .072 * cos(a)], .00137, 5));
  }
}

function stylus(b: Sculpt) {
  b.stroke(pearl, [[0, 0, -.013, .002], [0, 0, .063, .002]], 4, 8);
  b.box(black, [0, 0, -.011], [.009, .009, .012], .0013);
  b.box(honey, [0, -.002, .065], [.011, .006, .014], .0011);
  b.stroke(black, [[0, -.004, .068, .002], [0, -.009, .068, .0006]], 3, 7);
  b.light(1.39, () => b.box(rose, [0, -.001, .072], [.009, .002, .002]));
}

export const dancer: Part = {
  name: 'Pavel Bay',
  closeup: { lift: .009, crown: .023 },
  seed: 3968,
  lamp: rose,
  secondLamp: ['honey', honey],
  style: {
    scale: 1.011, head: [.764, .834, .785], breadth: .947, hunch: .034, seed: 8.31,
    skin: {
      base: '#774733', flush: '#974937', crease: '#44272b', lips: '#914543', hair: '#251728',
      iris: '#ab7544', jaw: .981, aperture: .421, slant: .054, arch: -.066, beard: .32,
      smile: .013, nose: .037, noseTip: -.046, brow: .0137, detail: true,
    },
    cut: 'coils', shine: '#744551', glasses: true, outfit: 'blazer',
    wool: paint, trim: berry, cloth: honey, trousers: '#332439', leather: '#201422',
  },
  score: [
    [0, 'road'], [3.29, 'window', .19], [6.47, 'screen', .26], [10.73, 'hands', .47],
    [13.04, 'neighbor', .58], [15.19, 'road', .27], [18.23, 'window', .41],
    [22.47, 'screen', .29], [26.81, 'hands', .54], [28.91, 'window', .62],
    [32.61, 'screen', .49], [36.37, 'hands', .79], [39.67, 'neighbor', .91],
    [41.91, 'window', .86], [46.44, 'screen', .48], [50.83, 'road', .39],
    [53.11, 'hands', .64], [57.11, 'rest', .53], [60.37, 'hands', .49],
    [63.21, 'window', .51], [65.93, 'screen', .49], [69.13, 'hands', .71],
    [72.31, 'window', .89], [76.83, 'neighbor', .78], [79.31, 'road', .47],
    [82.77, 'hands', .59], [85.41, 'window', .64], [89.17, 'screen', .43],
    [92.71, 'road', .27], [96.99, 'window', .39], [101.31, 'hands', .61],
    [104.64, 'screen', .47], [108.47, 'rest', .29], [110.93, 'window', .47],
    [115.39, 'hands', .68], [118.37, 'neighbor', .72], [120.42, 'screen', .5],
    [125.13, 'window', .59], [129.71, 'hands', .71], [132.89, 'road', .47],
    [135.89, 'screen', .41], [139.11, 'neighbor', .52], [141.23, 'window', .74],
    [145.27, 'hands', .81], [148.61, 'screen', .54], [152.48, 'window', .47],
    [154.91, 'hands', .59], [158.37, 'road', .74], [160.79, 'hands', .98],
    [164.61, 'window', .83], [166.91, 'neighbor', .74], [169.06, 'screen', .49],
    [172.93, 'hands', .71], [175.63, 'window', .67], [179.89, 'road', .41], [182.61, 'rest', .19],
  ],
  expression(m, at) {
    const t = m.time, pause = smooth(53.11, 57.11, t) * (1 - smooth(65.93, 69.93, t));
    const bow = sin(turn(t) * 3) * m.motion * dance(t);
    return {
      pitch: at === 'hands' ? .139 * m.lift : .031 * bow, tilt: -.084 * m.turn * bow,
      lean: -.043 * pause, smile: .17 * dance(t) - .34 * pause, brow: .09 + .181 * pause,
      lids: .184 * pause + .033 * bow,
    };
  },
  garment(b, m) {
    m.panel(violet, [[-.043, -.124, .124], [.281, -.16, .16], [.49, -.131, .131], [.539, -.11, .11]]);
    m.panel(pearl, [[.249, 0, 0], [.409, -.078, .078], [.534, -.105, .105]], .006);
    m.panel(berry, [[.061, -.136, .136], [.16, -.148, .148]], .011);
    for (let i = 0; i < 3; i++) {
      const y = .076 + i * .031;
      m.stud(0, .332 + i * .062, .007, black);
      m.seam(i === 0 ? honey : rose, [[-.137, y], [0, y - .014], [.137, y]], .0031, .014);
    }
    for (const d of sides) {
      m.seam(black, [[0, .187], [d * .071, .347], [d * .136, .451], [d * .088, .517]], .029, .019);
      m.seam(honey, [[0, .187], [d * .071, .347], [d * .136, .451], [d * .088, .517]], .0024, .047);
      m.stud(d * .041, .223, .013, gold);
      m.stud(d * .071, .287, .013, gold);
    }
    b.place([-.119, .377, m.front(-.119, .377, .054)], [0, .61, .21], () => {
      for (let j = 0; j < 12; j++) {
        const a = j * 2.4, r = .034 - j * .0024;
        b.bead(j < 4 ? berry : rose, [r * sin(a), r * cos(a), -.0023 * j], [.024, .014, .013], 8, -a);
      }
      b.bead(honey, [0, 0, -.039], .0071, 7);
    });
    b.loft(pearl, [[.491, .11, .121], [.561, .099, .111], [.591, .078, .097]], 19);
    band(b, black, .549, .12, .119, .019);
    for (const d of sides) b.bead(berry, [d * .028, .533, -.129], [.034, .027, .017], 9, d * .21);
    b.bead(rose, [0, .533, -.141], [.017, .017, .013], 9);
  },
  cuff(b, a) {
    turnback(b, a, pearl, gold);
    b.on(a.elbow, () => {
      band(b, violet, -.115, .064, .064, .019);
      for (const d of sides) band(b, honey, -.115 + d * .011, .065, .065, .0027);
    });
  },
  crown(b) {
    for (const d of sides) {
      b.rim(honey, [d * .171, -.046, .005], .009, .019, .0031, 15);
      b.bead(sea, [d * .171, -.064, .005], .0081, 8);
    }
  },
  build(b, f, item) {
    portable(b);
    f.extra(b, 'record', item, [0, .022, 0], () => disc(b));
    f.extra(b, 'pickup', item, [.078, .033, -.031], () => stylus(b));
    f.extra(b, 'rose', item, [0, .027, 0], () => satin(b, rose));
    f.extra(b, 'honey', item, [0, .027, 0], () => satin(b, honey));
  },
  animate(f, m) {
    const { item, record, pickup, rose, honey } = f.extras;
    const t = m.time, k = dance(t), spin = m.motion < .51 ? .491 * 1.947 : turn(t);
    const rock = sin(3 * spin) * k * m.motion;
    m.emission = .19 + .46 * k + .131 * surf(t);
    item.position.set(-.012 * m.turn * m.ride + .017 * rock, .224 + .12 * m.lift, -.269 - .044 * m.lift + m.tuck);
    item.rotation.set(-.053 - .116 * m.lift, .17 * m.ride * m.turn - .087 * rock, .041 * rock);
    record.rotation.y = spin;
    pickup.rotation.y = -.347 - .471 * smooth(5, 159.61, t) + .471 * smooth(162.31, 166.91, t);
    pickup.rotation.x = -.171 * smooth(159.74, 162.31, t) * (1 - smooth(167, 170.31, t));
    for (const d of sides) {
      const silk = d > 0 ? rose : honey;
      silk.rotation.y = spin + (d > 0 ? PI : 0) + d * (1 - k) * .831;
      silk.position.x = d * (1 - k) * .0361;
      silk.scale.set(.47 + .53 * k, .381 + .619 * k, .47 + .53 * k);
    }
  },
  hand(a, item) {
    const d = a.side, size = a.palmScale ?? 1;
    reach(a, item, [d * .0956, -.02715, .00424], [-.033 * d * size, -.054 * size, 0],
      [1.389, d * .619, -d * .301], .081);
    curl(a, .171, .086, -.6);
  },
};
