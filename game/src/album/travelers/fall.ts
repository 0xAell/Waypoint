import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import { sides, tau, type Sculpt } from '../../passengers/sculpt';
import { band, glint, gold } from '../../passengers/tailor';
import { curl, depth } from './acting';
import { turnback } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const orange = '#df6334', ember = '#ff9941', blue = '#89e4ff', foil = '#d9ddd6', rust = '#ce7637';
const navy = '#181934', ink = '#100f21', dye = '#34334c', ash = '#6b778d', hide = '#622f26';
const fall = (t: number) => smooth(135.61, 158.13, t) * (1 - smooth(164.61, 180.53, t));
const home = (t: number) => smooth(211.31, 241.17, t);

function wings(b: Sculpt) {
  b.bead(foil, [0, 0, 0], [.0043, .009, .0013], 11);
  b.bead(blue, [0, .003, -.0011], [.0021, .0027, .0007], 8);
  for (const d of sides) {
    b.stroke(foil, [[0, .002, 0, .0029], [.011 * d, .003, 0, .0021], [.019 * d, .009, 0, .00041]], 7, 5);
    b.stroke(foil, [[0, -.003, 0, .0027], [.011 * d, -.0019, 0, .00069]], 3, 5);
    b.bead(orange, [d * .017, .0073, 0], .0017, 6);
  }
}

function housing(b: Sculpt) {
  b.box(hide, [0, 0, 0], [.13, .138, .038]);
  b.box(navy, [0, 0, .019], [.121, .129, .0019]);
  b.box(ink, [0, 0, -.019], [.113, .121, .0014]);
  for (const d of sides) {
    for (const s of sides) {
      b.box(rust, [d * .059, s * .063, 0], [.0124, .0124, .039]);
      b.bead(gold, [d * .059, s * .063, .019], .0037, 7);
      b.bead(gold, [d * .059, s * .063, -.019], .0037, 7);
    }
    for (let j = -8; j <= 8; j++) {
      b.box(rust, [d * .05, j * .0067, -.0201], [.0015, .0041, .0012]);
      b.box(rust, [j * .0058, d * .054, -.0201], [.0039, .0015, .0012]);
    }
    b.stroke(gold, [[d * .021, .065, .018, .0037], [d * .024, .069, .032, .0042]], 5, 7);
  }
  b.stroke(rust, [[-.046, .069, .032, .0049], [.046, .069, .032, .0049]], 4, 9);
  b.place([0, 0, -.021], [0, 0, -.19], () => wings(b), [2.19, 2.19, 1]);
  for (const r of [.0563, .0543, .0389]) b.metal(() => b.rim(gold, [0, 0, .0211], r, r, .0014, 41));
  b.bead(ink, [0, 0, .02], [.053, .053, .0016], 29);
  for (let j = 0; j < 24; j++) {
    const a = j * tau / 24;
    b.place([.046 * sin(a), .046 * cos(a), .0223], [0, 0, -a], () => b.light(.929, () =>
      b.box(blue, [0, 0, 0], [j % 3 ? .0012 : .0023, j % 3 ? .0057 : .0111, .0014])));
  }
  for (let j = 0; j < 8; j++) b.place([0, 0, .0221], [0, 0, j * PI / 4], () => {
    for (const s of sides) b.grid(s < 0 ? ash : dye, 1, 1, (u, v) =>
      [s * u * .007 * (1 - v), .006 + (j % 2 ? .017 : .031) * v, .00081 * (1 - u)], false, s > 0);
  });
}

function picture(b: Sculpt) {
  // Inner face looks down when closed. The two people in the photograph
  // wear the same brim as the pilot. A third shadow crosses only once.
  b.box(hide, [0, -.066, .0026], [.111, .132, .0052]);
  b.place([0, -.133, 0], [0, 0, PI], () => {
    b.box(foil, [0, -.067, 0], [.104, .119, .0016]);
    b.light(.67, () => b.grid('#ffaa57', 9, 11, (u, v) =>
      [.094 * (u - .5), -.111 + .097 * v, -.001, .95 + .137 * cos(v * PI),
        v > .9 ? '#bd512a' : v < .36 ? rust : '#ffb761']));
    b.light(1.11, () => b.bead(glint, [-.028, -.039, -.0014], [.012, .012, .00061], 21));
    for (const d of sides) {
      const x = d * .0179, y = -.069 + .0041 * d;
      b.bead(ink, [x, y, -.0017], [.0123, .0161, .0012], 13);
      b.bead(ink, [x, -.096, -.0021], [.0213, .0197, .0013], 13);
      b.box(ink, [x, y + .0121, -.0027], [.0389, .0032, .0021]);
      b.box(ink, [x, y + .0149, -.0027], [.0219, .0069, .0022]);
      b.stroke(rust, [[d * .011, y - .016, -.0035, .0011], [d * .023, y - .018, -.0037, .0014],
        [d * .037, y - .03, -.0035, .00079]], 7, 5);
    }
    b.box(foil, [0, -.117, -.0041], [.104, .015, .0011]);
  });
  b.place([0, -.064, .0053], [0, PI, 0], () => {
    b.rim(gold, [0, 0, 0], .041, .041, .0021, 31);
    wings(b);
  }, [1, 1, 1.21]);
  for (const d of sides) for (let j = -6; j <= 6; j++) b.box(rust,
    [d * .049, -.066 + j * .0091, .0057], [.0021, .0053, .0017]);
}

