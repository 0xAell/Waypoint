import type { Bone } from 'three';
import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import type { Figure } from '../../passengers/figure';
import { sides, tau, type Sculpt } from '../../passengers/sculpt';
import { band, glint, gold } from '../../passengers/tailor';
import { curl, depth } from './acting';
import { shawl, turnback } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const pine = '#142e2f', bark = '#69402a', rust = '#a45331', slate = '#455365', amber = '#ff973d';
const silver = '#9bb4bf', winter = '#e8f4ef', night = '#1c2536', dark = '#2d384b', ice = '#b7dcff';
const runs = [[48.31, 68.41], [115.61, 135.39], [173.17, 193.13], [202.31, 220.81], [231.79, 254.71]];
const call = (t: number) => smooth(36.61, 43.17, t) * (1 - smooth(46.93, 49.13, t)) +
  smooth(150.61, 155.83, t) * (1 - smooth(161.47, 166.71, t));
const straight = .158, radius = .008, track = 2 * straight + tau * radius, stride = 3 * track / 16;

function cog(b: Sculpt) {
  b.rim(gold, [0, 0, 0], .038, .038, .004, 24);
  b.rim(rust, [0, 0, -.001], .033, .033, .0021, 24);
  for (let i = 0; i < 18; i++) {
    b.place([0, 0, 0], [0, 0, tau * i / 18], () => {
      b.box(gold, [0, .043, 0], [.006, .007, .006], .001);
      if (!(i % 3)) b.box(rust, [0, .017, 0], [.0041, .034, .003], .0008);
    });
  }
  b.bead(gold, [0, 0, 0], [.007, .007, .005], 8);
}

function casework(b: Sculpt) {
  b.box(pine, [0, 0, 0], [.146, .042, .192], .004);
  b.box(bark, [0, .018, 0], [.14, .006, .188], .003);
  b.box(rust, [0, -.017, 0], [.147, .004, .193], .002);
  b.box(night, [0, .021, 0], [.074, .002, .183], .001);
  for (const d of sides) {
    for (const s of sides) {
      b.box(gold, [d * .064, 0, s * .095], [.009, .038, .004]);
      b.bead(silver, [d * .065, .021, s * .086], [.005, .003, .005], 7);
    }
    for (let j = 0; j < 6; j++) {
      const x = (j - 2.5) * .013;
      b.box(rust, [x, .001, d * .096], [.008, .009, .002]);
      b.light(1.31, () => b.box(j % 3 ? amber : ice, [x, .002, d * .097], [.004, .006, .002]));
    }
    b.box(slate, [d * .046, .022, 0], [.009, .005, .163], .0006);
    b.box(silver, [d * .018, .026, 0], [.014, .004, .164], .001);
    for (let j = 0; j < 12; j++) b.box(d > 0 ? winter : amber,
      [d * .049, .024, (j - 5.5) * .013], [.007, .002, .002]);
  }
  b.loft(rust, [[.021, .012, .013], [.029, .006, .006], [.065, .006, .006]], 12);
  b.loft(gold, [[.06, .007, .007], [.071, .007, .007], [.073, .004, .004], [.09, .004, .004]], 10);
}

function muzzle(b: Sculpt) {
  b.bead(slate, [0, .005, .003], [.021, .023, .022], 14);
  b.bead(silver, [0, .006, -.012], [.014, .013, .028], 13);
  b.bead(winter, [0, -.0011, -.029], [.012, .007, .017], 11);
  b.bead(night, [0, .002, -.044], [.008, .006, .006], 9);
  for (const d of sides) {
    b.stroke(winter, [[d * .009, .009, -.007, .007], [d * .017, -.003, -.001, .009],
      [d * .022, -.011, .011, .001]], 7, 5, .36);
    b.stroke(silver, [[d * .009, .011, .004, .01], [d * .017, .03, .009, .007],
      [d * .024, .042, .013, .0002]], 6, 5, .49);
    b.stroke(bark, [[d * .014, .024, .002, .0034], [d * .022, .038, .009, .0003]], 4, 4);
    b.bead(night, [d * .0144, .009, -.0131], [.008, .005, .007], 8, -.29 * d);
    b.light(1.71, () => b.bead(amber, [d * .019, .009, -.016], .0034, 7));
    b.bead(night, [d * .021, .009, -.0182], [.0011, .0028, .001], 6);
  }
}

