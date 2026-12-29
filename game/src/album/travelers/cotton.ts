import { reach } from '../../company/hands';
import { clamp, smooth } from '../../core/math';
import { sides, tau, type Point, type Sculpt } from '../../passengers/sculpt';
import { band, gold, glint } from '../../passengers/tailor';
import { curl } from './acting';
import { pleats } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const cotton = '#fff3dd', wheat = '#ddbb8c', flax = '#ad7554', lace = '#fff8ea', frost = '#67cfff';
const copper = '#b6613c', ember = '#ff8343', garnet = '#913936', coal = '#492638', ink = '#633827';
const wind = (t: number) => smooth(81.86, 91.11, t) * (1 - smooth(100.77, 108.41, t)) +
  smooth(122.09, 134.16, t) * (1 - smooth(139.39, 150.25, t)) +
  smooth(147.43, 160.11, t) * (1 - smooth(178.81, 195.69, t));
const fire = (t: number) => smooth(116.89, 120.51, t) * (1 - smooth(138.91, 145.91, t));

function acorn(b: Sculpt, color: string) {
  b.bead(color, [0, -.009, 0], [.014, .021, .013], 9);
  b.bead(ink, [0, .004, 0], [.016, .009, .014], 10);
  b.bead(wheat, [-.005, -.008, -.012], [.003, .009, .002], 6);
  b.stroke(ink, [[0, .004, 0, .003], [-.006, .021, 0, .002]], 3, 5);
}

// Each oak leaf has a folded spine and six uneven lobes.
function oak(b: Sculpt, color: string, size = 1) {
  b.place([0, 0, 0], [0, 0, 0], () => {
    for (const reverse of [false, true]) b.grid(color, 4, 19, (u, v) => {
      const w = .022 * sin(PI * v) ** .51 * (.63 + .39 * sin(v * 7 * PI) ** 2);
      return [w * (2 * u - 1), .063 * v, -.007 * sin(PI * v) + .008 * Math.abs(u - .5), .84 + .24 * v];
    }, false, reverse);
    b.stroke(glint, [[0, -.009, 0, .0016], [0, .031, -.007, .0011], [0, .062, 0, .00041]], 6, 4);
  }, [size, size, size]);
}

function binding(b: Sculpt) {
  b.place([0, 0, 0], [PI / 2, 0, 0], () => {
    b.loft(coal, [[-.077, .014, .019], [-.068, .014, .019], [.069, .014, .019], [.077, .014, .019]], 12);
    for (const y of [-.07, -.042, 0, .042, .07]) band(b, gold, y, .015, .02, .0033);
  });
  for (const d of sides) {
    b.place([d * .055, .0093, 0], [0, 0, d * .168], () => {
      b.box(coal, [0, -.013, 0], [.112, .009, .152]);
      b.box(wheat, [0, .001, 0], [.104, .023, .143]);
      b.box(cotton, [0, .013, 0], [.105, .0027, .145]);
      for (let i = 0; i < 4; i++) {
        const y = -.007 + i * .005;
        b.box(i % 2 ? flax : cotton, [0, y, 0], [.106, .0011, .145]);
      }
      for (const s of sides) {
        b.box(gold, [d * .052, -.01, s * .063], [.008, .014, .026]);
        b.box(brassEdge, [d * .042, -.011, s * .072], [.025, .013, .009]);
        b.box(copper, [0, .015, s * .062], [.087, .0006, .0011]);
        b.box(copper, [s * .044, .015, 0], [.0013, .0006, .125]);
      }
      // A leaf pressed into a gilt border. There is no writing on the page.
      b.place([0, .016, .034], [-PI * .5, d * .13, -.31 * d], () => oak(b, d < 0 ? '#568982' : garnet, 1.04));
      for (let i = 0; i < 5; i++) b.bead(ink, [d * .033, .016, -.043 + i * .021], .0016, 5);
    });
  }
  b.stroke(garnet, [[0, .018, 0, .0024], [.004, .017, .061, .0034], [0, .01, .089, .0037],
    [-.007, -.053, .094, .003], [.011, -.078, .087, .0011]], 14, 5);
}
const brassEdge = '#c28246';

