import { smooth } from '../../core/math';
import { sides, tau, type Knot, type Point, type Sculpt } from '../../passengers/sculpt';
import { band, glint } from '../../passengers/tailor';
import { depth, saucer } from './acting';
import { pleats, shawl, turnback } from './needles';
import type { Part } from './part';

const { PI, sin, cos } = Math;
const bark = '#542f34', osier = '#be7740', flax = '#deaa6b', copper = '#ea8040', ash = '#643c48';
const pond = '#143244', ripple = '#488b80', twig = '#7c5034', jade = '#24675e', gold = '#ffbd4a';
const lining = '#203a3c', velvet = '#352037', claret = '#723343', light = '#ffeb9e';
const perch: Point = [-.034, .157, -.0231];
const crown = .193, pivot = .074, span = .083;
const moon = (t: number) => smooth(108.01, 111.19, t);
const fall = (t: number) => smooth(89, 90.91, t);

function leaf(b: Sculpt, main: string, vein: string) {
  for (const back of [true, false]) b.grid(main, 6, 11, (u, v) => {
    const rip = (2 * u - 1) * sin(PI * v), roll = .0037 * sin(PI * v);
    return [rip * .0097 + roll, -.039 * v, -.0017 * Math.abs(rip) + .0013 * sin(v * tau),
      .78 + .21 * v + .14 * u, u === .5 ? vein : main];
  }, false, back);
  b.stroke(vein, [[0, .001, 0, .00089], [.0037, -.019, .0001, .00073], [0, -.039, 0, .0003]], 11, 5);
}

function base(b: Sculpt) {
  b.loft(bark, [[-.018, 0, 0], [-.018, .087, .087], [-.012, .093, .093], [.013, .093, .093],
    [.018, .089, .089], [.018, 0, 0]], 49);
  for (const d of sides) band(b, osier, .011 * d, .0934, .0934, .0037, 0, .0011, 49);
  band(b, copper, 0, .0936, .0936, .0017, 0, .0011, 49);
  b.loft(pond, [[.017, .079, .079], [.019, .079, .079], [.019, 0, 0]], 49);
  b.place([0, .019, 0], [PI / 2, 0, 0], () => {
    for (const r of [.047, .059, .068]) b.rim(ripple, [0, 0, 0], r, r, .00061, 39);
    for (let i = 0; i < 17; i++) {
      const a = i * 2.417, r = .061 * Math.sqrt(i / 17);
      b.bead(i % 3 ? ripple : glint, [r * cos(a), r * sin(a), 0], .00081, 5);
    }
  });
}

// A small, open flared basket. At each stake the strip alternates from
// the inside to the outside. Its neighbour takes the opposite route.
function weave(b: Sculpt) {
  const count = 30;
  for (let i = 0; i < count; i++) {
    const a = tau * i / count;
    b.stroke(i % 2 ? twig : osier, [[.079 * sin(a), .017, .079 * cos(a), .0019],
      [.088 * sin(a), .069, .088 * cos(a), .0019]], 3, 6);
  }
  for (let row = 0; row < 7; row++) {
    const centre = .022 + .0067 * row;
    const dye = row === 3 ? bark : row % 3 === 2 ? copper : row % 2 ? osier : flax;
    b.grid(dye, count * 4, 6, (u, v) => {
      const a = tau * u, weave = .00273 * cos((count * u + row) * PI);
      const y = centre - .0031 * cos(tau * v);
      const r = .079 + .009 * (y - .017) / .052 + weave + .0007 * sin(tau * v);
      return [r * sin(a), y, r * cos(a), .89 + .23 * sin(tau * v)];
    }, true, true);
  }
  for (const d of sides) b.grid(d < 0 ? osier : flax, 108, 7, (u, v) => {
    const a = tau * u, z = a * 17 + v * tau, r = .088 + .0014 * d * sin(17 * a) + .0021 * cos(tau * v);
    return [r * sin(a), .067 + .0017 * d * cos(a * 17) + .0021 * sin(tau * v), r * cos(a), .9 + .11 * sin(z)];
  }, true, true);
}

