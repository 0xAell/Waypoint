import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import { sides, tau, type Sculpt, type Side } from '../../passengers/sculpt';
import { band, glint, gold } from '../../passengers/tailor';
import { curl, depth } from './acting';
import { shawl, turnback } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const cobalt = '#20436a', claret = '#713153', rose = '#f93b7e', water = '#59dfff';
const ink = '#131832', brass = '#c98451', frost = '#c0f7ff', apricot = '#ffb267';
const opening = (t: number) => smooth(25.43, 30.41, t) * (1 - smooth(41.79, 54.71, t)) +
  smooth(89.13, 94.17, t) * (1 - smooth(100.71, 109.31, t)) +
  smooth(110.41, 115.17, t) * (1 - smooth(122.57, 130.39, t)) +
  smooth(131.79, 136.59, t) * (1 - smooth(146.73, 163.79, t));
const heat = (t: number) => smooth(39.61, 42.79, t) * (1 - smooth(57.11, 64.71, t)) +
  smooth(85.21, 97.31, t) * (1 - smooth(143.97, 159.73, t));

function flask(b: Sculpt, d: Side) {
  const dye = d < 0 ? water : rose;
  const coat = d < 0 ? cobalt : claret;
  const sheen = d < 0 ? frost : apricot;
  // The handles sit below the glass, where a sleeve can pass
  // underneath the flame without hiding it from the window seat.
  b.place([0, 0, 0], [0, 0, PI], () => mounting(b, coat, dye));
  // A bevelled meniscus. A dozen millimetres of air remain above it.
  b.light(.89, () => b.grid(dye, 27, 19, (u, v, i, j) => {
    const a = u * tau, h = -.041 + .07 * v;
    const r = .033 * Math.sqrt(Math.max(0, 1 - (h / .041) ** 2));
    return [r * sin(a), h + .00061 * cos(a * 5), -r * cos(a),
      .69 + .37 * v + .083 * cos(2.311 * i + .701 * j), j === 19 ? sheen : dye];
  }, true));
  b.light(.87, () => b.grid(sheen, 27, 3, (u, v) =>
    [.0234 * v * sin(u * tau), .028 + .001 * v, -.0234 * v * cos(u * tau), 1.13 - .217 * v], true, true));
}

function mounting(b: Sculpt, coat: string, dye: string) {
  b.loft(coat, [[.032, .011, .011], [.049, .017, .017], [.153, .017, .017], [.161, .008, .008]], 19);
  for (let i = 0; i < 11; i++) band(b, i % 5 ? ink : brass, .051 + .01 * i, .0174, .0174, .0021, 0, .001, 19);
  b.metal(() => {
    band(b, brass, .048, .021, .021, .013, 0, .004, 16);
    band(b, brass, .153, .021, .021, .013, 0, .004, 16);
    b.loft(gold, [[.153, .017, .017], [.159, .023, .023], [.161, .023, .023], [.163, .018, .018]], 11);
    for (const s of sides) {
      band(b, brass, s * .029, .0313, .0313, .0041, 0, .0019, 29);
      b.stroke(brass, [[.011 * s, .053, 0, .003], [.03 * s, .031, 0, .0017],
        [.0411 * s, .003, 0, .0023], [.033 * s, -.024, 0, .0019], [0, -.049, 0, .0017]], 16, 7);
    }
    b.bead(gold, [0, -.049, 0], [.0083, .0041, .0083], 7);
    b.bead(dye, [0, -.057, 0], [.0041, .0093, .0041], 6);
  });
  b.light(.73, () => b.loft(dye, [[.162, .019, .019], [.171, .017, .017],
    [.179, .0091, .0091], [.179, 0, 0]], 9));
}

