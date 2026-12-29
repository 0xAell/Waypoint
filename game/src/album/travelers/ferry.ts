import { Euler, Quaternion, Vector3 } from 'three';
import { smooth } from '../../core/math';
import { sides, tau, type Sculpt } from '../../passengers/sculpt';
import { band, glint, gold } from '../../passengers/tailor';
import { curl, depth, grasp } from './acting';
import { shawl, turnback } from './needles';
import type { Part } from './part';

const { PI, sin, cos } = Math;
const cream = '#eed5b3', oat = '#b49079', plum = '#842449', blue = '#518ba3', pale = '#c4eff3';
const paper = '#a93356', fold = '#d24a62', wax = '#f57e67', cherry = '#7b2449', ink = '#382334';
const navy = '#233247', green = '#376367', butter = '#ffd099', leather = '#673634';
const address = new Vector3(-.087, .394, -.172), press = new Quaternion().setFromEuler(new Euler(-.053, .631, .027));
const phase = (t: number, a: number, b: number, c: number, d: number) => smooth(a, b, t) * (1 - smooth(c, d, t));
const draw = (t: number) => phase(t, 42.17, 46.2, 60.9, 65.29) + phase(t, 89.1, 93.7, 114.3, 119.17) +
  phase(t, 140.79, 145.3, 179.6, 184.1) + phase(t, 212.36, 217.35, 237.33, 242.13);
const keep = (t: number) => phase(t, 47.41, 51.31, 56.9, 60.89) + phase(t, 96.15, 101.1, 106.47, 112.29) +
  phase(t, 147.87, 153.8, 164.1, 169.11) + phase(t, 218.41, 221.79, 223.93, 226.7);

// The letter really passes through the opening. The two faces of the
// woollen sleeve are joined only at the sides and the lower seam.
function wool(b: Sculpt) {
  for (const d of sides) {
    b.box(oat, [0, 0, .017 * d], [.172, .094, .0051], .0017);
    b.box(cream, [.081 * d, 0, 0], [.01, .094, .037], .0021);
  }
  b.box(cream, [0, -.042, 0], [.171, .01, .037], .0023);
  // Stocking stitch along the middle, a line of double diamonds and
  // alternating bands of colour at the ribbed cuffs.
  for (let j = 0; j < 11; j++) for (let i = 0; i < 21; i++) {
    const x = (i - 10) * .00796, y = (j - 5) * .0081;
    const edge = Math.abs(j - 5), point = Math.abs(i % 6 - 3) + edge;
    const dye = edge === 5 ? plum : point === 3 || point === 5 ? blue : point === 4 ? plum : cream;
    b.stroke(dye, [[x - .0039, y + .0057, .0191, .0019], [x - .0031, y + .0007, .021, .0021],
      [x, y - .0041, .0201, .0021], [x + .0031, y + .0007, .021, .0021],
      [x + .0039, y + .0057, .0191, .0019]], 6, 4);
  }
  for (let j = -5; j <= 5; j++) {
    const dye = Math.abs(j) === 5 ? plum : Math.abs(j) === 3 ? blue : cream;
    b.stroke(dye, Array.from({length: 23}, (_, k) => [(k - 11) * .00767, j * .0083 + .0007 * (k % 2),
      -.0181 - .00079 * (k % 2), .0047]), 28, 6);
  }
  for (const d of sides) b.stroke(plum, Array.from({length: 13}, (_, k) =>
    [d * .083, (k - 6) * .0073, .011 * cos(k * PI), .0023]), 31, 5);
}

