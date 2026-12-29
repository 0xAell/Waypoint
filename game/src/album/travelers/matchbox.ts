import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import { lock } from '../../passengers/portrait';
import { sides, tau, type Sculpt } from '../../passengers/sculpt';
import { band, glint, gold } from '../../passengers/tailor';
import { curl, depth } from './acting';
import { turnback } from './needles';
import type { Part } from './part';

const { cos, sin, PI } = Math;
const paper = '#f6d5a1', pine = '#12363b', lichen = '#376057', fir = '#205054';
const orange = '#ff762a', red = '#c63a27', ash = '#3b2730', tin = '#e8cc9b';

const fire = (t: number) =>
  smooth(17.53, 38.67, t) * (1 - smooth(46.51, 61.73, t)) +
  smooth(91.1, 111.26, t) * (1 - smooth(124.49, 143.53, t));
const forest = (t: number) => smooth(121.49, 130.86, t) * (1 - smooth(141.31, 153.971, t));
const morning = (t: number) => smooth(146.31, 161.83, t);
const slide = (t: number) => .043 * fire(t) + .017 * forest(t) + .091 * smooth(146.1, 156.32, t);

// The tree is scored down the centre like a theatre flat. Its two faces
// catch different light when the paper springs away from the label.
function tree(b: Sculpt, x: number, height: number, width: number, dye: string) {
  for (let i = 0; i < 3; i++) {
    const y = height * (.1 + i * .24);
    const w = width * (1 - i * .189);
    b.grid(dye, 2, 1, (u, v) => [
      x + w * (u - .5) * (1 - v), y + height * .42 * v,
      .001 + (.0024 * sin(PI * u) + .0017 * i) * (1 - v), .71 + u * .38,
    ], false, true);
  }
}

function soup(b: Sculpt) {
  const porcelain = '#fff1d3';
  b.loft(porcelain, [[0, .014, .014], [.004, .019, .019], [.011, .025, .025],
    [.022, .031, .031], [.025, .032, .032], [.026, .03, .03], [.024, .029, .029], [.009, .021, .021]], 24);
  band(b, red, .022, .0318, .0318, .0038, 0, .0011);
  band(b, red, .0174, .0296, .0296, .0015, 0, .0008);
  b.bead('#e47935', [0, .022, 0], [.0293, .0022, .0293], 22);
  for (let i = 0; i < 10; i++) {
    const a = i * 2.3999, r = .005 + .00186 * i;
    b.bead(i % 2 ? '#8ea34e' : '#ffe9a2', [r * sin(a), .024, r * cos(a)], [.0034, .0013, .0026], 6);
  }
  b.metal(() => {
    b.stroke('#bec9c8', [[.012, .023, -.004, .0021], [.027, .031, -.009, .0018],
      [.044, .046, -.014, .0026]], 5, 5);
    b.bead('#dde9e0', [.044, .046, -.014], [.0028, .0052, .0023], 7, -.626);
  });
}

function sleeve(b: Sculpt) {
  // Four sides of a paper sleeve. The exposed end really is hollow.
  for (const d of sides) {
    b.box(paper, [0, 0, .025 * d], [.166, .122, .004]);
    b.box('#a35836', [0, d * .059, 0], [.166, .004, .049]);
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < 24; i++)
        b.box('#e7b484', [-.077 + i * .0066 + k % 2 * .0026, d * .061, k * .011 - .0165], [.0039, .001, .005]);
    }
  }
  b.box(red, [0, 0, .0272], [.157, .115, .0019]);
  b.box(paper, [0, 0, .0282], [.151, .109, .0015]);
  b.box('#477578', [0, 0, .0292], [.146, .103, .0012]);
  b.box(pine, [0, -.041, .0324], [.146, .021, .003]);
  b.rim(paper, [.016, .019, .031], .027, .027, .00081, 34);
  for (let i = 0; i < 32; i++) b.place([.016, .019, .031], [0, 0, i * tau / 32], () =>
    b.box(paper, [0, .0294, 0], [.00062, .0034, .001]));
  for (let i = 0; i < 11; i++) b.grid(lichen, 1, 1, (u, v) => [
    -.066 + i * .0132 + (u - .5) * .014 * (1 - v), -.041 + v * (.037 + .016 * cos(i * 2.34)), .0318,
  ], false, true);
  // A spent match tucked into a loop on the back. The head has cooled.
  b.box(pine, [0, 0, -.027], [.14, .088, .0023]);
  b.place([0, 0, -.034], [0, 0, .57], () => {
    b.box('#cb9251', [-.009, 0, 0], [.113, .006, .006]);
    b.box(ash, [.046, 0, 0], [.027, .0064, .007]);
    b.bead('#34272a', [.063, 0, 0], [.0093, .0058, .006], 8);
    for (const d of sides) b.box('#eb9a52', [d * .031, 0, -.001], [.01, .026, .013]);
  });
}

