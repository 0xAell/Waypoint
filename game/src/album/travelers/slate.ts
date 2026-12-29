import { smooth } from '../../core/math';
import { sides, tau, type Sculpt } from '../../passengers/sculpt';
import { band, glint } from '../../passengers/tailor';
import { depth, saucer } from './acting';
import { pleats, shawl, turnback } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const slate = '#315562', night = '#172d36', brass = '#c16a38', amber = '#ffbc6b', sun = '#ffc73d';
const snow = '#d0edf7', bloom = '#ff9b9f', moss = '#395138', pale = '#bbbd86', plum = '#652639';
const top = .0183, gnomon = .0197, track = .047;
const season = (t: number) => smooth(18.31, 27.11, t) + smooth(43.47, 51.61, t) +
  smooth(67.61, 86.13, t) + smooth(123.17, 138.93, t) + smooth(181.21, 198.71, t);

// A little year in coloured enamel. The flower, sun, leaf and flake all
// have six spokes but a different relief against the dark stone.
function rosette(b: Sculpt, j: number) {
  const dye = [snow, bloom, sun, brass][j];
  b.bead(night, [0, 0, 0], [.0189, .0031, .0189], 14);
  b.place([0, .0023, 0], [PI / 2, 0, 0], () =>
    b.rim(dye, [0, 0, 0], .0171, .0171, .0011, 19));
  for (let i = 0; i < 6; i++) b.place([0, .003, 0], [0, i * tau / 6, 0], () => {
    if (j === 0) {
      b.box(dye, [.007, 0, 0], [.014, .0019, .0017]);
      for (const d of sides) b.stroke(dye, [[.0051, 0, 0, .00077], [.011, 0, .0047 * d, .001]], 3, 4);
    } else if (j === 1) {
      b.bead(dye, [.0084, 0, 0], [.0067, .0023, .0039], 7);
    } else if (j === 2) {
      b.stroke(dye, [[.0071, 0, 0, .0016], [.0119, 0, 0, .00037]], 4, 5);
      b.bead(dye, [.0139, 0, 0], .0016, 6);
    } else {
      b.bead(i % 2 ? amber : dye, [.007, 0, .0007], [.0074, .0023, .0029], 6, .19);
      b.stroke(plum, [[0, .0021, 0, .00057], [.012, .0017, .0011, .00039]], 3, 4);
    }
  });
  b.bead(j === 0 ? snow : amber, [0, .0041, 0], j === 2 ? .0057 : .0027, 9);
}

function plate(b: Sculpt) {
  b.loft(slate, [[-.018, 0, 0], [-.018, .087, .087], [-.012, .093, .093], [.013, .093, .093],
    [.018, .089, .089], [.018, 0, 0]], 51);
  band(b, night, 0, .0931, .0931, .017, 0, 0, 51);
  for (const d of sides) band(b, brass, d * .011, .093, .093, .0031, 0, 0, 51);
  b.place([0, top, 0], [PI / 2, 0, 0], () => {
    for (const r of [.033, .051, .084]) b.rim(night, [0, 0, 0], r, r, .0011, 49);
  });
  for (let j = 0; j < 24; j++) b.place([0, top, 0], [0, j * tau / 24, 0], () => {
    b.box(brass, [.039, 0, 0], [j % 3 ? .0041 : .0081, .0017, .0016]);
    b.bead(amber, [.039, .0009, 0], j % 3 ? .00081 : .0014, 6);
    for (let k = 0; k < 3; k++) {
      const a = k * tau / 72;
      b.bead(glint, [.047 * cos(a), 0, .047 * sin(a)], k ? .00067 : .0011, 5);
    }
  });
  b.loft(brass, [[top, .0063, .0063], [.021, .0051, .0051], [.023, .0023, .0023],
    [top + gnomon, .0008, .0008]], 11);
  // A suspended lamp. Keep the supports near the far edge of the base
  // and the full sweep of the turning medallions clear of the uprights.
  for (const d of sides) b.stroke(brass, [[d * .068, .013, -.056, .0023],
    [d * .069, .057, -.057, .0017], [d * .061, .093, -.053, .0014],
    [d * .043, .106, -.039, .0014], [d * .033, .108, -.033, .0014]], 12, 6);
  b.place([0, .108, 0], [PI / 2, 0, 0], () => b.rim(brass, [0, 0, 0], track, track, .00117, 39));
}

