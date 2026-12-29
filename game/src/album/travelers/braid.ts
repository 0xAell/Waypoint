import { Vector3, type Bone } from 'three';
import { smooth } from '../../core/math';
import type { Figure } from '../../passengers/figure';
import { sides, tau, type Knot, type Point, type Sculpt } from '../../passengers/sculpt';
import { band, gold } from '../../passengers/tailor';
import { depth, spindle } from './acting';
import { pleats, turnback } from './needles';
import type { Part } from './part';

const { sin, cos } = Math;
const black = '#1a1126', blue = '#2e2645', white = '#fff0d5', ash = '#483440', steel = '#c4c6da';
const red = '#db232c', wheat = '#ffd174', thread = '#c28039';
const harvest = (t: number) => smooth(29.91, 33.31, t) * (1 - smooth(43.71, 53.31, t)) +
  smooth(118.19, 124.79, t) * (1 - smooth(132.59, 141.91, t)) +
  smooth(194.89, 201.79, t) * (1 - smooth(222.63, 231.71, t));
const approach = (t: number) => smooth(155.47, 162.31, t) * (1 - smooth(247.31, 251.49, t));
const rift = (t: number) => smooth(245.23, 249.11, t);
const axis = new Vector3(1, 0, 0), end = new Vector3();
const length = .129;

function facet(b: Sculpt, shade: string, a: Point, z: Point, tip: Point) {
  for (const back of [false, true]) b.grid(shade, 1, 1, (u, v) =>
    [a[0] + u * (z[0] - a[0]) * (1 - v) + v * (tip[0] - a[0]),
      a[1] + u * (z[1] - a[1]) * (1 - v) + v * (tip[1] - a[1]),
      a[2] + u * (z[2] - a[2]) * (1 - v) + v * (tip[2] - a[2]), .86 + .19 * v],
    false, back);
}

function swan(b: Sculpt, f: Figure, anchor: Bone) {
  // Keep the folds rigid. The neck folds flat over the back, with a
  // separate reverse fold for the bill. Six plies rise from each side.
  const bird = f.extra(b, 'swan', anchor, [0, 0, .049], () => {
    for (const d of sides) b.light(.59, () => {
      const edge: Point = [.017, -.014, d * .016], tail: Point = [.063, .019, 0];
      facet(b, white, [-.046, .013, 0], edge, tail);
      facet(b, steel, [-.046, .013, 0], [-.021, -.017, 0], edge);
      facet(b, white, [-.021, -.017, 0], tail, edge);
      b.stroke(gold, [[-.046, .013, 0, .00131], [...edge, .00113]], 3, 5);
    });
  });
  const neck = f.extra(b, 'neckFold', bird, [-.041, .009, 0], () => {
    for (const d of sides) b.light(.57, () => {
      facet(b, white, [-.006, 0, 0], [.019, -.017, 0], [-.009, .071, .008 * d]);
      facet(b, white, [-.006, 0, 0], [-.009, .071, .008 * d], [.011, .051, .0061 * d]);
      b.bead(black, [-.006, .062, .0079 * d], .0024, 7);
    });
  });
  f.extra(b, 'bill', neck, [-.01, .069, 0], () => {
    for (const d of sides) {
      facet(b, white, [0, .002, .007 * d], [-.019, -.007, 0], [.011, -.019, .004 * d]);
      facet(b, red, [-.008, .001, .0043 * d], [-.013, -.011, .0037 * d], [-.031, -.017, 0]);
    }
  });
  for (const d of sides) f.extra(b, d < 0 ? 'featherL' : 'featherR', bird, [-.017, .001, .0111 * d], () => {
    for (let j = 0; j < 6; j++) {
      const root: Point = [.0061 * j, .00031 * j, 0];
      const tip: Point = [.028 + .0057 * j, .061 - .0059 * j, .007 * d * (1 + j % 2)];
      b.light(.49, () => facet(b, j % 2 ? white : '#ead9c4', root, tip, [tip[0] + .019, tip[1] - .009, tip[2]]));
      b.stroke(j % 2 ? wheat : thread, [[...root, .00093], [...tip, .00051]], 3, 5);
    }
  });
  b.on(anchor, () => {
    b.stroke(thread, [[0, 0, 0, .0031], [0, .005, .021, .0027], [0, 0, .049, .0031]], 7, 6);
    b.rim(gold, [0, 0, 0], .0071, .0093, .0016, 11);
  });
  f.extra(b, 'rift', bird, [0, 0, .0167], () => b.light(1.41, () => {
    b.stroke(red, [[-.014, -.017, 0, .00091], [-.003, -.006, 0, .0021],
      [-.007, .001, 0, .0019], [.006, .006, 0, .0017], [.017, .019, 0, .00067]], 11, 5);
  }));
}

function bobbin(b: Sculpt) {
  b.loft(ash, [[-.079, .011, .011], [-.069, .017, .017], [.069, .017, .017], [.079, .011, .011]], 15);
  for (const d of sides) {
    band(b, gold, .069 * d, .0241, .0241, .011, 0, .0047, 19);
    band(b, red, .061 * d, .019, .019, .0037, 0, .0019, 19);
    b.bead(black, [0, .079 * d, 0], [.011, .009, .011], 9);
    b.bead(wheat, [0, .087 * d, 0], [.007, .0039, .007], 7);
  }
}