export const keeperOfTwo: Part = {
  name: 'Miri Gale',
  seed: 1163,
  lamp: water,
  secondLamp: ['rose', rose],
  glass: {
    name: 'Elixir glass',
    joints: ['rose', 'sea'],
    profile: [[.003, -.047], [.019, -.041], [.0293, -.03], [.0361, -.016], [.0387, 0],
      [.0361, .016], [.0293, .03], [.0191, .041], [.0091, .046], [.0063, .049]],
  },
  style: {
    scale: .991, head: [.749, .811, .769], breadth: .893, hunch: .043, seed: 4.843,
    skin: {
      base: '#78412e', flush: '#a8373d', crease: '#522128', lips: '#aa3f56', hair: '#201a2d',
      iris: '#519998', jaw: .953, aperture: .468, slant: .111, arch: -.197, nose: .043, noseTip: -.037,
      smile: .007, brow: .0091, detail: true,
    },
    cut: 'coils', shine: '#725255', outfit: 'blazer',
    wool: ink, trim: cobalt, cloth: rose, trousers: '#26233e', leather: claret,
  },
  score: [
    [0, 'road'], [4.41, 'window', .17], [8.11, 'screen', .21], [12.37, 'hands', .27],
    [16.13, 'neighbor', .41], [18.47, 'road', .27], [21.69, 'screen', .43],
    [25.43, 'hands', .57], [28.31, 'window', .63], [30.41, 'neighbor', .77],
    [32.71, 'hands', .71], [36.39, 'road', .56], [39.61, 'window', .61],
    [42.79, 'hands', .79], [46.31, 'screen', .58], [50.41, 'road', .43],
    [54.71, 'hands', .41], [57.11, 'neighbor', .56], [59.79, 'window', .47],
    [64.71, 'screen', .31], [69.13, 'road', .19], [73.11, 'rest', .11],
    [76.07, 'hands', .21], [80.21, 'window', .39], [85.21, 'screen', .41],
    [89.13, 'hands', .53], [92.01, 'window', .57], [94.17, 'hands', .71],
    [97.31, 'neighbor', .69], [100.71, 'window', .77], [104.33, 'road', .53],
    [107.41, 'screen', .51], [110.41, 'hands', .59], [113.71, 'window', .63],
    [115.17, 'neighbor', .73], [117.61, 'road', .59], [119.83, 'hands', .67],
    [122.57, 'window', .77], [127.41, 'screen', .51], [131.79, 'hands', .57],
    [134.71, 'window', .63], [136.59, 'hands', .87], [140.11, 'screen', .69],
    [143.97, 'window', .77], [146.73, 'neighbor', .71], [149.19, 'hands', .53],
    [153.81, 'screen', .39], [157.31, 'window', .43], [159.73, 'rest', .21],
    [162.11, 'road', .15], [163.79, 'window'],
  ],
  expression(m, at) {
    const apart = opening(m.time), alight = heat(m.time);
    return {
      yaw: at === 'hands' ? sin(m.time * 1.711) * apart * .169 * m.motion : 0,
      pitch: .082 * apart, tilt: at === 'window' ? -.11 * apart : .049 * alight,
      lean: -.017 * apart, brow: .171 * apart, smile: .149 * alight - .177 * apart, lids: .117 * alight,
    };
  },
  garment(b, m) {
    for (const d of sides) {
      const wool = d < 0 ? cobalt : claret, light = d < 0 ? water : rose;
      m.panel(wool, [[-.071, .011 * d, .169 * d], [.057, .051 * d, .167 * d],
        [.431, .019 * d, .159 * d], [.491, .051 * d, .141 * d]]);
      for (let i = 0; i < 9; i++) {
        const y = .047 + .044 * i;
        m.seam(ink, [[d * .061, y], [d * .141, y + .011]], .0093, .017);
        m.seam(brass, [[d * .061, y], [d * .141, y + .049]], .0023, .023);
        m.stud(d * .061, y, .0081, gold);
        m.stud(d * .061, y, .0046, light);
      }
      m.seam(brass, [[d * .14, .049], [d * .141, .44]], .0049, .026);
    }
    shawl(b, [claret, cobalt, brass], .173);
  },
  cuff(b, a) {
    const d = a.side;
    turnback(b, a, d > 0 ? claret : cobalt, brass);
    b.on(a.elbow, () => {
      b.loft(d > 0 ? claret : cobalt, [[-.149, .046, .046], [-.146, .063, .063],
        [-.09, .063, .063], [-.081, .051, .051]], 19);
      for (let j = 0; j < 4; j++)
        band(b, j % 2 ? brass : d < 0 ? frost : apricot, -.139 + .0137 * j, .0647, .0647, .0051);
    });
  },
  crown(b, f) {
    for (const d of sides) {
      const dye = d < 0 ? water : rose;
      f.extra(b, d < 0 ? 'port' : 'starboard', f.head, [.171 * d, -.053, .011], () => {
        b.rim(gold, [0, -.033, 0], .023, .036, .0033, 21);
        b.bead(dye, [0, -.047, 0], [.0113, .0179, .0113], 8);
        b.bead(glint, [0, -.076, 0], .0079, 7);
      });
      for (let j = 0; j < 6; j++) {
        const a = d * (.231 + .199 * j);
        b.bead(j % 2 ? dye : gold, [sin(a) * .231, .179 + .015 * sin(4 * a), -.231 * cos(a)],
          [.0113, .016, .0113], 6);
      }
    }
  },
  build(b, f) {
    for (const d of sides) {
      const name = d < 0 ? 'sea' : 'rose';
      const vial = f.extra(b, name, f.torso, [0, 0, 0], () => flask(b, d));
      for (let j = 0; j < 11; j++) f.extra(b, name + j, vial, [0, 0, 0], () =>
        b.light(1.61, () => b.bead(d < 0 ? frost : apricot, [0, 0, 0], .00171, 6)));
      if (d < 0) f.extra(b, 'spark', vial, [0, 0, 0], () => {});
    }
  },
  animate(f, m) {
    const { item, sea, rose, port, starboard } = f.extras;
    const t = m.time, open = opening(t), gap = open * m.ride, a = 1.129 * gap;
    const heatUp = heat(t), wave = .091 * sin(.931 * t) * (.31 + .69 * open) * m.motion;
    const half = .049 + .103 * (1 - cos(a));
    const y = .323 + .083 * sin(a) + .1 * m.lift;
    const turn = -.41 * m.turn * m.ride;
    m.emission = .371 + .189 * gap + .34 * heatUp;
    m.secondEmission = .37 + .16 * gap + .43 * heatUp;
    for (const d of sides) {
      const vial = d < 0 ? sea : rose, tag = d < 0 ? port : starboard;
      vial.position.set(.006 * m.turn * m.ride + d * half * cos(turn), y,
        depth(m, .281, .362, .341) - d * half * sin(turn));
      vial.rotation.set(-.039, -.043 * d, wave);
      tag.rotation.set(-.94 * f.head.rotation.x, -.371 * d, wave + f.swayZ);
      const name = d < 0 ? 'sea' : 'rose';
      for (let j = 0; j < 11; j++) {
        const bubble = f.extras[name + j];
        const phase = (t * .439 + j / 11 + .171 * d + 1) % 1;
        const h = -.034 + .062 * phase, a = 2.399 * j + d * .193 * t;
        const r = .0351 * Math.sqrt(1 - (h / .041) ** 2);
        bubble.position.set(r * sin(a), h, -r * cos(a));
        bubble.scale.setScalar(.27 + .91 * sin(PI * phase));
      }
    }
    item.position.copy(sea.position).lerp(rose.position, .5);
  },
  hand(a, _item, m, { rose, sea }) {
    const d = a.side, size = a.palmScale ?? 1;
    reach(a, d < 0 ? sea : rose, [d * .021, -.109, .009], [-.033 * d * size, -.054 * size, 0],
      [1.598 + .033 * m.lift, d * .431, d * .137], .091);
    curl(a, .79, .79, -.61);
  },
};