export const matchbox: Part = {
  name: 'Lev Rowan',
  seed: 4639,
  lamp: '#ff7943',
  style: {
    scale: 1.021, head: [.76, .786, .748], breadth: .972, hunch: .057, seed: 8.142,
    skin: {
      base: '#e2a076', flush: '#da7453', crease: '#933f2e', lips: '#a04d3c', hair: '#98472b',
      iris: '#65836c', jaw: 1.061, aperture: .377, slant: -.058, arch: -.086, smile: .002,
      nose: .041, noseTip: -.026, brow: .012, beard: .47, freckles: true, detail: true,
    },
    cut: 'fade', shine: '#f4af64', outfit: 'cardigan',
    wool: '#365552', trim: '#a03625', cloth: '#f5dcb5', trousers: '#4b4044', leather: '#50332c',
  },
  score: [
    [0, 'screen'], [6.91, 'hands', .34], [10.2, 'window', .31], [13.76, 'screen', .17],
    [17.48, 'hands', .56, .76], [20.82, 'window', .68], [25.42, 'screen', .42, .36],
    [30.07, 'hands', .87, .89], [34.12, 'neighbor', .95], [36.34, 'window', .91, .63],
    [38.93, 'hands', .99, .87], [42.24, 'screen', .53], [46.51, 'window', .39],
    [51.82, 'hands', .34], [56.29, 'screen', .16], [61.72, 'rest', .08],
    [65.1, 'window'], [70.17, 'screen'], [74.22, 'road'], [77.03, 'hands', .45, .39],
    [81.56, 'neighbor', .4], [83.17, 'screen', .21], [87.73, 'window', .44],
    [91.1, 'hands', .66, .82], [96.46, 'screen', .71], [100.47, 'window', .75],
    [104.68, 'hands', .97, .79], [109.31, 'road', .8], [111.27, 'window', .68],
    [115.97, 'screen', .48], [120.62, 'hands', .91, .64], [123.87, 'window', .9],
    [127.79, 'hands', 1, .94], [131.81, 'neighbor', .99, .31], [134.22, 'hands', .97, .14],
    [137.31, 'window', .88], [141.37, 'screen', .52], [146.3, 'hands', .69, .66],
    [150.11, 'window', .82, .3], [154.4, 'hands', .91, .27], [158.1, 'neighbor', .98],
    [160.09, 'hands', 1, .86], [164.4, 'screen', .79], [168.47, 'hands', .57],
    [172.58, 'window', .47], [176.35, 'rest', .32], [180.63, 'road', .2],
  ],
  expression(m) {
    const t = m.time;
    const sleepy = smooth(54, 61, t) * (1 - smooth(64, 68, t)) +
      smooth(169, 176, t) * (1 - smooth(180, 184, t));
    const surprise = forest(t) + morning(t) * (1 - smooth(165, 171, t));
    return {
      lids: .59 * sleepy, lean: -.037 * sleepy, pitch: -.126 * sleepy,
      tilt: .109 * sleepy - .058 * surprise, brow: .287 * surprise,
      smile: .26 * surprise - .1 * fire(t),
    };
  },
  garment(b, m, s) {
    // Fir-green work coat, lined with red flannel. The collar is built
    // up with individual tufts along the two exposed edges.
    m.panel(red, [[.128, 0, 0], [.258, -.083, .083], [.416, -.139, .139], [.548, -.105, .105]]);
    for (let j = 0; j < 7; j++) {
      const y = .223 + .048 * j, w = .044 + .058 * Math.min(1, j * .41);
      m.seam('#732b2a', [[-w, y], [0, y - .003], [w, y]], .0064, .014);
      m.seam('#e38754', [[-w, y + .008], [0, y + .006], [w, y + .008]], .0013, .016);
    }
    for (const d of sides) {
      m.seam('#6b2f2b', [[.036 * d, .226], [.035 * d, .38], [.035 * d, .533]], .007, .014);
      m.seam('#d8945d', [[.045 * d, .235], [.045 * d, .37], [.046 * d, .531]], .0016, .019);
      m.panel(pine, [[.127, .011 * d, .056 * d], [.206, .038 * d, .095 * d],
        [.32, .071 * d, .118 * d], [.443, .102 * d, .176 * d], [.509, .074 * d, .153 * d]]);
      for (let i = 0; i < 20; i++) {
        const y = .178 + .0183 * i;
        const x = (.031 + .077 * sin(i * .062) + .002 * sin(3 * i)) * d;
        b.bead(i % 3 ? s.cloth : '#d5b687', [x, y, m.front(x, y, .027)], [.022, .019, .011], 7, .2 * d);
      }
      m.panel(s.leather, [[.034, .096 * d, .161 * d], [.059, .059 * d, .164 * d], [.142, .063 * d, .168 * d]]);
      m.seam('#c0875f', [[.07 * d, .139], [.124 * d, .112], [.162 * d, .131]], .0023, .016);
      m.stud(.119 * d, .105, .0083);
    }
    b.loft(s.trim, [[.5, .11, .134], [.519, .158, .149], [.554, .168, .137],
      [.584, .146, .122], [.592, .111, .101], [.603, .079, .077]], 28);
    band(b, '#922c21', .561, .168, .137, .012, 0, .007);
    for (let i = 0; i < 3; i++) m.stud(0, .012 + .061 * i, .014, '#bb7542');
  },
  cuff(b, a, s) {
    turnback(b, a, '#ddd1a8', s.leather);
    b.on(a.upper, () => {
      b.place([a.side * .068, -.141, .002], [0, -a.side * PI * .5, .047], () => {
        b.bead(pine, [0, 0, 0], [.043, .053, .012], 16);
        b.rim(tin, [0, 0, -.007], .037, .046, .002, 17);
        b.bead(orange, [.01, .017, -.011], [.013, .013, .002], 9);
        b.place([0, -.029, -.013], [0, PI, 0], () => tree(b, 0, .055, .042, paper));
      });
      band(b, s.leather, -.259, .074, .078, .019, .003, .006, 15);
    });
  },
  crown(b, _f, s) {
    // Soft curls coming out from a pair of carved wooden ear warmers.
    const h = s.skin.hair;
    for (let i = 0; i < 10; i++) {
      const a = (i - 4.5) * .26, x = .168 * sin(a), z = -.131 * cos(a);
      const tuft = .018 * sin(2.49 * i);
      lock(b, h, s.shine, [[x * .7, .197, .051, .019], [x * .97, .244 - .053 * a ** 2, z * .17, .041],
        [x + .018, .227 + tuft - .039 * a ** 2, z, .046], [x - .018, .151 - .025 * sin(i * 2.39), z * 1.22, .029],
        [x - .043 + tuft, .143 - .027 * sin(i * 2.57), z * 1.28, .0019]]);
    }
    b.stroke(s.leather, Array.from({ length: 18 }, (_, j) => {
      const a = PI * j / 17;
      return [.219 * cos(a), .255 * sin(a) + .012, .029, .017];
    }), 24, 7);
    for (const d of sides) {
      lock(b, h, s.shine, [[d * .148, .12, -.073, .028], [d * .156, .038, -.071, .029],
        [d * .158, -.032, -.073, .021], [d * .149, -.061, -.081, .002]]);
      b.place([.205 * d, -.002, .012], [.106, -d * PI / 2, 0], () => {
        b.bead(paper, [0, 0, 0], [.084, .088, .049], 16);
        b.bead('#a7683f', [0, 0, -.031], [.067, .069, .038], 19);
        for (let i = 0; i < 3; i++) {
          const r = .034 + i * .011;
          b.rim(i === 2 ? glint : '#75452a', [0, 0, -.065 + i * .005], r, r, .0027, 22);
        }
        b.metal(() => b.bead(gold, [0, 0, -.068], [.016, .016, .005], 12));
      });
    }
  },
  build(b, f, item) {
    sleeve(b);
    f.extra(b, 'spark', item, [.016, .019, .031], () => b.light(1.23, () =>
      b.bead(orange, [0, 0, 0], [.024, .024, .001], 24)));
    f.extra(b, 'firs', item, [0, -.037, .034], () => {
      for (let i = 0; i < 7; i++) tree(b, (i - 3) * .02, .048 + .019 * sin(1.3 * i + .9), .026, i % 3 ? pine : fir);
    });
    const tray = f.extra(b, 'tray', item, [0, 0, 0], () => {
      b.box(paper, [-.085, 0, 0], [.006, .118, .048]);
      b.box('#a3734d', [-.087, 0, 0], [.004, .054, .012]);
      b.box('#935437', [-.002, 0, -.019], [.16, .112, .005]);
      for (const d of sides) b.box(tin, [-.002, .055 * d, .002], [.16, .004, .042]);
    });
    f.extra(b, 'matches', tray, [0, 0, 0], () => {
      for (let i = 0; i < 8; i++) {
        const y = (i - 3.5) * .012, z = .0047 * sin(i * 2.71);
        b.box(paper, [.001, y, z], [.13, .0053, .0056]);
        b.bead(i === 1 ? ash : red, [-.068, y, z], [.008, .0058, .0051], 6);
      }
    });
    const bowl = f.extra(b, 'breakfast', tray, [-.039, -.021, .012], () => soup(b));
    f.extra(b, 'steam', bowl, [0, .024, 0], () => {
      for (const d of sides) b.stroke(paper, [[.008 * d, .004, .002, .00043], [.014 * d, .014, -.002, .001],
        [.005 * d, .025, -.005, .0011], [.008 * d, .035, -.002, .0002]], 10, 4);
    });
  },
  animate(f, m) {
    const { item, firs, tray, spark, matches, breakfast, steam } = f.extras;
    const t = m.time, open = slide(t);
    m.emission = .26 + .7 * fire(t) + .37 * forest(t) + .18 * morning(t);
    tray.position.x = -open;
    spark.scale.setScalar(.83 + .194 * fire(t));
    firs.rotation.x = .031 + forest(t) * .812;
    firs.scale.y = 1 + forest(t) * .87;
    matches.scale.y = matches.scale.z = 1 - smooth(146.1, 150.4, t);
    breakfast.scale.setScalar(smooth(151.3, 161.61, t));
    breakfast.rotation.x = .68 * morning(t);
    steam.rotation.y = .21 + .51 * m.motion * sin(t * 1.54);
    steam.scale.y = .83 + .22 * m.motion * sin(t * 1.13);
    item.position.set(.53 * open + m.turn * (.019 - .019 * m.lift), .245 + .183 * m.lift,
      depth(m, .272, .323, .319));
    item.rotation.set(-.641 + .175 * m.lift, -.032 - .492 * m.turn * m.lift, .057 - .086 * m.touch);
  },
  hand(a, item, m) {
    const d = a.side, s = a.palmScale ?? 1;
    const pull = d < 0 ? slide(m.time) : 0;
    const mark = d > 0 ? m.touch : 0;
    reach(a, item, [d * (d > 0 ? .103 : .107) - pull, -.024 + .031 * mark, .008],
      [-d * .029 * s, -.055 * s, -.013 * s], [2.539 + .03 * mark, d * .156, d * .191], .078);
    curl(a, .382, .307 - .298 * mark, .183);
  },
};
