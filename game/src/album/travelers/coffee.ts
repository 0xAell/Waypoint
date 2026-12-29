import { Euler, Quaternion } from 'three';
import { smooth } from '../../core/math';
import { sides, tau, type Knot, type Point, type Sculpt, type Side } from '../../passengers/sculpt';
import { band, glint, gold, hand } from '../../passengers/tailor';
import { curl, depth, saucer } from './acting';
import { turnback } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const walnut = '#602b2b', honey = '#b76b3c', espresso = '#46201a', brass = '#bb7939';
const tile = '#28445d', denim = '#385d75', blue = '#527fa4', cherry = '#b82c3c', coral = '#d35e43';
const linen = '#f6e6ca', milk = '#fff4d9', crust = '#ce7534', sugar = '#ffdfa0', jam = '#df2445';
const wool = '#edc185', berry = '#80233a', hair = '#321e28', shine = '#975538';
const level = new Quaternion(), angle = new Euler();

// At the second verse the boards almost meet, then draw apart. In the
// last refrain she keeps them together right through the unfinished line.
const together = (t: number) =>
  smooth(30.683, 36.35, t) * smooth(61.31, 54.1, t) +
  .53 * smooth(78.5, 80.033, t) * smooth(83.65, 80.19, t) +
  smooth(84.8, 90.383, t) * smooth(116.3, 108.067, t) +
  smooth(158.267, 164.233, t);

function board(b: Sculpt, d: Side) {
  // A turned tray sawn down the diameter. Give each cut its own end
  // grain so that the two pieces are solid from the first row as well.
  const profile: [height: number, radius: number, dye: string][] = [
    [-.018, 0, walnut], [-.018, .087, walnut], [-.012, .093, honey],
    [-.009, .093, brass], [-.007, .093, walnut], [.008, .093, walnut],
    [.011, .093, brass], [.013, .093, honey], [.018, .089, honey],
    [.018, .085, gold], [.018, .083, walnut], [.018, .079, tile], [.018, 0, denim],
  ];
  b.grid(walnut, 36, profile.length - 1, (u, _v, _i, j) => {
    const [y, r, dye] = profile[j], a = u * PI;
    return [d * r * sin(a), y, -r * cos(a), .96 + .046 * sin(17 * a + j * .19), dye];
  }, false, d < 0);
  b.grid(honey, 8, profile.length - 1, (u, _v, i, j) =>
    [0, profile[j][0], profile[j][1] * (2 * u - 1), .82 + .09 * cos(i * 5 + j * .17)], false, d > 0);
  b.metal(() => {
    // A pair of magnets inset along the cut, below the hinge and cups.
    for (const z of [-.046, .046]) b.place([d * .00038, 0, z], [0, d * PI / 2, 0], () => {
      b.bead(brass, [0, 0, 0], [.0084, .0084, .00053], 10);
      b.bead('#938d84', [0, 0, -.00025], [.0066, .0066, .00034], 10);
    });
    // Little brass hinges at the bottom point of the biscuit.
    for (const x of [.004, .018]) b.box(brass, [x * d, .021, .072], [.004, .007, .009], .001);
    b.place([d * .011, .024, .072], [0, 0, PI / 2], () =>
      band(b, gold, 0, .0033, .0033, .02, 0, .001, 12));
    // A teaspoon sits just below each saucer.
    b.bead(gold, [d * .061, .0207, .01], [.0067, .0024, .0093], 11, -.071 * d);
    b.bead(brass, [d * .061, .0221, .01], [.0049, .0011, .0071], 9);
    b.stroke(gold, [[d * .061, .0211, .017, .0019], [d * .059, .02, .029, .0016],
      [d * .053, .02, .042, .0022], [d * .048, .0207, .051, .003], [d * .047, .0207, .052, .0003]], 12, 6, .83);
    for (let j = 0; j < 9; j++) {
      const a = d * (.34 + j * .108);
      b.place([.073 * sin(a), .0184, .073 * cos(a)], [0, a, 0], () =>
        b.bead(j % 2 ? brass : glint, [0, 0, 0], [.0012, .0007, j % 2 ? .0031 : .005], 6));
    }
  });
  // The two rings from the breakfast room, on facing notebook pages.
  b.box(walnut, [d * .0081, .019, -.057], [.016, .0024, .036], .001);
  b.box(linen, [d * .0077, .0206, -.057], [.0149, .0019, .034], .001);
  b.place([d * .0079, .0224, -.057 + d * .0047], [PI / 2, 0, 0], () =>
    b.metal(() => b.rim(gold, [0, 0, 0], .0062, .0062, .0012, 14)));
}