function leg(b: Sculpt, f: Figure, item: Bone, i: number) {
  const d = i % 2 ? 1 : -1;
  const link = (length: number, upper: boolean) => {
    b.loft(upper ? slate : silver, [[-length, .0051, .0054], [-length * .76, .0057, .0063],
      [-length * .24, .0073, upper ? .013 : .007], [0, .0076, upper ? .012 : .0073]], 9);
    b.bead(rust, [0, 0, 0], [.0091, .0087, .0087], 8);
    b.bead(gold, [d * .008, 0, 0], [.003, .004, .004], 7);
  };
  const hip = f.extra(b, 'hip' + i, item, [0, 0, 0], () => link(.033, true));
  f.extra(b, 'shin' + i, hip, [0, -.033, 0], () => link(.036, false));
  f.extra(b, 'paw' + i, item, [0, 0, 0], () => {
    b.bead(dark, [0, 0, 0], [.0061, .006, .006], 8);
    b.bead(winter, [0, -.005, -.004], [.0076, .004, .011], 9);
    for (let j = -1; j <= 1; j++) b.bead(night, [j * .0039, -.006, -.014], .0017, 5);
  });
}

function tread(tile: Bone, distance: number) {
  const at = distance % track;
  let x, y, z;
  if (at < straight) {
    x = 0; y = radius; z = at - straight / 2;
  } else if (at < straight + radius * PI) {
    x = (at - straight) / radius; y = radius * cos(x); z = straight / 2 + radius * sin(x);
  } else if (at < track - radius * PI) {
    x = PI; y = -radius; z = straight * 1.5 - at + radius * PI;
  } else {
    x = (at - track) / radius; y = radius * cos(x); z = -straight / 2 + radius * sin(x);
  }
  tile.rotation.x = x;
  tile.position.set(0, .015 + y, z);
}

function step(f: Figure, i: number, phase: number, moving: number, height: number) {
  const { extras } = f;
  const hip = extras['hip' + i], shin = extras['shin' + i], paw = extras['paw' + i];
  const d = i % 2 ? 1 : -1, front = i < 2 ? 1 : -1;
  const beat = (phase + (d * front > 0 ? .5 : 0)) % 1;
  const swing = smooth(.5, 1, beat);
  hip.position.set(d * .018, height, -front * .032);
  paw.position.set(d * .018, .037 + .014 * moving * sin(PI * swing),
    -front * .033 + stride * (beat - .25 - swing));
  // A brass knee opens backwards at the shoulder and forwards at the hip.
  const drop = height - paw.position.y;
  const reach = hip.position.z - paw.position.z;
  const length = Math.hypot(drop, reach);
  const bend = front * Math.acos((length ** 2 - .033 ** 2 - .036 ** 2) / (2 * .033 * .036));
  hip.rotation.x = Math.atan2(reach, drop) - Math.atan2(.036 * sin(bend), .033 + .036 * cos(bend));
  shin.rotation.x = bend;
}

