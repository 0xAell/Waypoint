import * as T from 'three';
import { Builder, glow, matte } from '../core/builder';
import { Rng } from '../core/math';
import { amberBounce, nearby, rail, type Point } from './craft';

const ivory = '#e9dcb8', ochre = '#c88641', dark = '#25333b', black = '#15242b';
const red = '#ab4835', green = '#386c65', deck = '#786851';
const pi = Math.PI;

// Longitudinal sections with a flared stem, squared-off stern and raised prow.
const lines: [x: number, beam: number, sheer: number][] = [
  [-23, 2.8, 5.65], [-21.5, 4.07, 5.45], [-18, 4.62, 5.36], [-11, 4.62, 5.36],
  [11, 4.62, 5.36], [16, 4.49, 5.52], [19, 3.93, 5.94], [22, 2.89, 6.58],
  [24.7, 1.328, 7.04], [26.4, .015, 7.462],
];

function hull(b: Builder, u: Builder) {
  const under: number[] = [], navy: number[] = [], belt: number[] = [], cap: number[] = [], top: number[] = [];
  const quad = (target: number[], a: Point, b: Point, c: Point, d: Point, flip = false) => {
    if (flip) target.push(...a, ...c, ...b, ...a, ...d, ...c);
    else target.push(...a, ...b, ...c, ...a, ...c, ...d);
  };
  const at = (k: number, side: number, level: number): Point => {
    const [x, w, y] = lines[k];
    const h = [-1.6, 1.46, 1.731, y - .465, y][level];
    const flare = [ .872, .923, .94, 1, 1 ][level];
    const dx = Math.max(0, x - 18) * (1 - flare) * 2.37;
    return [x - dx, h, w * side * flare];
  };
  const bands = [under, belt, navy, cap];
  for (let k = 0; k + 1 < lines.length; k++) {
    quad(top, at(k, 1, 4), at(k + 1, 1, 4), at(k + 1, -1, 4), at(k, -1, 4));
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        quad(bands[i], at(k, side, i), at(k + 1, side, i), at(k + 1, side, i + 1), at(k, side, i + 1), side < 0);
      }
      const p = at(k, side, 4), q = at(k + 1, side, 4);
      const r: Point = [p[0], p[1] + .85, p[2]], s: Point = [q[0], q[1] + .85, q[2]];
      rail(u, p, r, .071, ivory);
      rail(u, r, s, .064, ivory);
      const extra = Math.floor((q[0] - p[0]) / 2.52);
      for (let j = 1; j <= extra; j++) {
        const x = p[0] + (q[0] - p[0]) * j / (extra + 1);
        u.box(.061, .84, .065, ivory, [x, p[1] + .42, p[2]]);
      }
    }
  }
  for (let i = 0; i < 4; i++) quad(bands[i], at(0, -1, i), at(0, 1, i), at(0, 1, i + 1), at(0, -1, i + 1));
  for (const [verts, color] of [[under, red], [navy, '#203d4c'], [cap, ivory], [top, deck], [belt, '#c78843']] as const) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    g.computeVertexNormals();
    b.add(g, color);
  }
}

/** The wheelhouse, stays and cargo are a single, gently riding vessel.
 * Navigation lights remain steady and are part of the ship transform. */