function demitasse(b: Sculpt, d: Side) {
  const dye = d < 0 ? coral : blue;
  b.surface(.26, .053, () => {
    b.loft(linen, [[0, 0, 0], [0, .022, .022], [.003, .032, .032], [.005, .032, .032],
      [.005, .03, .03], [.003, .019, .019], [.003, 0, 0]], 30);
    band(b, gold, .004, .0323, .0323, .0013, 0, .0006, 30);
    b.loft(dye, [[.003, 0, 0], [.003, .014, .014], [.006, .017, .017], [.012, .021, .021],
      [.023, .024, .024], [.037, .0254, .0254], [.042, .0256, .0256], [.044, .025, .025],
      [.044, .0231, .0231], [.043, .0226, .0226], [.029, .022, .022], [.028, 0, 0]], 36,
    (p, _a, j) => { if (j > 6) p[4] = milk; });
    for (const y of [.034, .04]) band(b, milk, y, .0258, .0258, .0016, 0, .001, 36);
    // The handle opens towards the back of the board, clear of her thumb.
    b.place([0, 0, 0], [0, d * .61, 0], () => b.stroke(dye, [
      [d * .022, .033, 0, .0034], [d * .032, .035, 0, .003],
      [d * .038, .029, 0, .0031], [d * .036, .021, 0, .003],
      [d * .029, .016, 0, .0027], [d * .021, .014, 0, .0034],
    ], 19, 8));
    // The same twenty-seven painted dots and two turns of milk as the
    // cups outside, including the ones tucked inside the handle.
    for (let i = 0; i < 27; i++) {
      const a = tau * i / 27, y = .022 + .0025 * sin(3 * a);
      const r = .024 + (y - .023) * (y < .023 ? .273 : .1);
      b.place([r * sin(a), y, -r * cos(a)], [0, -a, 0], () =>
        b.bead(milk, [0, 0, 0], [.00185, .00185, .00056], 6));
    }
  });
}

function latte(b: Sculpt) {
  b.surface(.32, .021, () => {
    b.loft(espresso, [[-.006, .0226, .0226], [.0001, .0228, .0228],
      [.0005, .021, .021], [0, .018, .018], [0, 0, 0]], 31);
    const foam: Knot[] = [];
    for (let j = 0; j <= 40; j++) {
      const v = j / 40, a = v * tau * 2;
      foam.push([.019 * v * sin(a), .00045, .019 * v * cos(a), .0015 - .0013 * v ** 3]);
    }
    b.stroke(linen, foam, 54, 5, .58);
    for (let j = 0; j < 7; j++) {
      const a = .49 + j * .376;
      b.bead(sugar, [.019 * cos(a), .00038, .019 * sin(a)], j % 3 ? .00063 : .00114, 5);
    }
  });
}

// The tip is the pivot. All layers share a straight cut at x = 0.
// The two inner edges stay flush as the brass catches tip up the biscuit.
function biscuit(b: Sculpt, d: Side) {
  const edge = (a: number, size: number, z: number): [number, number, number] => {
    const y = .004 + .00223 * (17 + 13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a));
    return [d * .039 * sin(a) ** 3 * size, .037 + (y - .037) * size, z];
  };
  b.metal(() => b.stroke(brass, [[.011 * d, 0, 0, .0027], [.011 * d, .014, -.002, .0024],
    [.017 * d, .031, -.004, .0012]], 8, 6));
  const layers: [size: number, z: number, dye: string][] = [
    [0, -.0045, honey], [.93, -.0045, honey], [1, -.0027, crust], [1, .0027, crust],
    [.96, .0049, sugar], [.89, .0053, milk], [.748, .0054, linen], [.69, .004, crust],
    [.68, .0048, cherry], [.63, .0053, jam], [0, .0061, jam],
  ];
  b.surface(.113, .28, () => b.grid(crust, 37, layers.length - 1, (_u, _v, i, j) => {
    const [size, z, colour] = layers[j];
    return [...edge(i * PI / 36, size, z), 1 + .056 * sin(i * 3.54 + j * .17), colour];
  }, true, d < 0), .144);
  for (let i = 0; i < 12; i++) {
    const a = .53 + .169 * i;
    b.bead(milk, edge(a, .854, .0056), .00114 + .00024 * sin(i * 3.71), 5);
  }
  b.stroke('#ff9c82', [[.008 * d, .055, .0055, .00016], [.014 * d, .0561, .0059, .00097],
    [.021 * d, .0521, .0057, .00014]], 7, 5);
}

