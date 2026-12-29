import type { Bone } from 'three';
import { smooth } from '../../core/math';
import type { Figure } from '../../passengers/figure';
import { sides, tau, type Knot, type Point, type Sculpt, type Side } from '../../passengers/sculpt';
import { band, glint, hand } from '../../passengers/tailor';
import { curl, depth, grasp } from './acting';
import { turnback } from './needles';
import type { Part } from './part';

const { PI, sin, cos } = Math;
const orchid = '#bd3796', violet = '#9678ff', magenta = '#ff4fbd', indigo = '#46357b';
const pearl = '#ffebd7', pink = '#ffbfca', mint = '#9bf8d2', amber = '#ffbc73';
const jade = '#32716f', lake = '#163944', midnight = '#212035', plum = '#71315e';
const appearance = (t: number) => smooth(4.19, 10.13, t) * (1 - smooth(80.13, 82.31, t)) +
  smooth(93.81, 99.13, t) * (1 - smooth(150.97, 153.19, t)) + smooth(164.17, 166.41, t) * (1 - smooth(174.37, 176.91, t));
const flight = (t: number) => smooth(37.31, 45.11, t) * (1 - smooth(45.11, 46.73, t)) +
  smooth(108.41, 116.07, t) * (1 - smooth(116.07, 117.91, t));

// Cut the membrane away between the finer veins. The cabin can still
// be seen through each wing, without a second transparent skin.
function lace(b: Sculpt, d: Side, high: boolean) {
  const edge = high ? magenta : violet;
  const at = (u: number, v: number): Point => {
    const arc = Math.max(0, sin(PI * u)) ** .73;
    const w = (v - .5) * (high ? .043 : .031) * arc * (.53 + u);
    return [d * ((high ? .081 : .054) * u + w * (high ? -.43 : .391)),
      w + (high ? .051 * u + .0081 * arc : -.027 * u + .0021 * arc),
      -.0047 * u * u + .0031 * arc * sin(PI * v)];
  };
  for (let j = 0; j < 8; j++) {
    const shape = (u: number) => j / 7 + (j > 0 && j < 7 ? .117 * sin(PI * u) : 0);
    const path: Knot[] = [];
    for (let i = 0; i <= 14; i++) path.push([...at(i / 14, shape(i / 14)), (j === 0 || j === 7 ? .0012 : .00069) * (1 - .39 * i / 14)]);
    b.light(.91, () => {
      b.stroke(j % 3 === 2 ? pink : edge, path, 18, 4);
      const q = .627 + .137 * sin(PI * j / 7);
      b.bead(j % 2 ? pearl : mint, at(q, shape(q)), .0014, 6);
    });
    if (j === 7 || j === 3 || j === 5) continue;
    for (const back of [false, true]) b.grid(j % 2 === 0 ? indigo : orchid, 13, 2, (u, v) => {
      const t = u * (j === 0 || j === 6 ? 1 : .49);
      return [...at(t, shape(t) + v * .139), .73 + u * .71, u > .69 ? edge : j % 2 ? plum : indigo];
    }, false, back);
  }
  for (const t of [.37, .61, .89]) b.stroke(edge, Array.from({length: 13}, (_, i) =>
    [...at(t + .027 * cos(i * PI * 5 / 12), i / 12), .00056]), 17, 4);
}

function flower(b: Sculpt) {
  const at = (u: number, v: number): Point => {
    const x = .029 * Math.max(0, sin(u * PI)) ** .773 * (v - .5);
    return [x, .002 * u + .017 * u * u + 13 * x * x, .046 * u];
  };
  for (const flip of [false, true]) b.grid(orchid, 8, 5, (u, v) => [
    ...at(u, v), .81 + .29 * sin(v * PI), u < .239 ? plum : u > .71 ? magenta : orchid,
  ], false, flip);
  for (const d of [0, 1]) b.light(.71, () => b.stroke(pink, Array.from({length: 8}, (_, i) =>
    [...at(i / 7, d), .00059]), 11, 4));
}

