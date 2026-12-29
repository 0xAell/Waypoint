import { Vector3 } from 'three';
import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import { sides, tau, type Sculpt } from '../../passengers/sculpt';
import { band, glint } from '../../passengers/tailor';
import { curl, grasp } from './acting';
import { turnback } from './needles';
import type { Part } from './part';

const { sin, cos, PI } = Math;
const navy = '#142045', ink = '#1e2034', indigo = '#314593', copper = '#ce7936', orange = '#d05f23';
const ivory = '#e1dbcc', blanket = '#93b1bf', beacon = '#ffad36', sky = '#83eaff';
const relay = (t: number) => smooth(154.817, 158.53, t) * (1 - smooth(171.39, 175.11, t)) +
  smooth(232.914, 238.19, t) * (1 - smooth(250.39, 254.79, t));
const cruise = (t: number) => smooth(33.03, 51.24, t) * (1 - smooth(69.44, 96.75, t)) +
  smooth(108.97, 130.31, t) * (1 - smooth(137.07, 155.27, t)) +
  smooth(166.72, 183.11, t) * (1 - smooth(215.61, 234.34, t));
const scratch = new Vector3();

function patch(b: Sculpt) {
  b.bead(navy, [0, 0, 0], [.044, .044, .007], 17);
  b.rim(orange, [0, 0, -.005], .042, .042, .0034, 24);
  b.bead(copper, [-.008, 0, -.008], [.016, .016, .005], 11);
  b.place([0, 0, -.012], [0, 0, .54], () => {
    b.rim(ivory, [0, 0, 0], .034, .011, .0019, 18);
    b.bead(sky, [.031, .004, -.001], .0053, 7);
  });
  for (const d of sides) b.bead(glint, [-d * .007, .027 * d, -.009], .0023, 5);
}

