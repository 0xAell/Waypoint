import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import { sides, type Sculpt } from '../../passengers/sculpt';
import { band, gold, glint } from '../../passengers/tailor';
import { curl, depth } from './acting';
import { burst, turnback } from './needles';
import type { Part } from './part';

const { cos, sin, PI } = Math;
const vellum = '#f1daac', ivory = '#ffffdf', ruby = '#a83430', ink = '#34413e', olive = '#467d5a';
const corn = '#ffb217', oak = '#845334', wine = '#661d27', sea = '#53938a', nile = '#214941';
const home = (t: number) => .12 + .84 * smooth(14.93, 31.17, t) - .711 * smooth(59.14, 68.16, t)
  + .731 * smooth(74.873, 85.71, t);
const answer = (t: number) => smooth(151.76, 164.11, t);

function board(b: Sculpt, d: number) {
  b.box(ruby, [d * .05, 0, 0], [.014, .042, .122], .002);
  // The left half slides into the right. Neither cover changes length.
  const y = d * .0098;
  b.box(vellum, [0, y, 0], [.102, .017, .115], .001);
  b.box(wine, [0, y + d * .009, 0], [.112, .004, .12], .001);
  for (const s of sides) {
    b.box(gold, [d * .054, 0, s * .045], [.008, .041, .009], .001);
    b.box(oak, [0, y, s * .0576], [.097, .0011, .001], .0001);
    b.box(ivory, [0, y + .004, s * .0581], [.096, .002, .001], .0001);
  }
  for (let j = 0; j < 5; j++) {
    const z = -.029 + j * .0145;
    b.place([.0571 * d, 0, z], [.764, 0, 0], () => b.box(j === 2 ? corn : gold, [0, 0, 0], [.0021, .006, .006]));
  }
}

function leaf(b: Sculpt) {
  b.box(vellum, [0, .0385, 0], [.033, .077, .0018], .0003);
  b.box(ink, [0, .041, 0], [.023, .039, .0021], .0003);
  b.light(1.76, () => b.box(corn, [0, .041, 0], [.019, .034, .0025], .0003));
  b.box(olive, [0, .041, 0], [.0021, .037, .003], .0003);
  b.box(olive, [0, .044, 0], [.022, .002, .003], .0003);
  for (const s of sides) {
    b.box(oak, [s * .0157, .0385, 0], [.0011, .077, .0023], .0002);
    b.box(ruby, [0, .0385 + s * .0323, 0], [.032, .002, .003], .0002);
  }
  for (let i = -2; i <= 2; i++) b.place([i * .005, .014, 0], [0, 0, .76],
    () => b.box(ruby, [0, 0, 0], [.0028, .0028, .0021], .0002));
}

function roof(b: Sculpt) {
  for (const d of sides) {
    b.grid(vellum, 2, 1, (u, v) => [(.197 * u - .0985) * (1 - v), .077 + .048 * v, d * .006, .81 + .15 * u],
      false, d > 0);
    b.box(oak, [0, .078, 0], [.199, .004, .072]);
    b.place([.053 * d, .102, 0], [0, 0, -.446 * d], () => {
      b.box(ivory, [0, -.002, 0], [.121, .005, .085], .001);
      b.box(ruby, [0, .001, 0], [.123, .004, .086], .001);
      for (let i = -2; i <= 2; i++) b.box(wine, [.021 * i, .003, 0], [.002, .001, .086]);
    });
    b.rim(ink, [0, .095, d * .0062], .011, .011, .002, 19);
  }
  b.light(2.13, () => b.bead(corn, [0, .095, 0], [.011, .011, .0092], 15));
  b.box(ink, [0, .095, 0], [.0016, .022, .019]);
  b.box(ink, [0, .095, 0], [.022, .0016, .019]);
  b.box(oak, [.057, .112, -.012], [.011, .033, .015]);
  b.box(ruby, [.057, .129, -.012], [.014, .005, .017]);
}

function bird(b: Sculpt) {
  b.stroke(ink, [[0, -.002, .017, .001], [0, 0, 0, .008], [0, .011, -.015, .004],
    [0, .012, -.025, .0007]], 7, 4);
  for (const d of sides) {
    b.stroke(ink, [[0, 0, .005, .004], [d * .0131, -.007, .027, .0002]], 2, 4, .23);
    b.bead(ivory, [.0034 * d, .011, -.015], .0014, 5);
  }
}

function wing(b: Sculpt, d: number) {
  for (const back of [false, true]) b.grid(back ? gold : corn, 3, 3, (u, v, i) => [
    d * u * .042, .008 * sin(PI * u) - .013 * u, (.022 * v - .017) * (1 - u) + .015 * u,
    .72 + .12 * i, i === 2 ? vellum : back ? gold : corn,
  ], false, back === (d > 0));
}