export const porter: Part = {
  name: 'Orin Flint',
  seed: 3291,
  lamp: ice,
  style: {
    scale: 1.024, head: [.777, .82, .81], breadth: .99, hunch: .087, seed: 3.91,
    skin: {
      base: '#b07251', flush: '#b15b44', crease: '#6b3b2c', lips: '#874235', hair: '#453538',
      iris: '#609098', jaw: 1.073, aperture: .391, slant: -.048, arch: -.17, beard: .93,
      nose: .041, noseTip: -.043, brow: .016, detail: true, mature: true,
    },
    cut: 'workcap', shine: '#c4b8a0', outfit: 'pea',
    wool: '#775039', trim: '#365761', cloth: amber, trousers: dark, leather: '#3e302c',
  },
  score: [
    [0, 'road'], [4.47, 'window', .17], [8.77, 'hands', .33], [11.17, 'screen', .19],
    [14.61, 'neighbor', .49], [16.79, 'road', .23], [19.91, 'window', .31],
    [24.63, 'hands', .54], [27.78, 'screen', .41], [32.17, 'window', .39],
    [36.61, 'hands', .58], [39.31, 'screen', .71], [42.28, 'window', .94],
    [45.17, 'neighbor', .97], [47.24, 'hands', .83], [50.41, 'window', .56],
    [54.81, 'screen', .38], [58.64, 'hands', .67], [61.77, 'road', .21],
    [65.49, 'window', .32], [69.77, 'screen', .11], [74.61, 'rest'], [77.41, 'road', .14],
    [81.11, 'window', .39], [86.21, 'hands', .61], [89.34, 'neighbor', .67],
    [91.51, 'screen', .33], [96.43, 'window', .25], [101.33, 'hands', .44],
    [104.72, 'road', .23], [108.63, 'screen', .21], [112.84, 'window', .49],
    [115.61, 'hands', .68], [118.73, 'screen', .59], [122.21, 'window', .53],
    [126.44, 'neighbor', .61], [128.11, 'hands', .55], [131.77, 'road', .21],
    [135.39, 'window', .19], [139.52, 'rest', .11], [142.79, 'screen', .18],
    [146.71, 'window', .47], [150.61, 'hands', .71], [153.72, 'window', .9],
    [157.19, 'neighbor', .97], [159.47, 'hands', 1], [162.93, 'screen', .71],
    [166.71, 'road', .39], [169.87, 'window', .34], [173.17, 'hands', .58],
    [176.13, 'screen', .49], [180.64, 'window', .64], [184.97, 'hands', .61],
    [188.27, 'screen', .31], [192.74, 'rest', .16], [195.17, 'road', .18],
    [198.61, 'window', .38], [202.31, 'hands', .71], [205.97, 'neighbor', .78],
    [208.21, 'screen', .51], [212.34, 'window', .67], [217.31, 'hands', .51],
    [220.81, 'road', .21], [223.91, 'window', .36], [228.17, 'screen', .32],
    [231.79, 'hands', .69], [235.91, 'window', .85], [240.17, 'neighbor', .89],
    [242.37, 'road', .47], [246.44, 'screen', .39], [250.31, 'hands', .61],
    [254.71, 'window', .23], [258.17, 'rest'],
  ],
  expression(m, at) {
    const howl = call(m.time), night = smooth(221.67, 235.91, m.time);
    return {
      brow: -.079 + .42 * howl, tilt: -.111 * m.turn * howl, lean: -.036 * night,
      smile: -.12 + .14 * howl + .21 * night, lids: .075 + .081 * howl,
      pitch: at === 'window' ? .244 * howl : at === 'hands' ? .149 * m.lift : 0,
    };
  },
  garment(b, m) {
    m.panel(pine, [[-.071, -.127, .127], [.206, -.151, .151], [.461, -.154, .154], [.554, -.117, .117]]);
    for (const d of sides) {
      const [l, r] = d < 0 ? [-.152, -.026] : [.026, .152];
      m.panel(slate, [[-.061, l, r], [.266, l, r], [.418, l * .86, r * .86]], .011);
      m.seam(rust, [[d * .021, -.051], [d * .021, .318], [d * .118, .483]], .0081, .021);
      m.seam(winter, [[d * .03, .19], [d * .081, .197], [d * .154, .191]], .015, .021);
      m.seam(amber, [[d * .03, .218], [d * .081, .225], [d * .154, .219]], .011, .021);
      for (let k = 0; k < 5; k++) m.stud(d * .038, .043 + k * .059, .0077, gold);
      const x = .094 * d;
      b.place([x, .327, m.front(x, .327, .023)], [.054, -.43 * d, -.037], () => {
        if (d > 0) {
          b.box(rust, [0, 0, 0], [.067, .061, .009]);
          b.box(bark, [0, .026, -.004], [.069, .021, .011]);
          b.bead(gold, [0, .026, -.011], .006, 7);
        } else {
          cog(b);
          b.place([0, 0, -.003], [0, 0, -.19], () => {
            b.bead(night, [0, 0, 0], [.021, .021, .006], 9);
            for (const s of sides) b.box(glint, [s * .009, 0, -.007], [.002, .024, .002]);
            for (let i = -1; i <= 1; i++) b.box(glint, [0, .008 * i, -.0066], [.024, .0021, .002]);
          });
        }
      });
    }
    shawl(b, [rust, '#772f27', amber], .186);
  },
  crown(b) {
    // Two silver temples distinguish the old porter beneath his peak.
    for (const d of sides) {
      for (let j = 0; j < 4; j++) {
        const x = d * (.169 + .004 * j);
        b.stroke(j % 2 ? silver : slate, [[x, .104, -.042, .006],
          [x + d * .014, .042, -.053 + .009 * j, .008], [x, -.021, -.069 + .007 * j, .001]], 6, 5);
      }
    }
  },
  cuff(b, a) {
    turnback(b, a, pine, gold);
    b.on(a.upper, () => {
      band(b, bark, -.142, .081, .085, .066, 0, .005, 19);
      for (const d of sides) band(b, amber, -.142 + d * .017, .082, .086, .0087, 0, .005, 19);
    });
  },
  build(b, f, item) {
    casework(b);
    for (let i = 0; i < 16; i++) f.extra(b, 'tile' + i, item, [0, .027, 0], () => {
      b.box(bark, [0, 0, 0], [.069, .002, .015], .0003);
      for (const d of sides) {
        b.bead(gold, [d * .03, .002, 0], .0016, 5);
      }
    });
    for (let i = 0; i < 4; i++) leg(b, f, item, i);
    const body = f.extra(b, 'mechanism', item, [0, .091, 0], () => {
      b.bead(slate, [0, .003, 0], [.019, .023, .054], 14);
      b.bead(silver, [0, -.003, -.021], [.021, .021, .031], 13);
      b.bead(winter, [0, -.013, -.034], [.019, .016, .02], 11);
      b.stroke(dark, [[0, .013, .035, .012], [0, .021, 0, .009],
        [0, .024, -.032, .011]], 8, 6);
    });
    const throat = f.extra(b, 'throat', body, [0, .003, -.034], () => {
      b.stroke(slate, [[0, 0, 0, .023], [0, .021, -.018, .024], [0, .029, -.034, .019]], 9, 11);
      for (const d of sides) {
        b.stroke(silver, [[d * .012, .031, -.017, .011], [d * .019, .017, -.008, .011],
          [d * .022, .006, .011, .0001]], 7, 5);
      }
      b.stroke(winter, [[0, .018, -.044, .011], [0, .007, -.029, .014], [0, -.016, -.017, .002]], 7, 7);
    });
    const skull = f.extra(b, 'skull', throat, [0, .029, -.034], () => muzzle(b));
    f.extra(b, 'mandible', skull, [0, -.007, -.007], () => {
      b.bead(silver, [0, -.003, -.014], [.011, .0044, .018], 10);
      b.bead(rust, [0, 0, -.014], [.008, .002, .016], 9);
    });
    f.extra(b, 'brush', body, [0, .007, .039], () => {
      b.stroke(slate, [[0, 0, 0, .008], [0, -.003, .014, .012], [0, -.017, .029, .015],
        [0, -.021, .046, .012], [0, -.018, .061, .001]], 10, 9);
      b.stroke(winter, [[0, -.019, .047, .011], [0, -.017, .058, .007],
        [0, -.011, .069, .0001]], 6, 7);
    });
    const mist = f.extra(b, 'mist', skull, [0, -.006, -.043], () => {});
    for (let i = 0; i < 3; i++) f.extra(b, 'breath' + i, mist, [0, 0, 0], () => {
      b.light(1.23, () => b.stroke(ice, [[-.007, 0, 0, .0003], [0, .002, -.009, .0014],
        [.006, .006, -.018, .0002]], 8, 5));
    });
    f.extra(b, 'gear', item, [0, .085, .029], () => cog(b));
  },
  animate(f, m) {
    const { item, throat, mechanism, mandible, skull, brush, gear, mist } = f.extras;
    const t = m.time, howl = call(t), lift = m.lift;
    let laps = 0, moving = 0;
    for (const [start, end] of runs) {
      laps += smooth(start, end, t);
      const q = (t - start) / (end - start);
      moving += Math.max(0, Math.min(1, 27 * q * (1 - q)));
    }
    const phase = laps * (m.motion < .51 ? 7 : 14);
    const foot = phase * tau, trot = moving * m.motion;
    const wheel = smooth(148.83, 161.11, t) * (1 - smooth(170.147, 184.11, t));
    const breath = m.motion * sin(1.41 * t);
    m.emission = .063 + .26 * howl + .198 * wheel;
    item.position.set(-.003 * m.turn * m.ride, .216 + .123 * lift,
      depth(m, .277, .321, .291) - .019 * smooth(.851, .971, lift));
    item.rotation.set(-.066 - .043 * lift, .043 * m.turn * m.ride, .021 * breath);
    for (let i = 0; i < 16; i++) tread(f.extras['tile' + i], track * i / 16 + stride * phase);
    const height = mechanism.position.y = .091 + .0027 * trot * cos(2 * foot) + .0008 * breath;
    for (let i = 0; i < 4; i++) step(f, i, phase, moving, height);
    throat.rotation.x = .777 * howl + .061 * trot * sin(foot) + .017 * breath;
    skull.rotation.set(-.08 + .291 * howl, m.turn * (.113 + .13 * sin(.49 * t) * m.motion), .036 * breath);
    mandible.rotation.x = -.391 * howl - .043 * moving;
    brush.rotation.set(-.071 - .263 * howl + .124 * trot * cos(foot), .194 * breath, .011);
    mist.scale.setScalar(Math.max(.001, howl));
    for (let i = 0; i < 3; i++) {
      const wisp = f.extras['breath' + i], q = (t * .371 + i / 3) % 1;
      wisp.position.set(.009 * sin(4 * q), .018 * q, -.048 * q);
      wisp.scale.setScalar(Math.max(.001, sin(PI * q)));
    }
    gear.position.set(.033 * m.turn, .061 + .081 * wheel, .029);
    gear.rotation.set(.017, m.turn * 1.438, -.479 * t);
    gear.scale.setScalar(Math.max(.001, wheel));
  },
  hand(a, item, m) {
    const d = a.side, size = a.palmScale ?? 1;
    reach(a, item, [d * .094, -.013, .009], [-.031 * d * size, -.054 * size, 0],
      [1.73 + .174 * m.lift, d * .216, d * .137], .083);
    curl(a, .381, .424, .151);
  },
};
