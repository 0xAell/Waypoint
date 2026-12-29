import type { Bone } from 'three';
import { smooth } from '../../core/math';
import type { Figure } from '../../passengers/figure';
import { sides, tau, type Sculpt, type Side } from '../../passengers/sculpt';
import { band, glint, gold } from '../../passengers/tailor';
import { depth, spindle as gripSpindle } from './acting';
import { turnback } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const ink = '#1b2033', iron = '#424450', black = '#121521', bronze = '#a37443';
const pale = '#f3c17f', grey = '#747483', white = '#ffe3b7', rose = '#ce4a36', sea = '#316a79';
const plum = '#54273e', wool = '#887258';
const unit = .0067, spindle = 8.371 * unit, small = 1.319, full = 4.731, area = full ** 2 - small ** 2;
const length = 367.913, height = .073;
const open = (t: number) => smooth(47.11, 58.79, t) * (1 - smooth(93.11, 105.31, t)) + smooth(122.79, 128.71, t);

function reel(b: Sculpt) {
  b.metal(() => {
    for (const d of sides) {
      const z = .0081 * d;
      b.rim(iron, [0, 0, z], .0348, .0348, .00147, 37);
      b.rim(bronze, [0, 0, z], .0329, .0329, .00081, 37);
      for (let j = 0; j < 7; j++) b.place([0, 0, z], [0, 0, tau * j / 7], () => {
        b.box(grey, [.0201, 0, 0], [.0277, .0041, .0019]);
        b.bead(black, [.0249, 0, d * .00091], .00097, 6);
        b.bead(pale, [.0317, 0, d * .00097], .00079, 6);
      });
    }
    b.place([0, 0, 0], [PI / 2, 0, 0], () => {
      b.loft(iron, [[-.0107, 0, 0], [-.0107, .0089, .0089], [.0107, .0089, .0089], [.0107, 0, 0]], 17);
      b.loft(bronze, [[-.013, 0, 0], [-.013, .0039, .0039], [.013, .0039, .0039], [.013, 0, 0]], 13);
    });
  });
}

function coil(b: Sculpt) {
  b.place([0, 0, 0], [PI / 2, 0, 0], () => {
    b.loft(black, [[-.0063, 0, 0], [-.0063, 1, 1], [.0063, 1, 1], [.0063, 0, 0]], 41);
    for (let i = 1; i < 7; i++) band(b, i % 2 ? iron : bronze, .0063, .27 + .104 * i, .27 + .104 * i,
      .0007, 0, .019, 31);
  });
}

function lantern(b: Sculpt, f: Figure, item: Bone) {
  // The scene inside the gate is made of thin pieces of enamel.
  // The water moves beneath a separate beam on the lighthouse roof.
  b.light(.79, () => {
    b.grid(pale, 9, 7, (u, v) => [
      .124 * (u - .5), -.061 + .083 * v, .0191, .89 + .11 * sin(PI * u),
      v < .35 ? sea : v < .51 ? pale : v < .87 ? rose : '#73395d',
    ], false, true);
    b.bead(white, [-.029, -.001, .0197], [.0161, .0161, .00071], 13);
  });
  b.bead(iron, [.021, -.034, .02], [.031, .0093, .0023], 13);
  b.place([.019, -.029, .021], [0, 0, 0], () => {
    b.loft(white, [[0, .007, .002], [.031, .0041, .0017], [.034, .0041, .0017]], 11);
    for (let i = 0; i < 3; i++) b.box(rose, [0, .007 + .009 * i, .002], [.011 - .001 * i, .0037, .00071]);
    b.box(ink, [0, .034, 0], [.013, .0029, .0041]);
    b.box(ink, [0, .041, 0], [.0121, .0021, .0041]);
    b.light(1.37, () => b.bead(white, [0, .0377, 0], [.0037, .0037, .0031], 8));
  });
  f.extra(b, 'sweep', item, [.019, .009, .0241], () => b.light(.87, () => {
    for (const flip of [false, true]) b.grid(white, 1, 1, (u, v) =>
      [-.057 * u, (v - .5) * .0061 * u, 0, 1.1 - .41 * u], false, flip);
  }));
  f.extra(b, 'waterline', item, [0, -.039, .0239], () => {
    for (let j = 0; j < 8; j++) b.stroke(j % 2 ? sea : white, Array.from({length: 17}, (_, i) =>
      [(i - 8) * .0071, -.0029 * j + .0011 * cos(i * 1.73 + j), 0, j % 2 ? .0016 : .00071]), 22, 4);
  });
}

