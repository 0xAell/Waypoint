import { Vector3, type Bone } from 'three';
import { reach } from '../../company/hands';
import { smooth } from '../../core/math';
import type { Figure } from '../../passengers/figure';
import { sides, tau, type Point, type Sculpt } from '../../passengers/sculpt';
import { band, glint, hand } from '../../passengers/tailor';
import { curl, depth, grasp } from './acting';
import { shawl, turnback } from './needles';
import type { Part } from './part';

const { cos, sin, PI } = Math;
const tar = '#1d2431', iron = '#474f67', rail = '#717d8d', amber = '#ff922f', white = '#ffedbe';
const red = '#e1392b', green = '#127469', blue = '#476f92', cream = '#f7dba3', leather = '#562932', wine = '#942236';
const scale = .0035, width = 2.939 * scale, wheel = .381 * scale, wheelbase = 3.226 * scale;
const amplitude = 22.171 * scale, lateral = 7.493 * scale, level = 3.719 * scale;
const missed = (t: number) => smooth(15.31, 19.03, t) * (1 - smooth(22.11, 27.13, t)) +
  smooth(123.73, 126.19, t) * (1 - smooth(129.31, 133.97, t)) +
  smooth(156.71, 161.19, t) * (1 - smooth(178.31, 193.91, t));
const stop = (t: number) => smooth(54.19, 55.91, t) * (1 - smooth(98.17, 103.11, t));

function road(q: number, r = 0, rise = 0): Point {
  const dx = amplitude * cos(q), dy = 2 * lateral * cos(2 * q), norm = Math.hypot(dx, dy);
  return [amplitude * sin(q) - r * dy / norm, .006 + lateral * sin(2 * q) + r * dx / norm,
    .018 + 8.817 * scale + level * cos(q) + rise];
}

function flyover(b: Sculpt) {
  b.grid(tar, 196, 2, (u, v) => road(tau * u, width * (2 * v - 1)), true, true);
  b.grid(iron, 196, 2, (u, v) => road(tau * u, width * (2 * v - 1), -.0031), true);
  for (const d of sides) {
    b.grid(iron, 196, 1, (u, v) => road(tau * u, d * width, -.0031 * v), true, d < 0);
    b.light(.91, () => b.stroke(amber, Array.from({length: 149}, (_, i) =>
      [...road(tau * i / 148, d * width, .0011), .00069]), 161, 5));
  }
  for (let j = 0; j < 57; j++) {
    const q = tau * j / 57;
    b.stroke(white, [[...road(q, 0, .00017), .00031], [...road(q + .047, 0, .00017), .00031]], 2, 4);
  }
  for (let j = 0; j < 12; j++) {
    const q = tau * (j + .5) / 12;
    const [x, y, z] = road(q);
    b.box(iron, [x, y, .006 + .5 * z], [.0041, .0041, z - .014]);
    b.box(rail, [x, y, z - .0037], [.0081, .0081, .003]);
    const [u, v] = road(q, (cos(q) > 0 ? 1 : -1) * width);
    b.stroke(iron, [[u, v, z, .00069], [u, v, z + .013, .00051],
      [u * .98, v * .97, z + .014, .00061]], 5, 5);
    b.light(1.11, () => b.bead(white, [u * .98, v * .97, z + .014], .0011, 6));
  }
}

// Sample arc length only once. Keeping the lap count separate means
// there is no backwards roll of the wheels when a car crosses zero.
const divisions = 384;
const arc = new Float64Array(divisions + 1);
const delta = new Vector3(), front = new Vector3();
function rollingAngle(q: number) {
  if (!arc[divisions]) {
    front.set(...road(0));
    for (let i = 1; i <= divisions; i++) {
      delta.set(...road(i * tau / divisions));
      arc[i] = arc[i - 1] + delta.distanceTo(front);
      front.copy(delta);
    }
  }
  const turn = q / tau, lap = Math.floor(turn), at = (turn - lap) * divisions;
  const j = Math.min(divisions - 1, Math.floor(at));
  return (arc[divisions] * lap + arc[j] + (arc[j + 1] - arc[j]) * (at - j)) / wheel;
}

