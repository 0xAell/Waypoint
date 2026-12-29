import { Vector3 } from 'three';
import { smooth } from '../../core/math';
import { sides, tau, type Knot, type Point, type Sculpt } from '../../passengers/sculpt';
import { band, glint, gold } from '../../passengers/tailor';
import { curl, depth, grasp } from './acting';
import { turnback } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const silver = '#e1f4ff', frost = '#77adcc', star = '#ffdd87', gilt = '#c78744';
const blue = '#3365ab', crimson = '#982b4f', black = '#241c3b', mustard = '#bb6934', ink = '#252c51';
const whirl = (t: number) => smooth(20.61, 27.13, t) * (1 - smooth(58.13, 68.39, t)) +
  smooth(87.39, 97.13, t) * (1 - smooth(108.41, 118.71, t));
const warmth = (t: number) => smooth(118.81, 137.17, t) * (1 - smooth(148.17, 167.71, t));
const spin = (t: number) => .113 * t + tau * (smooth(22.19, 54.73, t) + smooth(90.13, 109.39, t) +
  .5 * smooth(127.39, 155.71, t));
const landing = new Vector3();
const focus = .061;

// A broad enamel forewing, a wine-red hindwing and a rim of silver wire.
function wing(b: Sculpt, s: number, large = false) {
  const size = large ? .018 : .006;
  for (const d of sides) {
    const point = (u: number, v: number): Point => {
      const r = (.067 + sin(PI * v) ** .63) * (d > 0 ? 1.831 : 1.313);
      return [size * s * (.071 + r * (.13 + .871 * u)),
        size * d * (.117 + 1.411 * v - .671 * u + .757 * u * v), size * (u * u * .29 + .17 * sin(v * 5.91))];
    };
    for (const back of [false, true]) b.grid(d > 0 ? blue : crimson, large ? 6 : 2, large ? 12 : 5,
      (u, v) => [...point(u, v), .74 + .51 * v + .13 * u, u > .974 ? frost : d > 0 ? blue : crimson],
      false, back);
    const edge: Knot[] = [];
    for (let i = 0; i <= 9; i++) edge.push([...point(1, i / 9), .057 * size]);
    b.light(.75, () => b.stroke(silver, edge, large ? 17 : 6, large ? 5 : 4));
    if (large) for (let j = 1; j <= 4; j++) b.stroke(gilt,
      [[...point(0, j * .193), .00081], [...point(1, j * .193), .00039]], 4, 5);
    b.light(1.31, () => b.bead(star, point(.671, .531), .179 * size, 5));
  }
  b.stroke(gilt, [[0, -.89 * size, 0, .093 * size], [0, .88 * size, 0, .169 * size]], 3, 5);
  if (large) b.stroke(gilt, [[0, .82 * size, 0, .0011], [s * .009, .024, .003, .0007]], 4, 5);
}

function cuff(b: Sculpt) {
  b.loft(ink, [[-.023, .023, .027], [-.011, .051, .051], [-.009, .062, .062],
    [-.001, .061, .061], [0, 0, 0]], 29);
  band(b, gilt, -.003, .063, .063, .004);
  b.loft(blue, [[0, .057, .057], [.002, .051, .051], [.003, 0, 0]], 24);
  for (let i = 0; i < 9; i++) {
    const a = tau * i / 9, x = .029 * cos(a), z = .029 * sin(a);
    b.place([x, 0, z], [0, 0, 0], () => {
      b.loft(silver, [[.003, .006, .006], [.005, .006, .006], [.02, .005, .005], [.021, 0, 0]], 8);
      band(b, crimson, .008, .0061, .0061, .002, 0, .0008, 9);
      b.light(1.71, () => b.bead(star, [0, .024, 0], [.0033, .006, .0033], 7));
    });
  }
  b.loft(gilt, [[.001, .007, .007], [.017, .0029, .0029], [.083, .0017, .0017]], 9);
  for (let i = 0; i < 24; i++) {
    const a = tau * i / 24;
    b.bead(i % 2 ? frost : silver, [.057 * cos(a), 0, .057 * sin(a)], .0023, 5);
  }
}

