import { Vector3 } from 'three';
import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import { sides, tau, type Sculpt } from '../../passengers/sculpt';
import { band, gold } from '../../passengers/tailor';
import { curl, depth, grasp } from './acting';
import { turnback } from './needles';
import type { Part } from './part';

const { cos, sin, PI } = Math;
const milk = '#fff1db', blue = '#467cc1', sky = '#8ec7ee', silk = '#1f436f', iron = '#24314b';
const brass = '#b6794f', yellow = '#ffc05f', blush = '#ffd5da', rose = '#ba3559', grape = '#4d2945';
const blossoms = [75.91, 89.63, 167.93, 181.69];
const dreaming = (t: number) => smooth(75.91, 79.39, t) * (1 - smooth(125.73, 145.41, t)) + smooth(167.73, 171.33, t);
const drift = new Vector3();

function petal(b: Sculpt) {
  for (const back of [false, true]) b.grid(milk, 15, 9, (u, v, i) => {
    const x = u * 2 - 1, arch = sin(v * PI) ** .41;
    return [x * .0161 * arch, .006 * (.39 - x * x) * arch, .037 * (v - .27) + .0031 * cos(2 * PI * x) * v * v,
      .76 + .24 * v, i % 5 === 2 || v < .31 ? blush : milk];
  }, false, back);
  b.stroke(rose, [[0, 0, -.014, .00041], [0, .001, -.006, .0011], [0, .002, .007, .00021]], 5, 5);
}

function linen(b: Sculpt) {
  // The parcel is one neatly folded shirt. Let the front of the pocket
  // bow out from the placket and leave its top edge open for the city.
  b.box(blue, [0, 0, 0], [.194, .206, .054], .013);
  for (const d of sides) {
    b.box(silk, [d * .043, -.013, -.029], [.077, .153, .011]);
    b.box(sky, [d * .043, -.071, -.036], [.081, .037, .007]);
    b.bead(milk, [d * .069, -.069, -.04], [.005, .005, .0017], 9);
    b.stroke(sky, [[d * .091, -.099, .017, .0013], [d * .092, -.041, .021, .001],
      [d * .091, .066, .019, .0013], [d * .089, .097, .014, .0007]], 11, 5);
    b.grid(sky, 7, 6, (u, v) => {
      const x = .0041 + .053 * u;
      return [d * x, .073 + .029 * v - .027 * (1 - v) * sin(u * PI),
        .029 + .017 * sin(u * PI) + .0031 * v, .847 + .153 * v];
    }, false, d > 0);
    b.stroke(milk, [[d * .003, .073, .031, .0011], [d * .028, .045, .047, .0013],
      [d * .057, .073, .031, .00067]], 13, 5);
  }
  b.box(silk, [0, -.013, .028], [.013, .173, .0031]);
  for (let i = 0; i < 8; i++) {
    const y = .069 - .0227 * i;
    b.bead(milk, [0, y, .031], [.004, .004, .0021], 9);
    for (const d of sides) b.bead(iron, [d * .00137, y, .0327], .00081, 5);
  }
  const point = (u: number, v: number): [number, number, number] => [
    .011 + .071 * u, .024 - .061 * v - .01 * (1 - Math.abs(2 * u - 1)) * v,
    .027 + .019 * sin(PI * u) * (1 - .791 * v),
  ];
  for (const back of [false, true]) b.grid(silk, 17, 7, (u, v) => point(u, v), false, back);
  for (let i = 0; i < 15; i++) {
    const q = i / 15;
    for (const v of [.081, .91]) b.stroke(sky, [[...point(q, v), .00077], [...point(q + .037, v), .00077]], 2, 4);
    for (const u of [.039, .961]) b.stroke(sky, [[...point(u, q), .00077], [...point(u, q + .037), .00077]], 2, 4);
  }
  b.bead(milk, [.046, .001, .0411], [.005, .005, .0021], 9);
  b.box(milk, [.046, 0, .043], [.0137, .0029, .0021]);
}

