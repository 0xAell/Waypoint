import { smooth } from '../../core/math';
import { sides, tau, type Sculpt } from '../../passengers/sculpt';
import { band, glint, gold } from '../../passengers/tailor';
import { grasp } from './acting';
import { shawl } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const fir = '#253f42', ash = '#425369', pearl = '#e9f5ff', silver = '#a5c6d6';
const berry = '#bd293f', denim = '#264977', amber = '#ffac49', wool = '#eec99a', oak = '#795347';
const close = (t: number) => smooth(14.417, 22.671, t) * (1 - smooth(69.17, 83.41, t)) + smooth(91.17, 103.71, t);
const morning = (t: number) => smooth(53.371, 62.131, t) * (1 - smooth(90.13, 108.171, t)) + smooth(128.061, 138.73, t);

function flake(b: Sculpt, thread: string) {
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4, x = sin(a), y = cos(a);
    b.stroke(thread, [[0, 0, -.001, .0023], [.034 * x, .034 * y, .001, .0021]], 4, 5);
    for (const d of sides) b.stroke(thread, [[.017 * x, .017 * y, 0, .0019],
      [.026 * x + d * .009 * y, .026 * y - d * .009 * x, .0003, .0016]], 4, 5);
  }
  b.bead(glint, [0, 0, -.001], .0047, 7);
}

function mitten(b: Sculpt, d: number) {
  const color = d < 0 ? berry : denim;
  b.loft(color, [[-.151, .001, .001], [-.149, .01, .019], [-.139, .021, .039],
    [-.122, .031, .049], [-.089, .036, .053], [-.062, .035, .054],
    [-.029, .036, .052], [.017, .041, .053]], 31, (p, a, j) => {
    const loom = 1 + .011 * sin(a * 15 + .57 * j);
    p[0] *= loom; p[2] *= loom;
    p[3] = .93 + .069 * cos(a * 15 - .39 * j);
  });
  b.stroke(color, [[0, -.039, -.031, .019], [-d * .009, -.058, -.048, .023],
    [-d * .009, -.077, -.064, .02], [-d * .006, -.097, -.068, .004]], 14, 9);
  b.loft(color, [[-.019, .044, .055], [-.011, .049, .059], [.026, .051, .061],
    [.033, .046, .053]], 22);
  for (let i = 0; i < 23; i++) {
    const a = tau * i / 23;
    b.stroke(i % 2 ? color : wool, [[.048 * sin(a), -.013, .059 * cos(a), .0028],
      [.052 * sin(a), .026, .06 * cos(a), .0029]], 4, 5);
  }
  for (const y of [-.017, .029]) band(b, wool, y, .052, .063, .008, 0, 0, 23);
  for (const y of [-.12, -.034]) {
    const w = y < -.09 ? .032 : .037, r = y < -.09 ? .05 : .053;
    for (let i = 0; i < 7; i++) {
      const a = tau * i / 7;
      b.stroke(wool, [[w * sin(a), y + .004, r * cos(a), .0019],
        [w * sin(a + PI / 7), y - .004, r * cos(a + PI / 7), .0021],
        [w * sin(a + tau / 7), y + .004, r * cos(a + tau / 7), .0019]], 6, 5);
    }
  }
  b.place([d * .036, -.077, 0], [0, -PI * .5 * d, .13], () => flake(b, pearl));
}

