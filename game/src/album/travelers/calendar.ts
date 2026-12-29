import { reach } from '../../company/hands';
import { clamp, smooth } from '../../core/math';
import { spectacles } from '../../passengers/portrait';
import { sides, tau, type Sculpt } from '../../passengers/sculpt';
import { band, glint, gold, lapels } from '../../passengers/tailor';
import { curl, depth } from './acting';
import { shawl, turnback } from './needles';
import type { Part } from './part';

const { PI, cos, sin } = Math;
const claret = '#8d2339', scarlet = '#de3730', dark = '#39293b', cream = '#f8e5c3', ink = '#1c394a';
// The pocket book and the roadside boards both show these eight dates.
// Absolute time gives the right sheet even when a seek skips the whole week.
const first = 104.5717248;
const day = 1.6326332;
const end = 117.634;
function turnAt(t: number) {
  const page = t < first ? 0 : t >= end ? 9 : clamp(1 + Math.floor((t - first) / day), 1, 8);
  const since = t - (page === 9 ? end : first + (page - 1) * day);
  return { page, since };
}

// Hand-cut numerals. The outline and the pins stay sharp even if the
// passenger leans close enough to look over Marek's shoulder.
const type: [number, number][][] = [
  [[0, 1], [-.58, .68], [-.6, -.55], [0, -1], [.58, -.63], [.6, .61], [0, 1]],
  [[-.43, .73], [.06, 1], [.06, -1]],
  [[-.54, .55], [-.24, .96], [.42, .9], [.5, .36], [.04, -.23], [-.55, -.95], [.57, -.95]],
  [[-.52, .71], [-.1, 1], [.46, .78], [.44, .34], [-.063, .018], [.45, -.17], [.51, -.65], [.025, -1], [-.51, -.83]],
  [[.28, -1], [.28, 1], [-.62, -.35], [.59, -.35]],
  [[.5, .95], [-.455, .95], [-.505, .101], [.136, .173], [.55, -.222], [.396, -.812], [-.136, -1], [-.52, -.789]],
  [[.446, .849], [.021, 1], [-.42, .524], [-.544, -.433], [-.213, -.955], [.331, -.903], [.524, -.38], [.247, .125], [-.397, .045]],
  [[-.58, .56], [-.54, .95], [.54, .95], [.01, -.051], [-.277, -1]],
  [[0, -.012], [.509, .42], [.389, .882], [-.08, 1], [-.498, .738], [-.407, .256], [.348, -.231],
    [.547, -.714], [.03, -1], [-.469, -.781], [-.456, -.355], [0, -.012]],
  [[-.464, -.872], [.083, -1], [.498, -.483], [.567, .472], [.216, .949], [-.275, .903], [-.538, .377], [-.251, -.113], [.435, -.041]],
];

function print(b: Sculpt, digit: number, x: number, color: string) {
  const path = type[digit];
  b.stroke(color, path.map(([u, v]) => [x + u * .033, -.076 + v * .034, .0027, .0046]),
    (path.length - 1) * 4, 6, .55);
  if (digit === 1) b.box(color, [x, -.11, .0028], [.032, .006, .002]);
}

function ice(b: Sculpt, tint: string) {
  for (let j = 0; j < 6; j++) b.place([0, 0, 0], [0, 0, j * PI / 3], () => {
    b.box(tint, [0, .018, 0], [.0026, .037, .002]);
    for (const d of sides) b.place([d * .0043, .027, 0], [0, 0, -d * .79], () =>
      b.box(tint, [0, 0, 0], [.0026, .013, .002]));
  });
}

function cover(b: Sculpt) {
  b.box(ink, [0, -.077, .002], [.128, .124, .002]);
  b.bead(scarlet, [-.024, -.052, .004], [.021, .021, .0018], 21);
  for (let i = 0; i < 4; i++) {
    const x = i * .031 - .046;
    const height = .056 + .039 * cos(i * 2.118) ** 2;
    b.grid(i % 2 ? '#75a9ac' : '#427777', 2, 2, (u, v) =>
      [x + (u - .5) * .038 * (1 - v), -.139 + v * height, .0053 + i * .0003], false, true);
  }
  b.grid(cream, 24, 2, (u, v) =>
    [(u - .5) * .129, -.139 + (.038 + .006 * cos(u * 5.7)) * v, .0071], false, true);
  for (let i = 0; i < 21; i++) {
    b.bead(cream, [.058 * sin(i * 2.39), -.065 + .041 * cos(i * 1.59), .008], .0008 + .0006 * (i % 2), 5);
  }
}