function fan(b: Sculpt) {
  b.place([0, 0, 0], [PI / 2, 0, 0], () => b.rim(gilt, [0, 0, 0], .068, .068, .0013, 36));
  for (let j = 0; j < 12; j++) {
    const a = tau * j / 12, x = cos(a), z = sin(a);
    b.stroke(gilt, [[0, 0, 0, .0012], [.068 * x, 0, .068 * z, .0011]], 4, 5);
    b.light(.87, () => b.bead(star, [.068 * x, 0, .068 * z], .0021, 5));
    for (const back of [false, true]) b.grid(j % 2 ? silver : frost, 2, 4, (u, v) => {
      const r = .007 + .059 * v, d = u * (.0013 + .022 * v);
      return [r * x - d * z, .002 + .49 * d + .0023 * sin(v * PI), r * z + d * x];
    }, false, back);
    b.stroke(gilt, [[.068 * x, 0, .068 * z, .00042],
      [.068 * x, j % 2 ? -.049 : -.029, .068 * z, .00041]], 3, 4);
  }
  b.stroke(gold, [[0, 0, 0, .0019], [0, .024, 0, .0016]], 3, 5);
  b.rim(gilt, [0, .033, 0], .018, .018, .00089, 17);
  for (let i = 0; i < 8; i++) {
    const a = tau * i / 8;
    b.light(1.13, () => b.stroke(star, [[0, .033, 0, .0023],
      [.017 * cos(a), .033 + .017 * sin(a), 0, .00039]], 4, 5));
  }
}