function cord(b: Sculpt) {
  for (let j = 0; j < 3; j++) {
    const line = (shift: number) => Array.from({length: 53}, (_, k): Knot => {
      const q = k / 52, a = tau * (q * 5 + j / 3);
      return [length * q, .00117 * cos(2 * a), .00271 * sin(a) + shift, shift ? .00039 : .00189];
    });
    b.stroke(j ? black : blue, line(0), 56, 5);
    b.stroke(j ? red : gold, line(.0017), 56, 4);
  }
}

export const reaper: Part = {
  name: 'Nadia Ash',
  seed: 1471,
  lamp: wheat,
  secondLamp: ['rift', red],
  style: {
    scale: 1.017, head: [.738, .821, .771], breadth: .891, hunch: .039, seed: 6.913,
    skin: {
      base: '#d9a786', flush: '#bd5749', crease: '#784137', lips: '#ac3942', hair: black,
      iris: '#987131', jaw: .911, aperture: .397, arch: -.173, slant: .109,
      nose: .037, noseTip: -.037, brow: .009, detail: true,
    },
    cut: 'braids', shine: '#685565', outfit: 'pea',
    wool: black, trim: blue, cloth: red, trousers: blue, leather: ash,
  },
  score: [
    [0, 'road'], [5.61, 'window', .21], [9.43, 'screen', .17], [14.01, 'hands', .36],
    [17.09, 'neighbor', .44], [19.31, 'road', .29], [24.13, 'screen', .35],
    [27.47, 'window', .49], [29.91, 'hands', .57], [33.31, 'window', .69],
    [37.67, 'screen', .61], [41.73, 'hands', .71], [43.71, 'road', .47],
    [47.17, 'window', .43], [50.61, 'neighbor', .47], [53.31, 'hands', .51],
    [56.61, 'screen', .39], [61.11, 'road', .29], [65.71, 'window', .21],
    [71.09, 'rest', .19], [74.31, 'screen', .26], [78.47, 'hands', .39],
    [81.43, 'window', .47], [86.31, 'road', .31], [91.11, 'screen', .29],
    [95.17, 'neighbor', .41], [97.41, 'hands', .57], [100.91, 'window', .51],
    [105.31, 'screen', .43], [109.47, 'hands', .31], [112.37, 'road', .26],
    [115.71, 'window', .47], [118.19, 'hands', .61], [121.47, 'screen', .71],
    [124.79, 'window', .81], [129.71, 'hands', .63], [132.59, 'road', .41],
    [136.11, 'neighbor', .46], [138.71, 'screen', .39], [141.91, 'hands', .47],
    [145.21, 'window', .39], [149.91, 'rest', .23], [152.39, 'road', .37],
    [155.47, 'hands', .51], [159.09, 'window', .67], [162.31, 'hands', .89],
    [165.17, 'neighbor', .91], [167.39, 'window', .74], [171.61, 'screen', .53],
    [175.31, 'road', .49], [180.21, 'hands', .63], [183.19, 'window', .71],
    [187.47, 'screen', .55], [191.31, 'road', .47], [194.89, 'hands', .62],
    [198.59, 'window', .69], [201.79, 'neighbor', .77], [204.11, 'hands', .83],
    [207.13, 'screen', .69], [210.71, 'road', .53], [214.41, 'window', .71],
    [218.73, 'hands', .77], [222.63, 'screen', .71], [226.91, 'road', .49],
    [230.91, 'window', .67], [234.13, 'hands', .81], [238.11, 'neighbor', .89],
    [240.31, 'screen', .77], [243.29, 'window', .91], [245.23, 'hands', .91],
    [249.11, 'rest', .57], [251.49, 'road', .36], [254.17, 'hands', .23],
    [257.91, 'screen', .21], [261.73, 'window', .17], [265.19, 'road'],
  ],
  expression(m, at) {
    const part = rift(m.time), wings = approach(m.time);
    return {
      lean: -.014 * wings + .041 * part, pitch: at === 'hands' ? .081 * wings : -.092 * part,
      tilt: .061 * harvest(m.time), smile: .153 * wings - .221 * part, brow: .131 * part + .149 * wings,
      lids: .113 * part,
    };
  },
  garment(b, m) {
    m.panel(blue, [[-.049, -.123, .123], [.091, -.086, .086], [.449, -.137, .137], [.521, -.099, .099]]);
    // Six stems of wheat picked out in chain stitch.
    for (const d of sides) {
      for (let i = 0; i < 3; i++) {
        const x = d * (.041 + i * .031), y = .231 + .037 * i;
        m.seam(thread, [[d * .021, .051], [x, y], [x, y + .119]], .0021, .019);
        for (let j = 0; j < 7; j++) {
          const h = y + .013 * j;
          m.seam(j % 2 ? gold : wheat, [[x, h], [x + (j % 2 ? -.009 : .009), h + .013]], .0039, .021);
        }
      }
      m.seam(red, [[d * .051, .067], [d * .131, .347], [d * .109, .51]], .0071, .014);
    }
    band(b, ash, .059, .181, .151, .059);
    band(b, red, .069, .182, .153, .013);
    b.loft(blue, [[.529, .161, .091], [.543, .181, .113], [.573, .179, .113],
      [.584, .163, .104], [.581, .071, .061]], 26);
    band(b, gold, .573, .181, .114, .0071);
  },
  drape(b, f) {
    pleats(b, f, [blue, black, ash, thread], .677);
  },
  crown(b, f) {
    // One of the short temple plaits runs on into a longer braid.
    f.extra(b, 'plait', f.head, [-.156, -.207, .071], () => {
      for (let j = 0; j < 3; j++) {
        const lock = Array.from({length: 42}, (_, k): Knot => {
          const u = k / 41, a = u * 17.47 + j * tau / 3;
          return [(.0139 - .0041 * u) * sin(a), -.214 * u, .0091 * cos(2 * a), .017 - .0091 * u];
        });
        b.stroke(j === 1 ? blue : black, lock, 49, 7);
        b.stroke(j === 1 ? wheat : red, lock.map(([x, y, z, r]) => [x - r, y, z, .0013]), 49, 4);
      }
      band(b, gold, -.213, .021, .021, .019);
      b.bead(red, [0, -.233, 0], [.017, .023, .017], 7);
    });
    for (const d of sides) {
      b.rim(gold, [d * .173, -.079, .001], .013, .026, .0027, 19);
      b.bead(red, [d * .173, -.107, .001], .0079, 7);
    }
  },
  cuff(b, a) {
    turnback(b, a, ash, gold);
    b.on(a.elbow, () => {
      b.loft(ash, [[-.149, .047, .047], [-.141, .061, .061], [-.09, .061, .061],
        [-.081, .051, .051]], 19);
      for (const y of [-.131, -.103]) band(b, red, y, .062, .062, .011);
      band(b, wheat, -.117, .062, .062, .0033);
    });
  },
  build(b, f, item) {
    const centre = f.extra(b, 'anchor', item, [0, 0, 0], () => {});
    swan(b, f, centre);
    for (const d of sides) {
      f.extra(b, d < 0 ? 'bobbinL' : 'bobbinR', f.torso, [0, 0, 0], () => bobbin(b));
      f.extra(b, d < 0 ? 'cordL' : 'cordR', item, [0, 0, 0], () => cord(b));
    }
  },
  animate(f, m) {
    const { item, anchor, swan, neckFold, bill, featherL, featherR, plait } = f.extras;
    const t = m.time, pick = harvest(t), wake = approach(t), split = rift(t);
    const hurry = smooth(230.91, 238.11, t) * (1 - split);
    const flick = m.motion * sin(2.13 * t);
    const half = .089 + (.0091 * pick + .0231 * wake + .0041 * hurry) * m.ride;
    const lift = (.005 + .009 * pick + .0041 * wake) * m.motion * sin(t * .91);
    const trail = .011 * m.motion * sin(t * 1.73);
    const span = Math.hypot(half, lift);
    const hang = Math.sqrt(length ** 2 - span ** 2 - trail ** 2);
    m.emission = .124 + .179 * pick + .343 * wake;
    m.secondEmission = .47 * split;
    item.position.set(-.013 * m.turn * m.ride, .257 + .129 * m.lift, depth(m, .283, .336, .337));
    item.rotation.y = -.682 * m.turn * m.ride;
    // Intersect the two spheres centred at the high points of the spools.
    // Both halves of the line retain their length even with one wrist raised.
    anchor.position.set(lift * hang / span, .081 - half * hang / span, trail);
    for (const d of sides) {
      const hand = d < 0 ? f.extras.bobbinL : f.extras.bobbinR;
      hand.position.set(d * half, d * lift, 0).applyQuaternion(item.quaternion).add(item.position);
      const line = d < 0 ? f.extras.cordL : f.extras.cordR;
      line.position.copy(anchor.position);
      end.set(d * half, .081 + d * lift, 0).sub(anchor.position);
      line.quaternion.setFromUnitVectors(axis, end.normalize());
    }
    swan.rotation.set(-.137 + .079 * flick, .173 * m.motion * sin(.47 * t), .067 * sin(.317 * t));
    neckFold.rotation.z = -1.743 + 1.851 * wake;
    bill.rotation.z = -1.11 + 1.14 * wake;
    featherR.rotation.x = 1.46 - (.897 + .39 * flick - .17 * hurry) * wake;
    featherL.rotation.x = -featherR.rotation.x;
    f.extras.rift.scale.setScalar(Math.max(.001, split));
    plait.rotation.set(.103 - .911 * f.head.rotation.x, 0, -.271 + f.swayZ + .051 * flick);
  },
  hand(a, _item, m, { bobbinL, bobbinR }) {
    spindle(a, a.side < 0 ? bobbinL : bobbinR, m);
  },
};
