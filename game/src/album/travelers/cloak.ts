import { Vector3, type Bone } from 'three';
import { smooth } from '../../core/math';
import type { Figure } from '../../passengers/figure';
import { sides, tau, type Sculpt, type Side } from '../../passengers/sculpt';
import { band, glint, hand } from '../../passengers/tailor';
import { curl, grasp } from './acting';
import { shawl } from './needles';
import type { Part } from './part';

const { PI, cos, sin, abs } = Math;
const ink = '#181a2b', pinion = '#304b71', raven = '#25253c', sheen = '#45647f', night = '#172f48';
const silver = '#a7b1c9', moon = '#d8e6ff', black = '#101122', brass = '#9f703b', gold = '#ecaa51';
const red = '#b53031', scarlet = '#ec6543', velvet = '#773546', leather = '#552f2d', cord = '#9d6241';
const tip = new Vector3();
const reach = (t: number) => smooth(89.31, 93.19, t) * (1 - smooth(94.13, 98.41, t));
const stretch = (t: number) => smooth(139.41, 140.77, t) * (1 - smooth(143.71, 145.81, t)) +
  smooth(166.61, 168.01, t) * (1 - smooth(173.13, 175.51, t));

// The two vanes of a feather curl slightly away from the rachis. A
// missing barb or two on the older primaries breaks the highlight.
function plume(b: Sculpt, d: Side, length: number, width: number, j: number) {
  const shape = (t: number, v: number) => {
    const vane = Math.max(0, sin(t * PI)) ** .541;
    const slot = abs(t - (.513 + .227 * sin(j * 3.71))) < .039 && v < -.61;
    const w = width * v * (v < 0 ? 1.17 : .83) * vane * (slot ? .37 : 1);
    return [d * length * t, .0021 * cos(t * PI) - .29 * abs(w) + .0071 * t ** 3,
      w - .037 * length * t ** 2, .7 + .23 * sin(t * PI) + .091 * v] as const;
  };
  const dye = j % 2 ? raven : pinion;
  for (const back of [false, true]) b.grid(dye, 13, 4, (u, v) =>
    [...shape(u, 2 * v - 1), u > .89 ? j % 3 ? night : sheen : v < .3 ? ink : dye], false, back);
  b.stroke(j % 2 ? pinion : sheen, Array.from({length: 7}, (_, k) => {
    const [x, y, z] = shape(k * .15, 0);
    return [x, y + .00021, z, .0011 - .000113 * k];
  }), 9, 4);
}

function castWing(b: Sculpt, f: Figure, body: Bone, d: Side) {
  const side = d < 0 ? 'L' : 'R';
  const upper = f.extra(b, 'mantle' + side, body, [.024 * d, .028, .021], () => {
    b.bead(raven, [d * .017, 0, -.011], [.034, .017, .029], 13);
  });
  f.extra(b, 'secondary' + side, upper, [0, 0, 0], () => {
    for (let j = 0; j < 7; j++) {
      const x = d * (.004 + .0061 * j), sweep = d * (1.32 - .071 * j);
      b.place([x, .006 + .00061 * j, .004], [.09, sweep, d * -.131], () =>
        plume(b, d, .071 - .019 * cos(.53 * j), .0091, j));
    }
  });
  f.extra(b, 'remex' + side, upper, [d * .049, 0, .003], () => {
    for (let j = 0; j < 8; j++) {
      const u = j / 7;
      b.place([0, .007 - .0014 * j, -.009 * u], [0, d * (-.071 + .683 * u), .023], () =>
        plume(b, d, .103 - .019 * u ** 2, .0089, j));
    }
    b.bead(raven, [-d * .003, .007, -.004], [.021, .0091, .021], 11);
    for (let j = 0; j < 6; j++) b.place([-d * .017, .013 + j * .0007, .013 - .0051 * j],
      [0, d * (.041 + j * .083), d * .093], () => plume(b, d, .041, .0069, j));
  });
}