function curls(b: Sculpt) {
  // A pinned puff, with short coiled locks turning back into the crown.
  // Only the fringe and the two loose tendrils fall below the head wrap.
  b.bead(hair, [.019, .236, .063], [.154, .101, .156], 15);
  for (let j = 0; j < 17; j++) {
    const a = j * 2.4, r = .165 * Math.sqrt(j / 17);
    const y = .308 - .124 * j / 17 + .021 * sin(1.51 * j);
    const w = .068 + .012 * cos(j * 4.19);
    b.place([.023 + r * sin(a), y, .061 - r * cos(a)], [.22, -a, .71 * sin(a * 5)], () => {
      b.bead(hair, [0, 0, 0], [w, .066, w], 9);
      b.stroke(hair, [[-.046, -.023, -.019, .009], [-.054, .014, -.036, .017],
        [-.017, .04, -.051, .023], [.031, .028, -.046, .022], [.034, -.012, -.051, .017],
        [.002, -.013, -.069, .011], [.003, .009, -.073, .001]], 14, 7, .8, shine);
    });
  }
  for (const d of sides) {
    b.stroke(hair, [[d * .09, .187, -.094, .013], [d * .137, .113, -.113, .039],
      [d * .163, .061, -.079, .029], [d * .161, .007, -.072, .02],
      [d * .169, -.026, -.059, .012], [d * .173, -.019, -.043, .002]], 16, 9, .82, shine);
    b.stroke(hair, [[d * .153, .106, -.094, .003], [d * .16, .062, -.106, .011],
      [d * .171, .019, -.069, .011], [d * .16, -.014, -.081, .009],
      [d * .151, -.044, -.079, .005], [d * .157, -.054, -.062, .0004]], 15, 7, .85, shine);
  }
  for (let j = 0; j < 4; j++) {
    const x = .117 - j * .061, z = -.176 + 2.1 * x * x;
    b.stroke(hair, [[x - .031, .17, z + .032, .011], [x - .024, .124, z - .004, .032],
      [x + .007, .111 + .013 * cos(j * 2), z - .008, .019],
      [x + .023, .129, z - .019, .012], [x + .008, .133, z - .024, .002]], 12, 8, .78, shine);
  }
}

function kerchief(b: Sculpt) {
  const bias = (a: number, v: number): Point => {
    const pleat = .0031 * sin(a * 7 + 4.3 * v) - .0043 * cos(v * 12 + .31 * sin(3 * a));
    const r = .209 + pleat - .022 * v + .016 * sin(v * PI);
    return [r * sin(a), .078 + .097 * v + .045 * cos(a) + .009 * sin(3 * a),
      .013 - (r + .015) * cos(a)];
  };
  b.grid(cherry, 60, 12, (u, v, _i, j) => {
    const a = u * tau, [x, y, z] = bias(a, v);
    const tuck = j === 0 || j === 12 ? .8 : 1;
    return [x * tuck, y, z * tuck, .94 + .114 * sin(13 * v + 2 * a),
      j === 1 || j === 11 ? berry : j === 2 || j === 10 ? coral : cherry];
  }, true);
  for (let j = 0; j < 38; j++) {
    const a = tau * j / 38;
    b.place(bias(a, j % 2 ? .36 : .67), [0, -a, 0], () =>
      b.bead(milk, [0, 0, -.0011], [.009, .009, .0032], 6));
  }
}