function rock(b: Sculpt, d: Side, broken: boolean) {
  const edge = (v: number) => .0029 * cos(v * 11.171) + .0017 * sin(v * 27.13) + .0013 * cos(v * 73.13);
  for (const flip of [false, true]) b.grid(d < 0 ? grey : iron, 3, 41, (u, v, i) =>
    [-d * .0321 * u + (broken ? edge(v) * u : 0), -.045 + .09 * v, -.0001 * i, .73 + .23 * v],
  false, flip);
  if (broken) {
    b.light(.91, () => b.stroke(white, Array.from({length: 41}, (_, i) =>
      [-d * .0319 + edge(i / 40), -.044 + .088 * i / 40, .00051, .0011]), 41, 5));
    for (let j = 0; j < 6; j++) {
      const v = .109 + .143 * j;
      b.stroke(ink, [[-d * .0319 + edge(v), -.044 + .088 * v, .00041, .0011],
        [-d * .026, -.041 + .088 * v, .00041, .00071], [-d * .021, -.043 + .088 * v, .00041, .00031]], 7, 4);
    }
  }
}

function cabinet(b: Sculpt) {
  b.box(ink, [0, -.019, 0], [.179, .117, .036], .0097);
  for (const d of sides) {
    b.box(black, [.077 * d, -.019, .021], [.026, .109, .017]);
    for (let j = 0; j < 4; j++) {
      const h = -.051 + j * .021;
      b.box(iron, [d * .077, h, .029], [.018, .014, .0027]);
      b.box(pale, [d * .077, h, .031], [.015, .0117, .0011]);
    }
    const y = d * .052 - .019;
    b.box(iron, [0, y, .019], [.133, .0137, .0241]);
    b.box(gold, [0, y, .031], [.127, .0011, .0013]);
    b.stroke(iron, [[d * .071, .031, -.011, .0049], [d * spindle, height, -.013, .0039]], 4, 7);
    b.bead(black, [d * spindle, height, -.0137], .0041, 7);
    b.box(bronze, [d * .091, -.029, 0], [.023, .021, .019]);
  }
  b.metal(() => {
    b.rim(bronze, [0, -.019, -.018], .039, .039, .0021, 23);
    b.bead(black, [0, -.019, -.019], [.033, .033, .0023], 17);
    for (let j = 0; j < 6; j++) b.place([0, -.019, -.021], [0, 0, tau * j / 6], () =>
      b.box(bronze, [.017, 0, 0], [.029, .0041, .0017]));
  });
}

function grip(b: Sculpt) {
  b.loft(black, [[-.061, .011, .011], [-.057, .017, .017], [.057, .017, .017], [.061, .011, .011]], 13);
  for (const d of sides) {
    band(b, bronze, .061 * d, .0191, .0191, .011);
    b.bead(gold, [0, .064 * d, 0], [.0131, .007, .0131], 7);
  }
}

