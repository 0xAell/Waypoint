import type { Bone } from 'three';
import { smooth } from '../../core/math';
import type { Figure } from '../../passengers/figure';
import { sides, tau, type Sculpt } from '../../passengers/sculpt';
import { band, button, gold, lapels } from '../../passengers/tailor';
import { depth, spindle } from './acting';
import type { Part } from './part';

const { cos, sin, PI } = Math;
const wine = '#9a233f', cream = '#f5d8b3', petal = '#dc2541', blush = '#fc7f71', ruby = '#7e1333';
const pine = '#163f40', green = '#31856b', ink = '#17232c', nickel = '#bed7ec', leather = '#472635';
const lamp = '#ffba6a', halfSpan = .108, top = .181, rail = .079, shoeBase = .133;
const major = .1105, minor = Math.sqrt(major * major - halfSpan * halfSpan);
const run = (t: number) => smooth(21.13, 29.01, t) - smooth(80.11, 88.13, t);
const bloom = (t: number) => smooth(33.41, 35.79, t) * (1 - smooth(68.11, 76.41, t)) + smooth(92.51, 94.79, t);

function rose(b: Sculpt) {
  // The folded edge of each petal turns towards the cabin light.
  for (let j = 0; j < 9; j++) {
    const a = j * 2.4, w = .0039 + j * .0011;
    for (const back of [true, false]) b.grid(petal, 5, 4, (u, v) => {
      const angle = a + 1.29 * (u - .5) * (1 + .27 * v);
      const r = w * (.17 + .87 * v) * (.69 + .34 * sin(PI * u));
      const h = v * (.014 - .00081 * j + .0019 * sin(PI * u)) - .0031 * v ** 6;
      return [r * sin(angle), r * cos(angle), h, .64 + .54 * v, v === 1 ? blush : back ? petal : ruby];
    }, false, back);
  }
  b.bead(gold, [0, 0, .0077], .0019, 6);
  for (const d of sides) b.place([d * .011, -.005, -.0019], [0, 0, d * -.61], () => {
    b.bead(green, [0, 0, 0], [.009, .0047, .0021], 7);
    b.stroke(pine, [[d * -.007, 0, .0011, .00081], [d * .008, 0, .0017, .00037]], 3, 4);
  });
}

function wheelset(b: Sculpt) {
  for (const d of sides) {
    b.bead(ink, [0, 0, .013 * d], [.0061, .0061, .0027], 10);
    b.rim(nickel, [0, 0, .0151 * d], .0047, .0047, .00087, 13);
    b.bead(gold, [.0029, 0, .0157 * d], .0012, 6);
  }
}

function carriage(b: Sculpt) {
  b.box(ink, [0, .091, 0], [.073, .0063, .027]);
  b.box(wine, [0, .101, 0], [.086, .019, .033], .0049);
  b.light(.54, () => b.box(cream, [0, .116, 0], [.084, .018, .032], .0041));
  b.box(wine, [0, .125, 0], [.088, .007, .036], .0031);
  b.box(nickel, [0, .129, 0], [.082, .0047, .033], .0021);
  b.box(ink, [0, .132, 0], [.037, .0041, .013], .0011);
  for (const d of sides) {
    b.light(1.13, () => {
      for (let j = -3; j <= 3; j++) {
        b.box(j % 3 ? lamp : gold, [j * .0107, .1157, d * .0161], [.0087, .0107, .0017], .00083);
      }
      for (const s of sides) {
        b.bead(cream, [.043 * d, .10, s * .009], [.00091, .0017, .0017], 6);
        b.box(lamp, [.042 * d, .1157, s * .006], [.0017, .011, .009], .00061);
      }
    });
    b.box(gold, [0, .103, d * .0167], [.081, .0019, .0017], .0006);
    b.box(ink, [.043 * d, .093, 0], [.0039, .0047, .026], .0011);
    for (const x of [-.027, .027]) b.box(gold, [x, .107, d * .0169], [.0011, .031, .0011], .00043);
  }
}

function handle(b: Sculpt) {
  b.loft(leather, [[-.081, 0, 0], [-.073, .017, .017], [.069, .017, .017], [.073, 0, 0]], 17);
  for (const d of sides) {
    band(b, gold, .066 * d, .021, .021, .0097);
    band(b, ruby, .059 * d, .019, .019, .0047);
  }
  b.bead(ink, [0, -.077, 0], [.013, .009, .013], 11);
}

function drum(b: Sculpt) {
  b.loft(ink, [[-.009, 0, 0], [-.009, .013, .013], [.009, .013, .013], [.009, 0, 0]], 21);
  for (const d of sides) {
    band(b, gold, d * .007, .017, .017, .0041, 0, .004, 21);
    band(b, petal, d * .0029, .014, .014, .0031, 0, .0011, 21);
  }
  for (let i = 0; i < 8; i++) b.place([0, 0, 0], [0, tau * i / 8, 0], () =>
    b.bead(i ? cream : petal, [.011, .0093, 0], [.0031, .0011, .0013], 6));
}

