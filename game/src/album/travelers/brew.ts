import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import { sides, tau, type Knot, type Sculpt } from '../../passengers/sculpt';
import { band, glint, gold } from '../../passengers/tailor';
import { curl, depth } from './acting';
import { turnback } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const copper = '#bd6b38', ochre = '#ffb448', ruby = '#af255e', heath = '#e71355';
const iron = '#3a2939', earth = '#422d35', peat = '#583e38', sage = '#728059', loch = '#264e50';
const grey = '#8d8380', ash = '#b8a99b', snow = '#e1ccac';
const first = (t: number) => 1 - smooth(175.41, 179.71, t);
const last = (t: number) => 1 - smooth(199.13, 203.31, t);
const bloom = (t: number) => smooth(59.73, 63.97, t) * (1 - smooth(94.11, 110.37, t)) +
  smooth(119.39, 124.31, t) * (1 - .47 * smooth(199.13, 210.37, t));
const wave = (t: number) => smooth(110.13, 126.31, t) * (1 - smooth(139.31, 147.31, t)) +
  smooth(169.71, 179.71, t) * (1 - smooth(189.51, 201.13, t));

function knot(b: Sculpt, color: string, size: number, inlay = false) {
  const loop: Knot[] = [];
  // A single closed trefoil. Each crossing has a raised and a buried side.
  for (let i = 0; i <= 42; i++) {
    const a = tau * i / 42;
    loop.push([size * (sin(a) + 2 * sin(2 * a)), size * .93 * (cos(a) - 2 * cos(2 * a)),
      size * .33 * sin(3 * a), size * .187]);
  }
  b.stroke(color, loop, inlay ? 29 : 56, inlay ? 4 : 6);
}

function pot(b: Sculpt) {
  b.loft(copper, [[-.053, 0, 0], [-.053, .044, .044], [-.04, .067, .067], [-.028, .077, .077],
    [-.009, .081, .081], [.027, .081, .081], [.04, .075, .075], [.044, .081, .081],
    [.048, .077, .077], [.046, .07, .07], [.034, .068, .068], [.027, .07, .07], [.024, 0, 0]], 39);
  b.loft(iron, [[-.057, 0, 0], [-.057, .062, .062], [-.049, .064, .064]], 29);
  for (const y of [-.01, .029, .044]) {
    band(b, iron, y, .081, .081, .0041, 0, .003, 37);
    band(b, gold, y + .0023, .082, .082, .0013, 0, .002, 37);
  }
  for (const d of sides) {
    b.rim(iron, [.08 * d, .019, 0], .022, .025, .0044, 23);
    b.rim(gold, [.08 * d, .019, .0023], .0237, .0267, .0009, 21);
    b.bead(peat, [.081 * d, 0, 0], [.005, .009, .009], 8);
  }
  // The unlit copper inlay stays after the amber reflection dies.
  for (let i = 0; i < 9; i++) {
    const a = tau * i / 9;
    b.place([.083 * sin(a), .009, .083 * cos(a)], [0, a, 0], () => knot(b, earth, .0066, true));
  }
}

function ember(b: Sculpt) {
  b.light(2.01, () => b.grid(ochre, 17, 13, (u, v) => {
    const r = .014 * (1 - v * .513) * sin(v * PI) ** (.63 + .21 * v);
    return [r * sin(u * tau), .044 * v - .0114, -r * cos(u * tau), .91 + .317 * v,
      v > .68 ? glint : v < .24 ? copper : ochre];
  }, true));
}

function heather(b: Sculpt, count: number) {
  for (let j = 0; j < count; j++) {
    const a = j * 2.431;
    const x = .021 * sin(a), z = .017 * cos(a), y = .071 + .017 * sin(a * .57);
    b.stroke(sage, [[0, 0, 0, .0021], [x * .38, y * .58, z * .31, .0014], [x, y, z, .00031]], 5, 5);
    for (let i = 0; i < 5; i++) {
      const v = .49 + .119 * i, d = i % 2 ? 1 : -1;
      const u = x * v * .87 + d * .0034, w = z * v * .91;
      b.bead(j % 2 ? heath : ruby, [u, y * v, w], [.0047, .007, .0041], 6, -.41 * d);
      b.light(.41, () => b.bead('#ffe2bd', [u + d * .001, y * v + .0051, w], .0017, 5));
    }
    b.bead(sage, [x * .61, y * .37, z * .54], [.004, .017, .0023], 7, -.43 * sin(a));
  }
}