export const calendar: Part = {
  name: 'Marek Vale',
  seed: 1813,
  style: {
    scale: 1.003, head: [.762, .785, .755], breadth: .943, hunch: .071, seed: 6.031,
    skin: {
      base: '#e3a880', flush: '#c86951', crease: '#85403c', lips: '#a45147', hair: '#958179', iris: '#577780',
      jaw: 1.023, aperture: .369, slant: -.066, arch: -.071, smile: .003, nose: .045,
      noseTip: -.045, brow: .011, mature: true, beard: .27, detail: true,
    },
    cut: 'cropped', shine: '#eddeba', outfit: 'pea',
    wool: '#9f303e', trim: '#5f2635', cloth: '#eed7ab', trousers: '#3b414a', leather: '#392838',
  },
  score: [
    [0, 'screen'], [5.48, 'hands', .35], [8, 'window', .44], [11.26, 'screen'],
    [16.77, 'road'], [19.04, 'window', .2], [23.24, 'screen'], [28.95, 'hands', .7, .8],
    [32.89, 'screen', .31], [38.57, 'window', .74], [42.62, 'neighbor', .58],
    [44.37, 'hands', .8, .76], [48.28, 'screen', .07], [54.75, 'window'],
    [61.26, 'hands', .41, .18], [64.47, 'screen', .15], [69.58, 'window'], [74.28, 'screen'],
    [78.03, 'hands', .61, .79], [83.21, 'rest', .35], [84.86, 'road', .04], [89.18, 'screen'],
    [95.38, 'window', .47], [99.07, 'neighbor', .33], [101.3, 'hands', .92, .64],
    [105, 'hands', 1, .91], [107.92, 'window', .97, .73], [109.63, 'hands', .98, .92],
    [112.8, 'neighbor', .94, .77], [114.29, 'hands', .97, .89], [116.12, 'window', 1, .74],
    [117.62, 'hands', .87, .2], [119.81, 'road', .31], [122.1, 'screen'], [127.22, 'window', .16],
    [131.75, 'rest', .3], [133.31, 'window'],
  ],
  expression(m, at) {
    const { page, since } = turnAt(m.time);
    const read = at === 'hands' ? 1 : 0;
    const flick = page ? sin(PI * smooth(0, .73, since)) : 0;
    const blank = smooth(end, end + .48, m.time);
    return {
      pitch: .046 * flick - .042 * read, tilt: .06 * read,
      lids: .19 * read + .13 * blank, brow: .209 * flick + .19 * blank,
      smile: -.28 * blank, lean: -.021 * read,
    };
  },
  garment(b, m, s) {
    lapels(m, s.trim, '#c07563', '#2c4057', true);
    for (const d of sides) {
      for (let k = 0; k < 3; k++) m.stud(.069 * d, .127 + .083 * k, .0144, '#bd8d4f');
      m.panel(s.trim, [[.104, d * .098, d * .164], [.136, d * .098, d * .167]], .01);
      m.seam('#d8896c', [[d * .103, .127], [d * .144, .13], [d * .165, .131]], .0017, .024);
    }
    shawl(b, ['#e4d7b7', '#bb9577', '#a33f3f']);
    b.place([-.114, .405, m.front(-.114, .405, .023)], [.19, .67, .21], () => b.metal(() => {
      b.bead(ink, [0, 0, 0], [.041, .041, .006], 14);
      b.rim(gold, [0, 0, -.004], .041, .041, .0022, 18);
      b.place([0, 0, -.008], [0, 0, .08], () => ice(b, glint));
    }));
  },
  cuff(b, arm, s) {
    turnback(b, arm, dark, '#c99a64');
    b.on(arm.upper, () => {
      for (let k = 0; k < 2; k++) band(b, k ? s.trim : '#e2c497', -.124 - .019 * k, .072, .073, k ? .021 : .008, .004);
    });
  },
  crown(b, _f, s) {
    for (const d of sides) spectacles(b, d, .072, .001, .057);
    // A herringbone wool cap. The red band is slipped over a stiff
    // cardboard lining and clamped down by a pair of rivets.
    b.place([0, -.021, .005], [.092, 0, .071], () => {
      b.grid(dark, 64, 12, (u, v, i, j) => {
        const a = u * tau;
        const r = .218 + .029 * sin(PI * v ** .67) - .211 * v ** 3;
        const thread = (i + Math.abs(j % 4 - 2)) % 5;
        return [r * sin(a), .106 + .213 * v, r * (-cos(a)) + v * .047, .61 + .34 * v,
          thread === 1 ? '#7d5655' : '#493747'];
      }, true);
      band(b, s.trim, .139, .245, .241, .069);
      band(b, '#c77553', .137, .246, .241, .005);
      for (const d of sides) b.metal(() => b.bead(gold, [d * .23, .137, -.072], .015));
      b.bead(dark, [0, .318, .047], [.028, .011, .027], 8);
      // Slightly curved peak with a stitched lower facing. At head
      // height a neighbour can see both the underside and the crown.
      const peak = (u: number, v: number) => {
        const a = (u - .5) * 2.51;
        return [sin(a) * (.232 + v * .009), .111 - .024 * v - .013 * sin(a) ** 2, -cos(a) * (.212 + v * .09)];
      };
      for (const d of sides) b.grid(d > 0 ? s.trim : dark, 27, 4, (u, v) => {
        const [x, y, z] = peak(u, v);
        return [x, y + d * .0026, z, .72 + .28 * v];
      }, false, d > 0);
      b.stroke('#8e4e45', Array.from({ length: 14 }, (_, i) => {
        const [x, y, z] = peak(i / 13, 1);
        return [x, y, z, .0042];
      }), 27, 5);
    });
  },
  build(b, f, item) {
    b.box(claret, [0, -.006, -.008], [.161, .202, .024]);
    b.box(cream, [0, -.01, .005], [.149, .161, .013]);
    b.box(scarlet, [0, -.099, .006], [.158, .012, .007]);
    for (const d of sides) {
      b.place([.048 * d, .069, .006], [0, PI / 2, 0], () =>
        b.metal(() => b.rim(gold, [0, 0, 0], .024, .019, .0033, 16)));
      b.box(gold, [d * .073, -.098, -.009], [.016, .018, .026]);
    }
    b.place([0, -.006, -.021], [0, 0, 0], () => b.metal(() => ice(b, glint)));
    for (let page = 0; page < 10; page++) {
      const date = page ? 23 + page : 0;
      f.extra(b, 'page' + date, item, [0, .07, .015], () => {
        b.box('#fff1d8', [0, -.077, 0], [.145, .158, .003]);
        if (!date) cover(b);
        else if (date <= 31) {
          const tint = date === 31 ? scarlet : ink;
          print(b, Math.floor(date / 10), -.029, tint);
          print(b, date % 10, .029, tint);
          for (const d of sides) b.box(claret, [0, -.076 + d * .056, .002], [.12, .002, .001]);
          for (let i = 0; i < 7; i++) b.box(i === page % 7 ? scarlet : '#92715a',
            [i * .015 - .045, -.144, .002], [.01, .004, .001]);
        }
      });
    }
  },
  animate(f, m) {
    const { item } = f.extras;
    const { page, since } = turnAt(m.time);
    const flip = m.motion < .5 ? 1 : smooth(0, .49, since);
    item.position.set(0, .242 + .137 * m.lift, depth(m, .27, .301, .353));
    item.rotation.set(-.573 + .134 * m.lift, -.044 - .451 * m.turn * m.lift,
      -.054 + .043 * m.touch + .03 * m.motion * sin(m.time));
    for (let i = 0; i < 10; i++) {
      const leaf = f.extras['page' + (i ? 23 + i : 0)];
      const old = i === page - 1 && flip < 1;
      leaf.scale.setScalar(i === page || old ? 1 : 0);
      leaf.rotation.x = old ? -tau * flip : 0;
      leaf.position.z = old ? .021 - .021 * flip : .015;
    }
  },
  hand(arm, item, m) {
    const d = arm.side, s = arm.palmScale ?? 1;
    const { page, since } = turnAt(m.time);
    const flick = d > 0 && page ? m.motion * sin(PI * smooth(0, .53, since)) : 0;
    const mark = d > 0 ? .54 * m.touch : 0;
    reach(arm, item, [d * (.0968 + .007 * flick + .007 * mark), -.034 + .053 * flick + .021 * mark, .007 + .041 * flick],
      [-d * .027 * s, -.057 * s, -.013 * s], [2.562 + .16 * mark, d * .157, d * .16], .081);
    curl(arm, .311 + .045 * mark, .284 - .45 * mark - .21 * flick, .13 + .052 * flick);
  },
};
