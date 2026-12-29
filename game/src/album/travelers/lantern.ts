import { clamp, lerp } from '../../core/math';
import { lock } from '../../passengers/portrait';
import { sides, tau, type Sculpt } from '../../passengers/sculpt';
import { band, glint, gold } from '../../passengers/tailor';
import { burst, shawl, turnback } from './needles';
import { cradle } from './acting';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const bronze = '#874827', copper = '#d58140', saffron = '#ffb228', cream = '#fff0c4', iron = '#24434b';

function down(b: Sculpt) {
  b.stroke('#669852', [[.002, -.095, 0, .004], [.008, -.053, .003, .003], [-.004, -.02, 0, .0018], [0, 0, 0, .002]]);
  b.bead(saffron, [0, 0, 0], .014, 10);
  for (let i = 0; i < 72; i++) {
    const y = 1 - 1.83 * i / 72, r = Math.sqrt(1 - y * y);
    const a = 2.399963 * i, x = r * sin(a), z = r * cos(a);
    const w = .049 + .003 * sin(i * 1.423);
    b.stroke(i % 3 ? cream : '#f6b85f', [
      [.013 * x, .013 * y, .013 * z, .00088],
      [.029 * x, .029 * y, .029 * z, .00048],
      [w * x, w * y, w * z, .00029],
    ], 3, 4);
    const feather = i % 5 === 0 ? '#ffdf9b' : '#fff6e5';
    for (let k = 0; k < 5; k++) {
      const theta = k * tau / 5 + i;
      const u = .008 * cos(theta), v = .008 * sin(theta);
      const h = w + .0055;
      b.grid(feather, 1, 1, (s, t) => {
        const dx = u * t + (s - .5) * .0013;
        const dz = v * t + (s - .5) * .00041;
        const stem = lerp(w, h, t);
        return [x * stem + dx * cos(a) + dz * y * sin(a), y * stem - r * dz,
          z * stem - dx * sin(a) + dz * y * cos(a)];
      });
    }
    if (i % 3 === 0) b.bead(cream, [x * w, y * w, z * w], .00158, 5);
  }
}