function tongue(b: Sculpt, cold: boolean) {
  const halo = cold ? frost : ember;
  for (let k = 0; k < 4; k++) {
    const phase = k * .5 * PI;
    const height = .129 - .017 * k;
    b.light(k === 0 ? 1.48 : .98, () => b.grid(halo, 11, 18, (u, v, _i, j) => {
      const a = tau * u + .731 * v + phase;
      const q = (1 - v) ** .838;
      const wobble = sin(v * 8.36 + phase);
      const r = (k ? .012 : .021) * (1 + .136 * sin(4 * a + 2 * v)) * sin(PI * v ** .76) ** .41 * q;
      return [r * sin(a) + .014 * sin(phase) * q + .012 * v * wobble,
        v * height, -r * cos(a) + .018 * cos(phase) * q + .007 * sin(v * 7 + phase),
        .93 + .16 * sin(a * 3), j < 4 ? cold ? '#b9e4ff' : '#ffc589' : j < 12 ? halo : cold ? '#4f7be2' : '#ed442c'];
    }, true));
  }
  b.light(1.18, () => {
    for (let i = 0; i < 13; i++) {
      const a = i * 2.47;
      b.bead(i % 4 ? halo : lace, [.026 * sin(a), .034 + .009 * i, .027 * cos(a)], [.0011, .0022, .0011], 5);
    }
  });
}