function bow(b: Sculpt) {
  for (const d of sides) {
    b.place([0, 0, 0], [0, .116 * d, .21 + d * .51], () => {
      b.stroke(cherry, [[0, 0, 0, .016], [d * .046, 0, -.007, .032], [d * .085, 0, 0, .035],
        [d * .098, 0, .009, .023], [d * .079, 0, .026, .033],
        [d * .039, -.003, .019, .031], [0, 0, .011, .019]], 18, 8, .44);
      b.stroke(berry, [[d * .017, -.005, -.021, .001], [d * .053, -.005, -.02, .004],
        [d * .093, .006, -.009, .0003]], 6, 5);
      for (const s of sides) {
        b.bead(milk, [d * .068, s * .016, -.017], [.006, .006, .0036], 6);
      }
    });
  }
  b.bead(berry, [0, 0, -.006], [.032, .035, .031], 12, .16);
  b.bead(cherry, [.003, 0, -.013], [.028, .034, .028], 12, -.33);
  b.bead(milk, [-.009, -.007, -.038], .0056, 7);
}

function bean(b: Sculpt, d: Side) {
  b.metal(() => {
    b.bead(glint, [0, 0, 0], .009, 9);
    b.rim(gold, [0, -.016, 0], .0069, .0123, .0022, 12);
    b.rim(gold, [0, -.044, 0], .0153, .0213, .003, 18, .21 * d);
  });
  b.bead(walnut, [0, -.044, 0], [.015, .021, .0097], 10, .21 * d);
  b.stroke(glint, [[-.002 * d, -.062, -.005, .0004], [-.004 * d, -.053, -.009, .0014],
    [.003 * d, -.04, -.01, .0017], [.001 * d, -.027, -.006, .0003]], 8, 5);
}

// The same little ear of wheat on the bib and each sleeve. The kernels
// lie in pairs, with the last three threads extending beyond the grain.
function wheat(b: Sculpt) {
  b.stroke(gold, [[-.006, -.036, 0, .0016], [0, -.013, 0, .002], [0, .034, 0, .001]], 6, 5);
  for (const d of sides) {
    for (let j = 0; j < 4; j++) {
      const y = -.011 + .009 * j + .001 * d, x = d * (.009 - .0009 * j);
      b.bead(j % 2 ? glint : sugar, [x, y, -.001], [.0038, .009, .0026], 6, -.83 * d);
      b.stroke(gold, [[x, y, 0, .0013], [x * 1.94, y + .014, 0, .00043]], 2, 4);
    }
    b.stroke(gold, [[0, -.024, 0, .001], [d * .013, -.022, 0, .0036],
      [d * .023, -.012, 0, .0003]], 6, 5);
  }
  b.bead(sugar, [0, .026, -.001], [.0039, .0081, .0027], 7);
}

