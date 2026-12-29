import { reach } from '../../company/hands';
import { lerp, smooth } from '../../core/math';
import { sides, tau, type Sculpt } from '../../passengers/sculpt';
import { band, glint, gold } from '../../passengers/tailor';
import { curl } from './acting';
import { turnback } from './needles';
import type { Part } from './part';

const { cos, sin, PI } = Math;
const slate = '#1d3040', iron = '#506171', copper = '#c47244', cream = '#fbe6bc';
const tide = '#53d4c9', coral = '#ed6142', ink = '#172433';

// A brass surveyor's dial. Under the pivot, two pieces of basalt slide
// on a little rack. Looking through the slit reveals a moving tide gauge.
function housing(b: Sculpt) {
  b.place([0, 0, 0], [PI * .5, 0, 0], () => b.metal(() => {
    b.loft(slate, [[-.032, 0, 0], [-.03, .076, .076], [-.026, .094, .094],
      [-.018, .103, .103], [.002, .103, .103], [.009, .093, .093], [.009, 0, 0]], 48);
    band(b, copper, -.007, .104, .104, .017, 0, .0033, 48);
    for (const j of [-1, 1]) band(b, glint, -.007 + j * .007, .105, .105, .0028, 0, .001, 48);
  }));
  b.metal(() => {
    for (const r of [.08, .093, .097]) b.rim(gold, [0, 0, .011], r, r, r > .095 ? .0037 : .0013, 48);
    b.rim(copper, [0, 0, -.029], .073, .073, .0023, 32);
    b.rim(gold, [0, .117, -.011], .02, .02, .0038, 22);
    b.box(gold, [0, .102, -.011], [.019, .012, .025]);
  });
  for (let i = 0; i < 72; i++) {
    const large = i % 9 === 0;
    b.place([0, 0, .011], [0, 0, i * tau / 72], () => {
      b.box(large ? coral : cream, [0, .086, 0], [large ? .0041 : .0015, i % 3 ? .0043 : .0097, .0019]);
    });
  }
  // A compass rose is chased into the back, visible as she boards.
  for (let i = 0; i < 8; i++) b.place([0, 0, -.033], [0, 0, i * PI / 4], () => {
    for (const d of sides) b.grid(d < 0 ? tide : gold, 1, 1, (u, v) =>
      [u * d * .013 * (1 - v), .009 + v * (i % 2 ? .029 : .051), -.0023 * (1 - u)], false, d < 0);
  });
  b.bead(copper, [0, 0, -.035], [.014, .014, .006], 9);
  b.bead(iron, [0, 0, .011], [.077, .077, .0027], 36);
  b.bead(ink, [0, 0, .012], [.073, .073, .0025], 36);
  b.light(1.25, () => {
    b.bead(coral, [0, .031, .015], [.021, .021, .001], 22);
    b.rim(cream, [0, .031, .016], .025, .025, .001, 21);
  });
}

function dial(b: Sculpt) {
  for (const d of sides) {
    b.place([0, 0, 0], [0, 0, d < 0 ? 0 : PI], () => {
      for (const sign of sides) {
        const tint = d < 0 ? (sign > 0 ? coral : '#f4a265') : (sign > 0 ? cream : '#7fa7ad');
        b.grid(tint, 1, 1, (u, v) =>
          [sign * u * (1 - v) * .009, v * (d < 0 ? .071 : .045), -(u + v) * .0022], false, sign > 0);
      }
    });
  }
  b.metal(() => {
    b.bead(gold, [0, 0, .002], [.0082, .0082, .0042], 12);
    b.bead(ink, [0, 0, .005], [.0043, .0043, .003], 10);
  });
}

