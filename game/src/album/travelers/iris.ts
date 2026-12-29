import { Vector3 } from 'three';
import { smooth } from '../../core/math';
import { sides, tau, type Sculpt } from '../../passengers/sculpt';
import { band, gold, glint } from '../../passengers/tailor';
import { curl, grasp } from './acting';
import { turnback } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const navy = '#222842', shadow = '#181b2b', marine = '#204657', deep = '#1a3543';
const mist = '#b1ddd5', lake = '#46b8d0', pearl = '#ffedce', amber = '#ffb546', brass = '#af7241';
const look = (t: number) => smooth(2.63, 7.57, t) * (1 - .87 * smooth(30.31, 35.11, t)) +
  .81 * smooth(49.11, 57.91, t) * (1 - smooth(62.36, 72.17, t)) + .87 * smooth(117.7, 126.34, t);
const dawn = (t: number) => smooth(150.79, 163.91, t);
const blades = 10;
const toward = new Vector3();

function star(b: Sculpt, size: number, color: string) {
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4;
    const l = i % 2 === 0 ? size : .55 * size;
    b.stroke(color, [[0, 0, 0, .14 * l], [.32 * l * sin(a), .32 * l * cos(a), 0, .096 * l],
      [l * sin(a), l * cos(a), 0, .018 * l]], 5, 4);
  }
}

function barrel(b: Sculpt, d: number) {
  b.place([d * .054, 0, 0], [PI * .5, 0, 0], () => {
    b.loft(marine, [[-.043, .044, .044], [-.029, .043, .043], [.021, .044, .044],
      [.03, .043, .043], [.033, .034, .034], [.061, .032, .032], [.061, .027, .027], [.042, .027, .027]], 24);
    for (const [j, color] of [brass, gold, brass, glint].entries()) band(b, color, -.027 + .014 * j, .045, .045, .003);
    band(b, brass, .033, .042, .042, .008);
    band(b, shadow, .057, .034, .034, .008);
    b.bead(navy, [0, .049, 0], [.028, .008, .028], 17);
    b.light(.71, () => b.bead(lake, [0, .052, 0], [.019, .006, .019], 13));
    b.bead(pearl, [-.008, .059, .009], [.0038, .0016, .0038], 7);
  });
}

function lens(b: Sculpt) {
  b.place([0, 0, 0], [PI * .5, 0, 0], () => {
    b.loft(brass, [[-.031, .039, .039], [-.032, .05, .05], [-.019, .05, .05],
      [-.011, .041, .041], [.013, .04, .04], [.027, .04, .04]], 29);
    band(b, gold, -.028, .051, .051, .006);
    band(b, deep, -.017, .05, .05, .006);
    band(b, glint, -.012, .046, .046, .003);
  });
  b.light(1.49, () => {
    b.bead(amber, [0, 0, -.017], [.041, .041, .005], 22);
    b.place([0, 0, -.0224], [0, 0, .32], () => star(b, .022, pearl));
  });
  b.metal(() => b.rim(glint, [0, 0, -.032], .039, .039, .0021, 24));
  for (let i = 0; i < 10; i++) {
    const a = tau * i / 10;
    b.bead(i % 2 ? pearl : lake, [.046 * sin(a), .046 * cos(a), -.032], .0024, 7);
  }
}

// The ten leaves overlap in depth just enough to hide the next pin.
// Each pivots separately at the brass outer rim as the barrel extends.
function leaf(b: Sculpt, i: number) {
  b.grid(marine, 5, 6, (u, v, col) => {
    const x = (u - .57) * (.029 - .024 * v) - .002 * sin(v * PI);
    return [x, -.037 * v, -.0009 * u, .88 + .29 * v, col === 0 ? lake : i % 2 ? navy : marine];
  }, false, true);
}