function skyline(b: Sculpt) {
  // A three-dimensional taper built up from riveted trusses.
  const w = (u: number) => .021 * (1 - .911 * Math.sqrt(u));
  for (const d of sides) {
    for (const s of sides) {
      b.stroke(brass, Array.from({ length: 15 }, (_, i) => {
        const q = i / 14;
        return [d * w(q), q * .083, s * w(q) * .381, .0023 - q * .0011];
      }), 20, 6);
      for (let j = 1; j < 14; j++) {
        const q = j / 14, top = (j + 1) / 14;
        b.stroke(brass, [[d * w(q), q * .083, s * w(q) * .381, .00069],
          [-d * w(top), top * .083, s * w(top) * .381, .00053]], 2, 4);
      }
    }
    for (let j = 0; j < 3; j++) {
      const x = d * (.017 + .0047 * j);
      b.box(silk, [x, .005, .002], [.0049, .0139, .0043]);
      b.light(1.17, () => b.box(yellow, [x, .0073, .0041], [.0021, .0039, .00077]));
    }
  }
  for (const [length, y] of [[.031, .021], [.021, .037], [.0121, .073]]) {
    b.box(iron, [0, y, 0], [length, .0037, .0111]);
    b.light(1.31, () => b.box(yellow, [0, y + .0019, 0], [length, .0011, .0119]));
  }
  b.stroke(brass, [[0, .073, 0, .0021], [0, .093, 0, .00073]], 5, 6);
  b.light(1.61, () => b.bead(yellow, [0, .093, 0], .0031, 8));
}