function sealed(b: Sculpt) {
  b.box(paper, [0, 0, 0], [.146, .099, .011], .0011);
  // Back flap, two tucked corners, wax and the imprint of a small boat.
  b.grid(fold, 9, 4, (u, v) => [.145 * (u - .5) * v, -.013 + .062 * v, .0067 - .0007 * v, 1 - .169 * v], false, true);
  for (const d of sides) {
    b.stroke(cherry, [[d * .072, .049, .0061, .00091], [0, -.013, .0061, .0011]], 3, 4);
    b.stroke(ink, [[d * .072, -.049, .0057, .00071], [.019 * d, .0011, .0057, .00097]], 3, 4);
    b.box(cream, [0, .0493 * d, 0], [.129, .0007, .0021]);
  }
  b.bead(cherry, [0, -.009, .007], [.0161, .0147, .0037], 16);
  b.bead(wax, [0, -.009, .009], [.0139, .013, .0037], 16);
  for (let i = 0; i < 21; i++) {
    const a = i * tau / 21;
    b.bead(wax, [.0137 * sin(a), -.009 + .0131 * cos(a), .009], [.0029 + .00091 * sin(1.17 * i), .0027, .0019], 6);
  }
  b.light(.41, () => {
    b.stroke(glint, [[-.009, -.011, .0121, .00087], [-.005, -.013, .0129, .0017], [.006, -.013, .0129, .0017],
      [.009, -.01, .0121, .0008]], 7, 5);
    b.box(glint, [0, -.0051, .0129], [.0014, .011, .0011]);
    for (const d of sides) b.grid(butter, 1, 1, (u, v) => [.006 * d * u * (1 - v), -.009 + .0083 * v, .0131], false, d > 0);
  });
  // The postmark and postage stay pictorial, with no writing on either face.
  b.box(cream, [-.051, .028, -.0061], [.029, .033, .001]);
  b.box(blue, [-.051, .028, -.0069], [.024, .028, .001]);
  b.bead(butter, [-.052, .032, -.0081], [.007, .007, .0011], 9);
  b.rim(ink, [-.037, .019, -.0087], .016, .016, .00081, 21);
  for (let j = 0; j < 3; j++) b.stroke(ink, Array.from({length: 11}, (_, i) =>
    [-.027 + i * .0041, .016 + .0041 * j + .0017 * sin(i * .91), -.0087, .00067]), 15, 4);
}