export const coffee: Part = {
  name: 'Della Marlowe',
  seed: 8841,
  closeup: { lift: .038, crown: .062 },
  reachRate: 3.97,
  lamp: '#ffca8c',
  style: {
    scale: .972, head: [.783, .79, .769], breadth: .934, hunch: .042, seed: 3.941,
    skin: {
      base: '#9f5d41', flush: '#a43f39', crease: '#56262c', lips: '#a12d45', hair,
      iris: '#a76d36', jaw: 1.034, aperture: .427, slant: .021, arch: -.093, nose: .042,
      noseTip: -.038, smile: .013, brow: .011, mature: true, detail: true,
    },
    cut: 'fade', shine, outfit: 'cardigan',
    wool, trim: cherry, cloth: blue, trousers: '#29364c', leather: walnut,
  },
  score: [
    [0, 'road'], [3.71, 'screen', .12], [7.45, 'window', .16], [11.42, 'hands', .39],
    [13.16, 'hands', .59, 1], [14.1, 'neighbor', .64, 1], [16.5, 'screen', .51, .36],
    [18.67, 'road', .24], [21.91, 'window', .16], [24.48, 'neighbor', .26, .32],
    [26.22, 'hands', .36, .29], [28.07, 'screen', .25], [30.68, 'hands', .48],
    [33.87, 'hands', .71], [36.35, 'neighbor', .82], [38.68, 'window', .76],
    [42.07, 'screen', .56], [45.31, 'hands', .62], [48.38, 'window', .81],
    [51.79, 'hands', .69], [54.1, 'neighbor', .58], [56.39, 'hands', .49],
    [59.68, 'road', .24], [63.17, 'rest', .08], [66.52, 'window', .23],
    [69.65, 'screen', .18], [72.72, 'neighbor', .43, .53], [74.95, 'window', .34, .19],
    [78.5, 'hands', .49], [80.03, 'screen', .54], [81.68, 'road', .32],
    [84.8, 'hands', .6], [87.79, 'hands', .75], [90.38, 'neighbor', .91],
    [92.77, 'window', .81], [96.1, 'screen', .67], [99.61, 'hands', .58],
    [102.38, 'window', .72], [106.33, 'hands', .68], [108.07, 'rest', .49],
    [110.37, 'road', .36], [112.37, 'hands', .27], [116.3, 'window', .14],
    [121.67, 'screen', .21], [125.71, 'hands', .32, .11], [129.79, 'window', .24],
    [134.17, 'rest', .16], [136.39, 'road', .09], [140.07, 'screen', .21],
    [143.1, 'window', .31], [146.25, 'road', .27], [149.65, 'hands', .45],
    [150.97, 'hands', .63, 1], [151.95, 'neighbor', .7, 1], [154.27, 'window', .57, .72],
    [155.25, 'screen', .46, .23], [158.27, 'hands', .53], [161.07, 'hands', .83],
    [164.23, 'neighbor', .94], [166.61, 'window', .84], [169.57, 'hands', .68],
    [172.91, 'screen', .56], [175.88, 'window', .75], [179.73, 'hands', .81],
    [181.6, 'neighbor', .88], [183.94, 'road', .67], [187.55, 'hands', .52],
    [189.28, 'window', .66], [193.15, 'rest', .51], [195.43, 'screen', .67],
    [199.55, 'hands', .58], [201.3, 'window', .74], [205.15, 'road', .56],
    [207.53, 'screen', .67], [211.53, 'hands', .69], [213.38, 'neighbor', .83],
    [215.86, 'window', .79], [217.15, 'hands', .56], [218.52, 'rest', .43],
  ],
  expression(m, at) {
    const t = m.time, togetherness = together(t), quiet = smooth(186, 218.52, t);
    const doubt = smooth(69.65, 80.033, t) * smooth(87.73, 81.68, t);
    const check = at === 'hands' ? 1 : 0;
    return {
      smile: .064 + .217 * togetherness + .174 * m.touch - .23 * doubt - .152 * quiet,
      lids: .046 + .112 * quiet + .089 * doubt, brow: .12 * m.touch + .194 * doubt,
      pitch: .086 * m.lift * check - .046 * quiet, lean: -.018 * check * (1 - m.lift),
      yaw: check * m.turn * (.29 * m.touch + .095 * (1 - togetherness) * sin(1.26 * t)),
      tilt: m.turn * (.071 * m.touch - .09 * quiet + .067 * doubt) * m.motion,
    };
  },
  garment(b, m) {
    // Indigo apron, a bound pocket and two brass buckles. Follow the
    // contours of the sweater all the way round to the crossed straps.
    m.panel(denim, [[-.086, -.164, .164], [.054, -.171, .171], [.142, -.158, .158],
      [.226, -.116, .116], [.326, -.109, .109], [.448, -.102, .102]]);
    m.panel(tile, [[.075, -.078, .078], [.093, -.107, .107], [.201, -.107, .107]], .014);
    m.seam(sugar, [[-.103, .194], [0, .19], [.103, .194]], .0023, .023);
    m.seam(tile, [[-.098, .441], [0, .435], [.098, .441]], .009, .015);
    m.seam(sugar, [[-.092, .445], [0, .439], [.092, .445]], .0019, .024);
    b.loft(tile, [[.112, .176, .145, .005], [.119, .184, .149, .005],
      [.16, .178, .147, .005], [.164, .168, .135, .005]], 28);
    for (const d of sides) {
      m.seam(tile, [[d * .155, -.071], [d * .151, .116], [d * .111, .224],
        [d * .099, .329], [d * .093, .441]], .009, .012);
      m.seam(gold, [[d * .104, .219], [d * .091, .329], [d * .086, .434]], .0021, .018);
      m.stud(d * .092, .18, .0064, gold);
      const x = d * .078;
      b.stroke(tile, [[x, .411, m.front(x, .411, .018), .017],
        [d * .061, .487, -.159, .018], [d * .058, .531, -.144, .016],
        [d * .074, .573, -.109, .016], [d * .108, .59, -.047, .017],
        [d * .11, .594, .013, .017], [d * .105, .547, .106, .018],
        [d * .072, .441, m.back(.072, .441, .012), .017], [0, .307, m.back(0, .307, .013), .017],
        [-d * .142, .143, m.back(.142, .143, .003), .015]], 29, 7, .52);
      b.place([x, .425, m.front(x, .425, .028)], [.066, -.37 * d, 0], () => b.metal(() => {
        b.rim(gold, [0, .006, 0], .018, .021, .0037, 17);
        b.bead(glint, [0, -.019, 0], [.0071, .0071, .004], 8);
      }));
      b.place([d * .019, .357, m.front(.019, .357, .018)], [.007, -.084 * d, -.46 * d], () => wheat(b));
    }
    b.bead(cherry, [0, .322, m.front(0, .322, .019)], [.011, .008, .005], 9);
    // Cream scalloped collar with a cherry binding and a pearl button.
    b.loft(linen, [[.516, .138, .146], [.53, .132, .14], [.552, .119, .122],
      [.577, .096, .099], [.59, .079, .081]], 64, (p, a, j) => {
      const fold = cos(16 * a);
      p[1] += (1 - .25 * j) * (.007 * fold - .018 * cos(a));
      p[3] = .92 + .091 * fold;
    });
    band(b, cherry, .568, .116, .119, .029, 0, .012);
    band(b, berry, .56, .117, .12, .004);
    b.bead(milk, [0, .566, -.122], [.012, .012, .007], 9);
  },
  cuff(b, a) {
    turnback(b, a, tile, gold);
    const d = a.side;
    b.on(a.upper, () => {
      for (const j of [0, 1]) band(b, j ? cherry : linen, -.2 + j * .013, .071, .073, .009, .005);
      b.place([d * .066, -.084, .029], [0, -d * 1.91, 0], () => {
        b.bead(tile, [0, 0, .008], [.042, .054, .016], 15);
        b.rim(gold, [0, 0, -.001], .036, .047, .0026, 23);
        b.place([0, 0, -.008], [0, 0, -.147], () => wheat(b));
      });
    });
    b.on(a.elbow, () => {
      band(b, linen, -.218, .062, .062, .0061);
      for (let i = 0; i < 13; i++) {
        const t = tau * i / 13;
        b.bead(sugar, [.061 * sin(t), -.209, -.061 * cos(t)], .0027, 5);
      }
    });
  },
  glove(b, _f, a, s) {
    const d = a.side, size = a.palmScale ?? 1;
    hand(b, d, s.skin.base, false, size, false, a.thumb, a.fingers, undefined, a.index);
    // Short, unpainted nails follow the same knuckles as the fingertips.
    b.place([0, 0, 0], [0, 0, 0], () => {
      b.flex(a.thumb, -.017 * size, -.044 * size, () => {
        b.place([-d * .038, -.064, -.0593], [-.31, 0, -.19 * d], () => {
          b.bead('#d79375', [0, 0, 0], [.0086, .0097, .002], 9);
          b.stroke('#eab395', [[-.006, -.006, -.001, .0003], [0, -.008, -.0011, .001],
            [.006, -.006, -.001, .0003]], 5, 4);
        });
      });
      for (let j = 0; j < 4; j++) {
        const finger = j ? a.fingers : a.index ?? a.fingers;
        b.flex(finger, -.06 * size, (j ? -.128 : -.124) * size, () => {
          b.bead('#cb8264', [.0038 * d, j === 3 ? -.098 : -.114, (j - 1.5) * .0245],
            [.0013, .007, .0052], 7, -.54 * d);
          if (j === 2 && d < 0) b.place([-.007, -.079, .0114], [0, 0, .159], () =>
            b.metal(() => band(b, gold, 0, .014, .0116, .0057, 0, .002, 16)));
        });
      }
    }, [size, size, size]);
  },
  crown(b, f) {
    curls(b);
    kerchief(b);
    f.extra(b, 'bow', f.head, [-.097, .193, -.18], () => bow(b));
    for (const d of sides)
      f.extra(b, d < 0 ? 'beanL' : 'beanR', f.head, [d * .18, -.049, -.019], () => bean(b, d));
  },
  build(b, f) {
    for (const d of sides) {
      const side = d < 0 ? 'L' : 'R';
      const grip = f.extra(b, 'grip' + side, f.torso, [0, .22, -.281], () => {});
      const half = f.extra(b, 'board' + side, grip, [0, 0, 0], () => board(b, d));
      const cup = f.extra(b, 'cup' + side, half, [d * .048, .018, -.033], () => demitasse(b, d));
      f.extra(b, 'latte' + side, cup, [0, .039, 0], () => latte(b));
      f.extra(b, 'heart' + side, half, [0, .024, .072], () => biscuit(b, d));
    }
  },
  animate(f, m) {
    const { item, heartL, heartR } = f.extras;
    const t = m.time, meet = together(t);
    // Fully seat both magnets before tipping up the two leaves, and lay
    // them down again before the hands separate. The hinge is at the tip.
    const show = smooth(.87, 1, meet) * smooth(.13, .9, m.ride);
    const sigh = smooth(186, 194, t) * sin((t - 189.28) * PI / 3) * m.motion;
    heartL.rotation.x = heartR.rotation.x = -1.513 + show * (.711 + .043 * sigh);
    m.emission = .108 + .127 * meet + .039 * m.lift;
    item.position.set(.017 * m.turn * m.ride, .237 + .102 * m.lift, depth(m, .282, .31, .314) - .016 * m.ride * meet);
  },
  hold(f, m) {
    const { item, gripL, gripR, boardL, boardR, latteL, latteR, bow, beanL, beanR } = f.extras;
    const t = m.time, meet = together(t);
    const split = (1 - smooth(.04, .87, meet)) * m.ride * (.46 + .54 * m.motion);
    const reach = m.turn * m.touch, rock = m.motion * sin(t * 1.317);
    const yaw = -.93 * m.turn * m.ride;
    const tilt = .026 + .009 * rock, roll = .011 * m.motion * sin(.873 * t);
    // Counter the actual shoulder and walking angles before solving the
    // palms. The cue moves either hand without pitching the other cup.
    level.copy(f.hips.quaternion).multiply(f.torso.quaternion).invert();
    item.quaternion.setFromEuler(angle.set(tilt, yaw + f.hips.rotation.y + f.torso.rotation.y, roll, 'YXZ'))
      .premultiply(level);
    bow.rotation.set(.19 + .028 * rock, .47, -.24 - .17 * f.head.rotation.z);
    for (const d of sides) {
      const grip = d < 0 ? gripL : gripR, half = d < 0 ? boardL : boardR, foam = d < 0 ? latteL : latteR;
      grip.position.set(d * (.00027 + .039 * split), d * split * (.004 * rock - .038 * reach), .009 * d * split * reach)
        .applyQuaternion(item.quaternion).add(item.position);
      // Slide the turned rim between the fingers while sitting down.
      // Face the heart towards the neighbour without twisting the wrists.
      grip.quaternion.copy(item.quaternion);
      grip.rotateY(d * .073 * split - yaw);
      half.rotation.y = yaw;
      foam.rotation.set(-tilt, .12 * d * rock, -roll);
      const drop = d < 0 ? beanL : beanR;
      drop.rotation.set(-.83 * f.head.rotation.x + .062 * rock, -.5 * d,
        -.79 * f.head.rotation.z + d * .161 + .069 * m.motion * sin(1.91 * t + d));
    }
  },
  hand(a, _item, m, { gripL, gripR }) {
    saucer(a, a.side < 0 ? gripL : gripR);
    // The thumb rolls over the bevel as the catches engage. The nearer
    // hand takes a firmer grip when it offers the first coffee.
    const seat = smooth(.76, .98, together(m.time));
    const press = 4 * seat * (1 - seat) * m.ride * m.motion;
    const offer = a.side === -m.turn ? m.touch : 0;
    curl(a, .957 + .016 * press, 1.102 + .024 * press, -.267 - .157 * press - .118 * offer);
  },
};