export const seamstress: Part = {
  name: 'Lina Vellum',
  seed: 7661,
  lamp: yellow,
  style: {
    scale: .971, head: [.791, .812, .779], breadth: .879, hunch: .049, seed: 3.759,
    skin: {
      base: '#d79c73', flush: '#bc5544', crease: '#6d4132', lips: '#9a3046', hair: '#5d2c24',
      iris: '#55704b', jaw: .921, aperture: .417, arch: -.173, slant: .043, nose: .033,
      noseTip: -.031, freckles: true, brow: .0077, detail: true,
    },
    cut: 'bob', shine: '#ce7739', outfit: 'cardigan',
    wool: grape, trim: rose, cloth: blue, trousers: iron, leather: '#663235',
  },
  score: [
    [0, 'road'], [5.41, 'screen', .18], [9.13, 'hands', .37], [12.61, 'window', .41],
    [16.31, 'neighbor', .49], [18.53, 'road', .37], [22.19, 'screen', .31],
    [26.31, 'window', .43], [30.81, 'hands', .54], [33.61, 'screen', .47],
    [37.81, 'rest', .22], [40.61, 'road', .26], [44.83, 'window', .39],
    [48.97, 'neighbor', .61], [51.23, 'hands', .63], [54.31, 'road', .51],
    [58.71, 'screen', .39], [63.19, 'window', .56], [67.41, 'hands', .59],
    [70.01, 'window', .61], [72.49, 'hands', .79, .93], [75.91, 'neighbor', .81, .46],
    [79.39, 'hands', .89], [82.59, 'screen', .71], [85.67, 'window', .69],
    [86.71, 'hands', .79, .89], [89.63, 'window', .85, .41], [94.37, 'road', .57],
    [98.21, 'screen', .61], [103.11, 'hands', .57], [106.43, 'neighbor', .63],
    [108.74, 'window', .59], [113.31, 'road', .51], [117.49, 'screen', .41],
    [121.73, 'hands', .63], [125.73, 'window', .59], [130.09, 'screen', .39],
    [134.31, 'hands', .27], [137.31, 'road', .23], [141.19, 'rest', .18],
    [145.41, 'window', .31], [149.17, 'neighbor', .39], [151.59, 'screen', .39],
    [155.91, 'road', .41], [159.91, 'hands', .53], [162.81, 'window', .59],
    [165.01, 'hands', .71, .93], [167.93, 'neighbor', .81, .63], [170.37, 'hands', .88],
    [173.41, 'screen', .69], [177.61, 'window', .69], [178.71, 'hands', .78, .93],
    [181.69, 'window', .81, .51], [185.93, 'road', .67], [190.61, 'screen', .49],
    [194.97, 'neighbor', .43], [197.19, 'window', .29], [202.61, 'road', .11],
  ],
  expression(m, at) {
    const city = dreaming(m.time);
    return {
      lean: .021 * m.touch, pitch: at === 'hands' ? .149 * m.touch : .051 * city,
      yaw: at === 'hands' ? -.157 * m.touch : 0, tilt: -.109 * m.touch + .09 * city,
      smile: .201 * city, lids: .097 * city, brow: .19 * m.touch,
    };
  },
  garment(b, m) {
    m.panel(blue, [[-.071, -.129, .129], [.067, -.109, .109], [.419, -.139, .139], [.523, -.097, .097]]);
    m.seam(silk, [[0, -.063], [0, .167], [0, .511]], .0091, .017);
    for (let i = 0; i < 10; i++) m.stud(0, -.021 + .051 * i, .0061, milk);
    for (const d of sides) {
      m.seam(rose, [[d * .129, -.071], [d * .089, .167], [d * .111, .427], [d * .109, .493]], .023, .011);
      m.seam(blush, [[d * .129, -.071], [d * .089, .167], [d * .111, .427], [d * .109, .493]], .003, .035);
      b.place([d * .062, .521, -.129], [-.547, -.117 * d, .531 * d], () => {
        b.bead(sky, [0, 0, 0], [.057, .081, .019], 11);
        b.bead(milk, [0, -.057, -.013], .007, 7);
      });
    }
    b.bead(rose, [0, .481, -.166], [.041, .027, .011], 13);
    for (const d of sides) b.bead(rose, [d * .043, .483, -.168], [.037, .043, .018], 13);
    b.bead(gold, [0, .481, -.183], .0137, 7);
  },
  crown(b) {
    b.place([0, .204, .003], [-.21, -.23, .143], () => {
      b.loft(rose, [[-.087, .183, .19], [-.056, .217, .227], [-.001, .259, .239],
        [.069, .249, .219], [.112, .183, .157], [.129, .061, .061], [.127, 0, 0]], 29);
      band(b, grape, -.053, .223, .231, .027);
      b.bead(rose, [0, .131, 0], [.013, .023, .013], 7);
      b.place([-.173, .011, -.181], [-.971, 0, .791], () => {
        for (let i = 0; i < 6; i++) b.place([0, 0, 0], [0, i * tau / 6, 0], () => petal(b));
        b.bead(yellow, [0, 0, 0], .011, 9);
      }, [1.37, 1.37, 1.37]);
    });
    for (const d of sides) b.bead(milk, [.169 * d, -.061, .009], .013, 8);
  },
  cuff(b, a) {
    turnback(b, a, blue, gold);
    b.on(a.elbow, () => {
      b.stroke(rose, [[a.side * .047, -.149, .013, .008], [a.side * .057, -.091, .013, .007]], 5, 6);
      for (let i = 0; i < 5; i++) b.bead(milk, [a.side * (.053 + .0021 * i), -.146 + i * .0137, .013], .0051, 7);
    });
  },
  build(b, f, item) {
    linen(b);
    f.extra(b, 'city', item, [.046, .021, .041], () => skyline(b));
    f.extra(b, 'finger', f.torso, [0, 0, 0], () => {});
    for (let j = 0; j < 4; j++) f.extra(b, 'petal' + j, item, [0, 0, 0], () => petal(b));
  },
  animate(f, m) {
    const { item, finger, city } = f.extras;
    const t = m.time, raised = dreaming(t);
    m.emission = .097 + .371 * raised;
    item.position.set(.015 * m.turn * m.ride, .257 + .097 * m.lift, depth(m, .266, .325, .341));
    item.rotation.set(-.619, -.371 * m.turn * m.ride, .047 * m.touch, 'YXZ');
    city.scale.y = Math.max(.001, raised);
    let catchPetal = 0;
    for (const at of blossoms)
      catchPetal += smooth(at - 5.71, at - 3.47, t) * (1 - smooth(at - 2.07, at + .79, t));
    const edge = drift.set(.097 + .018 * catchPetal, .031 + .091 * catchPetal, .023 + .036 * catchPetal);
    finger.position.copy(edge).applyQuaternion(item.quaternion).add(item.position);
    for (let j = 0; j < blossoms.length; j++) {
      const petal = f.extras['petal' + j];
      const age = t - blossoms[j], catchIt = smooth(-5.91, -3.31, age), letGo = smooth(-2.51, 0, age);
      const ripple = sin(t * 2.77) * m.motion;
      petal.position.set(edge.x + .083 * (1 - catchIt) * ripple, edge.y + .0108 + .081 * (1 - catchIt),
        edge.z + .019 * (1 - catchIt));
      petal.position.lerp(city.position, letGo);
      petal.position.y -= .017 * smooth(0, .579, age);
      petal.position.z += .03 * sin(PI * letGo);
      petal.rotation.set(.371 * ripple, .913 + .629 * ripple, .31 * ripple);
      petal.scale.setScalar(Math.max(.001, smooth(-5.91, -5.31, age) * (1 - smooth(.01, .58, age))));
    }
  },
  hand(a, item, m, { finger }) {
    const d = a.side, size = a.palmScale ?? 1;
    if (d < 0) {
      reach(a, item, [-.114, -.031, .01], [.029 * size, -.055 * size, -.013 * size],
        [2.511 + .031 * m.lift, -.156, -.191], .081);
      curl(a, .381, .371, .187);
    } else {
      grasp(a, finger, [0, 0, 0], [-.013 * size, -.124 * size, -.0374 * size],
        [1.05, 1.32, -.61], [.439, -1, .071]);
      curl(a, .873, -.027, .017);
    }
  },
};