function whiskers(b: Sculpt) {
  b.loft(grey, [[-.213, .051, .031, -.143], [-.187, .097, .064, -.113],
    [-.151, .141, .096, -.081], [-.122, .158, .113, -.059], [-.094, .161, .124, -.029]], 23);
  for (const d of sides) {
    for (let j = 0; j <= 8; j++) {
      const x = .011 + j * .018, z = -.177 + .00134 * j * j;
      const turn = .012 * sin(j * 1.713 + d), h = .01 * j;
      b.stroke(j % 2 ? grey : ash, [[x * d, -.111 + .004 * j, z + .026, .013],
        [d * (x + .59 * turn), -.149 + .008 * j, z, .021],
        [d * (x + turn), -.197 + h, z - .011, .017],
        [d * (x - .013 + turn), -.224 + h, z - .003, .012],
        [d * (x + .006), -.227 + h, z + .013, .0003]], 10, 6, .85, j % 3 ? snow : grey);
    }
    b.stroke(ash, [[.009 * d, -.061, -.191, .006], [.036 * d, -.063, -.194, .014],
      [.074 * d, -.073, -.175, .017], [.101 * d, -.091, -.149, .011], [.107 * d, -.113, -.139, .0009]],
    13, 7, .84, snow);
  }
}

export const brewer: Part = {
  name: 'Eamon Briar',
  closeup: { lift: .009, crown: .028 },
  seed: 4702,
  lamp: ochre,
  secondLamp: ['lastEmber', '#ff9538'],
  style: {
    scale: 1.004, head: [.792, .826, .801], breadth: 1.011, hunch: .117, seed: 7.517,
    skin: {
      base: '#c38059', flush: '#b4553c', crease: '#823c30', lips: '#a44232', hair: grey,
      iris: '#73979a', jaw: 1.016, aperture: .374, slant: -.063, arch: -.107, mature: true,
      beard: .73, nose: .043, noseTip: -.047, smile: .003, brow: .018, detail: true,
    },
    cut: 'fade', shine: ash, outfit: 'pea',
    wool: '#42615a', trim: peat, cloth: ruby, trousers: '#43353d', leather: earth,
  },
  score: [
    [0, 'road'], [4.7, 'window', .16], [8.62, 'hands', .31], [11.46, 'screen', .24],
    [15.88, 'road', .19], [19.77, 'window', .31], [24.6, 'hands', .43],
    [28.11, 'neighbor', .46], [30.19, 'screen', .31], [34.71, 'window', .37],
    [39.91, 'road', .26], [44.62, 'hands', .51], [48.27, 'window', .59],
    [52.76, 'rest', .19], [55.29, 'screen', .28], [59.73, 'hands', .64],
    [63.97, 'window', .86], [68.38, 'neighbor', .77], [70.51, 'hands', .59],
    [73.93, 'screen', .37], [78.71, 'window', .45], [82.91, 'road', .31],
    [86.36, 'hands', .54], [89.72, 'screen', .33], [94.11, 'window', .29],
    [99.16, 'road', .19], [103.71, 'hands', .36], [107.37, 'rest', .16],
    [110.13, 'screen', .28], [114.67, 'window', .44], [119.39, 'hands', .66],
    [124.31, 'neighbor', .88], [126.62, 'window', .79], [131.77, 'hands', .74],
    [135.31, 'screen', .47], [139.31, 'road', .34], [143.49, 'window', .52],
    [147.31, 'hands', .61], [151.69, 'screen', .39], [155.92, 'window', .53],
    [160.03, 'rest', .31], [162.61, 'road', .41], [166.83, 'hands', .63],
    [169.71, 'window', .67], [173.31, 'screen', .68], [175.41, 'hands', .94],
    [179.71, 'rest', .81], [182.13, 'neighbor', .69], [184.33, 'window', .43],
    [189.51, 'road', .39], [193.71, 'screen', .54], [196.39, 'hands', .71],
    [199.13, 'window', .97], [201.43, 'hands', 1], [203.31, 'rest', .73],
    [206.27, 'road', .37], [210.37, 'neighbor', .33], [212.64, 'hands', .24],
    [216.13, 'window', .17], [221.47, 'screen', .14], [225.73, 'window', .11],
  ],
  expression(m, at) {
    const t = m.time, cold = 1 - last(t), fading = 1 - first(t);
    return {
      smile: -.231 - .21 * fading - .137 * cold + .147 * bloom(t), lids: .079 * fading + .127 * cold,
      brow: -.141 + .282 * wave(t), lean: -.037 * fading - .017 * cold,
      tilt: -.041 * m.turn + .099 * wave(t) * m.turn,
      pitch: at === 'hands' ? .169 * m.lift : -.061 * fading - .083 * cold,
    };
  },
  garment(b, m) {
    m.panel(loch, [[-.061, -.17, .17], [.123, -.181, .181], [.419, -.146, .146], [.533, -.111, .111]]);
    for (let i = 0; i < 6; i++) {
      const y = .039 + i * .062;
      m.seam(i % 2 ? earth : sage, [[-.136, y], [0, y + .0041], [.136, y]], i % 2 ? .0061 : .0027, .013);
      m.seam(i % 2 ? copper : sage, [[y - .194, .019], [y - .194, .413]], .0037, .012);
    }
    m.seam(earth, [[-.146, .071], [-.017, .259], [.096, .423], [.133, .514]], .039, .028);
    m.seam(copper, [[-.146, .063], [-.017, .251], [.096, .415], [.133, .506]], .0031, .067);
    m.panel(peat, [[.026, -.154, .154], [.106, -.173, .173]], .031);
    for (const d of sides) {
      m.seam(iron, [[d * .151, .151], [d * .116, .347], [d * .108, .518]], .013, .037);
      for (let j = 0; j < 4; j++) m.stud(d * (.147 - .011 * j), .186 + j * .091, .0071, copper);
    }
    b.place([0, .063, m.front(0, .063, .039)], [0, 0, 0], () => {
      b.rim(copper, [0, 0, 0], .051, .042, .006, 19);
      b.bead(iron, [0, 0, 0], [.047, .038, .009], 13);
      b.place([0, 0, -.014], [0, PI, 0], () => knot(b, gold, .011));
    });
    b.loft(earth, [[.484, .097, .094], [.524, .131, .132], [.553, .138, .133], [.58, .121, .116],
      [.587, .089, .079]], 27);
    band(b, peat, .551, .138, .138, .037);
    band(b, copper, .569, .136, .137, .007);
    b.place([-.114, .387, m.front(-.114, .387, .037)], [-.039, .43, .17], () => {
      b.bead(earth, [0, 0, 0], [.032, .032, .011], 11);
      b.rim(copper, [0, 0, -.011], .027, .027, .0051, 15);
      b.bead(ruby, [0, 0, -.009], [.021, .021, .014], 7);
      b.bead(glint, [.009, .009, -.021], .0031, 6);
      heather(b, 5);
    });
  },
  cuff(b, a) {
    turnback(b, a, peat, copper);
    b.on(a.upper, () => {
      band(b, peat, -.139, .079, .084, .069, 0, .007, 23);
      for (const d of sides) band(b, sage, -.139 + d * .027, .081, .085, .007);
      b.place([a.side * .078, -.139, 0], [0, PI * a.side / 2, 0], () => knot(b, gold, .009));
    });
  },
  crown(b, f) {
    f.portrait.chin(b, f.head, () => whiskers(b));
    b.place([0, .041, .013], [.081, .039, -.117], () => {
      b.loft(loch, [[.047, .177, .181], [.061, .204, .211], [.089, .205, .215], [.129, .242, .253],
        [.183, .251, .249], [.229, .221, .221], [.253, .157, .164], [.281, 0, 0]], 38,
      (p, a, i) => {
        const ripples = (i > 2 ? .0041 : .0011) * cos(a * 12);
        p[0] += ripples * sin(a); p[2] -= ripples * cos(a);
        p[3] = .93 + .084 * sin(a * 12) + .031 * sin(a * 7);
      });
      band(b, peat, .081, .211, .221, .039);
      band(b, copper, .069, .213, .223, .007);
      b.bead(ruby, [0, .285, 0], [.03, .019, .032], 11);
      b.place([-.134, .111, -.188], [-.267, .687, .49], () => {
        b.bead(earth, [0, 0, 0], [.026, .031, .011], 8);
        b.place([0, 0, -.013], [0, PI, 0], () => knot(b, gold, .0086));
        heather(b, 4);
      });
    });
  },
  build(b, f, item) {
    pot(b);
    f.extra(b, 'knotwork', item, [0, .009, 0], () => {
      for (let i = 0; i < 9; i++) {
        const a = tau * i / 9;
        b.place([.084 * sin(a), 0, .084 * cos(a)], [0, a, 0], () => b.light(1.36, () => knot(b, ochre, .0066)));
      }
    });
    const spark = f.extra(b, 'spark', item, [-.032, .093, .009], () => {});
    f.extra(b, 'smallEmber', spark, [0, 0, 0], () => ember(b));
    f.extra(b, 'lastEmber', item, [.032, .104, .009], () => ember(b));
    f.extra(b, 'wort', item, [0, .038, 0], () => {
      b.light(.71, () => b.loft('#dc822b', [[0, .066, .066], [.0031, .066, .066], [.0031, 0, 0]], 32));
      for (const d of sides) b.place([.031 * d, .004, 0], [PI / 2, 0, 0], () => {
        b.rim(copper, [0, 0, 0], .019, .019, .0017, 17);
        b.rim(glint, [0, 0, 0], .011, .011, .0009, 13);
      });
    });
    f.extra(b, 'summer', item, [0, .021, 0], () => {
      for (const d of sides) b.place([d * .027, 0, -.039], [-.54, .11, -.411 * d], () => heather(b, 6), [.91, .87, .94]);
    });
  },
  animate(f, m) {
    const { item, spark, smallEmber, lastEmber, wort, summer, knotwork } = f.extras;
    const t = m.time, little = first(t), big = last(t), flowers = bloom(t), storm = wave(t);
    const breeze = m.motion * sin(.739 * t), tremor = m.motion * sin(1.73 * t);
    m.emission = .029 + .437 * little;
    m.secondEmission = .067 + big * (.445 + .136 * flowers);
    item.position.set(.023 * m.turn * m.ride, .231 + .164 * m.lift, depth(m, .265, .329, .303));
    item.rotation.set(-.026 + .033 * storm * tremor, -.217 * m.turn * m.ride, .021 * tremor + .042 * storm * breeze);
    spark.position.y = .093 + .006 * breeze + .037 * (1 - little);
    lastEmber.position.y = .104 - .005 * breeze + .037 * (1 - big);
    smallEmber.scale.setScalar(Math.max(.001, little * .719));
    lastEmber.scale.setScalar(Math.max(.001, big * 1.31));
    smallEmber.rotation.z = .149 * sin(.413 * t - 1) * m.motion;
    lastEmber.rotation.z = .149 * sin(.413 * t + 1) * m.motion;
    wort.position.y = .031 + .007 * big + .0013 * tremor;
    wort.scale.setScalar(Math.max(.001, big));
    knotwork.scale.setScalar(.813 + .187 * big);
    summer.scale.y = .073 + .927 * flowers;
    summer.rotation.z = .041 * tremor + .127 * storm * breeze;
  },
  hand(a, item, m) {
    const d = a.side, size = a.palmScale ?? 1;
    reach(a, item, [d * .1065, -.011, .016], [-.034 * d * size, -.057 * size, 0],
      [1.718 + .127 * m.lift, d * .27, d * .137], .083);
    curl(a, .656, .591, .17);
  },
};