function pool(b: Sculpt) {
  b.grid(lake, 43, 19, (u, v, i, j) => {
    const a = tau * u, r = sin(v * PI), k = sin(13 * a + v * 3.31);
    const leaf = j === 10 || j === 13 && i % 3 === 1;
    return [.073 * r * sin(a), -.033 * cos(v * PI), -.052 * r * cos(a), .81 + .21 * k + .147 * v,
      leaf ? amber : j > 15 ? mint : k > 0 ? lake : jade];
  }, true);
  for (let i = 0; i < 13; i++) b.place([0, .034, 0], [0, tau * i / 13, 0], () => {
    b.bead(i % 2 ? lake : jade, [0, -.001, .024], [.0129, .0031, .027], 8);
    b.stroke(mint, [[0, .001, .014, .00041], [0, .0021, .03, .00057], [0, -.0007, .047, .00031]], 5, 4);
  });
  b.light(.71, () => {
    b.bead(amber, [0, .041, 0], [.013, .0049, .013], 13);
    for (let i = 0; i < 17; i++) b.place([0, .044, 0], [0, tau * i / 17, 0], () => {
      b.stroke(magenta, [[0, -.003, .004, .00091], [0, .007, .011, .00061]], 3, 4);
      b.bead(pearl, [0, .007, .011], .0014, 6);
    });
  });
}

function sprite(b: Sculpt, f: Figure, body: Bone) {
  // Both skirts have eleven lobes. The second hem shows through the slits.
  b.loft(indigo, [[-.019, .0081, .0063], [-.009, .0041, .0037],
    [-.001, .0069, .0057], [.003, .0049, .0041], [.0037, 0, 0]], 13);
  for (const tier of [0, 1]) {
    const dye = tier ? violet : magenta;
    const hem = (a: number, t: number): Point => {
      const ripple = cos(11 * a + .29 * t);
      const r = .0049 + tier * .0011 + (.0169 - tier * .0019) * t ** 1.61 * (.79 + .21 * ripple);
      return [r * sin(a), -.009 - t * (.021 + .009 * tier + .0021 * ripple),
        .79 * r * cos(a) - .003 * t * t];
    };
    b.grid(dye, 44, 7, (u, v) => [...hem(tau * u, v), .71 + .39 * v, v > .83 ? dye : tier ? indigo : plum], true);
    b.light(.73, () => {
      b.stroke(dye, Array.from({length: 45}, (_, i) => [...hem(tau * i / 44, 1), .00087]), 52, 4);
      if (!tier) for (let k = 0; k < 11; k++) b.bead(pearl, hem(tau * k / 11, .917), .0011, 5);
    });
  }
  b.light(.97, () => b.bead(mint, [0, 0, .0054], .0019, 7));
  b.bead(pink, [0, .005, 0], [.0027, .005, .0027], 8);
  f.extra(b, 'tiara', body, [0, .013, 0], () => {
    b.bead(indigo, [0, .0017, -.0017], [.0089, .0101, .0079], 11);
    b.bead('#ffbe9e', [0, 0, .0017], [.0073, .0079, .0069], 11);
    for (let k = -2; k <= 2; k++) {
      b.stroke(k % 2 ? indigo : violet, [[k * .0023, .011, 0, .0021], [k * .0037, .0051, -.007, .0021],
        [k * .0041, -.007, -.009, .0016], [.014 + k * .003, -.021, -.0131, .00041]], 9, 6);
      b.bead(k % 2 ? violet : magenta, [.0021 * k, .011, .0051], [.00161, .0051, .0019], 7, -.311 * k);
    }
    for (const d of sides) {
      b.stroke(pink, [[d * .005, 0, .001, .0021], [d * .0129, .0049, 0, .00021]], 3, 6);
      b.bead(midnight, [d * .0029, -.0007, .0081], [.00113, .00167, .00117], 7);
      b.light(1.37, () => b.bead(pearl, [d * .0027, 0, .0089], .00049, 5));
      b.stroke(magenta, [[d * .0041, .0091, .0057, .001], [d * .013, .0191, .0041, .00039]], 4, 4);
      b.light(1.19, () => b.bead(pearl, [d * .013, .0191, .0041], .00117, 6));
    }
    b.stroke(plum, [[-.0021, -.004, .0071, .00041], [0, -.0044, .0074, .00053], [.0021, -.004, .0071, .00041]], 4, 4);
  });
  for (const d of sides) {
    const end = d < 0 ? 'L' : 'R';
    f.extra(b, 'high' + end, body, [d * .0037, .0017, -.0041], () => lace(b, d, true));
    f.extra(b, 'low' + end, body, [d * .0037, -.0011, -.0041], () => lace(b, d, false));
    f.extra(b, 'reach' + end, body, [d * .0057, 0, .001], () => {
      b.stroke(violet, [[0, 0, 0, .0029], [.0079 * d, -.0057, .0031, .0017]], 4, 6);
      b.stroke(pink, [[.0079 * d, -.0057, .0031, .0017], [.0191 * d, -.0049, .009, .0011]], 4, 6);
      b.bead(pink, [.0197 * d, -.0049, .009], [.0031, .0017, .0017], 7);
    });
    f.extra(b, 'foot' + end, body, [.0031 * d, -.033, 0], () => {
      b.stroke(violet, [[0, 0, 0, .0021], [.0009 * d, -.011, .0017, .0011]], 5, 7);
      b.bead(magenta, [0, -.013, .003], [.0023, .0019, .0031], 7);
    });
  }
}