export const dialKeeper: Part = {
  name: 'Ida Green',
  seed: 1493,
  lamp: amber,
  style: {
    scale: .96, head: [.76, .818, .763], breadth: .946, hunch: .081, seed: 9.513,
    skin: {
      base: '#ad6d4e', flush: '#ab5745', crease: '#60372c', lips: '#994541', hair: '#9d8d8a',
      iris: '#667141', jaw: .967, aperture: .391, slant: -.034, arch: -.147, mature: true,
      brow: .0097, nose: .033, noseTip: -.041, smile: .011, detail: true,
    },
    cut: 'wave', shine: '#ffedd6', glasses: true, outfit: 'quilt',
    wool: moss, trim: plum, cloth: pale, trousers: '#3f3845', leather: '#573432',
  },
  score: [
    [0, 'road'], [3.13, 'window', .19], [7.19, 'hands', .33], [10.37, 'screen', .27],
    [13.97, 'neighbor', .49], [16.37, 'road', .41], [18.31, 'hands', .59],
    [21.81, 'window', .71], [25.41, 'hands', .83], [28.41, 'neighbor', .79],
    [30.71, 'window', .63], [35.17, 'screen', .51], [39.67, 'rest', .21],
    [43.47, 'window', .47], [47.11, 'hands', .68], [50.91, 'screen', .81],
    [54.71, 'road', .61], [58.79, 'window', .57], [63.13, 'screen', .39],
    [67.61, 'hands', .57], [70.97, 'neighbor', .71], [73.37, 'road', .59],
    [77.11, 'window', .73], [81.71, 'screen', .79], [85.19, 'hands', .89],
    [88.19, 'window', .79], [92.37, 'rest', .37], [95.31, 'screen', .39],
    [99.31, 'hands', .57], [102.71, 'window', .73], [106.67, 'neighbor', .79],
    [109.19, 'hands', .63], [112.73, 'road', .43], [117.01, 'screen', .37],
    [121.31, 'window', .51], [124.79, 'hands', .61], [128.13, 'screen', .73],
    [132.19, 'window', .79], [136.13, 'hands', .91], [139.47, 'neighbor', .87],
    [141.67, 'window', .73], [145.97, 'screen', .69], [150.11, 'rest', .21],
    [153.31, 'road', .31], [157.67, 'hands', .51], [160.97, 'window', .59],
    [165.19, 'screen', .41], [169.51, 'neighbor', .61], [171.91, 'window', .51],
    [176.31, 'rest', .31], [179.61, 'road', .39], [181.21, 'hands', .59],
    [184.79, 'window', .69], [189.11, 'screen', .71], [193.37, 'hands', .79],
    [196.71, 'window', .83], [200.91, 'neighbor', .81], [203.19, 'hands', .61],
    [206.71, 'road', .31],
  ],
  expression(m, at) {
    const a = season(m.time) * PI / 2;
    return {
      pitch: at === 'hands' ? -.039 : 0, tilt: .051 * cos(a), lean: -.017 * m.lift,
      smile: .053 + .163 * sin(a), lids: .083 - .09 * sin(a), brow: .151 * cos(a),
    };
  },
  garment(b, m) {
    for (let i = 0; i < 7; i++) {
      const y = -.071 + .081 * i;
      for (const d of sides) {
        m.seam('#537042', [[.009 * d, y], [.071 * d, y + .043], [.127 * d, y]], .0061, .0061);
        m.seam(night, [[.009 * d, y + .081], [.071 * d, y + .043], [.127 * d, y + .081]], .0041, .0051);
      }
      m.stud(0, y, .0081, brass);
    }
    shawl(b, [plum, '#862f3d', pale], .193);
    b.place([-.104, .561, -.133], [-.79, .491, 0], () => rosette(b, 1));
  },
  drape(b, f) {
    pleats(b, f, [night, slate, moss, pale], .671);
  },
  crown(b) {
    for (const d of sides) {
      b.rim(brass, [d * .176, -.057, .013], .0091, .017, .003, 11);
      b.bead(amber, [d * .176, -.077, .013], [.0087, .0161, .0087], 9);
    }
    for (let i = 0; i < 3; i++) b.place([-.167 + i * .012, .095 + .029 * i, .104],
      [0, 0, 1.431], () => rosette(b, i + 1));
  },
  cuff(b, a) {
    turnback(b, a, plum, pale);
  },
  build(b, f, item) {
    plate(b);
    f.extra(b, 'pin', item, [0, top + gnomon, 0], () => b.bead(amber, [0, 0, 0], .0021, 8));
    f.extra(b, 'seasons', item, [0, .023, 0], () => {
      b.place([0, -.0021, 0], [PI / 2, 0, 0], () => b.rim(brass, [0, 0, 0], .066, .066, .0031, 53));
      for (let j = 0; j < 4; j++) {
        const a = j * PI / 2;
        b.place([.066 * sin(a), 0, -.066 * cos(a)], [0, -a, 0], () =>
          b.light(.41, () => rosette(b, j)));
      }
    });
    f.extra(b, 'thread', item, [0, .108, 0], () => b.box(brass, [0, -.5, 0], [.0013, 1, .0013]));
    f.extra(b, 'spark', item, [0, 0, 0], () => {
      b.light(1.91, () => b.bead(amber, [0, 0, 0], .0077, 11));
      b.place([0, 0, 0], [PI / 2, 0, 0], () => b.rim(sun, [0, 0, 0], .0091, .0091, .00087, 17));
    });
    f.extra(b, 'shadow', item, [0, top, 0], () => b.box('#0d1a23', [.5, 0, 0], [1, .00021, .0039]));
  },
  animate(f, m) {
    const { item, thread, spark, shadow, seasons } = f.extras;
    const a = PI * Math.min(1, m.time / 209.577);
    const light = .057 + .032 * sin(a), spin = a + .157 + .571 * sin(a);
    m.emission = .281 + .371 * sin(a);
    item.position.set(-.031 * m.turn * m.ride, .211 + .084 * m.lift, depth(m, .271, .304, .331));
    item.rotation.set(.139 + .037 * m.lift, .319 * m.turn * m.ride, .331 * m.turn * m.ride, 'YXZ');
    seasons.rotation.y = season(m.time) * PI / 2;
    thread.position.set(track * cos(spin), .108, -track * sin(spin));
    thread.scale.y = .108 - light;
    spark.position.set(thread.position.x, light, thread.position.z);
    // Intersect the ray from the lamp through the bronze tip with the
    // slate itself. The shadow is shortest at the middle of the record.
    shadow.rotation.y = spin + PI;
    shadow.scale.x = track * gnomon / (light - top - gnomon);
  },
  hand: saucer,
};