export const skater: Part = {
  name: 'Mina North',
  seed: 6386,
  lamp: amber,
  style: {
    scale: .953, head: [.732, .829, .76], breadth: .861, hunch: .044, seed: 4.61,
    skin: {
      base: '#ce8967', flush: '#c75d49', crease: '#813d35', lips: '#b43c3d', hair: '#4a2e28',
      iris: '#586d61', jaw: .921, aperture: .463, slant: -.038, arch: -.241, freckles: true,
      nose: .029, noseTip: -.027, smile: .007, detail: true,
    },
    cut: 'braids', shine: '#c18356', outfit: 'parka',
    wool: '#46756d', trim: fir, cloth: wool, trousers: ash, leather: oak,
  },
  score: [
    [0, 'road'], [3.17, 'window', .17], [6.12, 'hands', .16], [8.93, 'screen', .24],
    [12.13, 'neighbor', .36], [14.417, 'hands', .41], [17.53, 'screen', .56],
    [20.34, 'window', .67], [22.671, 'hands', .67], [25.37, 'window', .49],
    [29.89, 'screen', .24], [33.86, 'rest', .19], [36.48, 'road', .21], [40.12, 'hands', .36],
    [43.11, 'window', .47], [47.23, 'neighbor', .51], [49.43, 'screen', .38],
    [53.371, 'hands', .69], [56.27, 'road', .81], [58.64, 'rest', 1], [62.131, 'hands', .94],
    [65.33, 'screen', .73], [69.17, 'window', .53], [73.66, 'hands', .41], [76.41, 'road', .24],
    [79.23, 'window', .29], [83.41, 'screen', .14], [86.94, 'hands', .11],
    [89.27, 'rest', .08], [91.17, 'road', .21], [94.13, 'screen', .36],
    [97.16, 'window', .58], [100.17, 'hands', .69], [103.71, 'window', .84],
    [107.83, 'road', .91], [111.737, 'hands', .76], [115.19, 'neighbor', .49],
    [117.71, 'screen', .33], [121.59, 'window', .44], [125.41, 'hands', .57],
    [128.061, 'road', .72], [131.17, 'screen', .77], [134.61, 'hands', .92],
    [137.27, 'rest', 1], [140.71, 'neighbor', .92], [143.01, 'window', .68],
    [147.51, 'road', .37], [150.91, 'screen', .29], [155.62, 'hands', .43],
    [158.74, 'window', .57], [163.49, 'neighbor', .61], [165.72, 'screen', .39],
    [170.17, 'window', .57], [174.51, 'hands', .71], [178.11, 'road', .41],
    [181.33, 'rest', .54], [184.63, 'window', .47], [189.21, 'screen', .31], [192.63, 'road', .14],
  ],
  expression(m, at) {
    const meet = close(m.time), warm = morning(m.time), tuck = m.lift ** 4;
    return {
      pitch: at === 'hands' ? .189 * m.lift : -.101 * tuck,
      lean: -.051 * tuck, tilt: .094 * meet * m.turn, brow: .121 * warm - .061 * (1 - meet),
      lids: .098 * warm, smile: -.198 + .33 * meet + .197 * warm,
    };
  },
  garment(b, m) {
    m.panel(fir, [[-.071, -.141, .141], [.157, -.147, .147], [.427, -.139, .139], [.534, -.129, .129]]);
    for (const d of sides) {
      m.seam(ash, [[d * .119, .088], [d * .061, .217]], .021, .016);
      m.seam(wool, [[d * .119, .088], [d * .061, .217]], .0054, .038);
      const c = d < 0 ? berry : denim;
      m.seam(c, [[d * .12, .241], [d * .147, .39], [d * .1, .529]], .019, .019);
      for (let j = 0; j < 4; j++) {
        const y = .066 + j * .108;
        m.stud(.026 * d, y, .011, wool);
        m.seam(oak, [[0, y], [d * .026, y]], .0051, .007);
      }
    }
    // Two rows of long and short stitches around a padded snow hood.
    b.place([0, .513, .087], [.141, 0, 0], () => {
      b.loft(fir, [[-.083, .123, .096], [-.016, .201, .152], [.056, .198, .147],
        [.069, .186, .14], [.055, .141, .101]], 24);
      band(b, silver, .031, .211, .157, .023, 0, 0, 25);
      for (let j = 0; j < 31; j++) {
        const a = tau * j / 31;
        b.bead(wool, [.196 * sin(a), .059, .139 * cos(a)], [.026, j % 2 ? .031 : .026, .027], 7);
      }
    });
    shawl(b, [ash, denim, wool], .176);
  },
  crown(b) {
    b.place([0, .141, .008], [.183, -.031, .031], () => {
      band(b, fir, 0, .216, .219, .072, 0, .003, 27);
      for (const d of sides) band(b, wool, d * .028, .219, .223, .007, 0, .003, 29);
      for (const d of sides) b.place([d * .204, -.114, .012], [0, -.5 * PI * d, 0], () => {
        const color = d < 0 ? berry : denim;
        b.bead(color, [0, 0, 0], [.081, .093, .048], 16);
        b.rim(wool, [0, 0, -.027], .062, .072, .006, 23);
        b.place([0, 0, -.051], [0, 0, .141], () => flake(b, pearl), [1.24, 1.24, 1.24]);
        b.stroke(gold, [[0, .076, -.006, .009], [0, .117, -.001, .009], [0, .141, .017, .008]], 6, 6);
      });
    });
  },
  glove(b, _f, a) {
    mitten(b, a.side);
  },
  cuff(b, a) {
    b.on(a.elbow, () => {
      const c = a.side < 0 ? berry : denim;
      band(b, c, -.182, .061, .062, .055, 0, .007, 17);
      for (const s of sides) band(b, pearl, -.181 + s * .014, .062, .063, .0062, 0, .007);
    });
  },
  build(b, f, item) {
    // The centre of the pose is the breath between the two mittens.
    const breath = f.extra(b, 'breath', item, [0, -.14, 0], () => {});
    for (let i = 0; i < 5; i++) f.extra(b, 'frost' + i, breath, [0, 0, 0], () => {
      b.light(.81, () => b.stroke(pearl, [[-.001, 0, .006, .0002], [.009, -.004, .004, .0013],
        [.007, -.017, .001, .0002]], 6, 4));
    });
  },
  animate(f, m) {
    const { item, breath } = f.extras;
    const t = m.time, warm = morning(t), meet = close(t), lift = m.lift;
    const puff = lift ** 6 * meet;
    m.emission = .027 + .219 * meet + .31 * warm;
    item.position.set(0, .201 + .338 * lift,
      -.234 - .051 * sin(PI * lift) + m.tuck - m.ride * (.091 - .057 * lift));
    item.rotation.set(1.614 + 1.074 * lift, .081 * m.turn * m.ride, .037 * sin(t * 1.731) * m.motion);
    breath.scale.setScalar(Math.max(.001, puff));
    breath.position.y = -.121 - .019 * puff;
    for (let i = 0; i < 5; i++) {
      const trail = f.extras['frost' + i], q = (t * .639 + i * .2) % 1;
      trail.position.set(.011 * cos(2.73 * i) + .016 * sin(PI * q), .051 - .063 * q, .031 + .113 * q);
      trail.scale.setScalar(Math.max(.001, sin(PI * q) * 1.44));
    }
  },
  hand(a, item, m) {
    const d = a.side, meet = close(m.time);
    const space = .122 - .0544 * meet;
    const depth = .072 + .006 * sin(m.time * 1.21) * (1 - meet) * m.motion;
    grasp(a, item, [space * d, depth, 0], [0, 0, 0], [0, 0, -d * (.11 + .186 * meet)], [.124 * d, -1, .063]);
  },
};