export const poolKeeper: Part = {
  name: 'Sima Wren',
  seed: 5319,
  lamp: magenta,
  secondLamp: ['basin', mint],
  style: {
    scale: .987, head: [.747, .817, .781], breadth: .973, hunch: .051, seed: 1.567,
    skin: {
      base: '#ab634d', flush: '#ae5247', crease: '#611f29', lips: '#972d53', hair: '#241c38',
      iris: '#577675', jaw: .913, aperture: .469, slant: .087, arch: -.179,
      brow: .0081, nose: .031, noseTip: -.031, smile: .013, detail: true, freckles: true,
    },
    cut: 'braids', shine: '#8b578e', outfit: 'quilt',
    wool: midnight, trim: plum, cloth: mint, trousers: '#453053', leather: '#241832',
  },
  score: [
    [0, 'road'], [4.19, 'window', .19], [7.31, 'hands', .31], [10.13, 'screen', .41],
    [13.79, 'neighbor', .57], [16.31, 'window', .53], [20.47, 'hands', .61],
    [23.39, 'road', .49], [27.31, 'screen', .39], [31.61, 'window', .47],
    [35.31, 'hands', .59], [38.19, 'window', .71], [41.31, 'hands', .79],
    [45.11, 'hands', .87], [47.31, 'neighbor', .63], [49.61, 'window', .61],
    [53.71, 'screen', .51], [58.11, 'hands', .63], [61.61, 'road', .41],
    [65.51, 'window', .53], [69.91, 'screen', .49], [74.13, 'window', .61],
    [78.31, 'hands', .71], [81.31, 'rest', .49], [84.97, 'window', .31],
    [89.41, 'screen', .31], [93.81, 'hands', .51], [97.13, 'neighbor', .69],
    [99.61, 'window', .73], [103.71, 'screen', .59], [108.41, 'hands', .73],
    [111.19, 'window', .81], [114.13, 'hands', .91], [117.91, 'neighbor', .79],
    [120.41, 'window', .73], [124.71, 'screen', .49], [129.11, 'road', .43],
    [133.17, 'hands', .61], [136.41, 'window', .67], [140.71, 'screen', .59],
    [145.19, 'neighbor', .71], [147.61, 'hands', .73], [151.31, 'window', .43],
    [155.61, 'rest', .19], [159.73, 'screen', .31], [164.17, 'hands', .61],
    [167.31, 'window', .69], [171.61, 'hands', .81], [175.31, 'rest', .51],
    [178.49, 'road', .23],
  ],
  expression(m, at) {
    const light = appearance(m.time), rise = flight(m.time);
    return {
      pitch: at === 'hands' ? .159 * rise + .049 * light : 0, tilt: .071 * light,
      smile: .147 * light + .19 * rise, lids: .13 * (1 - light), brow: .31 * rise,
    };
  },
  garment(b, m) {
    m.panel(lake, [[-.079, -.111, .111], [.073, -.137, .137], [.151, -.139, .139], [.233, -.141, .141],
      [.336, -.147, .147], [.411, -.151, .151], [.491, -.133, .133], [.537, -.099, .099]], .011);
    for (const d of sides) {
      m.seam(jade, [[d * .039, -.061], [d * .041, .113], [d * .069, .277], [d * .111, .503]], .017, .019);
      for (let j = 0; j < 8; j++) {
        const x = .039 + .051 * (j / 8) ** 2, y = j * .063;
        m.seam(j % 2 ? magenta : violet, [[d * x, y - .021], [d * (x + .027), y],
          [d * (x + .033), y + .021]], .0041, .031);
      }
    }
    for (let j = 0; j < 7; j++) m.stud(0, .071 * j, .0079, pearl);
    b.loft(plum, [[.489, .107, .127], [.519, .143, .141], [.541, .159, .141],
      [.571, .139, .129], [.581, .147, .131], [.599, .103, .093], [.599, .071, .067]], 29);
    band(b, violet, .544, .159, .142, .0057);
  },
  crown(b) {
    for (const d of sides) {
      b.bead(mint, [d * .181, -.051, -.017], .011, 8);
      for (let i = 0; i < 4; i++) b.bead(i % 2 ? violet : magenta, [d * (.157 - .019 * i), .131 + .019 * i,
        -.091 + .014 * i], [.024, .013, .016], 9, -d * .297);
    }
  },
  glove(b, _f, a) {
    hand(b, a.side, indigo, false, a.palmScale, false, a.thumb, a.fingers, undefined, a.index);
  },
  cuff(b, a) {
    turnback(b, a, plum, mint);
    b.on(a.elbow, () => {
      band(b, lake, -.109, .067, .067, .053);
      for (const d of sides) band(b, glint, -.109 + d * .023, .068, .068, .003);
    });
  },
  build(b, f, item) {
    const basin = f.extra(b, 'basin', item, [0, -.057, 0], () => pool(b));
    for (let j = 0; j < 23; j++) f.extra(b, 'petal' + j, basin, [0, .037, 0], () => flower(b));
    f.extra(b, 'spark', item, [0, 0, 0], (_, body) => sprite(b, f, body));
  },
  animate(f, m) {
    const { item, spark, tiara } = f.extras;
    const t = m.time, k = appearance(t), up = flight(t), sway = m.motion;
    m.emission = .091 + k * (.391 + .273 * up);
    m.secondEmission = .33 - .17 * k;
    item.position.set(-.009 * m.turn * m.ride, .286 + .101 * m.lift, depth(m, .261, .333, .327));
    item.rotation.set(-.079, -.219 * m.turn * m.ride, .031 * sin(.731 * t) * sway);
    for (let j = 0; j < 23; j++) {
      const petal = f.extras['petal' + j], inner = j >= 13;
      petal.rotation.set(-(inner ? .571 : .097) - .81 * (1 - k), tau * (inner ? (j - 13) / 10 : j / 13), 0, 'YXZ');
      petal.scale.setScalar(inner ? .73 : 1);
    }
    spark.position.set(.014 * sway * sin(.571 * t), .0037 + .059 * k + .041 * up + .0041 * sway * cos(1.371 * t),
      .011 * sway * sin(.31 * t));
    spark.rotation.set(-.321 + .051 * sway * cos(.83 * t), -.737 * m.turn + .31 * sway * sin(.579 * t),
      .079 * sway * sin(.619 * t), 'YXZ');
    spark.scale.setScalar(Math.max(.001, k));
    tiara.rotation.set(-.119 * up, .269 * sway * sin(.849 * t), .117 * cos(.91 * t) * sway);
    for (const d of sides) {
      const end = d < 0 ? 'L' : 'R';
      f.extras['reach' + end].rotation.z = d * (.217 + .239 * d + .717 * up + .273 * sway * sin(1.631 * t + d));
      f.extras['foot' + end].rotation.x = d * (.331 + .31 * up) + .117 * sway * sin(2.7 * t);
      for (const high of [true, false]) {
        const phase = t * 7.413 + (high ? 0 : -.71);
        f.extras[(high ? 'high' : 'low') + end].rotation.set(0, d * (.497 + .477 * sway * cos(phase)),
          d * .113 * sway * sin(phase), 'YXZ');
      }
    }
  },
  hand(a, item, m) {
    const d = a.side, size = a.palmScale ?? 1;
    grasp(a, item, [d * .0573, -.0837, 0], [-d * .032 * size, -.058 * size, 0],
      [.917 + .011 * m.lift, d * .428, -d * 1.257], [d * .187, -1, .071]);
    curl(a, .283, .723, .009);
  },
};