export const pilot: Part = {
  name: 'Dane Finch',
  seed: 1159,
  lamp: blue,
  secondLamp: ['photograph', ember],
  style: {
    scale: 1.017, head: [.789, .807, .797], breadth: .968, hunch: .071, seed: 6.117,
    skin: {
      base: '#9e6644', flush: '#a9493b', crease: '#612a24', lips: '#913537', hair: '#44323a', iris: '#38616b',
      jaw: 1.119, aperture: .397, slant: -.076, arch: .029, nose: .057, noseTip: -.031, mature: true,
      beard: .37, brow: .0131, detail: true,
    },
    cut: 'workcap', shine: '#d7c5ac', glasses: true, outfit: 'quilt',
    wool: navy, trim: rust, cloth: navy, trousers: '#302c40', leather: hide,
  },
  score: [
    [0, 'road'], [6.71, 'screen', .19], [10.91, 'hands', .37], [15.62, 'window', .26],
    [19.03, 'road', .21], [23.17, 'screen', .37], [26.39, 'window', .44],
    [28.91, 'hands', .51], [32.31, 'road', .67], [35.11, 'hands', .72, .79],
    [38.61, 'window', .76, .98], [41.79, 'neighbor', .77, .71], [43.69, 'hands', .86, .37],
    [47.11, 'screen', .53], [51.27, 'window', .49], [55.83, 'hands', .65],
    [58.41, 'screen', .55], [63.41, 'road', .39], [67.31, 'window', .57],
    [70.11, 'hands', .69, .33], [73.67, 'screen', .59], [78.19, 'neighbor', .74],
    [80.31, 'window', .77], [85.41, 'hands', .64], [88.41, 'road', .52],
    [92.13, 'screen', .39], [96.11, 'rest', .24], [98.91, 'window', .39],
    [103.27, 'hands', .62], [107.19, 'road', .65], [110.91, 'screen', .53],
    [115.91, 'window', .37], [121.31, 'hands', .46], [124.17, 'rest', .35],
    [127.31, 'window', .29], [131.31, 'screen', .41], [135.61, 'hands', .57],
    [139.11, 'window', .47], [143.31, 'road', .45], [147.33, 'hands', .72],
    [151.31, 'screen', .74], [154.61, 'window', .83], [158.13, 'hands', .91, .43],
    [161.51, 'neighbor', .88, .63], [164.61, 'window', .73, .29], [168.47, 'hands', .84],
    [171.83, 'road', .72], [176.71, 'screen', .59], [180.53, 'hands', .47],
    [184.61, 'window', .39], [189.11, 'road', .23], [193.61, 'rest', .11],
    [196.41, 'screen', .23], [200.49, 'neighbor', .37], [203.71, 'hands', .47],
    [207.31, 'window', .39], [211.31, 'hands', .53, .54], [215.71, 'screen', .51, .61],
    [219.71, 'window', .44, .69], [225.91, 'road', .33, .79], [230.61, 'hands', .43, .88],
    [234.79, 'rest', .37, .91], [238.31, 'hands', .51, .63], [241.17, 'window', .47],
    [246.31, 'screen', .31], [250.47, 'neighbor', .23], [252.71, 'road', .11],
    [255.73, 'window'],
  ],
  expression(m, at) {
    const eclipse = fall(m.time), back = home(m.time);
    return {
      lean: .031 * eclipse, pitch: at === 'window' ? .117 * eclipse : -.061 * back,
      tilt: -.079 * m.touch, yaw: at === 'hands' ? .061 * m.touch : .043 * eclipse,
      smile: -.217 * eclipse + .147 * back, brow: .263 * eclipse - .092 * back,
      lids: .124 * eclipse + .137 * back,
    };
  },
  garment(b, m) {
    // The knotted foil shawl packs inside the orange rescue webbing.
    for (const d of sides) {
      m.seam(ash, [[.061 * d, -.039], [.057 * d, .079], [.061 * d, .391], [.111 * d, .539]], .041, .01);
      m.seam(foil, [[.061 * d, -.039], [.057 * d, .079], [.061 * d, .391], [.111 * d, .539]], .0061, .051);
      m.seam(orange, [[.119 * d, -.061], [.097 * d, .089], [.106 * d, .393], [.151 * d, .503]], .0231, .024);
      m.seam(gold, [[.12 * d, -.061], [.107 * d, .091], [.117 * d, .397], [.161 * d, .499]], .0021, .049);
      m.stud(.109 * d, .307, .019, navy);
      m.stud(.109 * d, .307, .011, gold);
      for (let i = 0; i < 5; i++) m.seam(ink, [[d * .078, .113 + i * .013], [d * .126, .109 + i * .013]], .0041, .049);
    }
    b.loft(navy, [[.451, .149, .143], [.491, .173, .157], [.563, .137, .129], [.597, .112, .091]], 26);
    b.metal(() => b.grid(foil, 72, 13, (u, v, i, j) => {
      const a = u * tau, fold = sin(a * 17 + 3.61 * v) + cos(a * 9 - 1.39 * v);
      return [(.214 - .069 * v + .0039 * fold) * sin(a), .497 + .113 * v - .013 * cos(a) + .0061 * fold,
        -(.168 - .049 * v - .0057 * fold) * cos(a), .621 + .183 * fold, j < 2 || i % 16 === 0 ? ash : foil];
    }, true));
    band(b, hide, .487, .213, .172, .031);
    band(b, rust, .487, .214, .173, .0071);
    b.place([0, .477, -.178], [0, 0, 0], () => wings(b), [2.31, 2.31, 2.31]);
  },
  crown(b) {
    b.place([.013, .181, -.225], [.11, -.1, .047], () => {
      b.bead(navy, [0, 0, 0], [.0561, .0367, .011], 15);
      b.place([0, 0, -.011], [0, 0, 0], () => wings(b), [2.13, 2.13, 2.13]);
    });
  },
  cuff(b, a) {
    turnback(b, a, ash, foil);
    b.on(a.elbow, () => {
      band(b, orange, -.112, .067, .067, .061);
      for (const d of sides) band(b, foil, -.111 + d * .016, .069, .069, .0091);
    });
  },
  build(b, f, item) {
    housing(b);
    f.extra(b, 'compass', item, [0, 0, .0257], () => {
      b.light(1.17, () => {
        for (const d of sides) b.stroke(d < 0 ? blue : ember,
          [[0, 0, 0, .0079], [0, d * .009, 0, .0061], [0, d * .0431, 0, .00079]], 7, 6);
      });
      b.bead(gold, [0, 0, .0033], [.0087, .0087, .0039], 11);
      b.bead(hide, [0, 0, .0067], [.0049, .0049, .0011], 8);
    });
    const lid = f.extra(b, 'photograph', item, [0, .069, .0367], () => picture(b));
    f.extra(b, 'reflection', lid, [0, -.096, -.0033], () => b.light(.49, () => wings(b)));
  },
  animate(f, m) {
    const { item, compass, photograph, reflection } = f.extras;
    const t = m.time, fail = smooth(28.91, 32.31, t) * (1 - home(t));
    const open = smooth(36.11, 41.79, t) * (1 - home(t));
    m.emission = .161 + .139 * fail;
    m.secondEmission = .153 + .39 * open + .127 * fall(t);
    compass.rotation.z = .391 + fail * (.79 * sin(1.157 * t) + .61 * sin(2.413 * t) + .331);
    photograph.rotation.x = -2.371 * open;
    photograph.scale.y = .961;
    reflection.scale.setScalar(Math.max(.001, fall(t)));
    reflection.position.x = .061 * (.5 - smooth(135.61, 180.53, t));
    reflection.rotation.z = PI - .413 + .81 * smooth(135.61, 180.53, t);
    item.position.set(.019 * m.turn * m.ride, .253 + .119 * m.lift, depth(m, .279, .349, .353));
    item.rotation.set(-.673 + .076 * m.lift, -(.207 + .16 * m.lift) * m.turn * m.ride, .049 * m.touch, 'YXZ');
  },
  hand(a, item, m) {
    const d = a.side, size = a.palmScale ?? 1, mark = d > 0 ? m.touch : 0;
    reach(a, item, [d * .081, -.016 + .031 * mark, .008], [-d * .029 * size, -.055 * size, -.013 * size],
      [2.539 + .039 * m.lift, d * .156, d * .191], .091);
    curl(a, .382, .327 - .23 * mark, .183);
  },
};