function bough(b: Sculpt) {
  for (const d of sides) {
    // A handle of three twisted branches, joined by a short binding at
    // the very top. Two small offshoots support a leaf on either side.
    for (let j = 0; j < 3; j++) {
      const path = Array.from({length: 33}, (_, i): Knot => {
        const a = PI / 2 * i / 32, twist = j * tau / 3 + 17 * a;
        const r = .0031 * cos(twist);
        return [d * (span + r) * cos(a), pivot + (crown - pivot + r) * sin(a), .0031 * sin(twist), .0029];
      });
      b.stroke([flax, osier, twig][j], path, 39, 6);
    }
    b.stroke(bark, [[d * span, .066, 0, .0061], [d * span, pivot, 0, .0051],
      [d * .069, .141, -.019, .0037], [d * .049, .163, -.023, .0019],
      [d * .034, perch[1], perch[2], .0013]], 21, 6);
    if (d > 0) b.place([.034, perch[1], perch[2]], [.24, -.39, -.211], () => leaf(b, jade, flax));
    for (let j = 0; j < 3; j++) {
      const a = .17 + j * .269;
      b.place([span * d * cos(a), pivot + (crown - pivot) * sin(a), 0],
        [.37, -.11, (.51 + .23 * j) * d], () => leaf(b, j % 2 ? osier : jade, flax), [.79, .79, .79]);
    }
  }
  b.bead(bark, [0, crown, 0], [.017, .007, .007], 13);
  for (let i = -2; i <= 2; i++) b.place([.0041 * i, crown, 0], [0, PI / 2, .11 * i], () =>
    b.rim(i ? copper : glint, [0, 0, 0], .007, .007, .00171, 9));
}

// Intersect two circular arcs to make actual points at both ends.
// The back and front of the pendant meet along a thin bronze edge.
const outer = .038, inner = .036, offset = .015;
const tipX = (outer * outer - inner * inner + offset * offset) / (2 * offset);
const tipY = Math.sqrt(outer * outer - tipX * tipX);
function crescent(b: Sculpt, reflected: boolean) {
  const arc = (u: number, inset: boolean) => {
    const r = inset ? inner : outer, x = inset ? offset : 0;
    const cut = Math.acos((tipX - x) / r), a = cut + u * (tau - 2 * cut);
    return [x + r * cos(a), r * sin(a)];
  };
  for (const d of sides) b.light(reflected ? .41 : 1.47, () => {
    b.grid(gold, 31, 6, (u, v) => {
      const [x, y] = arc(u, false), [a, h] = arc(u, true);
      return [x + (a - x) * v, y + (h - y) * v, d * (.0027 + .0017 * sin(v * PI) * sin(u * PI)),
        .87 + .27 * v, reflected ? '#ca7f39' : v > .79 || v === 0 ? light : gold];
    }, false, d > 0);
  });
  if (reflected) return;
  for (const inside of [true, false]) b.grid(copper, 31, 1, (u, v) => {
    const [x, y] = arc(u, inside);
    return [x, y, .0027 * (2 * v - 1)];
  }, false, !inside);
  for (let i = 1; i < 9; i++) {
    const u = i / 9, [x, y] = arc(u, false), [a, h] = arc(u, true);
    for (const d of sides) b.bead(i % 2 ? copper : glint, [(x + a) * .5, (y + h) * .5,
      d * (.0027 + .0017 * sin(u * PI))], .00137, 7);
  }
}