export const jeweller: Part = {
  name: 'Cal Valeen',
  seed: 5245,
  lamp: star,
  secondLamp: ['traveler', frost],
  style: {
    scale: .978, head: [.733, .846, .794], breadth: .938, hunch: .067, seed: 4.703,
    skin: {
      base: '#67382d', flush: '#954937', crease: '#432527', lips: '#954949', hair: '#2b2028',
      iris: '#aa7d43', jaw: 1.012, aperture: .461, slant: .056, arch: -.143, beard: .41,
      nose: .038, noseTip: -.039, brow: .013, detail: true,
    },
    cut: 'bun', shine: '#8e756a', outfit: 'varsity',
    wool: '#476e93', trim: black, cloth: crimson, trousers: ink, leather: '#50333b',
  },
  score: [
    [0, 'road'], [3.11, 'hands', .19, .11], [6.24, 'window', .39, .17],
    [10.81, 'screen', .29, .21], [13.91, 'neighbor', .41, .49], [15.77, 'hands', .61, .71],
    [18.41, 'window', .54, .74], [20.61, 'hands', .69, 1], [23.31, 'screen', .59, .83],
    [27.13, 'window', .77, .31], [31.84, 'hands', .87, .44], [34.74, 'road', .51, .17],
    [38.27, 'screen', .43, .13], [42.51, 'neighbor', .74, .56], [44.67, 'window', .71, .36],
    [48.71, 'hands', .88, .69], [52.27, 'screen', .43, .27], [55.61, 'window', .38, .46],
    [58.13, 'hands', .64, .84], [61.74, 'road', .52, .91], [65.63, 'hands', .63, .93],
    [68.39, 'rest', .31, .74], [70.93, 'screen', .21, .37], [75.71, 'window', .36, .27],
    [79.94, 'hands', .51, .55], [82.71, 'neighbor', .67, .78], [84.89, 'road', .49, .76],
    [87.39, 'hands', .73, .92], [90.13, 'window', .71, .74], [93.97, 'screen', .49, .27],
    [97.13, 'hands', .81, .31], [100.37, 'window', .67, .29], [104.17, 'neighbor', .79, .48],
    [106.31, 'hands', .81, .61], [108.41, 'screen', .67, .79], [112.71, 'hands', .81, .94],
    [115.87, 'window', .64, .91], [118.71, 'road', .54, .83], [121.93, 'hands', .69, .67],
    [125.17, 'screen', .37, .27], [129.61, 'window', .49, .33], [133.47, 'hands', .71, .61],
    [137.17, 'neighbor', .87, .91], [139.48, 'window', .56, .73], [143.66, 'screen', .47, .53],
    [148.17, 'hands', .63, .77], [151.74, 'rest', .39, .49], [154.71, 'window', .27, .39],
    [158.77, 'hands', .41, .51], [161.79, 'screen', .26, .17], [165.38, 'road', .13, .11],
  ],
  expression(m, at) {
    const air = whirl(m.time), calm = warmth(m.time);
    return {
      pitch: at === 'hands' ? .061 + .07 * m.lift + .123 * air : .071 * air,
      yaw: at === 'hands' ? .141 * m.turn : 0, brow: .18 * air, lids: .181 * calm,
      smile: .158 * air + .23 * calm, tilt: -.143 * m.turn * m.touch,
    };
  },
  garment(b, m) {
    m.panel(mustard, [[-.057, -.161, .161], [.284, -.171, .171], [.391, -.136, .136],
      [.466, -.096, .096], [.514, -.114, .114]]);
    m.panel(ink, [[.019, -.111, .111], [.181, -.134, .134], [.251, -.131, .131]], .012);
    for (const d of sides) {
      m.seam(black, [[d * .144, .193], [d * .136, .323], [d * .106, .514]], .017, .021);
      m.seam(star, [[d * .144, .193], [d * .136, .323], [d * .106, .514]], .003, .04);
      m.stud(d * .103, .41, .0141, gilt);
      for (let j = 0; j < 4; j++) {
        const x = (.039 + j * .023) * d, y = .206 + .043 * sin(j * 1.373 + d);
        b.stroke(silver, [[x, .137, -.182, .0041], [x, y + .089, -.183, .0037]], 5, 6);
        b.bead(j % 2 ? blue : crimson, [x, y + .091, -.183], [.007, .011, .007], 7);
      }
    }
    m.panel(black, [[.067, -.127, .127], [.183, -.124, .124]], .039);
    m.seam(gilt, [[-.121, .171], [0, .179], [.121, .171]], .0041, .041);
    b.place([0, .36, m.front(0, .36, .021)], [.113, 0, .31], () => {
      b.bead(ink, [0, 0, 0], [.051, .051, .007], 14);
      b.rim(gold, [0, 0, -.004], .047, .047, .0031, 21);
      b.place([0, 0, -.013], [0, 0, 0], () => { for (const d of sides) wing(b, d, true); });
    });
    b.loft(black, [[.483, .123, .131], [.527, .131, .132], [.587, .111, .101]], 23);
    band(b, silver, .569, .124, .121, .017);
    band(b, blue, .553, .13, .128, .011);
  },
  crown(b) {
    // One watchmaker's loupe over the near eye.
    b.place([-.073, .011, -.201], [.023, .11, -.051], () => {
      b.rim(black, [0, 0, 0], .058, .058, .007, 23);
      b.rim(gilt, [0, 0, -.006], .059, .059, .004, 23);
      b.rim(silver, [0, 0, -.008], .052, .052, .0016, 23);
      b.bead(gold, [-.036, -.046, -.007], .0069, 7);
      b.stroke(gilt, [[-.035, -.046, 0, .0021], [-.074, -.136, .041, .0017],
        [-.109, -.084, .113, .0022], [-.107, .019, .183, .0017]], 19, 5);
    });
    b.place([0, .179, .183], [-.791, 0, .237], () => {
      b.stroke(silver, [[-.151, 0, 0, .0011], [0, 0, 0, .004], [.167, 0, 0, .0037]], 6, 6);
      for (const d of sides) b.bead(glint, [.161 * d, 0, 0], .011, 7);
    });
  },
  cuff(b, a) {
    turnback(b, a, ink, gold);
    if (a.side < 0) b.on(a.wrist, () => {
      band(b, black, 0, .057, .059, .051);
      for (const d of sides) band(b, gilt, .019 * d, .058, .06, .006);
    });
  },
  build(b, f, item) {
    b.place([0, -focus, 0], [0, 0, 0], () => cuff(b));
    f.extra(b, 'rotor', item, [0, .083 - focus, 0], () => fan(b));
    for (let i = 0; i < 24; i++) {
      f.extra(b, 'wing' + i, item, [0, 0, 0], () => wing(b, i % 2 ? 1 : -1));
    }
    f.extra(b, 'finger', item, [.118, .043, -.074], () => {});
    const moth = f.extra(b, 'traveler', item, [0, 0, 0], () => {});
    for (const d of sides) f.extra(b, d < 0 ? 'silkL' : 'silkR', moth, [0, 0, 0], () => wing(b, d, true));
  },
  animate(f, m) {
    const { item, rotor, finger, traveler, silkL, silkR } = f.extras;
    const t = m.time, wave = whirl(t), flight = wave * m.ride, glow = warmth(t), lift = m.lift;
    const phase = spin(t) * m.motion;
    const flick = m.motion * sin(t * 2.171), drift = m.motion * sin(t * .719);
    m.emission = .143 + .461 * wave + .237 * glow;
    m.secondEmission = .147 + .191 * flight;
    item.position.set(-.053 - .071 * m.ride, .299 + .151 * lift, depth(m, .217, .293, .293));
    item.rotation.set(-.091 - .051 * lift, -.073 * m.turn * m.ride, .041 * m.turn + .033 * drift);
    item.position.add(landing.set(0, focus, 0).applyQuaternion(item.quaternion));
    rotor.rotation.y = -phase;
    for (let j = 0; j < 12; j++) {
      const a = tau * j / 12 + phase;
      for (const side of sides) {
        const leaf = f.extras['wing' + (j * 2 + (side < 0 ? 0 : 1))];
        leaf.position.set(.068 * cos(a), (j % 2 ? .034 : .054) - focus, .068 * sin(a));
        leaf.rotation.y = .571 * sin(.47 * t + j) * m.motion + side * (.33 + .573 * wave * sin(t * 2.171 + j) * m.motion);
        leaf.rotation.z = .131 * cos(t * .67 + j) * m.motion;
      }
    }
    finger.position.set(.067 + .073 * m.ride - .011 * m.touch, .081 + .031 * m.touch - focus,
      -.131 + .063 * m.ride - .006 * m.touch);
    landing.set(-.041 + .031 * drift, .173 + .016 * flick - focus, -.023 - .029 * m.motion * cos(.71 * t));
    traveler.position.copy(finger.position);
    traveler.position.y += .007;
    traveler.position.lerp(landing, flight);
    traveler.position.y += .053 * sin(PI * flight);
    traveler.rotation.set(-.691 + .131 * drift, -.987 * m.turn + .241 * drift, .171 * flick, 'YXZ');
    silkL.rotation.y = -.31 - (.19 + .487 * wave) * flick;
    silkR.rotation.y = -silkL.rotation.y;
  },
  hand(a, item, m, { finger }) {
    if (a.side < 0) {
      grasp(a, item, [0, -.071 - focus, 0], [0, 0, 0],
        [1.47 + .219 * m.lift, -.19, .071], [-.091, -1, .071]);
      curl(a, .311, .23, .071);
    } else {
      const s = a.palmScale ?? 1;
      const p = finger.position;
      grasp(a, item, [p.x, p.y, p.z], [-.013 * s, -.124 * s, -.0374 * s],
        [1.124, .928, -1.129], [.48, -1, .175]);
      curl(a, .917, -.027, .016);
    }
  },
};