export const lantern: Part = {
  name: 'Alba Fen',
  seed: 145,
  lamp: '#ffb658',
  glass: true,
  style: {
    scale: .954, head: [.76, .805, .747], breadth: .852, hunch: .055, seed: 2.359,
    skin: {
      base: '#be704c', flush: '#c95242', crease: '#66302b', lips: '#943b34', hair: '#512429',
      iris: '#637c56', jaw: .887, aperture: .423, slant: .068, arch: -.143, smile: .004,
      nose: .026, noseTip: -.037, brow: .0068, freckles: true, detail: true,
    },
    cut: 'braids', shine: '#cc7944', earring: true, outfit: 'parka',
    wool: '#135058', trim: '#308074', cloth: '#f9ab39', trousers: '#394346', leather: '#653d36',
  },
  score: [
    [0, 'screen'], [9.5, 'window', .2], [12.84, 'screen'], [17.55, 'hands', .93, .68],
    [21.48, 'neighbor', .73], [24.57, 'screen', .18], [30.84, 'hands', .59, .18],
    [33.2, 'window', .86, .78], [38.85, 'screen', .28], [43, 'road'], [48.94, 'window'],
    [53.4, 'screen'], [58.95, 'hands', .98, .94], [62.2, 'neighbor', .84], [64.32, 'window', .47],
    [68.5, 'screen'], [72.1, 'window', .97], [76.45, 'hands', .95, .62], [79.4, 'rest', .56],
    [80.92, 'screen', .24], [87, 'window', .15], [93.77, 'hands', .36, .92], [98, 'screen', .13],
    [104.66, 'road'], [110.5, 'window', .06], [113.06, 'screen'], [119, 'neighbor', .85],
    [121.48, 'hands', .92, .73], [128, 'window', .73], [135, 'screen', .36], [143.62, 'window'],
    [149, 'road'], [154.75, 'hands', .4, .6], [158.2, 'screen'], [163.46, 'window', .7],
    [169, 'screen', .6], [174.36, 'hands', .39, .28], [179.5, 'screen'], [185.1, 'window', .12],
    [191.72, 'hands', .89, .58], [196.72, 'window', .79], [203.18, 'screen', .13],
    [207.27, 'rest', .67, .95], [209.17, 'window', .54, .8], [213.64, 'screen', .18],
    [217.4, 'hands', .99, .37], [222.83, 'neighbor', .97], [224.56, 'window', .77],
    [231, 'hands', .53, .92], [235.7, 'road', .07],
  ],
  expression(m, at) {
    const watch = at === 'hands' ? m.touch : 0;
    const drifting = at === 'window' ? m.lift : 0;
    return { tilt: -.045 * watch + .051 * drifting, smile: .16 * watch, pitch: .047 * drifting,
      lean: .032 * drifting, brow: .17 * drifting };
  },
  garment(b, m, s) {
    // A fisherman’s cape over the shoulders. The lower edge is stitched
    // with interlocking waves. The centre closes with four horn toggles.
    const pine = '#143e43';
    b.grid(s.trim, 64, 11, (u, v, i, j) => {
      const a = tau * u;
      const hem = .395 + .043 * sin(a) ** 2 - .021 * cos(a);
      const w = .084 + .172 * (1 - v * v);
      const radius = .093 + .073 * (1 - v * v) + .004 * cos(8 * a);
      const accent = j === 1 || j === 3 && i % 2 === 0;
      return [w * sin(a), lerp(hem, .557, v), -radius * cos(a),
        .82 + .18 * v - .076 * sin(8 * a - v), accent ? '#c7b26a' : j ? s.trim : pine];
    }, true);
    m.panel(pine, [[-.071, -.017, .019], [.18, -.014, .016], [.414, -.023, .026]], .009);
    for (const d of sides) {
      m.seam(s.trim, [[d * .152, .21], [d * .114, .157], [d * .079, .076]], .012);
      m.seam('#80af81', [[d * .151, .208], [d * .109, .151], [d * .075, .077]], .0018, .025);
      m.seam('#8c9757', [[d * .022, -.032], [d * .024, .118], [d * .022, .29], [d * .03, .399]], .0015, .013);
    }
    for (let k = 0; k < 4; k++) {
      const y = .074 + k * .092;
      for (const d of sides) {
        m.panel(s.leather, [[y - .013, d * .061, d * .071], [y - .009, d * .021, d * .076],
          [y + .008, d * .021, d * .076], [y + .013, d * .06, d * .072]], .014);
        m.stud(d * .064, y, .0052, gold);
      }
      b.place([0, y, m.front(0, y, .025)], [0, 0, -.041], () => {
        b.bead('#cc8247', [0, 0, 0], [.031, .0087, .0078], 9);
        for (const d of sides) b.bead(glint, [d * .012, 0, -.002], [.0018, .01, .0083], 6);
      });
    }
    // Gold traces on the back catch the aisle light as she turns away.
    b.place([.026, .28, m.back(.026, .28, .008)], [0, PI + .17, .11], () => {
      burst(b, '#a3ad69', .047, 18);
      b.stroke('#759862', [[0, 0, 0, .002], [.014, -.057, .001, .002], [.007, -.117, .008, .001]], 7, 4);
    });
    shawl(b, ['#e6a130', '#c86f2a', '#ffe3a1'], .176);
    b.place([-.097, .516, -.134], [.14, .48, -.14], () => b.metal(() => {
      b.rim(gold, [0, 0, .002], .027, .027, .004, 18);
      burst(b, cream, .024, 12);
      b.bead(saffron, [0, 0, -.004], .006, 7);
    }));
  },
  cuff(b, arm, s) {
    const d = arm.side;
    turnback(b, arm, '#153f48', gold);
    b.on(arm.upper, () => b.place([d * .059, -.127, -.008], [0, -d * PI / 2, d * .11], () => {
      b.bead('#204244', [0, 0, 0], [.047, .057, .009], 14);
      b.rim('#a8ad72', [0, 0, -.006], .04, .05, .0027, 28);
      b.place([.001, .012, -.009], [0, 0, .231], () => burst(b, '#ffe3be', .023, 15));
      b.stroke('#8abc78', [[.001, .011, -.01, .0017], [-.004, -.017, -.01, .0021], [.006, -.033, -.009, .002]], 7, 4);
      b.bead(s.trim, [.009, -.023, -.011], [.007, .013, .0013], 7, -.83);
      b.bead(s.trim, [-.009, -.019, -.01], [.006, .012, .0013], 7, .73);
    }));
  },
  crown(b, f, s) {
    const h = s.skin.hair;
    // A low braid winds above each ear. Fine flyaways lift from the
    // parting to meet a comb made from an old filigree lamp guard.
    for (let i = 0; i < 4; i++) {
      const w = i / 3;
      lock(b, h, s.shine, [[.105, .153 + .027 * w, -.125 + .011 * w, .006],
        [.018, .115 + .095 * w, -.177 + .059 * w, .027],
        [-.092, .111 + .081 * w, -.149 + .068 * w, .034],
        [-.15, .081 + .066 * w, -.109 + .077 * w, .027], [-.173, .044 + .058 * w, -.041 + .069 * w, .011]]);
    }
    for (const d of sides) {
      lock(b, h, '#ab5636', [[d * .121, .145, -.094, .023], [d * .162, .085, -.088, .024],
        [d * .169, .039, -.074, .019], [d * .155, -.016, -.077, .009], [d * .171, -.038, -.056, .0008]]);
      for (let i = 0; i < 7; i++) {
        const y = .032 - i * .031, x = d * (.181 - i * .0036), z = .073 - .01 * sin(i * 3.76);
        const w = .033 - .0014 * i;
        b.stroke(i % 3 ? '#904934' : '#71342b', [[x, y - .014, z - w, .001],
          [x + d * w, y - .009, z, .0039], [x, y + .026, z + w, .001]], 8, 4);
      }
      f.extra(b, d < 0 ? 'leftDrop' : 'rightDrop', f.head, [d * .184, -.053, .007], () => {
        b.metal(() => {
          b.stroke(gold, [[0, .006, 0, .0024], [d * .007, -.009, -.003, .002], [d * .006, -.037, .004, .0014]], 5, 5);
          b.bead(glint, [d * .006, -.039, .004], [.007, .012, .007], 10);
        });
      });
    }
    b.place([-.186, .103, -.046], [.07, 1.31, .283], () => {
      for (let n = 0; n < 4; n++) {
        const k = n - 1.5, l = .069 + .016 * cos(1.7 * k);
        b.place([0, 0, 0], [-.21, 0, k * .457], () => {
          b.stroke('#678555', [[0, 0, 0, .002], [.005, l * .46, -.004, .003], [0, l, -.002, .0009]], 6, 5);
          b.bead(n % 2 ? '#83ada0' : '#398978', [.003, l * .59, .001], [.013, .037, .004], 9, -.092);
        });
      }
      b.metal(() => {
        burst(b, glint, .047, 21);
        b.bead('#efac38', [0, 0, -.007], [.019, .02, .008], 12);
        b.bead(cream, [-.005, .007, -.013], .005, 7);
      });
    });
  },
  build(b, f, item) {
    b.metal(() => {
      b.loft(bronze, [[-.103, .001, .001], [-.102, .063, .063], [-.097, .077, .077],
        [-.086, .078, .078], [-.072, .069, .069], [-.068, .069, .069], [-.065, .001, .001]], 26);
      band(b, glint, -.096, .078, .078, .005);
      band(b, copper, -.069, .075, .075, .01);
      for (let k = 0; k < 4; k++) b.place([0, 0, 0], [0, PI / 4 + k * PI / 2, 0], () => {
        b.stroke(copper, [[0, -.073, -.07, .004], [0, -.026, -.08, .0023],
          [0, .052, -.081, .0023], [0, .081, -.07, .0034]], 12, 6);
        b.bead(glint, [0, -.063, -.073], .005, 7);
      });
      b.loft(iron, [[.077, 0, 0], [.078, .073, .073], [.084, .078, .078], [.088, .071, .071],
        [.093, .048, .048], [.102, .024, .024], [.106, .022, .022], [.11, 0, 0]], 22);
      band(b, gold, .083, .078, .078, .006);
      band(b, glint, .105, .028, .028, .004);
      b.rim(gold, [0, .125, 0], .016, .019, .0032);
    });
    f.extra(b, 'spark', item, [0, .013, 0], () => b.light(1.95, () => down(b)));
  },
  animate(f, m) {
    const { item, spark, leftDrop, rightDrop } = f.extras;
    const swing = -.081 * m.motion * sin(m.time * 2.51);
    leftDrop.rotation.set(-f.head.rotation.x + swing, 0, .064 + f.swayZ);
    rightDrop.rotation.set(-f.head.rotation.x - swing, 0, -.064 + f.swayZ);
    const gentle = m.motion * sin(m.time * .86);
    item.position.set(-m.turn * (.014 + .018 * m.lift), .263 - .044 * m.ride + .217 * m.lift + .004 * gentle,
      -.266 - .026 * m.ride - .038 * m.lift);
    item.rotation.set(-.014 - .056 * m.lift - .33 * clamp(f.swayX, -.13, .09),
      .09 * m.turn * (1 - m.touch) + .024 * gentle, .024 * m.turn - f.swayZ * .21);
    spark.rotation.set(.024 * gentle, .137 * gentle + .32 * m.touch, -.05 * gentle);
  },
  hand(arm, item, m) {
    cradle(arm, item, m, .076, -.053);
  },
};