export const weaver: Part = {
  name: 'Tess Bramble',
  seed: 1514,
  lamp: gold,
  secondLamp: ['falling', copper],
  style: {
    scale: .977, head: [.749, .823, .793], breadth: .946, hunch: .057, seed: 6.841,
    skin: {
      base: '#e2a47d', flush: '#cb694b', crease: '#784332', lips: '#973a44', hair: '#693332',
      iris: '#488679', jaw: .917, aperture: .451, arch: -.23, slant: .049, mature: true,
      smile: .013, nose: .041, noseTip: -.031, brow: .0097, freckles: true, detail: true,
    },
    cut: 'bun', shine: '#eab092', outfit: 'cardigan',
    wool: velvet, trim: claret, cloth: jade, trousers: lining, leather: bark,
  },
  score: [
    [0, 'road'], [4.63, 'hands', .26], [8.31, 'window', .41], [12.21, 'neighbor', .39],
    [14.61, 'screen', .43], [18.11, 'hands', .52], [21.17, 'window', .49], [24.51, 'road', .29],
    [27.41, 'screen', .36], [31.13, 'hands', .47], [34.31, 'rest', .31], [37.13, 'road', .27],
    [41.09, 'window', .33], [44.47, 'screen', .41], [47.31, 'neighbor', .53],
    [49.41, 'hands', .61], [52.61, 'road', .51], [55.41, 'window', .57], [58.19, 'screen', .46],
    [62.37, 'hands', .39], [66.31, 'rest', .27], [70.47, 'road', .19], [74.13, 'window', .27],
    [77.61, 'hands', .39], [80.11, 'screen', .47], [84.31, 'window', .61], [87.61, 'hands', .79],
    [89, 'hands', .81], [90.91, 'neighbor', .91], [93.19, 'window', .77], [96.47, 'road', .53],
    [99.11, 'screen', .57], [102.31, 'hands', .63], [105.41, 'window', .81], [108.01, 'hands', .89],
    [111.19, 'neighbor', .97], [113.31, 'window', .91], [116.21, 'screen', .79],
    [119.63, 'hands', .71], [122.31, 'road', .61], [125.49, 'window', .71], [128.41, 'hands', .61],
    [131.47, 'screen', .59], [134.41, 'rest', .43], [138.79, 'road', .36], [142.11, 'window', .51],
    [145.47, 'neighbor', .61], [147.41, 'hands', .79], [150.61, 'window', .86], [154.21, 'screen', .77],
    [157.37, 'hands', .57], [161.13, 'road', .49], [164.31, 'window', .29], [168.19, 'rest', .17],
  ],
  expression(m, at) {
    const glow = moon(m.time), drift = fall(m.time), watch = at === 'hands';
    return {
      lean: -.019 * drift + .041 * glow, pitch: watch ? .121 - .107 * drift + .121 * glow : 0,
      yaw: watch ? .091 * (1 - drift) : 0, tilt: .047 * m.turn * sin(.37 * m.time) * m.motion,
      smile: .041 - .217 * drift + .437 * glow, brow: .217 * glow - .081 * drift, lids: .17 * (drift - glow),
    };
  },
  garment(b, m) {
    m.panel(claret, [[-.091, -.089, .089], [0, -.073, .073], [.071, -.051, .051], [.151, -.077, .077],
      [.233, -.089, .089], [.336, -.117, .117], [.411, -.119, .119],
      [.491, -.096, .096], [.529, -.077, .077]], .013);
    for (const d of sides) {
      m.seam(osier, [[d * .019, .023], [d * .039, .071], [d * .051, .151], [d * .074, .233],
        [d * .089, .336], [d * .091, .427]], .0037, .021);
      for (let i = 0; i < 7; i++) {
        const y = .09 + i * .051, x = d * (.039 + i * .0087);
        b.place([x, y, m.front(x, y, .03)], [i < 2 ? .197 : -.061, PI + .44 * d, d * (i % 2 ? .61 : -.49)],
          () => leaf(b, i % 2 ? copper : jade, flax));
      }
    }
    shawl(b, [lining, jade, flax], .193);
    b.place([-.093, .531, -.139], [-.3, PI + .531, -.49], () => leaf(b, copper, glint), [2, 2, 2]);
  },
  drape(b, f) {
    pleats(b, f, [velvet, ash, claret, osier], .691);
  },
  crown(b, f) {
    b.place([0, .181, .013], [-.379, 0, -.047], () => {
      b.loft(ash, [[-.027, .161, .181], [-.021, .204, .23],
        [.021, .204, .23], [.024, .141, .173]], 37);
      for (const d of sides) band(b, osier, d * .013, .207, .232, .0051, 0, .007, 37);
    });
    for (const d of sides) {
      b.rim(copper, [d * .179, -.06, -.013], .013, .023, .0031, 13);
      b.place([d * .179, -.08, -.013], [0, d * 1.13, -.047 * d], () => leaf(b, jade, glint));
      f.extra(b, d < 0 ? 'sprigL' : 'sprigR', f.head, [d * .187, .133, -.079], () => {
        b.stroke(twig, [[0, -.031, 0, .0037], [.009 * d, .049, .061, .0037],
          [.019 * d, .071, .113, .0011]], 9, 5);
        for (let i = 0; i < 5; i++) b.place([d * .009, .016 + i * .009, .036 + i * .013],
          [2.331 - .073 * i, -d * 1.41, .311 * i], () => leaf(b, i % 2 ? jade : copper, flax), [1.41, 1.71, 1.41]);
      });
    }
  },
  cuff(b, a) {
    turnback(b, a, jade, copper);
    b.on(a.elbow, () => {
      band(b, bark, -.117, .069, .069, .069, .006, .021);
      for (const y of [-.137, -.117, -.097]) band(b, osier, y, .071, .071, .0063, .006, .014);
    });
  },
  build(b, f, item) {
    base(b);
    weave(b);
    const arch = f.extra(b, 'arch', item, [0, 0, 0], () => bough(b));
    f.extra(b, 'branch', arch, perch, () => b.bead(twig, [0, 0, 0], .0023, 7));
    f.extra(b, 'falling', arch, perch, () => leaf(b, copper, glint));
    const bail = f.extra(b, 'bail', arch, [0, crown, 0], () => {});
    f.extra(b, 'thread', bail, [0, 0, 0], () => b.stroke(glint,
      [[0, 0, 0, .0011], [0, -1, 0, .0011]], 3, 5));
    const pendant = f.extra(b, 'pendant', bail, [0, 0, 0], () =>
      b.rim(gold, [0, 0, 0], .0027, .0031, .00089, 11));
    f.extra(b, 'spark', pendant, [-tipX, -tipY, 0], () => crescent(b, false));
    f.extra(b, 'reflection', arch, [0, .0201, 0], () => crescent(b, true));
  },
  animate(f, m) {
    const { item, arch, branch, falling, bail, thread, pendant, reflection, sprigL, sprigR } = f.extras;
    const t = m.time, glide = fall(t), glow = moon(t), flutter = sin(PI * glide) * m.motion;
    const pulse = .131 * sin(.71 * t) * m.motion, length = .00001 + .04099 * glow;
    m.emission = .057 + .69 * glow;
    m.secondEmission = .21 + .19 * flutter;
    item.position.set(-.027 * m.turn * m.ride, .231 + .119 * m.lift, depth(m, .267, .311, .331));
    item.rotation.set(.119 + .041 * m.lift, .061 * m.turn * m.ride, .137 * m.turn * m.ride, 'YXZ');
    arch.rotation.y = -.887 * m.turn * m.ride;
    falling.position.copy(branch.position);
    falling.position.x += .061 * glide + .019 * sin(2 * tau * glide) * flutter;
    falling.position.y -= (perch[1] - .01983) * glide;
    falling.position.z += .0367 * glide + .017 * flutter;
    falling.rotation.set(.071 + PI / 2 * glide + .517 * flutter, .411 * (1 - glide) + 2.31 * flutter,
      .29 - glide + .731 * sin(tau * glide) * flutter, 'YXZ');
    bail.rotation.z = pulse + .169 * sin(3.11 * t) * glow * (1 - smooth(112.31, 117.41, t)) * m.motion;
    thread.scale.y = length;
    pendant.position.y = -length;
    pendant.rotation.y = -.171 + .211 * sin(t * .83) * m.motion;
    pendant.scale.setScalar(.001 + .999 * glow);
    reflection.rotation.x = -PI / 2;
    reflection.position.x = length * sin(bail.rotation.z) - .011;
    reflection.scale.set(.001 + .79 * glow, .001 + (.39 + .071 * pulse) * glow, .11);
    sprigL.rotation.x = sprigR.rotation.x = .161 - .611 * glow + .37 * pulse;
    sprigL.rotation.z = .361 * glow;
    sprigR.rotation.z = -sprigL.rotation.z;
  },
  hand: saucer,
};