function corvid(b: Sculpt, f: Figure, item: Bone) {
  const foot = f.extra(b, 'roost', item, [-.051, -.057, .003], () => {
    for (const d of sides) {
      b.stroke(night, [[d * .012, .0031, 0, .0031], [d * .015, .022, -.006, .0037],
        [d * .011, .041, .003, .0051]], 7, 6);
      for (const x of [-1, 0, 1]) b.stroke(sheen, [[d * .012, .0037, 0, .0031],
        [d * .012 + x * .006, .0021, .014, .0021],
        [d * .012 + x * .008, .0013, .021 - .0031 * abs(x), .0011]], 5, 5);
      b.stroke(ink, [[d * .012, .003, 0, .0023], [d * .013, .0021, -.016, .0019]], 3, 5);
    }
  });
  const body = f.extra(b, 'crow', foot, [0, .034, 0], () => {
    b.bead(ink, [0, .017, 0], [.035, .041, .057], 15);
    b.bead(raven, [0, .027, .021], [.031, .041, .039], 13);
    for (let i = -3; i <= 3; i++) b.place([i * .0051, .011, -.024], [0, PI * .5 + i * .061, .219],
      () => plume(b, 1, .077 - .004 * abs(i), .011, i));
    for (let j = 0; j < 7; j++) {
      const a = (j - 3) * .319;
      b.bead(j % 2 === 0 ? pinion : night, [.031 * sin(a), .034, .023 + .035 * cos(a)],
        [.0079, .017, .0057], 8, sin(a) * .19);
    }
  });
  for (const d of sides) castWing(b, f, body, d);
  const head = f.extra(b, 'nape', body, [0, .063, .037], () => {
    b.bead(ink, [0, 0, 0], [.029, .029, .031], 17);
    b.bead(raven, [0, .009, -.003], [.028, .023, .032], 13);
    b.stroke(black, [[0, .0001, .014, .013], [0, .003, .034, .0099],
      [0, .003, .053, .0053], [0, -.004, .062, .0007]], 13, 9);
    b.stroke(sheen, [[0, .0123, .024, .0011], [0, .011, .043, .0013], [0, .006, .059, .00047]], 6, 5);
    b.stroke(ink, [[0, -.01, .013, .007], [0, -.0071, .041, .0049], [0, -.004, .061, .00071]], 7, 7);
  });
  f.extra(b, 'beak', head, [0, -.004, .062], () => {});
  f.extra(b, 'watch', head, [0, .0023, .0141], () => {
    for (const d of sides) {
      b.bead(gold, [d * .024, 0, 0], [.0059, .0063, .0061], 9);
      b.bead(black, [d * .026, 0, .001], .0047, 8);
      b.light(1.41, () => b.bead(moon, [d * .029, .0021, .0031], .00137, 6));
    }
  });
}

function chip(b: Sculpt, stamped: boolean) {
  const edge = (u: number) => .022 - .0047 * smooth(.051, .007, abs(u - .329));
  b.metal(() => {
    b.grid(silver, 36, 4, (u, _v, _i, j) => {
      const r = edge(u) - (j === 0 || j === 4 ? .0017 : 0);
      return [r * cos(u * tau), r * sin(u * tau), (j - 2) * .00165, .71 + .29 * (j % 2)];
    }, true, true);
    for (const d of sides) b.grid(moon, 36, 3, (u, v) => {
      const r = v * (edge(u) - .0017);
      return [r * cos(u * tau), r * sin(u * tau), d * .0033, .93 - .13 * v];
    }, true, d < 0);
  });
  if (stamped) {
    for (const d of sides) b.place([0, 0, d * .00347], [0, d > 0 ? 0 : PI, 0], () => {
      b.rim(sheen, [0, 0, 0], .0157, .0157, .00081, 23);
      b.bead(pinion, [0, 0, .0001], [.0127, .0127, .00069], 10);
      b.light(.71, () => {
        b.bead(moon, [-.0021, 0, .00067], [.0087, .0087, .00071], 10);
        b.bead(sheen, [.0013, .0017, .0013], [.0079, .0079, .00069], 10);
      });
    });
  }
}