function deck(b: Sculpt) {
  b.box(navy, [0, 0, 0], [.168, .041, .114]);
  b.box(blanket, [0, .019, 0], [.167, .007, .113]);
  b.box(ink, [0, .022, 0], [.15, .004, .09]);
  b.box(copper, [0, -.011, .056], [.151, .009, .003]);
  b.box(copper, [0, .011, -.056], [.151, .009, .003]);
  for (const d of sides) {
    b.box(ivory, [d * .08, 0, -.002], [.004, .036, .113]);
    for (let j = 0; j < 3; j++) b.bead(navy, [d * .072, .022, -.031 + j * .031], .0031, 6);
    for (let j = 0; j < 8; j++) {
      const x = -.059 + j * .016;
      b.box(j % 3 ? indigo : copper, [x, -.003, d * .058], [.011, .007, .002]);
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = i * .83;
    const x = .053 * cos(a), z = .032 * sin(a);
    b.light(1.1, () => b.bead(i % 2 ? sky : beacon, [x, .025, z], [.005, .002, .005], 8));
  }
  b.loft(copper, [[.025, .026, .026], [.031, .026, .026], [.046, .009, .009],
    [.074, .008, .008], [.077, .016, .016]], 16);
}

function array(b: Sculpt, d: number) {
  b.box(copper, [d * .039, 0, 0], [.082, .043, .005]);
  b.box(indigo, [d * .039, 0, 0], [.079, .04, .006]);
  for (let i = 1; i <= 10; i++) {
    const x = d * (.0075 * i - .002);
    b.box(i % 2 ? blanket : navy, [x, 0, 0], [i % 2 ? .0013 : .0011, .041, .0072]);
  }
  for (const y of [-.013, 0, .013]) b.box(blanket, [d * .039, y, 0], [.082, .00087, .0071]);
  b.light(1.141, () => b.bead(sky, [d * .081, .018, 0], .0029, 6));
}

function craft(b: Sculpt) {
  b.place([0, 0, 0], [0, 0, -.5 * PI], () => {
    b.loft(navy, [[-.041, .011, .011], [-.027, .013, .013], [-.024, .021, .021],
      [.024, .021, .021], [.027, .013, .013], [.041, .011, .011]], 17);
    band(b, ivory, 0, .024, .024, .036);
    for (const d of sides) band(b, copper, .017 * d, .024, .024, .0031);
  });
  for (const d of sides) {
    b.bead(blanket, [d * .019, .023, 0], [.009, .012, .009], 9);
    b.light(1.33, () => b.bead(beacon, [d * .019, .034, 0], .0032, 6));
    b.stroke(copper, [[d * .011, -.004, -.02, .0033], [d * .017, -.019, -.037, .0061]], 5, 7);
    b.light(1.23, () => b.bead(sky, [d * .017, -.02, -.037], .0044, 7));
    for (const s of sides) b.stroke(blanket, [[d * .025, 0, 0, .0016], [d * .043, s * .019, 0, .0016]], 3, 5);
  }
}

function receiver(b: Sculpt) {
  for (const back of [false, true]) b.grid(back ? copper : ivory, 22, 7, (u, v, i) => {
    const a = u * tau, r = .026 * v;
    return [r * sin(a), r * cos(a), .013 * v * v - (back ? .001 : 0),
      .71 + .31 * v, i % 4 ? back ? copper : ivory : blanket];
  }, true, back);
  b.rim(copper, [0, 0, .013], .026, .026, .0016, 21);
  for (let i = 0; i < 3; i++) {
    const a = tau * i / 3;
    b.stroke(navy, [[.024 * sin(a), .024 * cos(a), .012, .0012], [0, 0, .026, .0011]], 3, 5);
  }
  b.light(1.47, () => b.bead(beacon, [0, 0, .027], .0037, 7));
}

export const engineer: Part = {
  name: 'Yara Quill',
  reachRate: 2.57,
  seed: 9924,
  lamp: sky,
  style: {
    scale: .952, head: [.741, .808, .77], breadth: .854, hunch: .052, seed: 3.163,
    skin: {
      base: '#6e3928', flush: '#944731', crease: '#4d2528', lips: '#9f4546', hair: '#201a23',
      iris: '#947145', jaw: .918, aperture: .496, slant: .087, arch: -.191, smile: .009,
      nose: .035, noseTip: -.037, brow: .0097, detail: true,
    },
    cut: 'headphones', shine: '#6f4640', outfit: 'quilt',
    wool: '#e3e1d6', trim: orange, cloth: ivory, trousers: navy, leather: '#282535',
  },
  score: [
    [0, 'road'], [3.8, 'screen', .16], [8.11, 'window', .19], [12.04, 'hands', .52],
    [14.63, 'neighbor', .57], [16.57, 'road', .34], [19.11, 'screen', .19],
    [24.05, 'window', .47], [28.83, 'hands', .81], [31.43, 'screen', .57],
    [35.47, 'window', .61], [40.23, 'road', .78], [43.49, 'hands', .83],
    [46.43, 'screen', .53], [51.24, 'window', .79], [55.41, 'hands', .92],
    [58.62, 'neighbor', .98], [60.83, 'screen', .59], [65.48, 'window', .66],
    [69.44, 'hands', .61], [72.34, 'screen', .22], [76.72, 'rest'], [78.39, 'window', .27],
    [83.14, 'road', .29], [85.83, 'hands', .77], [88.64, 'screen', .36],
    [93.22, 'window', .47], [96.79, 'screen', .14], [101.16, 'rest', .13], [103.54, 'road', .24],
    [106.91, 'window', .49], [111.03, 'hands', .69], [114.22, 'screen', .34],
    [118.57, 'window', .61], [123.31, 'neighbor', .74], [125.71, 'hands', .88],
    [130.32, 'window', .81], [133.41, 'screen', .53], [137.11, 'road', .66],
    [139.58, 'hands', .82], [142.41, 'window', .49], [146.93, 'screen', .16],
    [151.24, 'hands', .59], [154.817, 'road', .71, .68], [157.19, 'hands', .94, 1],
    [160.14, 'screen', .81, 1], [163.93, 'window', .93, 1], [168.71, 'hands', .98, 1],
    [171.39, 'road', .74, .61], [175.11, 'neighbor', .81], [177.32, 'window', .63],
    [181.26, 'hands', .84], [185.31, 'screen', .54], [189.79, 'window', .66],
    [194.63, 'hands', .78], [197.62, 'screen', .34], [202.12, 'road', .54],
    [205.71, 'neighbor', .77], [207.81, 'window', .64], [211.64, 'screen', .43],
    [215.66, 'hands', .81], [219.24, 'rest', .31], [221.74, 'window', .52],
    [226.13, 'screen', .27], [230.47, 'hands', .74], [232.914, 'road', .78, .57],
    [235.47, 'window', .91, 1], [239.78, 'hands', 1, 1], [243.01, 'neighbor', .89, 1],
    [245.26, 'screen', .84, 1], [248.67, 'window', .81, 1], [250.39, 'hands', .88, .61],
    [254.79, 'road', .47], [257.28, 'window', .31],
  ],
  expression(m, at) {
    const reply = relay(m.time);
    return { pitch: at === 'hands' ? .091 * m.lift : .086 * reply,
      yaw: at === 'hands' ? .183 * m.turn * reply : 0, tilt: -.157 * m.turn * reply, brow: .34 * reply,
      lids: .089 * m.touch, smile: .071 + .19 * reply };
  },
  garment(b, m) {
    m.panel(indigo, [[-.061, -.117, .117], [.143, -.138, .138], [.407, -.146, .146], [.523, -.144, .144]]);
    m.panel(navy, [[.016, -.092, .092], [.147, -.117, .117], [.381, -.118, .118],
      [.487, -.103, .103], [.544, -.084, .084]], .011);
    for (const d of sides) {
      m.seam(copper, [[d * .091, .022], [d * .121, .18], [d * .121, .378], [d * .083, .526]], .0063, .019);
      for (let j = 0; j < 7; j++) m.stud(d * .132, .102 + .056 * j, .0051, blanket);
      // Ribbed oxygen lines curve out of the collar and plug into the bib.
      b.stroke(blanket, [[d * .104, .532, -.071, .011], [d * .151, .471, -.096, .013],
        [d * .122, .394, -.136, .012], [d * .101, .356, -.156, .011]], 17, 8);
      b.bead(copper, [d * .101, .356, -.151], [.021, .021, .017], 11);
      b.bead(navy, [d * .101, .356, -.166], .009, 7);
    }
    m.seam(blanket, [[0, -.037], [0, .164], [0, .347], [0, .526]], .0036, .021);
    b.place([-.047, .417, m.front(-.047, .417, .026)], [-.12, .29, 0], () => patch(b), [.81, .81, .81]);
    for (let j = 0; j < 3; j++) {
      const x = .053, y = .408 + j * .018;
      b.box(j === 1 ? orange : blanket, [x, y, m.front(x, y, .021)], [.051, .012, .007]);
    }
    b.loft(navy, [[.483, .139, .115], [.516, .16, .151], [.577, .151, .136], [.601, .124, .118],
      [.594, .081, .082]], 24);
    band(b, blanket, .532, .17, .159, .029);
    band(b, orange, .569, .164, .15, .016);
    band(b, sky, .591, .137, .132, .007);
  },
  cuff(b, a) {
    turnback(b, a, navy, sky);
    b.on(a.upper, () => {
      for (const [i, c] of [orange, copper, orange].entries()) band(b, c, -.092 + .014 * i, .068, .073, .012, 0, .005, 17);
      b.place([a.side * .063, -.164, 0], [.019, -.5 * PI * a.side, .16], () => patch(b));
    });
    b.on(a.elbow, () => band(b, blanket, -.124, .059, .06, .029, 0, .004, 18));
  },
  crown(b) {
    // A padded headset with a separate talk boom at the far cheek.
    b.stroke(navy, [[.255, -.027, -.024, .007], [.243, -.059, -.123, .007],
      [.158, -.077, -.194, .0062], [.084, -.081, -.204, .006]], 18, 7);
    b.bead(ink, [.071, -.081, -.204], [.026, .018, .019], 11);
    b.light(.61, () => b.bead(beacon, [.071, -.081, -.222], .0057, 7));
    for (const d of sides) {
      b.place([d * .232, .013, .016], [0, -PI * .5 * d, 0], () => {
        b.rim(copper, [0, 0, -.027], .059, .062, .0034, 23);
        b.bead(sky, [0, .05, -.033], .0053, 7);
      });
    }
  },
  build(b, f, item) {
    deck(b);
    const ship = f.extra(b, 'probe', item, [0, .078, 0], () => craft(b));
    for (const d of sides) {
      f.extra(b, d < 0 ? 'panelL' : 'panelR', ship, [d * .043, 0, 0], () => array(b, d));
    }
    const dish = f.extra(b, 'dish', ship, [0, .014, .023], () => receiver(b));
    const channel = f.extra(b, 'channel', dish, [0, 0, .026], () => {});
    for (let i = 0; i < 3; i++) f.extra(b, 'radio' + i, channel, [0, 0, 0], () => {
      b.light(1.2, () => b.rim(sky, [0, 0, 0], .024, .024, .00095, 23));
    });
    f.extra(b, 'listen', f.torso, [0, 0, 0], () => {});
  },
  animate(f, m) {
    const { item, probe, panelL, panelR, dish, channel } = f.extras;
    const t = m.time, call = relay(t), motion = m.motion;
    const open = Math.max(cruise(t), call), lift = m.lift;
    m.emission = .113 + .517 * call;
    item.position.set(-.021 * m.turn * m.ride, .212 + .124 * lift, -.261 - .056 * lift + m.tuck);
    item.rotation.set(.051 - .16 * lift, .212 * m.turn * m.ride, .016 * motion * sin(1.83 * t));
    probe.rotation.set(-.243, -.763 * m.turn * m.ride + .18 * motion * sin(.51 * t), .079 * motion * cos(.93 * t));
    panelL.rotation.z = -1.34 * (1 - open);
    panelR.rotation.z = -panelL.rotation.z;
    dish.rotation.set(-.73 + .191 * call, .439 * motion * sin(.137 * t), .011);
    channel.scale.setScalar(Math.max(.001, call));
    for (let i = 0; i < 3; i++) {
      const ring = f.extras['radio' + i], q = (t * .239 + i / 3) % 1;
      ring.position.z = q * .076;
      ring.scale.setScalar(Math.max(.001, sin(q * PI) * (.91 + 2.31 * q)));
    }
  },
  hold(f, m) {
    // The hand follows a moving target. Use the head transform *after*
    // the eyes and shoulders have responded to the signal.
    const { item, listen } = f.extras;
    // Leave the view open for the person at the window.
    const lift = smooth(.22, .94, m.touch), d = m.turn;
    listen.position.set(.102 * d, -.012, .009).applyQuaternion(item.quaternion).add(item.position);
    scratch.set(.282 * d, .013, .016).multiply(f.head.scale).applyQuaternion(f.head.quaternion).add(f.head.position);
    listen.position.lerp(scratch, lift);
    listen.position.x += .082 * d * sin(PI * lift);
    listen.quaternion.copy(item.quaternion).slerp(f.head.quaternion, lift);
  },
  hand(a, item, m, { listen }) {
    const size = a.palmScale ?? 1, d = a.side;
    if (d !== m.turn) {
      reach(a, item, [.101 * d, -.012, .009], [-.031 * d * size, -.054 * size, 0],
        [1.72 + .18 * m.lift, d * .221, d * .139], .085);
      curl(a, .4, .411, .15);
    } else {
      const lift = smooth(.22, .94, m.touch);
      grasp(a, listen, [0, 0, 0], [-.03 * d * size, -.054 * size, 0],
        [1.77 + 1.894 * lift, d * (.24 - .25 * lift), .132 * d], [(.081 + .971 * lift) * d, -1, .075 - .86 * lift]);
      curl(a, .38 - .29 * lift, .34 - .29 * lift, .14);
    }
  },
};