function steer(car: Bone, q: number) {
  car.position.set(...road(q, 0, wheel));
  // Solve the front contact with a constant wheelbase. The two levels
  // cross just 26 mm apart, so sampling the tangent alone cuts corners.
  let lo = q, hi = q + .411;
  for (let j = 0; j < 12; j++) {
    const t = (lo + hi) * .5;
    front.set(...road(t, 0, wheel));
    if (front.distanceToSquared(car.position) > wheelbase ** 2) hi = t;
    else lo = t;
  }
  delta.subVectors(front, car.position);
  car.rotation.set(0, -Math.atan2(delta.z, Math.hypot(delta.x, delta.y)), Math.atan2(delta.y, delta.x), 'ZYX');
  return (lo + hi) * .5;
}

function saloon(b: Sculpt, f: Figure, item: Bone, n: number) {
  const paint = [red, cream, blue, green][n];
  const car = f.extra(b, 'car' + n, item, [0, 0, 0], () => {
    b.box(paint, [.0051, 0, .0023], [.0179, .0069, .0039], .00071);
    b.box(tar, [.0043, 0, .0043], [.0097, .0061, .0023], .00081);
    b.box(paint, [.0041, 0, .00561], [.0077, .0057, .0011]);
    for (const d of sides) {
      b.light(1.73, () => {
        b.box(white, [.0141, d * .0021, .0027], [.00049, .00173, .0011]);
        b.box(red, [-.0039, d * .0021, .0027], [.00049, .00117, .00079]);
      });
      b.box(amber, [.0047, d * .00349, .0031], [.0117, .00031, .00049]);
    }
  });
  for (let j = 0; j < 2; j++) f.extra(b, 'axle' + (n * 2 + j), car, [j * wheelbase, 0, 0], () => {
    for (const d of sides) {
      b.bead(tar, [0, d * .0031, 0], [wheel, .00081, wheel], 7);
      b.bead(rail, [0, d * .0039, 0], [.00079, .00041, .00079], 6);
      b.bead(white, [.00047, d * .0041, 0], .00017, 5);
    }
  });
}

function atlas(b: Sculpt) {
  b.box(leather, [0, 0, 0], [.218, .158, .032], .0093);
  b.box(cream, [0, 0, .016], [.206, .147, .0037]);
  b.box(blue, [0, 0, .0179], [.197, .137, .0013]);
  for (let j = -5; j <= 5; j++) {
    for (const s of sides) b.place([.014 * j, 0, .0187], [0, 0, .24 * s], () =>
      b.box(j % 2 ? rail : iron, [0, 0, 0], [.00131, .139, .00081]));
    b.box(rail, [0, .0113 * j, .0191], [.193, .00087, .00047]);
  }
  for (const d of sides) {
    b.stroke(white, [[-.101, d * .071, .0189, .00061], [.101, d * .071, .0189, .00061]], 3, 4);
    b.box(amber, [d * .097, 0, .0197], [.0021, .131, .0013]);
    for (let i = 0; i < 7; i++) b.box(cream, [.026 * i - .078, .063 * d, -.0163], [.013, .0021, .0011]);
  }
  b.place([0, 0, -.0173], [0, PI, 0], () => arrows(b, false));
}

function arrows(b: Sculpt, bright: boolean) {
  const size = bright ? .0063 : .0231;
  for (let j = -1; j <= 1; j++) for (const d of sides) {
    const x = size * j * 2.13;
    b.stroke(amber, [[x + size * .47, 0, 0, .0012], [x - size * .47, d * size * .89, 0, .0013]], 3, 6);
  }
}