export const postman: Part = {
  closeup: { crown: .051, lift: (t,side) => .009 + (side>0 ? .149 : .024) * keep(t),
    lean: (t,side) => side>0 ? .168 * keep(t) : 0 },
  name: 'Simón Reed',
  seed: 8398,
  lamp: butter,
  secondLamp: ['dropOfRain', pale],
  style: {
    scale: 1.017, head: [.768, .825, .807], breadth: .947, hunch: .057, seed: 3.171,
    skin: {
      base: '#c3845b', flush: '#b65f39', crease: '#693726', lips: '#994734', hair: '#36262a',
      jaw: 1.01, aperture: .371, iris: '#786341', slant: -.046, arch: -.091,
      brow: .017, nose: .043, noseTip: -.029, beard: .39, smile: .006, detail: true,
    },
    cut: 'part', shine: '#825138', outfit: 'pea',
    wool: navy, trim: blue, cloth: butter, trousers: '#42333a', leather,
  },
  score: [
    [0, 'road'], [4.31, 'hands', .19], [7.19, 'window', .29], [10.91, 'screen', .31],
    [14.75, 'neighbor', .41], [17.44, 'road', .39], [21.26, 'hands', .51],
    [24.01, 'window', .47], [27.75, 'screen', .33], [31.91, 'hands', .49],
    [34.73, 'window', .41], [39.42, 'road', .37], [42.17, 'hands', .51],
    [46.2, 'neighbor', .63], [48.77, 'hands', .71], [51.11, 'window', .69],
    [54.97, 'rest', .49], [57.85, 'screen', .57], [60.91, 'hands', .61],
    [65.3, 'road', .31], [68.2, 'neighbor', .41], [70.71, 'window', .47],
    [75.01, 'screen', .39], [79.47, 'road', .21], [83.31, 'rest', .17],
    [86.97, 'window', .41], [90.71, 'hands', .53], [93.7, 'neighbor', .79],
    [96.15, 'screen', .73], [100.49, 'window', .67], [104.01, 'rest', .51],
    [106.47, 'window', .59], [110.61, 'hands', .71], [114.33, 'screen', .59],
    [118.91, 'road', .41], [123.01, 'hands', .47], [126.51, 'window', .43],
    [130.71, 'neighbor', .53], [133.09, 'screen', .49], [137.31, 'window', .39],
    [141.71, 'hands', .61], [145.29, 'neighbor', .83], [147.87, 'screen', .79],
    [151.13, 'hands', .63], [153.81, 'window', .59], [158.2, 'rest', .31],
    [161.08, 'window', .51], [164.13, 'road', .57], [168.47, 'hands', .71],
    [171.05, 'neighbor', .79], [173.41, 'screen', .73], [177.47, 'hands', .61],
    [180.91, 'window', .41], [185.13, 'rest', .19], [188.41, 'road', .23],
    [192.53, 'screen', .31], [196.91, 'window', .41], [201.13, 'hands', .51],
    [204.31, 'neighbor', .57], [206.79, 'window', .41], [210.97, 'screen', .39],
    [214.83, 'hands', .63], [217.35, 'neighbor', .77], [219.71, 'window', .71],
    [223.91, 'screen', .57], [226.7, 'hands', .91], [230.21, 'window', .81],
    [234.31, 'hands', .73], [237.33, 'screen', .59], [241.61, 'neighbor', .41],
    [244.01, 'road', .29], [248.23, 'window', .33], [252.41, 'rest', .21],
    [256.31, 'hands', .19], [259.31, 'road', .11],
  ],
  expression(m, at) {
    const heart = keep(m.time), lift = draw(m.time);
    return {
      smile: .099 * heart - .119 * lift, lids: .19 * heart, brow: .21 * lift,
      tilt: -.091 * lift, pitch: at === 'hands' ? .147 * lift : -.031 * heart, lean: -.013 * heart,
      twist: .279 * heart * m.turn, yaw: -.157 * heart * m.turn,
    };
  },
  garment(b, coat) {
    for (const d of sides) {
      coat.seam(blue, [[.051 * d, -.079], [.051 * d, 0], [.051 * d, .071], [.055 * d, .151],
        [.061 * d, .233], [.071 * d, .336], [.087 * d, .411], [.12 * d, .491], [.121 * d, .516]], .007, .0061);
      for (let j = 0; j < 4; j++) {
        const y = -.061 + .089 * j;
        coat.stud(.047 * d, y, .0131, gold);
        coat.seam(leather, [[.047 * d, y], [.071 * d, y + .011]], .007, .0097);
      }
      coat.seam(blue, [[d * .081, .093], [d * .157, .113]], .019, .017);
      coat.seam(cream, [[d * .081, .093], [d * .157, .113]], .0027, .033);
    }
    shawl(b, [green, '#1f414e', cream], .183);
    b.place([.11, .41, -.141], [0, -.381, .117], () => {
      b.box(gold, [0, 0, 0], [.069, .038, .007], .0041);
      b.stroke(ink, [[-.031, .017, -.0041, .0021], [0, -.0031, -.0041, .0031], [.031, .017, -.0041, .0021]], 5, 5);
      b.bead(wax, [0, -.0041, -.0061], .0057, 7);
    });
  },
  crown(b) {
    // Rain collects in the stitched brim of a soft cap.
    b.place([0, .179, .007], [-.051, .079, -.079], () => {
      b.loft(navy, [[-.077, .187, .201], [-.069, .213, .217], [-.029, .223, .231],
        [.039, .237, .243], [.079, .203, .193], [.103, .167, .149], [.119, .011, .019]], 33);
      band(b, green, -.041, .224, .231, .037);
      b.bead(ink, [0, -.073, -.153], [.211, .017, .167], 17);
      b.place([0, -.023, -.232], [.13, 0, 0], () => {
        b.box(gold, [0, 0, 0], [.079, .047, .009], .0039);
        b.stroke(ink, [[-.037, .021, -.0047, .0023], [0, -.007, -.0047, .0031],
          [.037, .021, -.0047, .0023]], 7, 5);
      });
      for (let i = 0; i < 9; i++) {
        const a = .271 * (i - 4), r = .0037 + .0031 * sin(i * 2.311);
        b.bead(blue, [.201 * sin(a), -.071, -.151 - .165 * cos(a)], [r, .0047, .0051], 6);
      }
    });
  },
  cuff(b, a) {
    turnback(b, a, green, glint);
    b.on(a.elbow, () => {
      band(b, cream, -.108, .061, .061, .041);
      band(b, plum, -.115, .062, .062, .013);
    });
  },
  build(b, f, item) {
    wool(b);
    const letter = f.extra(b, 'correspondence', f.torso, [0, 0, 0], () => sealed(b));
    f.extra(b, 'spark', letter, [0, -.009, .0131], () => {});
    f.extra(b, 'dropOfRain', item, [0, 0, 0], () => b.light(.71, () => {
      b.bead(blue, [0, 0, 0], [.0063, .0081, .0063], 11);
      b.bead(pale, [-.0021, .0021, .005], .0021, 7);
    }));
    for (let j = 1; j <= 2; j++) f.extra(b, 'ripple' + j, item, [0, -.007, .0241], () =>
      b.light(.81, () => b.rim(j === 1 ? blue : pale, [0, 0, 0], .059, .023, .00171, 33)));
  },
  animate(f, m) {
    const { item, correspondence, dropOfRain, ripple1, ripple2 } = f.extras;
    const t = m.time, lift = draw(t), chest = keep(t) * m.ride;
    const fall = Math.min(1, Math.max(0, (t - 227.768) / (229.4 - 227.768))) ** 2;
    item.position.set(-.009 * m.turn * m.ride - .029 * chest, .219 + .067 * m.lift - .066 * chest,
      depth(m, .263, .323, .316) + .029 * chest);
    item.rotation.set(-.411, -.193 * m.turn * m.ride, .037 * sin(t * .611) * m.motion, 'YXZ');
    // Keep the envelope aligned with the knitted pocket until its lower
    // edge has cleared the rim. Only then turn the wrist towards the coat.
    correspondence.position.set(0, .064 + .059 * lift, 0)
      .applyQuaternion(item.quaternion).add(item.position).lerp(address, chest);
    correspondence.position.y += .037 * sin(PI * chest);
    correspondence.quaternion.copy(item.quaternion).slerp(press, chest);
    dropOfRain.position.set(0, .107 - .114 * fall, .019 + .0051 * fall);
    const wet = phase(t, 226.71, 227.76, 229.29, 229.47);
    dropOfRain.scale.setScalar(.001 + wet);
    for (const ring of [ripple1, ripple2]) {
      const begin = ring === ripple1 ? 229.4 : 230.11;
      ring.scale.setScalar(.001 + phase(t, begin, begin + 2.91, begin + 3.017, begin + 4.79));
    }
    m.emission = .119 + .131 * lift + .13 * chest;
    m.secondEmission = .43 * wet + .37 * ripple1.scale.x;
  },
  hand(a, item, m, { correspondence }) {
    const size = a.palmScale ?? 1;
    if (a.side < 0) {
      grasp(a, item, [-.09018, -.00522, .01365], [.033 * size, -.054 * size, 0],
        [1.952, .095, -.41], [-.109, -1, .071]);
      curl(a, .571, .343, -.457);
    } else {
      const room = m.turn < 0 ? 1 - .39 * m.ride : 1;
      grasp(a, correspondence, [.07824, .00853, -.00567], [-.033 * size, -.054 * size, 0],
        [2.403, .322, .421], [(.571 + .579 * keep(m.time)) * room, -1, .071]);
      curl(a, 1, .686, -.029);
    }
  },
};