export function freighter(rng: Rng) {
  const ship = new T.Group();
  ship.position.set(306, 0, 44);
  const b = new Builder(), u = new Builder(), l = new Builder();
  hull(b, u);
  b.box(9.29, 5.721, 7.15, ivory, [-14.806, 8.2, 0]);
  b.box(9.84, .337, 8.06, dark, [-14.784, 11.176, 0]);
  b.box(6.82, 2.44, 7.486, '#ddd9ca', [-13.716, 12.542, 0]);
  b.box(7.32, .24, 8.024, green, [-13.654, 13.854, 0]);
  b.cyl(1.045, 1.306, 5.628, red, [-18.503, 13.417, 0], undefined, 12);
  b.cyl(1.13, 1.122, .483, ivory, [-18.503, 15.223, 0], undefined, 12);
  b.cyl(1.186, 1.094, .633, black, [-18.503, 16.012, 0], undefined, 12);
  b.cyl(.084, .156, 6.127, ivory, [-12.613, 17.01, 0], undefined, 8);
  b.box(.165, .092, 4.294, ivory, [-12.61, 18.317, 0]);
  b.box(.197, .164, 2.181, ivory, [-12.61, 16.066, 0]);
  l.add(new T.IcosahedronGeometry(.176), '#ffd885', [-12.61, 20.141, 0], undefined, 1, 3.4);

  // Both side elevations and the angled face seen head-on from Long Bridge.
  for (const side of [-1, 1]) {
    b.box(6.766, 1.174, .122, dark, [-13.697, 12.783, side * 3.747]);
    b.box(9.29, .143, .132, green, [-14.802, 9.702, side * 3.578]);
    for (let i = 0; i < 5; i++) {
      const x = -16.303 + i * 1.307;
      l.box(1.179, .95, .051, i === 2 ? '#93684b' : '#ffd196', [x, 12.749, side * 3.804], undefined, 1.179);
      for (const h of [7.44, 9.34]) {
        const lit = (i + (h > 8 ? 1 : 0)) % 3 !== 0;
        const spot: Point = [-18.043 + i * 1.661, h, side * 3.643];
        b.cyl(.429, .429, .113, dark, spot, [pi / 2, 0, 0], 8);
        l.cyl(.32, .32, .135, lit ? '#ffcb76' : '#29444f', spot, [pi / 2, 0, 0], 8, lit ? 1.34 : 1);
      }
    }
    rail(u, [-12.61, 18.29, 0], [-14.986, 13.95, side * 3.94], .045, dark);
    b.box(.24, .325, 7.901, dark, [side > 0 ? -10.412 : -17.051, 13.663, 0]);
    b.box(.242, 1.157, 7.172, dark, [side > 0 ? -10.394 : -17.071, 12.737, 0]);
    for (let k = -2; k <= 2; k++) {
      l.box(.061, .913, 1.246, k === 1 ? '#bd8558' : '#ffd396', [side > 0 ? -10.252 : -17.215, 12.736, k * 1.414], undefined, 1.46);
    }
    b.box(.524, .38, .69, dark, [-10.214, 11.377, side * 3.945]);
    l.add(new T.IcosahedronGeometry(.177), side > 0 ? '#fc582e' : '#61e4b0', [-9.933, 11.531, side * 4.039], undefined, 1, 3.21);
    u.add(new T.TorusGeometry(.409, .089, 4, 12), '#d96d39', [-11.288, 9.903, side * 3.738]);
    for (let i = 0; i < 6; i++) {
      const x = -17 + i * 6.136;
      const spot: Point = [x, 4.153, side * 4.583];
      u.cyl(.351, .351, .098, ochre, spot, [pi / 2, 0, 0], 8);
      u.cyl(.287, .287, .124, black, spot, [pi / 2, 0, 0], 8);
    }
  }

  // Ribbed shipping containers. The separate end panels, rails, corners
  // and locking bars are especially apparent on the approach from the east.
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
    const x = -6.817 + i * 5.208, h = 6.53 + j * 2.323;
    const c = rng.pick(['#365d7a', '#a54535', '#38806c', '#bc8743']);
    b.box(5.122, 2.259, 6.793, c, [x, h, 0]);
    for (const side of [-1, 1]) {
      for (let k = -3; k <= 3; k++) u.box(.143, 2.097, .081, c, [x + k * .643, h, side * 3.404]);
      u.box(5.16, .091, .11, dark, [x, h + 1.079, side * 3.415]);
      u.box(.762, .321, .074, '#ddd1a8', [x - 1.965, h + .722, side * 3.434]);
      if (i === 4) {
        u.box(.076, 2.184, .086, dark, [x + 2.581, h, side * 1.672]);
        for (let k = 1; k <= 4; k++) u.box(.091, 1.88, .077, '#b1aca3', [x + 2.601, h, side * (.637 * k)]);
      }
    }
  }
  b.cyl(.092, .219, 8.959, ivory, [21.333, 10.609, 0], undefined, 8);
  b.box(.217, .217, 2.771, ivory, [21.333, 13.116, 0]);
  l.add(new T.IcosahedronGeometry(.194), '#ffd8a1', [21.333, 15.117, 0], undefined, 1, 3.81);
  for (const side of [-1, 1]) {
    rail(b, [21.333, 14.268, 0], [15, 5.585, side * 4.412], .052, dark);
    rail(b, [21.333, 14.268, 0], [25.654, 7.612, side * .716], .041, dark);
    l.add(new T.IcosahedronGeometry(.129), '#ffc977', [21.333, 13, side * 1.353], undefined, 1, 1.756);
    const yaw = side > 0 ? .881 : -.881;
    const hole = new T.CylinderGeometry(.34, .372, .238, 8);
    hole.rotateZ(pi / 2);
    b.add(hole, black, [24.79, 5.696, side * 1.071], [0, -yaw, 0]);
    const ring = new T.TorusGeometry(.389, .07, 4, 12);
    b.add(ring, ochre, [24.857, 5.708, side * 1.086], [0, side > 0 ? .698 : pi - .698, 0]);
  }
  const fittings = u.mesh(matte, false);
  fittings.receiveShadow = true;
  ship.add(b.mesh(amberBounce(.061)), l.mesh(glow, false), nearby(176, fittings));
  return ship;
}