export const observer: Part = {
  name: 'Keir Sol',
  reachRate: 2.57,
  seed: 2754,
  lamp: '#ffc875',
  style: {
    scale: 1.021, head: [.76, .814, .804], breadth: .908, hunch: .046, seed: 8.717,
    skin: {
      base: '#9e573b', flush: '#bd6237', crease: '#602c26', lips: '#944537', hair: '#161d2b',
      iris: '#cf8e3a', jaw: 1.036, aperture: .483, slant: -.032, arch: -.033, smile: .008,
      nose: .042, noseTip: -.039, brow: .011, detail: true,
    },
    cut: 'sweep', shine: '#4f5d71', outfit: 'blazer',
    wool: '#234a5b', trim: navy, cloth: '#46b8d0', trousers: '#27304a', leather: '#392931',
  },
  score: [
    [0, 'window'], [3.97, 'road'], [6.61, 'screen', .19], [9.42, 'hands', .71, .15],
    [12.19, 'window', .59], [15.47, 'road', .89, .36], [16.71, 'road', 1, 1],
    [20.68, 'hands', .81, .24], [23.51, 'neighbor', .65], [25.64, 'screen', .27],
    [29.27, 'window', .56], [32.74, 'hands', .72, .24], [35.21, 'screen', .28],
    [39.14, 'road', .16], [41.41, 'window', .23], [45.18, 'screen', .37],
    [49.13, 'hands', .73, .23], [52.69, 'road', .94, .47], [55.37, 'road', 1, 1],
    [60.61, 'road', .92, .23], [62.48, 'neighbor', .77], [64.47, 'window', .57],
    [68.61, 'screen', .41], [72.17, 'rest', .14], [74.29, 'window', .22],
    [77.37, 'hands', .51, .12], [80.31, 'screen', .13], [84.91, 'road', .31],
    [87.23, 'window', .62], [91.46, 'screen', .17], [95.32, 'hands', .67, .27],
    [98.27, 'neighbor', .73], [99.91, 'road', .41], [102.46, 'window', .31],
    [106.71, 'screen', .16], [110.66, 'rest'], [112.18, 'window', .23], [115.51, 'hands', .66, .24],
    [117.67, 'road', .84, .37], [119.41, 'road', 1, 1], [124.97, 'hands', .73, .26],
    [126.79, 'window', .58], [130.74, 'screen', .31], [134.41, 'hands', .78, .12],
    [137.43, 'neighbor', .84], [139.47, 'window', .66], [142.85, 'screen', .21],
    [146.84, 'road', .44], [150.73, 'window', .67], [154.91, 'hands', .71, .17],
    [156.71, 'road', .94, .47], [158.21, 'road', 1, 1], [163.97, 'window', .84, .28],
    [166.34, 'rest', .57],
  ],
  expression(m, at) {
    const up = dawn(m.time), study = m.touch;
    return { throughLens: smooth(.37, .694, study),
      yaw: study * (.223 + .081 * sin(m.time * .87)), pitch: at === 'road' ? .096 + .134 * study : .033 * up,
      tilt: -.063 * up, lids: .13 * up, smile: .21 * up - .157 * study, brow: .37 * study, lean: .057 * study };
  },
  garment(b, m) {
    m.panel(deep, [[-.074, -.083, .083], [.181, -.092, .092], [.46, -.149, .149], [.53, -.132, .132]]);
    m.panel(navy, [[.116, -.016, .016], [.316, -.052, .052], [.476, -.119, .119], [.545, -.104, .104]], .013);
    for (const d of sides) {
      m.seam(mist, [[d * .069, -.067], [d * .096, .259], [d * .12, .467], [d * .139, .517]], .0026, .017);
      m.seam(gold, [[d * .014, .125], [d * .056, .32], [d * .115, .465]], .0044, .021);
      for (let j = 0; j < 3; j++) m.stud(d * .04, .023 + .058 * j, .007, glint);
      for (let i = 0; i < 4; i++) {
        const x = d * (.083 + .027 * sin(i * 2.91)), y = .199 + .046 * i;
        b.place([x, y, m.front(x, y, .022)], [.06, -.46 * d, 0], () => star(b, .011 + .006 * (i % 2), i % 2 ? lake : pearl));
      }
    }
    // A brass armillary pin, a milky moon visible inside the two rings.
    b.place([0, .442, m.front(0, .442, .03)], [-.144, 0, -.44], () => {
      b.rim(gold, [0, 0, 0], .045, .045, .0033, 26);
      b.rim(brass, [0, 0, -.004], .027, .044, .0027, 19);
      b.bead(lake, [0, 0, -.009], .022, 14);
      b.bead(pearl, [-.007, .007, -.025], .0057, 8);
      b.stroke(glint, [[-.037, 0, -.012, .0027], [0, 0, -.034, .0032], [.037, 0, -.012, .0027]], 8, 5);
    });
    b.loft(navy, [[.489, .121, .107], [.514, .153, .148], [.557, .156, .136], [.597, .118, .113],
      [.59, .081, .079]], 26);
    for (const j of [0, 1]) band(b, j ? mist : gold, .579 + .013 * j, .137 - .007 * j, .129 - .009 * j, .006);
  },
  cuff(b, a) {
    turnback(b, a, navy, gold);
    b.on(a.elbow, () => {
      for (const j of [0, 1]) band(b, j ? lake : glint, -.136 + .012 * j, .062, .065, .007, 0, .003, 18);
    });
    b.on(a.upper, () => b.place([a.side * .069, -.128, 0], [0, -.5 * PI * a.side, -.14 * a.side], () => {
      b.rim(brass, [0, 0, 0], .043, .043, .0036, 16);
      b.bead(deep, [0, 0, .008], [.042, .042, .012], 11);
      b.place([0, 0, -.005], [0, 0, 0], () => star(b, .036, mist));
    }));
  },
  crown(b, f) {
    // Two clips mark an arc through a silver streak at the temple.
    for (const d of sides) {
      for (let j = 0; j < 4; j++) {
        const y = .062 + .013 * j;
        b.stroke(j ? '#858d98' : mist, [[d * .158, y - .029, -.085, .0014],
          [d * .183, y, -.056, .004], [d * .19, y + .024, -.012, .007],
          [d * .165, y + .042, .085, .002]], 12, 5);
      }
      for (let i = 0; i < 2; i++) b.stroke(i ? glint : brass, [[d * .179, .043, -.064 + .018 * i, .0023],
        [d * .191, .079, -.036 + .018 * i, .0041], [d * .189, .123, -.018 + .018 * i, .0026]], 7, 5);
    }
    b.bead(gold, [.189, -.052, -.005], [.011, .011, .011], 9);
    f.extra(b, 'pendant', f.head, [-.188, -.053, -.009], () => {
      b.rim(gold, [0, -.012, 0], .012, .016, .0021, 11);
      b.stroke(brass, [[0, -.023, 0, .0014], [0, -.062, 0, .0017]], 4, 4);
      b.place([0, -.066, 0], [0, .36 * PI, 0], () => star(b, .028, glint));
      b.bead(lake, [0, -.066, 0], .009, 8);
    });
  },
  build(b, f, item) {
    b.box(brass, [0, 0, 0], [.068, .037, .038]);
    b.bead(shadow, [0, .019, 0], [.014, .019, .034], 13);
    for (const d of sides) {
      barrel(b, d);
      const glass = f.extra(b, d < 0 ? 'leftLens' : 'rightLens', item, [d * .054, 0, -.027], () => lens(b));
      for (let i = 0; i < blades; i++) {
        const a = i * tau / blades;
        const id = i + (d > 0 ? blades : 0);
        f.extra(b, 'iris' + id, glass, [-.039 * sin(a), .039 * cos(a), -.026 - .0002 * i], () => leaf(b, i));
      }
    }
  },
  animate(f, m) {
    const { pendant, leftLens, rightLens } = f.extras;
    const t = m.time, open = look(t), up = dawn(t);
    pendant.rotation.set(-f.head.rotation.x + .049 * m.motion * sin(t * 1.29), 0, -.063 + f.swayZ);
    m.emission = .17 + .213 * open + .124 * up;
    leftLens.position.z = rightLens.position.z = -.027 - .026 * smooth(.12, .95, m.touch);
    for (let i = 0; i < 2 * blades; i++) {
      f.extras['iris' + i].rotation.z = tau * (i % blades) / blades + .026 + .648 * open + .104 * up;
    }
  },
  hold(f, m) {
    // Called after breathing and looking have changed the head angle.
    // Move the optical axis onto the actual eyeline, then solve the hands.
    const { item } = f.extras;
    const focus = smooth(.39, .963, m.touch) * (1 - smooth(.49, .91, Math.abs(f.head.rotation.y)));
    toward.set(0, .013 * f.head.scale.y, -.224).applyQuaternion(f.head.quaternion).add(f.head.position);
    item.position.set(-.012 * m.turn * m.lift, .226 + .19 * m.lift, -.267 - .092 * m.lift)
      .lerp(toward, focus);
    item.position.z -= .034 * sin(PI * focus);
    item.rotation.set(-.185 + .16 * m.lift, -.071 * m.turn, -.026);
    item.quaternion.slerp(f.head.quaternion, focus);
  },
  hand(a, item, m) {
    const d = a.side, size = a.palmScale ?? 1;
    const raised = smooth(.439, .739, item.position.y);
    grasp(a, item, [d * (.114 - .011 * raised), -.021, .019 - .038 * raised], [-d * .032 * size, -.054 * size, 0],
      [1.96 + .074 * m.lift + .125 * m.touch + 1.197 * raised, d * .208, d * .15], [d * .068, -1, .071 - .91 * raised]);
    curl(a, .35 + .049 * raised, .45 + .092 * m.touch, .119);
  },
};