export const surveyor: Part = {
  name: 'Sada Noor',
  closeup: { lift: .009, crown: .064 },
  seed: 3026,
  lamp: '#5abeb7',
  style: {
    scale: .985, head: [.721, .779, .783], breadth: .882, hunch: .036, seed: 4.296,
    skin: {
      base: '#885038', flush: '#a94435', crease: '#542b27', lips: '#7c3533', hair: '#2f222a',
      iris: '#63442c', jaw: .954, aperture: .396, slant: .056, arch: -.089, smile: .004,
      nose: .039, noseTip: -.041, brow: .009, detail: true, freckles: true,
    },
    cut: 'coils', shine: '#bb8980', outfit: 'quilt',
    wool: '#284359', trim: '#d75a35', cloth: '#70c7b4', trousers: '#303744', leather: '#734230',
  },
  score: [
    [0, 'road'], [4.49, 'screen'], [9.13, 'hands', .31, .33], [12.82, 'screen', .27],
    [16.1, 'window', .42], [19.28, 'neighbor', .55], [21.52, 'screen', .19],
    [25.9, 'hands', .64, .41], [27.65, 'window', .69, .43], [31.4, 'hands', .94, .81],
    [35.01, 'neighbor', .98, .99], [37.31, 'window', .97, .24], [40.43, 'screen', .64],
    [44.71, 'window', .77], [47.16, 'hands', .97, .73], [49.61, 'screen', .74],
    [53.04, 'road', .4], [56.78, 'window', .4], [59.51, 'hands', .56, .22],
    [62.09, 'rest', .18], [63.8, 'screen'], [70.54, 'window'], [74.03, 'screen'],
    [79.48, 'road', .17], [82.37, 'hands', .48, .17], [86.16, 'screen', .49, .62],
    [90.19, 'window', .44], [93.28, 'hands', .93, .83], [96.12, 'window', .81, .76],
    [100.6, 'hands', 1, .98], [104.1, 'neighbor', .97, .92], [106.25, 'screen', .67],
    [110.53, 'window', .75], [113.49, 'hands', .94, .41], [117.26, 'window', 1, .78],
    [121.94, 'screen', .62], [125.61, 'hands', .43, .35], [128.03, 'road', .2],
    [131.23, 'screen', .47], [135.69, 'window', .54], [139.74, 'hands', .58, .61],
    [143.55, 'neighbor', .37], [145.94, 'screen', .19], [149.29, 'window', .18],
    [153.32, 'hands', .4], [157.22, 'rest', .31], [159.48, 'road'],
  ],
  expression(m, at) {
    const scan = at === 'window' ? sin(m.time * 1.94) : 0;
    const track = at === 'hands' ? m.touch : 0;
    return { yaw: .093 * scan + .089 * track, tilt: .14 * track, lids: .174 * track,
      lean: -.023 * track, brow: .124 * Math.abs(scan), smile: -.126 * track };
  },
  garment(b, m, s) {
    // Double placket and quilted yoke. The diagonal tape continues
    // across the shoulders and down the back of the expedition coat.
    m.panel(ink, [[-.068, -.027, .024], [.297, -.026, .033], [.522, -.072, .071]]);
    for (const d of sides) {
      m.panel(s.trim, [[.271, .026 * d, .037 * d], [.381, .025 * d, .143 * d],
        [.435, .023 * d, .173 * d], [.502, .025 * d, .157 * d], [.551, .038 * d, .123 * d]]);
      m.seam(cream, [[.026 * d, .289], [.111 * d, .365], [.156 * d, .402]], .003, .017);
      m.seam(s.cloth, [[.025 * d, .316], [.087 * d, .366], [.149 * d, .416]], .005, .019);
      m.seam(s.leather, [[.051 * d, .031], [.115 * d, .089], [.14 * d, .123]], .009);
      m.seam(copper, [[.047 * d, .042], [.109 * d, .103], [.138 * d, .142]], .0021);
      for (let j = 0; j < 4; j++) {
        const y = .094 + j * .053;
        m.seam('#345871', [[.044 * d, y], [.102 * d, y + .015], [.148 * d, y + .052]], .0036, .007);
      }
      const x = .16 * d;
      b.stroke(s.trim, [[0, .322, m.back(0, .322, .009), .013],
        [x * .5, .364, m.back(x * .5, .364, .006), .013], [x, .411, m.back(x, .411, .011), .014]], 12, 6);
      m.seam('#94abae', [[.011 * d, -.05], [.012 * d, .13], [.011 * d, .305], [.012 * d, .531]], .0034, .017);
    }
    for (let j = 0; j < 32; j++) {
      const y = j * .017 - .042;
      b.box(iron, [0, y, m.front(0, y, .013)], [.02, .005, .004]);
    }
    band(b, ink, .552, .155, .138, .1, 0, .019, 30);
    band(b, s.cloth, .587, .157, .142, .031, 0, .017, 30);
    b.loft(ink, [[.568, .083, .082], [.59, .099, .091], [.598, .142, .127]], 28);
    b.grid(ink, 32, 2, (u, v) =>
      [sin(u * tau) * (.141 - v * .075), .598 - .01 * v, -cos(u * tau) * (.129 - .063 * v), 1 - .62 * v], true);
    b.metal(() => {
      b.box(gold, [0, .477, m.front(0, .477, .021)], [.019, .024, .012]);
      b.rim(copper, [0, .451, m.front(0, .451, .029)], .009, .021, .0026, 12);
    });
    b.place([.093, .434, m.front(.093, .434, .021)], [.16, -.58, .04], () => {
      b.bead(ink, [0, 0, .003], [.034, .034, .006], 15);
      b.rim(glint, [0, 0, -.003], .032, .032, .0019, 21);
      for (const d of sides) b.place([0, 0, -.004], [0, 0, d * .43], () =>
        b.bead(d > 0 ? cream : tide, [0, 0, -.002], [.003, .025, .002], 6));
    });
  },
  cuff(b, a, s) {
    const d = a.side;
    turnback(b, a, s.trim, '#fce1ad');
    b.on(a.upper, () => {
      for (let i = 0; i < 3; i++)
        band(b, i === 1 ? s.trim : s.cloth, -.073 - i * .016, .071, .073, .012, .007, .004, 15);
      b.place([d * .063, -.161, .006], [0, -d * PI / 2, d * .061], () => {
        b.box(s.leather, [0, 0, 0], [.084, .079, .014]);
        b.box('#c88959', [0, .019, -.007], [.081, .024, .009]);
        b.bead(gold, [0, .014, -.011], [.006, .006, .003], 8);
        for (const sign of sides) b.box(cream, [.035 * sign, -.008, -.008], [.0013, .051, .001]);
      });
    });
  },
  crown(b, f, s) {
    // Two smoked lenses are pushed into the curls above her forehead.
    b.place([0, .17, .004], [.18, 0, .031], () => {
      band(b, s.leather, 0, .25, .241, .062, .01, .014, 36);
      band(b, copper, 0, .251, .243, .005, .01, .009, 36);
      for (const d of sides) b.place([d * .084, .025, -.225], [-.27, -.315 * d, 0], () => {
        b.bead('#1b3e45', [0, 0, 0], [.079, .073, .026], 20);
        b.metal(() => {
          b.rim(s.leather, [0, 0, -.008], .077, .072, .012, 28);
          b.rim(gold, [0, 0, -.017], .076, .072, .0061, 32);
          b.stroke('#96d6cc', [[-.054, .01, -.021, .001], [-.036, .037, -.022, .004],
            [-.007, .048, -.022, .002], [.015, .044, -.025, .0009]], 8, 5);
          b.bead(glint, [-.024, .031, -.024], [.006, .004, .0026], 7);
        });
      });
    });
    for (const d of sides) {
      const name = d < 0 ? 'leftPlumb' : 'rightPlumb';
      f.extra(b, name, f.head, [.191 * d, -.052, .003], () => b.metal(() => {
        b.bead(glint, [0, 0, 0], .008, 8);
        b.stroke(gold, [[0, 0, 0, .0017], [.004 * d, -.031, .001, .0014], [.006 * d, -.049, 0, .002]], 6, 4);
        b.place([.006 * d, -.061, 0], [0, PI * .25, 0], () =>
          b.loft(tide, [[-.026, 0, 0], [.001, .015, .015], [.009, .015, .015], [.016, 0, 0]], 4));
      }));
    }
  },
  build(b, f, item) {
    housing(b);
    for (const d of sides) {
      const bone = d > 0 ? 'east' : 'west';
      f.extra(b, bone, item, [0, 0, .018], () => {
        // The same cut in positive and negative. The outer edge slopes
        // down to meet the lip of the brass case even at full extension.
        for (let k = 0; k < 4; k++) {
          const x = d * (.006 + .012 * k);
          const y = .051 - .011 * k + .005 * sin(k * 7.12 + d);
          const tint = k % 2 ? '#446e76' : '#355563';
          b.grid(tint, 3, 4, (u, v) => [x + (u - .5) * .015 * (1 - v ** 4),
            lerp(-.027, y, v), .004 + .002 * sin(PI * u), .69 + .31 * v + .14 * sin(PI * u)], false, true);
          b.grid(cream, 2, 2, (u, v) =>
            [x + (u - .5) * .011 * (1 - v), y - .01 * (1 - v), .0067], false, true);
        }
        b.light(.82, () => b.stroke(tide, Array.from({ length: 10 }, (_, i) =>
          [d * (.0032 + .0021 * sin(i * 3.32 + .61)), -.023 + i * .0074, .0071, .0019]), 13, 5));
      });
    }
    f.extra(b, 'tide', item, [0, -.038, .026], () => {
      b.grid('#2b8d9d', 29, 3, (u, v) =>
        [(u - .5) * .115, -.017 + v * (.017 + .0021 * sin(tau * 3 * u)), .0007, .49 + .52 * v], false, true);
      b.light(.44, () => {
        for (let i = 0; i < 2; i++)
          b.stroke(i ? tide : cream, Array.from({ length: 17 }, (_, j) =>
            [(j - 8) * .0072, -.007 * i + .0023 * sin(tau * 3 / 16 * j + i), .0013, .0014]), 22, 4);
      });
    });
    f.extra(b, 'pointer', item, [0, 0, .036], () => dial(b));
  },
  animate(f, m) {
    const { item, pointer, tide, east, west, leftPlumb, rightPlumb } = f.extras;
    const t = m.time;
    const phase = (a: number, b: number, c: number, d: number) => smooth(a, b, t) * (1 - smooth(c, d, t));
    const gap = phase(27.66, 33.72, 51, 64) + smooth(94.69, 100.89, t) * (1 - .52 * smooth(132, 151, t));
    const water = phase(33.82, 36.92, 48.71, 62) + 1.14 * phase(100.89, 104.1, 121, 143);
    const flare = phase(44.77, 49.24, 52, 64) + phase(110.62, 117.26, 133, 151);
    m.emission = .43 + .29 * water + .27 * flare;
    const jiggle = .071 * m.motion * sin(t * 2.24);
    leftPlumb.rotation.set(-f.head.rotation.x + jiggle, 0, f.swayZ + .068);
    rightPlumb.rotation.set(-f.head.rotation.x - jiggle, 0, f.swayZ - .068);
    for (const d of sides) {
      const range = d > 0 ? east : west;
      range.position.x = d * (.0014 + gap * .0113);
      range.position.y = .0037 * gap;
      range.rotation.z = -.068 * gap * d;
    }
    tide.position.y = -.039 + .022 * water;
    pointer.rotation.z = -1.09 + 1.19 * gap + .35 * water + .42 * flare + .063 * m.motion * sin(t * 1.3);
    item.position.set(-m.turn * (.014 + .024 * m.lift), .262 + .144 * m.lift - .025 * m.ride,
      -.266 - .056 * m.lift - .019 * m.ride);
    item.rotation.set(-.553 + m.lift * .147, -.051 - .428 * m.turn * m.lift, -.104 + .128 * m.touch);
  },
  hand(a, item, m) {
    const d = a.side, size = a.palmScale ?? 1;
    // The right thumb traces the brass scale while the left palm
    // supports the case. Keep a radial grip right through the turn.
    const scan = d > 0 ? m.touch : 0;
    const angle = -.463 + .788 * scan;
    const radius = .121 - .014 * scan;
    reach(a, item, [d * radius * cos(angle), radius * sin(angle), .007], [-d * .031 * size, -.055 * size, -.015 * size],
      [2.43 + .17 * m.lift, d * .116, d * (.12 + angle)], .085);
    curl(a, .62 - .29 * scan, .428 - .37 * scan, .14 + .08 * scan);
  },
};