function crane(b: Builder, lights: Builder) {
  const support = '#ca8643';
  const frame = new Builder(), glow = new Builder();
  for (const side of [-1, 1]) {
    for (const x of [-3, 3]) frame.box(.593, 18, .592, support, [x, 9, side * 3]);
    for (const y of [5, 11, 17]) {
      frame.box(6.6, .5, .5, support, [0, y, side * 3]);
      frame.box(.5, .5, 6.6, support, [side * 3, y, 0]);
      const z = side * 3;
      const lean = y === 11 ? -1 : 1;
      rail(frame, [-2.89 * lean, y, z], [2.89 * lean, y - 5.84, z], .304, support);
      rail(frame, [z, y, -2.89 * lean], [z, y - 5.84, 2.89 * lean], .304, support);
    }
    frame.box(.221, 2.147, .22, support, [side * 2.38, 18.168, 2.552]);
    for (const z of [-2.018, 2.018]) glow.box(1.497, 1.336, .131, '#ffd28c', [side * .917, 19.738, z], undefined, 1.537);
    rail(frame, [side * 1.24, 18.527, 3.28], [0, 27, -.662], .353, support);
  }
  frame.box(7.56, .42, 7.5, dark, [0, 17.629, 0]);
  frame.box(4, 3, 4, ivory, [0, 19.42, 0]);
  frame.box(4.727, .255, 4.723, dark, [0, 20.958, 0]);
  frame.box(3.238, 2.947, 4.177, dark, [0, 19.445, 4.346]);
  const arm = (i: number, side: number, high: boolean): Point => [side * .743, 21 + i * 1.049 + (high ? 1.457 : 0), 3.47 - i * 3.049];
  for (const side of [-1, 1]) {
    for (const high of [true, false]) rail(frame, arm(0, side, high), arm(9, side, high), .209, support);
    for (let i = 0; i < 9; i++) {
      rail(frame, arm(i, side, i % 2 === 0), arm(i + 1, side, i % 2 !== 0), .16, support);
      if (side === 1) rail(frame, arm(i, side, false), arm(i, -side, false), .107, support);
    }
    rail(frame, [0, 27, -.662], arm(9, side, true), .061, dark);
    rail(frame, [0, 27, -.662], [side * 1.31, 20, 5.751], .064, dark);
    rail(frame, arm(9, side, false), [side * .32, 12.498, -23.979], .059, dark);
  }
  frame.box(1.494, 1.616, .662, support, [0, 31.184, -23.948]);
  frame.cyl(.768, .721, .536, dark, [0, 12.286, -23.953], [pi / 2, 0, 0], 10);
  frame.add(new T.TorusGeometry(.526, .108, 4, 12, 1.48 * pi), dark, [0, 11.372, -23.971]);
  glow.add(new T.IcosahedronGeometry(.257), '#fc5331', [0, 32.141, -23.957], undefined, 1, 3.28);
  b.merge(frame, [252, .4, 104], .15);
  lights.merge(glow, [252, .4, 104], .15);
}

export function quay() {
  const dock = new T.Group(), b = new Builder(), l = new Builder();
  const rng = new Rng(7341);
  b.box(91.5, 4.703, 35, '#595957', [280.332, -.363, 90.736]);
  b.box(92.1, .535, 35.53, '#76746a', [280.332, 2.083, 90.736]);
  for (let i = 0; i < 15; i++) {
    const x = 237.52 + i * 6.113;
    b.cyl(.37, .416, .918, dark, [x, 2.645, 74.558], undefined, 8);
    b.cyl(.593, .579, .193, ochre, [x, 3.126, 74.558], undefined, 8);
    b.box(.679, 3.83, .707, '#464746', [x, .384, 73.17]);
    if (i % 4 === 0) {
      b.cyl(.071, .123, 4.34, dark, [x, 4.517, 78.533], undefined, 7);
      b.cyl(.12, .591, .375, green, [x, 6.754, 78.533], undefined, 7);
      l.cyl(.284, .179, .58, '#ffc574', [x, 6.296, 78.533], undefined, 7, 2.871);
    }
    if (i !== 2 && i !== 3 && rng.chance(.78)) {
      const crates = rng.int(1, 3);
      for (let j = 0; j < crates; j++) {
        const c = rng.pick(['#835343', '#496b7c', '#9f7c36', '#576957']);
        b.box(5.99, 2.468, 4.699, c, [x, 3.566 + j * 2.532, 91.822]);
      }
    }
  }
  crane(b, l);
  for (const side of [-1, 1]) {
    const mooring: Point = [306 + side * 17.49, 5.392, 48.3 - side * 2.183];
    const sag: Point = [305 + side * 18.07, 2.583, 61.611];
    rail(b, mooring, sag, .085, '#ac996a');
    rail(b, sag, [237.52 + (side > 0 ? 14 : 8) * 6.113, 2.93, 74.558], .085, '#ac996a');
  }
  dock.add(b.mesh(amberBounce(.053)), l.mesh(glow, false));
  return dock;
}