function line(b: Sculpt, f: Figure, item: Bone) {
  const car = f.extra(b, 'car', item, [0, 0, 0], () => carriage(b));
  f.extra(b, 'spark', car, [0, .114, 0], () => {});
  f.extra(b, 'trolley', car, [0, 0, 0], () => {
    b.box(ink, [0, 0, 0], [.009, .003, .023], .001);
    b.box(gold, [0, .0011, 0], [.007, .0013, .024], .00043);
  });
  for (const d of sides) {
    const k = d < 0 ? 'L' : 'R';
    f.extra(b, 'bobbin' + k, f.torso, [0, 0, 0], () => handle(b));
    f.extra(b, 'drum' + k, item, [d * halfSpan, rail, 0], () => drum(b));
    f.extra(b, 'wire' + k, item, [d * halfSpan, top, 0], () =>
      b.stroke(gold, [[0, 0, 0, .0011], [1, 0, 0, .0011]], 3, 5));
    f.extra(b, 'axle' + k, car, [.026 * d, rail + .0075, 0], () => wheelset(b));
    for (const key of ['scissor', 'hinge']) {
      f.extra(b, key + k, car, [0, shoeBase, 0], () => {
        b.box(ink, [.0095, 0, 0], [.019, .0023, .0027], .00061);
        b.bead(gold, [.019, 0, 0], .0018, 7);
      });
    }
    // A loop of dyed thread runs over two posts. Silver fibres pick out
    // the upper edge on which the flanged wheels sit.
    const x = d * halfSpan;
    b.stroke(petal, [[-halfSpan, rail, .013 * d, .0015], [halfSpan, rail, .013 * d, .0015]], 4, 6);
    b.stroke(nickel, [[-halfSpan, rail + .0011, .013 * d, .00057], [halfSpan, rail + .0011, .013 * d, .00057]], 4, 5);
    b.stroke(pine, [[x, rail, 0, .004], [x, top, 0, .0021]], 4, 7);
    b.bead(gold, [x, top, 0], .004, 8);
    b.bead(nickel, [x, top + .004, 0], [.0038, .005, .0038], 7);
  }
  b.stroke(ruby, [[-.103, rail - .009, 0, .0017], [-.071, .049, 0, .0019],
    [0, .032, 0, .0021], [.071, .049, 0, .0019], [.103, rail - .009, 0, .0017]], 29, 6);
  for (let j = 0; j < 7; j++) {
    const x = (j - 3) * .0237;
    f.extra(b, 'rose' + j, item, [x, .032 + x ** 2 * 3.39, 0], () => rose(b));
  }
}