export const falconer: Part = {
  closeup: { lift: t => .009 + .027 * reach(t), crown: .105 },
  name: 'Neve Corbin',
  seed: 1357,
  lamp: moon,
  style: {
    scale: 1.004, head: [.781, .827, .779], breadth: .947, hunch: .047, seed: 1.947,
    skin: {
      base: '#9e674d', flush: '#ab523d', crease: '#542a2d', lips: '#8c3945', hair: '#19192b',
      jaw: .923, aperture: .441, iris: '#84723c', slant: .077, arch: -.141, mature: true,
      brow: .0097, nose: .041, noseTip: -.023, smile: .009, detail: true,
    },
    cut: 'bob', shine: '#68748f', outfit: 'pea',
    wool: night, trim: velvet, cloth: gold, trousers: '#322a3d', leather,
  },
  score: [
    [0, 'road'], [4.81, 'hands', .19], [8.37, 'window', .33], [12.41, 'screen', .41],
    [16.91, 'neighbor', .57], [19.13, 'hands', .49], [22.91, 'window', .51],
    [26.97, 'road', .37], [31.37, 'screen', .31], [35.91, 'hands', .51],
    [39.61, 'road', .47], [43.37, 'window', .61], [47.79, 'neighbor', .69],
    [50.17, 'screen', .59], [54.47, 'window', .53], [58.79, 'hands', .61],
    [61.91, 'rest', .21], [65.11, 'road', .39], [69.71, 'screen', .43],
    [73.81, 'hands', .57], [76.91, 'window', .59], [81.13, 'road', .41],
    [85.11, 'screen', .57], [89.31, 'hands', .71], [93.61, 'hands', .83],
    [96.19, 'neighbor', .79], [98.61, 'window', .69], [102.37, 'screen', .49],
    [106.91, 'hands', .49], [110.39, 'road', .41], [114.73, 'window', .59],
    [118.71, 'rest', .29], [121.81, 'screen', .41], [125.73, 'hands', .59],
    [129.37, 'neighbor', .67], [131.91, 'road', .57], [135.61, 'window', .67],
    [139.41, 'hands', .81], [143.17, 'screen', .79], [147.71, 'window', .61],
    [151.91, 'road', .51], [156.11, 'hands', .59], [159.77, 'window', .71],
    [163.81, 'screen', .59], [166.61, 'hands', .79], [170.71, 'window', .91],
    [174.71, 'neighbor', .73], [177.19, 'road', .51], [181.11, 'screen', .43],
    [185.31, 'window', .47], [189.71, 'hands', .39], [192.67, 'road', .19],
  ],
  expression(m, at) {
    const offer = reach(m.time), wing = stretch(m.time);
    return {
      smile: .211 * offer + .147 * wing, brow: .29 * offer + .33 * wing,
      pitch: at === 'hands' ? .109 : 0, yaw: -.151 * m.turn, lean: -.031 * wing, tilt: -.069 * offer,
      twist: m.turn * (.19 + .113 * offer),
    };
  },
  garment(b, coat) {
    for (const d of sides) {
      const strip = [[-.073, .141], [.071, .137], [.151, .141], [.233, .139],
        [.336, .119], [.411, .107], [.491, .091], [.541, .073]];
      coat.panel(ink, strip.map(([y, x]) => [y, d * (x - .037), d * (x + .029)]), .011);
      coat.seam(velvet, strip.map(([y, x]) => [d * x, y]), .0131, .019);
      coat.seam(brass, strip.map(([y, x]) => [d * (x + .021), y]), .0037, .019);
      for (let j = 0; j < 6; j++) {
        const y = -.019 + .083 * j;
        coat.stud(d * .067, y, .0097, brass);
        coat.seam(red, [[d * .067, y], [d * .034, y - .0081], [0, y]], .0041, .0097);
      }
    }
    shawl(b, [velvet, '#5c2341', scarlet], .191);
    b.place([-.093, .541, -.143], [-.17, .531, -.119], () => chip(b, true));
  },
  crown(b) {
    b.place([0, .173, 0], [.071, -.079, -.167], () => {
      b.loft(night, [[-.071, 0, 0], [-.071, .167, .183], [-.063, .196, .207],
        [-.053, .213, .219], [-.029, .217, .221],
        [.017, .203, .217], [.071, .157, .179], [.109, .037, .063], [.111, 0, 0]], 29);
      band(b, ink, -.021, .221, .227, .041);
      band(b, brass, -.021, .222, .228, .0041);
      for (let i = 0; i < 3; i++) b.place([-.197, -.041, -.119],
        [.919 + .217 * i, -1.371 + i * .097, .331 + .091 * i], () =>
          plume(b, -1, .219 - .037 * i, .019, i));
      b.place([-.197, -.031, -.121], [.029, .911, -.119], () => chip(b, true));
    });
    for (const d of sides) b.bead(moon, [d * .181, -.061, -.007], .011, 8);
  },
  glove(b, _f, a, s) {
    const left = a.side < 0;
    hand(b, a.side, left ? leather : s.skin.base, left, a.palmScale, false, a.thumb, a.fingers, undefined, a.index);
    if (!left) return;
    b.place([0, -.046, 0], [-PI / 2, 0, 0], () => {
      b.loft(leather, [[-.017, .033, .043], [.019, .039, .051], [.036, .039, .047],
        [.049, .034, .038], [.0535, .031, .033], [.0535, 0, 0]], 21);
      band(b, brass, .041, .039, .047, .0057, 0, .003, 21);
      band(b, cord, .047, .036, .041, .0071, 0, .003, 21);
    });
    for (let i = 0; i < 9; i++) b.bead(glint,
      [-.039 * cos((i - 4) * .17), -.046 + .047 * sin((i - 4) * .17), -.034], .00191, 5);
  },
  cuff(b, a) {
    b.on(a.elbow, () => {
      band(b, a.side < 0 ? leather : velvet, -.139, .069, .069, .139);
      for (const d of sides) band(b, brass, -.139 + d * .057, .071, .071, .011);
      for (let i = 0; i < 8; i++) b.bead(glint, [a.side * .069, -.093 - .013 * i, .013], .0041, 7);
    });
  },
  build(b, f, item) {
    corvid(b, f, item);
    const coin = f.extra(b, 'coin', f.torso, [0, 0, 0], () => chip(b, true));
    f.extra(b, 'spark', coin, [0, 0, 0], () => {});
    for (let i = 0; i < 6; i++) f.extra(b, 'moon' + i, item, [0, 0, 0], () => {
      chip(b, false);
      b.light(.67, () => {
        b.rim(pinion, [0, 0, .00339], .0147, .0147, .00113, 19);
        b.bead(pinion, [0, 0, .00347], [.0119, .0119, .001], 11);
        b.bead(moon, [.0053, .0013, .0041], [.0097, .0097, .0011], 11);
      });
    });
  },
  animate(f, m) {
    const { item, crow, roost, coin, nape, watch, beak } = f.extras;
    const t = m.time, take = reach(t), open = stretch(t), sway = m.motion;
    m.emission = .163 + .47 * take;
    item.position.set(-.017 - .027 * m.ride * m.turn, .303 + .117 * m.lift,
      -.267 - .031 * m.lift - .029 * take + m.tuck - .013 * m.ride * (1 - take) * (1 - m.lift));
    crow.rotation.set(.059 + .034 * sway * cos(1.87 * t), -.719 + .231 * take, 0, 'YXZ');
    nape.rotation.set(.101 + .127 * sway * sin(.717 * t) + .249 * take,
      (.513 * sway * sin(1.349 * t) - .071) * (1 - take) + 1.411 * take, .091 * sway * sin(2.03 * t), 'YXZ');
    watch.scale.y = 1 - .961 * smooth(.994, 1, cos(1.937 * t));
    for (const d of sides) {
      const end = d < 0 ? 'L' : 'R';
      const beat = .317 * cos(6.91 * t + .031 * d) * sway;
      f.extras['mantle' + end].rotation.set(-.079, d * (1.151 - .937 * open), d * (-.031 + open * (.681 + beat)), 'ZYX');
      f.extras['secondary' + end].rotation.y = d * (-.917 + .917 * open);
      f.extras['remex' + end].rotation.set(.071, d * (.217 - .271 * open), d * open * (.149 + beat), 'ZYX');
    }
    // Forward kinematics in the frame of the glove. The top edge of
    // the small coin meets the beak even as the bird takes a breath.
    tip.copy(beak.position).applyQuaternion(nape.quaternion).add(nape.position)
      .applyQuaternion(crow.quaternion).add(crow.position).add(roost.position);
    coin.rotation.set(.131 + .217 * take, -.531, .067, 'YXZ');
    coin.position.set(0, .022, 0).applyQuaternion(coin.quaternion);
    tip.sub(coin.position);
    coin.position.set(.101, -.047 + .021 * m.lift, .013).lerp(tip, take).add(item.position);
    coin.position.z -= .0197 * sin(PI * take);
    for (let j = 0; j < 6; j++) {
      const w = f.extras['moon' + j], leave = 93.61 + .617 * j;
      const glow = smooth(89.31 + .39 * j, 90.31 + .39 * j, t);
      const gone = smooth(leave, leave + 1.09, t);
      const a = j * PI / 3 + (t - 89.31) * .43 * sway, r = .119 + .017 * gone;
      w.position.set(-.017 + r * sin(a), .101 + .071 * cos(a) + .017 * gone, -.031 + .019 * sin(a));
      w.rotation.set(-.391, -.693 * m.turn + .271 * sway * sin(a), a);
      w.scale.setScalar(.001 + .713 * glow * (1 - gone));
    }
  },
  hand(a, item, m, { roost, coin }) {
    const size = a.palmScale ?? 1;
    if (a.side < 0) {
      const q = roost.position;
      grasp(a, item, [q.x, q.y, q.z], [0, -.046, -.0535], [PI / 2, -.169, 0], [-.191, -1, -.071]);
      curl(a, .083, .073, .091);
    } else {
      const room = m.turn < 0 ? 1 - .837 * m.ride : 1;
      grasp(a, coin, [.01528, -.03733, -.00474], [-.033 * size, -.054 * size, 0],
        [2.442, 1.053, .129], [.219 + 1.29 * reach(m.time) * room, -1, -.071]);
      curl(a, 1.6, 1.229, .4);
    }
  },
};