export const keeper: Part = {
  name: 'Elin Rook',
  seed: 34182,
  lamp: ember,
  secondLamp: ['frost', frost],
  style: {
    scale: .951, head: [.763, .8, .786], breadth: .834, hunch: .059, seed: 4.81,
    skin: {
      base: '#e2a27d', flush: '#c9674a', crease: '#733533', lips: '#a43940', hair: '#392433',
      iris: '#548a84', jaw: .925, aperture: .401, slant: .081, arch: -.161, smile: .005,
      nose: .031, noseTip: -.034, brow: .0096, detail: true,
    },
    cut: 'bob', shine: '#7d4144', outfit: 'cardigan',
    wool: cotton, trim: wheat, cloth: garnet, trousers: '#562f32', leather: coal,
  },
  score: [
    [0, 'road'], [3.37, 'window'], [7.21, 'screen', .19], [10.43, 'hands', .52, .59],
    [13.24, 'neighbor', .54], [15.61, 'window', .38], [20.39, 'screen', .14],
    [24.44, 'hands', .42, .51], [27.46, 'window', .57, .2], [31.18, 'hands', .87, .62],
    [34.49, 'road', .73], [36.91, 'screen', .42], [41.68, 'window', .55],
    [46.43, 'hands', .64, .58], [49.34, 'neighbor', .59], [51.44, 'screen', .27],
    [55.49, 'road', .17], [58.41, 'window', .35], [62.93, 'hands', .67, .94],
    [66.01, 'screen', .34], [70.27, 'rest', .08], [72.61, 'window', .19],
    [76.97, 'screen', .34], [81.89, 'hands', .73, .54], [84.41, 'road', .59],
    [87.08, 'window', .75, .27], [91.11, 'hands', .92, .49], [94.46, 'neighbor', .79],
    [96.64, 'screen', .56], [100.79, 'window', .62], [105.14, 'hands', .49, .83],
    [108.52, 'screen', .19], [112.76, 'road', .22], [115.29, 'hands', .65, .91],
    [117.91, 'window', .82, .38], [120.51, 'hands', .94, .71], [123.89, 'screen', .76],
    [126.49, 'hands', 1, .45], [129.91, 'neighbor', .94, .33], [132.12, 'window', .84],
    [136.28, 'hands', .98, .83], [139.39, 'rest', .74, .58], [141.74, 'window', .61],
    [145.93, 'screen', .33], [150.26, 'hands', .59, .46], [153.61, 'road', .42],
    [156.12, 'window', .82], [160.11, 'neighbor', .87], [162.24, 'hands', .92, .63],
    [164.89, 'screen', .66], [169.68, 'window', .81], [173.76, 'hands', .96, .57],
    [176.81, 'road', .66], [178.91, 'window', .64], [183.69, 'screen', .34],
    [188.14, 'hands', .53, .78], [191.37, 'window', .31], [195.71, 'rest', .14], [197.78, 'road'],
  ],
  expression(m, at) {
    const burn = fire(m.time), hem = wind(m.time);
    return { yaw: -.061 * m.turn * burn, pitch: at === 'hands' ? .179 * burn : .063 * hem,
      tilt: -.062 * burn + .019 * hem, lids: .141 * burn, smile: .093 * hem - .29 * burn, brow: .25 * burn };
  },
  garment(b, m) {
    m.panel(wheat, [[-.05, -.081, .081], [.161, -.092, .092], [.321, -.119, .119], [.471, -.142, .142]]);
    m.panel(cotton, [[.097, -.029, .029], [.241, -.062, .062], [.462, -.083, .083], [.571, -.061, .061]], .012);
    for (const d of sides) {
      m.seam(garnet, [[d * .057, .077], [d * .07, .192], [d * .109, .328], [d * .113, .452],
        [d * .08, .54]], .0036, .019);
      for (let i = 0; i < 6; i++) {
        const y = .172 + .049 * i, x = d * (.062 + .008 * i);
        m.seam(copper, [[x, y], [0, y + .029], [-x, y + .049]], .0019, .022);
        m.stud(x, y, .0048, brassEdge);
      }
    }
    b.place([0, .435, m.front(0, .435, .019)], [.12, 0, 0], () => {
      for (const d of sides) b.place([0, .002, 0], [0, 0, d * .92], () => oak(b, d < 0 ? garnet : copper, 1.19));
      acorn(b, gold);
    });
    // Stiff cotton standing lace with an open scalloped edge.
    b.loft(lace, [[.506, .127, .105], [.562, .141, .132], [.581, .113, .106], [.606, .091, .091]], 27);
    for (let i = 0; i < 36; i++) {
      const a = i * tau / 36;
      b.place([.097 * sin(a), .598, -.096 * cos(a)], [0, -a, 0], () => {
        b.rim(lace, [0, 0, 0], .0097, .016, .0026, 9);
        if (i % 2 === 0) b.bead(wheat, [0, .014, 0], .0041, 6);
      });
    }
    band(b, garnet, .583, .115, .111, .013);
  },
  drape(b, f) {
    pleats(b, f, [cotton, wheat, lace, garnet], .713);
  },
  cuff(b, a) {
    b.on(a.elbow, () => {
      band(b, garnet, -.178, .058, .059, .024);
      b.grid(lace, 48, 7, (u, v, _i, j) => {
        const a = u * tau, r = .051 + (.019 + .006 * cos(12 * a)) * (1 - v);
        return [r * sin(a), -.243 + .054 * v + .007 * cos(12 * a) * (1 - v), -r * cos(a),
          .92 + .11 * sin(12 * a), j === 1 ? copper : lace];
      }, true);
    });
    b.on(a.upper, () => b.place([a.side * .067, -.151, .001], [.053, -.5 * PI * a.side, .21],
      () => oak(b, copper, 1.29)));
  },
  crown(b, f) {
    const path = (u: number): Point => {
      const a = u * PI * .68;
      return [.206 * sin(a), .167 + .026 * sin(4.11 * u), -.207 * cos(a)];
    };
    b.stroke(ink, Array.from({ length: 21 }, (_, i) => [...path(i / 10 - 1), .006]), 24, 5);
    for (let i = 0; i < 25; i++) {
      const u = i / 12 - 1;
      const dye = [garnet, ember, wheat, copper, '#ba4a28'][i % 5];
      b.place(path(u), [.14 + .16 * sin(i * 6.36), -.61 * u * PI, .55 * sin(3.57 * i)], () => {
        oak(b, dye, .97 + .37 * cos(3.7 * i));
        if (i % 3 === 0) acorn(b, gold);
      });
    }
    for (const d of sides) {
      f.extra(b, d < 0 ? 'flaxL' : 'flaxR', f.head, [d * .176, .139, .112], () => {
        for (const reverse of [true, false]) b.grid(lace, 4, 19, (u, v, i, j) => {
          const r = (u - .5) * (.043 + .017 * cos(v * 8.36));
          return [d * (.027 + .019 * sin(6 * v)) + r, -.362 * v, .048 * v + .017 * sin(8 * v + u),
            .89 + .17 * sin(16 * v), i === 0 || i === 4 || j === 17 ? garnet : lace];
        }, false, reverse);
      });
    }
  },
  build(b, f, item) {
    binding(b);
    f.extra(b, 'spark', item, [.051, .031, -.006], () => tongue(b, false));
    f.extra(b, 'frost', item, [-.051, .031, -.006], () => tongue(b, true));
    for (let i = 0; i < 13; i++) {
      f.extra(b, 'sheet' + i, item, [0, .027, 0], () => {
        for (const flip of [false, true]) b.grid(cotton, 4, 6, (u, v, j, k) => {
          const wave = .004 * sin(4.17 * v + 2.61 * u + i);
          return [(u - .5) * .026, (v - .5) * .035, wave,
            .79 + .31 * v, j === 1 && k === 3 ? copper : k === 6 ? wheat : cotton];
        }, false, flip);
      });
    }
  },
  animate(f, m) {
    const { item, spark, frost, flaxL, flaxR } = f.extras;
    const t = m.time, burn = fire(t), hem = wind(t);
    const glow = .156 + .208 * smooth(27.47, 35.39, t) + .319 * hem + .431 * burn;
    const breeze = m.motion * (.054 + .089 * hem) * sin(t * 2.19);
    m.emission = .39 * glow;
    item.position.set(-m.turn * (.008 + .019 * m.lift), .237 + .139 * m.lift,
      -.276 - .052 * m.lift + .79 * m.tuck);
    item.rotation.set(-.116 - .093 * m.lift, -.18 * m.turn * m.lift, -.041 + .039 * m.touch);
    for (const d of sides) {
      const flame = d > 0 ? spark : frost;
      const bow = d > 0 ? flaxR : flaxL;
      const drift = d * .29 * m.motion * sin(t * 1.81 + d * .35);
      bow.rotation.set(-f.head.rotation.x + breeze, 0, .046 * d + f.swayZ + .26 * breeze);
      flame.rotation.set(.121 + .16 * m.lift, d * .832 * sin(t * 1.44) * m.motion, .17 * d - .36 * drift);
      flame.scale.set(.44 + .43 * glow, glow * (1 + .21 * drift), .51 + .42 * glow);
    }
    for (let i = 0; i < 13; i++) {
      const sheet = f.extras['sheet' + i];
      const u = clamp((t - 117.91 - i * .419) / 15.39, 0, 1);
      const angle = 1.781 * i + 3.73 * u * m.motion;
      const radius = .084 * u;
      sheet.position.set(radius * sin(angle), .029 + .19 * u, radius * .61 * cos(angle) + .033 * u);
      sheet.rotation.set(1.13 * angle, angle, u * 7.39 * m.motion);
      sheet.scale.setScalar(Math.max(.001, sin(PI * u)));
    }
  },
  hand(a, item, m) {
    const size = a.palmScale ?? 1, d = a.side, touch = d > 0 ? m.touch : 0;
    reach(a, item, [d * .121, .006, .018 - .023 * touch], [-d * .03 * size, -.056 * size, 0],
      [1.611 + .126 * m.lift, d * .196, d * .114], .087);
    curl(a, .244 - .027 * touch, .263 - .049 * touch, .147);
  },
};