export const conductor: Part = {
  closeup: { lift: .044 },
  name: 'Leo Sable',
  seed: 1519,
  lamp,
  style: {
    scale: 1.031, head: [.781, .819, .779], breadth: .937, hunch: .041, seed: 2.731,
    skin: {
      base: '#995438', flush: '#a4463d', crease: '#532d2c', lips: '#713434', hair: '#27202a',
      iris: '#4e3629', jaw: 1.053, aperture: .41, arch: -.109, slant: -.038,
      nose: .043, noseTip: -.037, brow: .012, mature: true, detail: true,
    },
    cut: 'cropped', shine: '#b8a897', glasses: true, outfit: 'blazer',
    wool: pine, trim: green, cloth: wine, trousers: ink, leather,
  },
  score: [
    [0, 'road'], [3.13, 'screen', .31], [6.31, 'window', .37], [9.11, 'hands', .46],
    [11.37, 'neighbor', .59], [14.11, 'screen', .51], [17.41, 'window', .63],
    [21.13, 'hands', .71], [24.31, 'window', .79], [26.14, 'hands', .91], [29.01, 'screen', .79],
    [32.51, 'hands', .83], [35.79, 'neighbor', .93], [38.61, 'window', .79],
    [41.53, 'screen', .51], [45.31, 'road', .37], [48.13, 'hands', .41],
    [51.17, 'window', .39], [55.31, 'screen', .31], [59.17, 'rest', .19], [62.41, 'road', .24],
    [65.13, 'hands', .35], [68.11, 'window', .43], [71.71, 'neighbor', .49],
    [74.13, 'road', .37], [76.41, 'screen', .53], [80.11, 'hands', .71],
    [83.71, 'window', .83], [86.31, 'hands', .89], [88.13, 'road', .69],
    [90.41, 'screen', .77], [92.51, 'hands', .91], [94.79, 'neighbor', .91],
    [97.39, 'window', .86], [101.13, 'road', .69], [104.31, 'screen', .61],
    [109.61, 'hands', .53], [112.71, 'window', .61], [116.13, 'road', .39],
    [119.71, 'screen', .31], [123.13, 'hands', .27], [127.41, 'neighbor', .29],
    [130.61, 'road', .31], [134.31, 'window', .26], [139.41, 'hands', .21], [142.13, 'rest'],
  ],
  expression(m, at) {
    const flower = bloom(m.time), travel = run(m.time) - .5;
    return {
      smile: .193 * flower, tilt: .121 * travel, yaw: at === 'hands' ? -.311 * travel : 0,
      pitch: at === 'hands' ? .137 : 0, lean: .031 * flower, brow: .217 * flower,
    };
  },
  garment(b, m) {
    lapels(m, ink, green, cream);
    m.panel(wine, [[.231, 0, 0], [.263, -.031, .031], [.306, -.029, .029],
      [.336, -.027, .027], [.37, -.024, .024], [.411, -.021, .021],
      [.467, -.017, .017], [.491, -.017, .017], [.51, -.027, .027],
      [.528, -.019, .019], [.559, -.013, .013]], .021);
    m.seam(gold, [[-.024, .371], [.024, .376]], .0039, .031);
    b.bead(ruby, [0, .53, m.front(0, .53, .017)], [.029, .023, .013], 13);
    for (const d of sides) {
      m.panel(cream, [[.493, d * .039, d * .041], [.528, d * .009, d * .069],
        [.541, d * .009, d * .076], [.569, d * .021, d * .066]], .024);
      for (let j = 0; j < 4; j++) m.stud(d * .043, -.019 + .063 * j, .0097, gold);
      m.seam(wine, [[d * .107, .461], [d * .142, .411], [d * .127, .35]], .0051, .024);
      b.place([d * .153, .569, -.019], [0, 0, -.27 * d], () => {
        b.box(ink, [0, 0, 0], [.107, .037, .087], .013);
        for (const x of [-.019, 0, .019]) b.box(gold, [x, .019, 0], [.009, .007, .086], .003);
      });
    }
    b.place([-.092, .461, m.front(-.092, .461, .023)], [.081, PI + .41, .17], () => rose(b), [1.7, 1.7, 1.7]);
  },
  crown(b) {
    b.place([0, .137, 0], [.071, 0, .061], () => {
      b.loft(pine, [[-.061, 0, 0], [-.061, .204, .219], [.013, .204, .219],
        [.049, .237, .249], [.069, .219, .234], [.079, .061, .063], [.081, 0, 0]], 31);
      band(b, wine, -.029, .214, .231, .063, 0, .017, 31);
      for (const d of sides) band(b, gold, -.029 + d * .024, .216, .233, .0041, 0, .005, 31);
      b.bead(ink, [0, -.063, -.137], [.193, .009, .149], 21);
      button(b, 0, -.029, -.231, .023);
      b.rim(ink, [0, -.029, -.243], .013, .011, .0031, 11);
    });
  },
  cuff(b, a) {
    b.on(a.elbow, () => {
      band(b, wine, -.177, .067, .068, .041, 0, .012, 23);
      band(b, gold, -.161, .069, .071, .0047, 0, .007, 23);
      button(b, a.side * .031, -.181, -.061, .0097, gold);
      band(b, ink, -.118, .069, .071, .066, .005, .017, 23);
      for (const y of [-.137, -.119, -.101]) band(b, gold, y, .071, .073, .0081, .005, .009, 23);
    });
  },
  build: line,
  animate(f, m) {
    const { item, car, trolley, axleL, axleR, drumL, drumR } = f.extras;
    const t = m.time, x = .051 * (2 * run(t) - 1), flower = bloom(t);
    const moving = 1 - (x / .051) ** 2;
    m.emission = .213 + .29 * moving;
    item.position.set(.003 * m.turn * m.ride, .219 + .141 * m.lift, depth(m, .277, .329, .327));
    item.rotation.y = -.613 * m.turn * m.ride;
    car.position.x = x;
    axleL.rotation.z = axleR.rotation.z = -x / .0061;
    drumL.rotation.y = drumR.rotation.y = x / .013;
    // The two taut portions of the overhead wire share a fixed total
    // length. The contact point follows the lower arc of an ellipse
    // whose foci are the two posts. Four rigid bars follow it up and down.
    const sag = minor * Math.sqrt(1 - (x / major) ** 2);
    const rise = (top - sag - shoeBase) / 2;
    const joint = Math.sqrt(.019 ** 2 - rise ** 2);
    trolley.position.y = top - sag;
    for (const d of sides) {
      const k = d < 0 ? 'L' : 'R';
      const wire = f.extras['wire' + k], lower = f.extras['scissor' + k], upper = f.extras['hinge' + k];
      const dx = x - d * halfSpan;
      wire.scale.x = Math.hypot(dx, sag);
      wire.rotation.z = Math.atan2(-sag, dx);
      lower.rotation.z = Math.atan2(rise, d * joint);
      upper.position.set(d * joint, shoeBase + rise, 0);
      upper.rotation.z = PI - lower.rotation.z;
      f.extras['bobbin' + k].position.set(d * halfSpan, 0, 0).applyQuaternion(item.quaternion).add(item.position);
    }
    for (let j = 0; j < 7; j++) {
      const bud = f.extras['rose' + j], order = t < 77 ? j : 6 - j;
      const unfurl = smooth(.081 * order, .51 + .081 * order, flower);
      bud.scale.setScalar(Math.max(.001, unfurl));
      bud.rotation.set(-.39, .079 * (j - 3), j * 2.42 + .81 * m.motion * unfurl);
    }
  },
  hand(a, _item, m, { bobbinL, bobbinR }) {
    spindle(a, a.side < 0 ? bobbinL : bobbinR, m);
  },
};