export const courier: Part = {
  name: 'Jori Serra',
  seed: 1985,
  lamp: amber,
  style: {
    scale: 1.002, head: [.773, .827, .786], breadth: .911, hunch: .057, seed: 6.119,
    skin: {
      base: '#ac6949', flush: '#b83e33', crease: '#5e2f29', lips: '#93242f', hair: '#211921',
      iris: '#72493d', jaw: .963, aperture: .429, slant: .047, arch: -.169, nose: .041,
      noseTip: -.031, brow: .0091, detail: true,
    },
    cut: 'bun', shine: '#74483b', outfit: 'quilt',
    wool: wine, trim: red, cloth: amber, trousers: '#2e3241', leather,
  },
  score: [
    [0, 'road'], [4.03, 'screen', .17], [8.29, 'window', .36], [12.79, 'hands', .49],
    [15.31, 'road', .67], [18.11, 'hands', .81], [20.93, 'neighbor', .71],
    [23.21, 'window', .63], [27.13, 'screen', .47], [31.77, 'road', .31],
    [36.41, 'hands', .37], [39.83, 'window', .47], [44.29, 'screen', .56],
    [48.61, 'rest', .26], [51.79, 'road', .31], [54.19, 'hands', .51],
    [55.91, 'window', .61], [60.21, 'screen', .57], [63.49, 'neighbor', .69],
    [65.93, 'hands', .79], [69.11, 'road', .67], [73.19, 'window', .51],
    [77.71, 'screen', .43], [82.61, 'hands', .59], [85.97, 'road', .47],
    [89.13, 'rest', .26], [92.41, 'window', .39], [96.77, 'hands', .53],
    [100.31, 'screen', .51], [104.19, 'road', .37], [109.11, 'window', .49],
    [113.71, 'neighbor', .61], [116.13, 'screen', .47], [120.09, 'hands', .63],
    [123.73, 'window', .77], [126.19, 'hands', .87], [129.31, 'road', .67],
    [133.97, 'screen', .53], [138.61, 'rest', .33], [141.31, 'window', .39],
    [145.91, 'hands', .51], [149.41, 'road', .47], [153.71, 'screen', .57],
    [156.71, 'window', .71], [159.71, 'hands', .81], [162.31, 'neighbor', .87],
    [164.93, 'road', .77], [169.11, 'screen', .69], [173.73, 'window', .77],
    [178.31, 'hands', .69], [181.61, 'rest', .41], [184.07, 'window', .37],
    [188.19, 'screen', .31], [193.91, 'neighbor', .27], [196.21, 'hands', .21],
    [199.31, 'road', .11],
  ],
  expression(m, at) {
    const miss = missed(m.time);
    const scan = sin((m.time - 19.03) * tau / 27.17);
    return {
      lean: .029 * miss, tilt: -.079 * miss, smile: -.241 * miss + .089 * stop(m.time),
      brow: .33 * miss, lids: .157 * miss, yaw: at === 'hands' ? -.157 * scan : 0,
    };
  },
  garment(b, m) {
    m.panel(tar, [[-.053, -.093, .093], [.33, -.111, .111], [.489, -.071, .071]]);
    for (const d of sides) {
      m.seam(red, [[d * .097, -.051], [d * .11, .223], [d * .091, .483]], .019, .017);
      m.seam(white, [[d * .097, -.051], [d * .11, .223], [d * .091, .483]], .0061, .037);
      for (let j = 0; j < 3; j++) m.seam(amber,
        [[d * .067, .307 + j * .037], [0, .331 + j * .037]], .0061, .021);
      for (let j = 0; j < 4; j++) m.stud(d * .049, j * .053 + .041, .0087, rail);
    }
    shawl(b, [red, wine, white], .19);
    // Three beads of rain on the hood's rolled edge.
    b.metal(() => {
      for (let i = 0; i < 3; i++) b.bead(glint, [.0113 * i - .087, .503, -.137], .0041 - .0007 * i, 7);
    });
  },
  crown(b) {
    for (const d of sides) {
      for (let k = 0; k < 2; k++) b.rim(k ? amber : rail, [.171 * d, -.067 + k * .017, .017],
        .013, .019, .003, 13);
      b.stroke(tar, [[d * .14, .141, -.137, .001], [d * .167, .111, -.091, .009],
        [d * .173, .011, -.039, .011], [d * .184, -.051, -.031, .0041]], 11, 6);
    }
    b.place([0, .196, .184], [-.59, .03, .29], () => {
      band(b, red, 0, .129, .099, .047);
      b.bead(amber, [0, 0, .097], [.029, .01, .011], 9);
    });
  },
  glove(b, _f, arm) {
    hand(b, arm.side, leather, false, arm.palmScale, false, arm.thumb, arm.fingers, undefined, arm.index);
    for (let j = 0; j < 3; j++) b.bead(tar, [arm.side * .033, -.046, (j - 1) * .017], [.0019, .0071, .0041], 7);
  },
  cuff(b, a) {
    turnback(b, a, leather, rail);
    b.on(a.elbow, () => {
      band(b, tar, -.121, .063, .063, .063);
      for (const d of sides) band(b, amber, -.119 + d * .014, .064, .064, .0091);
    });
  },
  build(b, f, item) {
    atlas(b);
    flyover(b);
    for (let i = 0; i < 4; i++) saloon(b, f, item, i);
    f.extra(b, 'button', item, [.077, .059, .026], () => {
      b.box(iron, [0, 0, 0], [.042, .018, .008], .0029);
      b.place([0, 0, .0043], [0, 0, 0], () => b.light(1.39, () => arrows(b, true)));
    });
    f.extra(b, 'coffee', item, [-.017, -.051, .021], () => {
      b.box(tar, [0, 0, 0], [.044, .021, .0031]);
      for (const d of sides) b.place([d * .0097, 0, .001], [PI / 2, 0, 0], () => {
        b.loft(d < 0 ? red : green, [[0, .0051, .0051], [.0193, .0071, .0071]], 13);
        band(b, cream, .011, .007, .007, .0037, 0, .0003, 13);
        b.bead(white, [0, .0197, 0], [.0081, .0017, .0081], 9);
      });
    });
  },
  animate(f, m) {
    const { item, button, coffee } = f.extras;
    const t = m.time, miss = missed(t), press = miss * m.ride;
    m.emission = .179 + .271 * miss;
    const q = (t - 19.03) * tau / 27.17 + .119 * smooth(63.49, 66.81, t);
    for (let i = 0; i < 4; i++) {
      const start = q + i * PI / 2;
      const finish = steer(f.extras['car' + i], start);
      f.extras['axle' + i * 2].rotation.y = rollingAngle(start);
      f.extras['axle' + (i * 2 + 1)].rotation.y = rollingAngle(finish);
    }
    coffee.scale.setScalar(Math.max(.001, stop(t)));
    button.position.z = .0273 - .0037 * press;
    item.position.set(.023 * m.turn * m.ride, .263 + .113 * m.lift, depth(m, .269, .337, .331));
    item.rotation.set(-.691 + .113 * m.lift, -.487 * m.turn * m.ride, .037 * miss, 'YXZ');
  },
  hand(a, item, m) {
    const size = a.palmScale ?? 1;
    if (a.side < 0) {
      reach(a, item, [-.125, -.029, .009], [.029 * size, -.055 * size, -.013 * size],
        [2.519 + .043 * m.lift, -.156, -.191], .081);
      curl(a, .381, .371, .187);
    } else {
      // Keep the pad square to the exit switch when she turns the map.
      // The other three fingers fold back beyond the overpass.
      const press = missed(m.time) * m.ride;
      grasp(a, item, [.11 - .0227 * press, .024 + .0416 * press, .032 + .027 * sin(PI * press)],
        [-.008, -.116, -.033], [2.9, -.8, 1], [.431, -1, .071]);
      curl(a, 1.19, -.027, .3);
    }
  },
};
