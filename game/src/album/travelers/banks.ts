import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import { sides, type Side, type Sculpt } from '../../passengers/sculpt';
import { band, glint, gold } from '../../passengers/tailor';
import { curl, depth } from './acting';
import { shawl, turnback } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const roof = '#283043', wood = '#523e3b', paint = '#706360', cream = '#b2a89d', snow = '#aec9d1';
const water = '#497c93', glow = '#ffbb71', brass = '#ae713e', bronze = '#804129', ink = '#1c2434';
const first = (t: number) => smooth(19.09, 29.397, t);
const second = (t: number) => smooth(38.99, 49.197, t);

function key(b: Sculpt, d: Side) {
  const tint = d < 0 ? paint : '#56646c', metal = d < 0 ? gold : snow;
  b.metal(() => {
    b.place([0, 0, 0], [0, PI * .5, 0], () => b.rim(metal, [0, 0, 0], .0157, .015, .0021, 17));
    b.stroke(brass, [[0, -.011, 0, .0031], [0, -.025, 0, .0041]], 4, 6);
    b.box(metal, [0, -.099, 0], [.0097, .073, .0067]);
    b.box(brass, [-d * .0019, -.101, .0037], [.0017, .057, .0017]);
    for (const s of sides) b.box(metal, [0, -.083 + .006 * s, 0], [.017, .0031, .0087]);
    for (let j = 0; j < 4; j++) {
      const w = [13, 21, 16, 24][d < 0 ? j : 3 - j] * .001;
      b.box(metal, [-d * (w - .005) / 2, -.105 - j * .0091, 0], [w, .0061, .0067]);
    }
  });
  b.box(tint, [0, -.053, 0], [.045, .037, .017]);
  for (let j = 0; j < 11; j++) b.box(wood, [0, -.0391 - .003 * j, .0089], [.0449, .00091, .0011]);
  b.box(wood, [0, -.061, .0097], [.0097, .019, .0017]);
  b.bead(glint, [.0031 * d, -.063, .011], .0011, 5);
  b.box(wood, [d * .0131, -.027, 0], [.0051, .021, .0071]);
  b.box(snow, [d * .0131, -.0171, 0], [.0069, .0031, .0081]);
  b.box(ink, [0, -.071, 0], [.049, .0037, .021]);
  for (const s of sides) {
    b.grid(tint, 1, 1, (u, v) => [(u - .5) * .047 * (1 - v), -.037 + .017 * v, .0081 * s], false, s > 0);
    b.place([s * .013, -.0291, 0], [0, 0, -.673 * s], () => {
      b.box(roof, [0, 0, 0], [.0349, .0031, .0217]);
      b.box(snow, [0, .0019, 0], [.0349, .0013, .0219]);
    });
    b.box(cream, [s * .013, -.051, .0097], [.012, .0141, .0017]);
    b.box(ink, [s * .013, -.051, .011], [.0097, .012, .0013]);
    b.box(roof, [s * .013, -.051, .0131], [.0011, .012, .0013]);
    b.box(roof, [s * .013, -.051, .0131], [.0097, .0011, .0013]);
  }
}

function hoop(b: Sculpt) {
  b.metal(() => {
    b.rim(brass, [0, 0, 0], .117, .117, .009, 67);
    b.rim(gold, [0, 0, .0079], .119, .119, .0013, 67);
    b.rim(ink, [0, 0, .0081], .115, .115, .0014, 67);
    b.box(wood, [0, .117, 0], [.039, .021, .021]);
    b.rim(gold, [0, .117, .011], .0071, .0071, .0013, 13);
    b.bead(ink, [0, .117, .011], .003, 8);
  });
  // Thirteen alternating marks like the trail on each bank.
  for (const d of sides) for (let j = 0; j < 13; j++) {
    const a = d * (.031 + .0531 * j);
    b.place([.117 * sin(a), -.117 * cos(a), .0089], [0, 0, a], () => {
      const y = j % 2 ? .0017 : -.0017;
      b.bead(ink, [.00081, y, 0], [.00141, .00097, .00073], 6);
      b.bead(ink, [-.00137, y, 0], .00069, 6);
    });
  }
}