export const projectionist: Part = {
  name: 'Rafe Holloway',
  seed: 1390,
  lamp: pale,
  style: {
    scale: 1.021, head: [.753, .831, .793], breadth: .937, hunch: .063, seed: 2.381,
    skin: {
      base: '#e2a67e', flush: '#c55741', crease: '#854331', lips: '#aa4c42', hair: '#472721',
      iris: '#577777', jaw: 1.037, aperture: .421, slant: -.011, arch: -.137,
      brow: .011, smile: .009, nose: .047, noseTip: -.043, detail: true, freckles: true,
    },
    cut: 'sweep', shine: '#995132', outfit: 'cardigan',
    wool, trim: plum, cloth: pale, trousers: '#392938', leather: '#4f2c2b',
  },
  score: [
    [0, 'road'], [4.71, 'screen', .11], [8.71, 'hands', .31], [12.19, 'window', .39],
    [16.93, 'neighbor', .51], [19.31, 'road', .39], [23.71, 'screen', .31],
    [28.13, 'hands', .41], [31.71, 'window', .49], [36.19, 'screen', .43],
    [40.71, 'rest', .19], [43.49, 'road', .31], [47.11, 'hands', .49],
    [50.41, 'screen', .57], [54.81, 'window', .71], [58.79, 'hands', .87],
    [61.67, 'neighbor', .91], [64.13, 'window', .81], [68.31, 'screen', .61],
    [72.67, 'road', .49], [76.91, 'hands', .67], [79.71, 'window', .71],
    [84.31, 'neighbor', .73], [86.77, 'screen', .59], [91.17, 'hands', .49],
    [94.71, 'window', .53], [99.31, 'road', .41], [102.41, 'hands', .37],
    [105.31, 'rest', .19], [108.39, 'window', .31], [112.79, 'screen', .37],
    [117.19, 'road', .41], [120.63, 'hands', .49], [122.79, 'window', .61],
    [125.19, 'screen', .71], [128.71, 'hands', .89], [131.41, 'neighbor', .93],
    [133.79, 'road', .69], [137.61, 'window', .71], [142.39, 'screen', .59],
    [146.81, 'hands', .67], [150.13, 'window', .71], [155.19, 'road', .57],
    [159.31, 'rest', .27], [162.19, 'screen', .41], [166.41, 'hands', .63],
    [169.41, 'neighbor', .69], [171.81, 'window', .73], [176.41, 'screen', .69],
    [180.61, 'road', .51], [184.91, 'hands', .57], [188.17, 'window', .51],
    [193.01, 'screen', .41], [197.37, 'rest', .21], [200.19, 'neighbor', .31],
    [202.71, 'hands', .39], [205.61, 'window', .33], [210.31, 'screen', .21],
    [213.71, 'road', .11],
  ],
  expression(m, at) {
    const opening = open(m.time);
    return {
      pitch: at === 'hands' ? .091 * m.lift : 0, tilt: -.079 * opening, lean: .013 * opening,
      smile: .171 * opening, lids: .071 * opening, brow: .19 * m.lift,
    };
  },
  garment(b, m) {
    m.panel(plum, [[-.091, -.113, .113], [0, -.129, .129], [.071, -.137, .137], [.151, -.139, .139],
      [.233, -.141, .141], [.336, -.143, .143], [.411, -.147, .147], [.491, -.131, .131], [.539, -.089, .089]], .011);
    m.panel(white, [[.271, 0, 0], [.336, -.029, .029], [.411, -.063, .063], [.491, -.096, .096],
      [.541, -.097, .097], [.571, -.079, .079]], .019);
    b.loft(white, [[.517, .133, .123], [.557, .139, .119], [.59, .101, .094], [.593, .071, .067]], 24);
    for (const d of sides) {
      m.seam(ink, [[d * .029, .281], [d * .109, .459], [d * .107, .523]], .017, .021);
      for (let j = 0; j < 7; j++) {
        const x = (.037 + .0113 * j) * d, y = .313 + .026 * j;
        m.seam(white, [[x - .0041, y], [x + .0041, y]], .0027, .039);
      }
      m.seam(bronze, [[d * .047, .063], [d * .131, .071]], .0067, .019);
    }
    for (let j = 0; j < 6; j++) m.stud(0, -.029 + .053 * j, .0091, bronze);
    b.place([0, .513, -.157], [-.23, 0, -.079], () => {
      for (const d of sides) b.bead(black, [d * .037, 0, 0], [.042, .033, .021], 13, d * .291);
      b.bead(ink, [0, 0, -.014], [.024, .023, .017], 11);
      b.bead(bronze, [0, 0, -.031], .0081, 7);
    });
  },
  crown(b) {
    b.place([-.197, .029, .034], [.351, .046, .049], () => {
      b.stroke(bronze, [[0, 0, -.094, .0041], [0, 0, -.073, .0091], [0, 0, .129, .0091]], 9, 6);
      b.bead(ink, [0, 0, -.093], .0043, 6);
      b.stroke(glint, [[0, 0, .111, .0093], [0, 0, .127, .0093]], 4, 6);
      b.bead(rose, [0, 0, .129], .0087, 8);
    });
    for (const d of sides) {
      b.rim(iron, [d * .073, .009, -.193], .061, .057, .0049, 21);
      b.stroke(bronze, [[d * .129, .019, -.191, .0041], [d * .166, .017, -.117, .0041],
        [d * .181, .017, .011, .0031]], 7, 6);
    }
    b.stroke(iron, [[-.017, .017, -.197, .0041], [0, .021, -.211, .0041], [.017, .017, -.197, .0041]], 6, 5);
  },
  cuff(b, a) {
    turnback(b, a, black, bronze);
    b.on(a.upper, () => {
      band(b, plum, -.153, .074, .077, .067, .007);
      for (const d of sides) band(b, glint, -.153 + d * .021, .076, .079, .0047, .007);
    });
  },
  build(b, f, item) {
    cabinet(b);
    lantern(b, f, item);
    for (const d of sides) {
      f.extra(b, d < 0 ? 'reelL' : 'reelR', item, [d * spindle, height, 0], () => reel(b));
      f.extra(b, d < 0 ? 'supply' : 'takeup', item, [d * spindle, height, 0], () => coil(b));
      const leaf = f.extra(b, d < 0 ? 'shutterL' : 'shutterR', item, [d * .064, -.019, .0269], () => rock(b, d, false));
      f.extra(b, d < 0 ? 'crackL' : 'crackR', leaf, [-d * .0316, 0, .00013], () => rock(b, d, true));
      f.extra(b, d < 0 ? 'turning' : 'fixed', f.torso, [0, 0, 0], () => grip(b));
    }
    f.extra(b, 'leader', item, [0, 0, 0], () => {
      b.box(black, [0, 0, 0], [1, .0013, .011], .00013);
      b.box(pale, [0, 0, .0053], [1, .00073, .0013], .00013);
    });
    f.extra(b, 'crank', item, [-.111, -.027, 0], () => {
      b.stroke(bronze, [[.023, 0, 0, .0053], [0, 0, 0, .0049]], 3, 6);
      b.stroke(gold, [[0, 0, 0, .0049], [0, .019, 0, .0049]], 3, 6);
      b.stroke(bronze, [[0, .019, 0, .0041], [-.027, .019, 0, .0041]], 3, 6);
    });
  },
  animate(f, m) {
    const { item, supply, takeup, leader, reelL, reelR, crank, turning, fixed, shutterL, shutterR,
      crackL, crackR, sweep, waterline } = f.extras;
    const t = m.time, p = Math.max(0, Math.min(1, t / 215.874)), gate = open(t);
    m.emission = .191 + .31 * gate;
    item.position.set(.003 * m.turn * m.ride, .293 + .117 * m.lift, depth(m, .283, .316, .321));
    item.rotation.set(-.491, -.519 * m.turn * m.ride, .031 * sin(.71 * t) * m.motion, 'YXZ');
    // The film area is proportional to the square of the radius.
    // Integrating its speed gives the rotation on each shaft. Fit the
    // taut leader to the common external tangent as the radii change.
    const a = Math.sqrt(small ** 2 + area * (1 - p)), b = Math.sqrt(small ** 2 + area * p);
    supply.scale.set(a * unit, a * unit, 1);
    takeup.scale.set(b * unit, b * unit, 1);
    reelL.rotation.z = supply.rotation.z = 2 * length * (a - full) / area;
    reelR.rotation.z = takeup.rotation.z = -2 * length * (b - small) / area;
    const dx = (a - b) * unit / (2 * spindle), dy = Math.sqrt(1 - dx * dx);
    leader.position.set(unit * dx * (a + b) * .5, height + unit * dy * (a + b) * .5, 0);
    leader.rotation.z = -Math.asin(dx);
    leader.scale.x = 2 * spindle * dy;
    shutterL.rotation.y = -1.481 * gate;
    shutterR.rotation.y = -shutterL.rotation.y;
    crackL.rotation.y = -2 * shutterL.rotation.y;
    crackR.rotation.y = -crackL.rotation.y;
    sweep.rotation.z = .079 + .119 * sin(t * .831) * m.motion;
    waterline.position.x = .0031 * sin(1.31 * t) * m.motion;
    crank.rotation.x = -.917 * reelL.rotation.z;
    turning.position.set(-.027, .019, 0).applyQuaternion(crank.quaternion).add(crank.position)
      .applyQuaternion(item.quaternion).add(item.position);
    fixed.position.set(.103, -.023, 0).applyQuaternion(item.quaternion).add(item.position);
  },
  hand(a, _item, m, { turning, fixed }) {
    gripSpindle(a, a.side < 0 ? turning : fixed, m);
  },
};