export const binder: Part = {
  name: 'Tomi Linden',
  seed: 7789,
  lamp: corn,
  style: {
    scale: .972, head: [.78, .817, .774], breadth: .929, hunch: .119, seed: 8.27,
    skin: {
      base: '#daa784', flush: '#c57864', crease: '#934d43', lips: '#a04740', hair: '#969890',
      iris: '#69817c', jaw: .973, aperture: .394, slant: .014, arch: -.113, mature: true,
      smile: .008, nose: .036, noseTip: -.047, brow: .0077, detail: true,
    },
    cut: 'kerchief', shine: '#e9deca', outfit: 'cardigan',
    wool: '#ad4432', trim: olive, cloth: corn, trousers: '#263a36', leather: '#653529',
  },
  score: [
    [0, 'road'], [3.73, 'screen', .19], [7.64, 'hands', .27], [10.81, 'window', .23],
    [14.93, 'hands', .48], [17.61, 'screen', .52], [20.2, 'hands', .76],
    [23.51, 'neighbor', .81], [25.67, 'window', .56], [29.81, 'hands', .94],
    [33.11, 'window', .72], [37.78, 'screen', .33], [41.62, 'road', .19], [44.85, 'rest', .16],
    [47.41, 'window', .29], [50.89, 'hands', .63], [53.47, 'neighbor', .81],
    [55.96, 'screen', .59], [59.14, 'hands', .49], [62.21, 'window', .35],
    [65.88, 'road', .16], [68.16, 'rest'], [70.74, 'hands', .13], [72.81, 'screen', .27],
    [74.873, 'hands', .54], [78.29, 'window', .59], [82.49, 'hands', .88],
    [85.71, 'neighbor', .99], [87.92, 'window', .66], [92.71, 'screen', .32],
    [97.33, 'road', .19], [101.13, 'hands', .33], [104.07, 'window', .47],
    [108.33, 'screen', .37], [112.08, 'neighbor', .54], [114.52, 'hands', .79],
    [118.17, 'road', .36], [121.47, 'window', .42], [125.91, 'rest', .19],
    [129.26, 'screen', .31], [133.18, 'window', .45], [137.31, 'hands', .66],
    [141.49, 'road', .27], [144.61, 'screen', .36], [148.22, 'hands', .61],
    [151.76, 'window', .82], [155.91, 'hands', .94], [159.17, 'neighbor', .97],
    [161.41, 'hands', 1], [164.11, 'window', .88], [169.41, 'screen', .43],
    [172.71, 'window', .28],
  ],
  expression(m, at) {
    const up = home(m.time), bird = answer(m.time), loss = smooth(59, 68, m.time) * (1 - smooth(72, 76, m.time));
    return {
      lean: -.061 * loss, lids: .23 * loss, brow: .25 * bird - .171 * loss,
      pitch: at === 'hands' ? .047 + .113 * m.lift + .073 * bird : -.124 * loss,
      tilt: -.091 * m.turn * up, smile: .168 * up + .26 * bird - .39 * loss,
    };
  },
  garment(b, m) {
    m.panel(nile, [[-.061, -.16, .16], [.22, -.155, .155], [.416, -.129, .129],
      [.494, -.118, .118], [.567, -.081, .081]]);
    m.panel(olive, [[-.042, -.146, .146], [.31, -.121, .121], [.381, -.098, .098]], .009);
    for (const d of sides) {
      const edge = d * .109;
      m.seam(sea, [[edge, .332], [d * .124, .441], [d * .067, .567]], .019, .011);
      m.seam(gold, [[edge, .332], [d * .124, .441], [d * .067, .567]], .0022, .031);
      m.stud(edge, .357, .0114, gold);
      for (let j = 0; j < 6; j++) {
        m.stud(d * (.136 - .004 * j), .034 + j * .047, .0036, vellum);
      }
    }
    // A pair of flat sewing bodkins in the linen pocket.
    for (const d of sides) {
      const x = d * .026;
      b.stroke(oak, [[x, .252, -.158, .005], [x * 1.66, .378, -.158, .005],
        [x * 1.78, .401, -.158, .0011]], 7, 7);
      b.bead(d < 0 ? corn : ruby, [x * 1.78, .401, -.158], .011, 8);
    }
    m.panel(nile, [[.121, -.081, .081], [.283, -.092, .092]], .031);
    m.seam(vellum, [[-.092, .282], [0, .282], [.092, .282]], .0041, .033);
    b.place([0, .204, m.front(0, .204, .039)], [0, 0, -.54], () => burst(b, glint, .039, 11));
    b.loft(ivory, [[.489, .128, .116], [.524, .132, .121], [.557, .115, .123], [.579, .091, .104]], 21);
    band(b, corn, .55, .129, .128, .009);
  },
  crown(b) {
    b.place([0, .194, -.235], [.036, 0, .19], () => {
      bird(b);
      for (const d of sides) b.place([0, 0, -.005], [-.78, 0, .96 * d], () => wing(b, d));
    });
    for (const d of sides) {
      b.stroke(gold, [[.178 * d, -.014, .008, .0042], [.172 * d, -.072, .013, .0024]], 6, 5);
      b.bead(ruby, [d * .172, -.071, .013], [.012, .021, .012], 9);
      b.bead(glint, [d * .18, -.068, .004], .0039, 6);
    }
  },
  cuff(b, a) {
    turnback(b, a, nile, corn);
    b.on(a.elbow, () => {
      for (const d of sides) band(b, vellum, -.137 + .013 * d, .059, .062, .0067);
      for (let j = 0; j < 9; j++) {
        const t = j * 2 * PI / 9;
        b.bead(gold, [.061 * sin(t), -.137, .063 * cos(t)], .0042, 6);
      }
    });
  },
  build(b, f, item) {
    // A stitched strip of concertina paper spans both sliding covers.
    // It keeps each window sill on a solid floor as the book opens.
    f.extra(b, 'floor', item, [0, 0, 0], () => {
      b.box(ivory, [0, .022, 0], [.202, .004, .114], .0004);
      b.box(vellum, [0, 0, 0], [.201, .038, .117], .0004);
      for (const d of sides) {
        for (let j = -2; j <= 2; j++) b.box(j ? ivory : oak, [0, j * .0074, d * .0586],
          [.204, .001, .0011], .0001);
        b.box(wine, [0, -.019, d * .056], [.203, .004, .009], .0004);
      }
    });
    for (const d of sides) {
      f.extra(b, d < 0 ? 'boardL' : 'boardR', item, [0, 0, 0], () => board(b, d));
      for (let i = 1; i <= 3; i++) f.extra(b, 'fold' + d * i, item, [0, .023, 0], () => leaf(b));
    }
    f.extra(b, 'roof', item, [0, .023, 0], () => roof(b));
    const swallow = f.extra(b, 'swallow', item, [0, .121, 0], () => bird(b));
    for (const d of sides) {
      f.extra(b, d < 0 ? 'goldL' : 'goldR', swallow, [0, 0, 0], () => wing(b, d));
    }
  },
  animate(f, m) {
    const { item, floor, boardL, boardR, roof, swallow, goldL, goldR } = f.extras;
    const t = m.time, opening = home(t), flight = answer(t), lift = m.lift;
    const arc = 1.377 - 1.289 * opening, wide = cos(arc), high = .613 + .387 * opening;
    const breath = sin(t * 1.76) * m.motion;
    m.emission = .136 + .467 * opening + .179 * flight;
    item.position.set(.003 * m.turn * m.ride, .219 + .137 * lift, depth(m, .283, .347, .34));
    item.rotation.set(-.12 - .116 * lift, -.247 * m.turn * m.ride, .027 * breath);
    boardR.position.x = .083 * wide - .022;
    boardL.position.x = -boardR.position.x;
    floor.scale.x = (boardR.position.x + .045) / .101;
    for (const d of sides) for (let j = 0; j < 3; j++) {
      const fold = f.extras['fold' + d * (j + 1)];
      fold.position.x = d * (j + .5) * .033 * wide;
      fold.position.z = -.013 + .0165 * sin(arc);
      fold.rotation.y = d * (j % 2 ? arc : -arc);
      fold.scale.y = high;
    }
    roof.scale.set(wide, high, 1);
    roof.position.z = -.013 + .0165 * sin(arc);
    swallow.scale.setScalar(Math.max(.001, flight));
    swallow.position.set(.057 * wide - .082 * flight, .023 + .129 * high + .046 * flight + .005 * flight * breath,
      -.025 + .026 * flight);
    swallow.rotation.set(.031, .57 * m.turn + .14 * breath, .111 * breath);
    goldL.rotation.z = -.36 - .627 * sin(4.2 * t) * m.motion;
    goldR.rotation.z = -goldL.rotation.z;
  },
  hand(a, item, m, { boardR }) {
    const d = a.side, size = a.palmScale ?? 1;
    reach(a, item, [d * (.075 + boardR.position.x), -.013, .009],
      [-.031 * d * size, -.054 * size, 0], [1.86 + .21 * m.lift, d * .22, d * .149], .092);
    curl(a, .39, .417, .144);
  },
};