export const locksmith: Part = {
  name: 'Olek Cairn',
  seed: 1182,
  lamp: glow,
  secondLamp: ['amber', glow],
  style: {
    scale: 1.018, head: [.762, .833, .817], breadth: .963, hunch: .073, seed: 8.117,
    skin: {
      base: '#cc906f', flush: '#bd604c', crease: '#884430', lips: '#9b503f', hair: '#4a3f42', iris: '#48685e',
      jaw: 1.041, aperture: .383, slant: -.077, arch: -.137, nose: .047, noseTip: -.047,
      mature: true, beard: .39, brow: .011, detail: true,
    },
    cut: 'part', shine: '#c8c4be', glasses: true, outfit: 'pea',
    wool: roof, trim: water, cloth: snow, trousers: '#373032', leather: bronze,
  },
  score: [
    [0, 'road'], [3.67, 'screen', .23], [7.11, 'window', .36], [10.61, 'hands', .53],
    [13.41, 'neighbor', .61], [15.79, 'screen', .49], [19.09, 'window', .57],
    [21.79, 'hands', .81], [24.31, 'window', .71], [26.93, 'rest', .53],
    [29.397, 'screen', .41], [33.11, 'road', .33], [36.09, 'hands', .49],
    [38.99, 'window', .59], [41.79, 'hands', .77], [44.13, 'neighbor', .81],
    [46.93, 'window', .57], [49.197, 'rest', .39], [51.49, 'screen', .31],
    [54.67, 'hands', .19], [57.71, 'window', .17], [60.91, 'road'],
  ],
  expression(m, at) {
    const a = first(m.time), b = second(m.time);
    return {
      lean: .009 * a + .019 * b, tilt: .117 * (a - b), pitch: -.061 * b,
      yaw: at === 'hands' ? .127 - .21 * a : 0, smile: .071 - .137 * a - .211 * b,
      lids: .081 * a + .091 * b, brow: .181 * (a - b),
    };
  },
  garment(b, m) {
    m.panel(ink, [[-.071, -.157, .157], [.117, -.149, .149], [.463, -.147, .147]]);
    for (const d of sides) {
      m.seam(water, [[d * .099, -.031], [d * .071, .17], [d * .107, .47]], .0071, .019);
      for (let i = 0; i < 5; i++) m.stud(d * .081, .033 + .091 * i, .013, brass);
    }
    b.place([-.091, .379, m.front(-.091, .379, .031)], [0, -.41, -.087], () => {
      b.rim(gold, [0, 0, 0], .017, .017, .0037, 17);
      b.stroke(gold, [[0, -.014, 0, .0041], [0, -.069, 0, .0031]], 3, 5);
      for (let j = 0; j < 3; j++) b.box(gold, [.007, -.047 - .0093 * j, 0], [.017, .0047, .0047]);
    });
    shawl(b, [paint, water, cream], .187);
  },
  cuff(b, a) {
    turnback(b, a, ink, brass);
    b.on(a.elbow, () => {
      for (let i = 0; i < 3; i++) band(b, i % 2 ? brass : snow, -.141 + .021 * i, .063, .063, .0097);
    });
  },
  build(b, f, item) {
    hoop(b);
    for (const d of sides) {
      const house = f.extra(b, d < 0 ? 'westKey' : 'eastKey', item, [0, 0, 0], () => key(b, d));
      f.extra(b, d < 0 ? 'spark' : 'amber', house, [0, -.051, .0121], () => b.light(1.91, () => {
        for (const s of sides) b.box(glow, [s * .013, 0, 0], [.0093, .0119, .00079]);
      }));
      f.extra(b, d < 0 ? 'gripL' : 'gripR', f.torso, [0, 0, 0], () => {});
    }
  },
  animate(f, m) {
    const { item, westKey, eastKey, spark, amber, gripL, gripR } = f.extras;
    const t = m.time, a = first(t), b = second(t);
    const angle = .266 + .605 * (1.771 * a + 3.19 * b) / 8.11;
    const fireL = 1 - smooth(21.79, 26.93, t), fireR = 1 - smooth(41.79, 46.93, t);
    m.emission = .71 * fireL;
    m.secondEmission = .71 * fireR;
    spark.scale.y = Math.max(.001, fireL);
    amber.scale.y = Math.max(.001, fireR);
    item.position.set(.011 * m.turn * m.ride, .316 + .091 * m.lift, depth(m, .277, .346, .343));
    item.rotation.set(-.413, -.509 * m.turn * m.ride, .037 * sin(.617 * t) * m.motion, 'YXZ');
    for (const d of sides) {
      const key = d < 0 ? westKey : eastKey, grip = d < 0 ? gripL : gripR;
      key.position.set(d * .117 * sin(angle), .117 * cos(angle), 0);
      key.rotation.set(-item.rotation.x + .019 * sin(.73 * t + d * a), -.047 * d * b,
        -.51 * item.rotation.z + .037 * sin(t * 1.91) * m.motion);
      grip.position.set(.117 * d * cos(.193), -.117 * sin(.193), 0).applyQuaternion(item.quaternion).add(item.position);
      grip.quaternion.copy(item.quaternion);
      grip.rotateZ(-d * .193);
      grip.rotateY(-.871 * item.rotation.y);
    }
  },
  hand(a, _item, _m, { gripL, gripR }) {
    const d = a.side, size = a.palmScale ?? 1;
    reach(a, d < 0 ? gripL : gripR, [d * .0123, -.0221, .0056], [-.033 * d * size, -.054 * size, 0],
      [1.974, d * .717, -d * .083], .113);
    curl(a, .908, 1.217, -.032);
  },
};
