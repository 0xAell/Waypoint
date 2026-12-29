import * as T from 'three';
import { Landscape, type Point } from '../core/scenery';
import { brass, gold, iron, ink, milk, type Paint } from '../inside/art';
import { seaLevel, upperLanding } from './survey';

const { sin, cos, PI } = Math;
const { column, deck, footings } = upperLanding;
const sides = [-1, 1];
const brick = '#8b4841', slate = '#493b43', cap = '#a56f57', rust = '#ac4732';

// Each bearing supports two pairs of steel cantilevers. Keep the
// shafts continuous down past the water and the high tide mark.
export function trestle(p: Landscape, side: number) {
  const { b, l } = p;
  const col = side < 0 ? '#873535' : '#226160';
  const along = -side * PI * 0.5;
  const tide = seaLevel - deck;
  for (const z of footings) {
    p.place([side * column, 0, z], along, () => {
      b.block([0, (tide - 10.91) / 2, 0], [2.779, -tide - 0.381, 4.701], brick, undefined, 0.241);
      b.block([0, tide - 1.949, 0], [3.87, 6.258, 6.036], slate, undefined, 0.313);
      for (const h of [1.211, 2.119, 8.631, 17.726, 30.067, 38.446])
        b.block([0, tide + h, 0], [3.114, 0.417, 5.067], h < 3 ? iron : cap, undefined, 0.468);
      for (const d of sides) {
        const x = d * 1.131;
        b.block([x, -30.813, 2.339], [0.342, 49.426, 0.393], slate, undefined, 0.337);
        for (const h of [-6.763, -7.369, -11.697, -16.534])
          b.block([x, h, 2.309], [0.451, 0.221, 0.571], cap, undefined, 0.555);
        b.block([d * 0.717, -8.47, 2.361], [0.146, 1.634, 0.171], col);
      }
      // A ventilated opening with a lamp in the works below the deck.
      b.block([0, -8.653, 2.393], [1.223, 1.326, 0.134], ink);
      for (let j = -2; j <= 2; j++)
        l.block([j * 0.212, -8.551, 2.479], [0.132, 0.903, 0.044], '#faab44', undefined, 0.345, 1.668);
      for (const y of [-7.961, -9.337])
        b.block([0, y, 2.391], [1.652, 0.164, 0.481], brass, undefined, 0.411);
      b.block([0, -6.146, 0], [3.299, 0.872, 5.091], cap, undefined, 0.351);
    });
  }
  // The soffits of the three arches meet the capitals at the same
  // abscissa as the springing of the visible stonework.
  const y = -8.489, radius = 1.683;
  for (let j = 0; j < 3; j++) {
    const mid = (footings[j] + footings[j + 1]) / 2;
    p.place([side * column, 0, mid], along, () => {
      const at = (a: number, w: number, z = 2.433): Point => [cos(a) * w, y + sin(a) * w, z];
      for (let i = 0; i < 12; i++) {
        const a = i * PI / 12, u = (i + 1) * PI / 12;
        const rim = i === 5 || i === 6 ? 2.253 : 2.067;
        const x = at(a, radius), v = at(u, radius);
        b.facet(x, at(a, rim), at(u - 0.014, rim), i % 2 ? cap : '#c48a60', 1, v);
        b.facet(at(u, radius, -2.362), at(a, radius, -2.362), x, slate, 0.469, v);
        b.facet([x[0], x[1], 2.33], [x[0], -5.872, 2.33], [v[0], -5.872, 2.33],
          brick, 0.791, [v[0], v[1], 2.33], 0.58);
      }
    });
  }
  const centre = (footings[0] + footings[3]) / 2;
  p.place([side * column, 0, centre], along, () => {
    b.block([0, -0.381, -3.936], [15.121, 0.762, 1.161], slate, undefined, 0.417);
    b.block([0, -5.519, 0], [22.021, 1.724, 5.36], brick, undefined, 0.361);
    b.block([0, -6.157, 0], [22.112, 0.203, 5.654], cap, undefined, 0.472);
    b.block([0, -4.786, 0], [22.123, 0.314, 5.751], col, undefined, 0.387);
    for (const v of [-4.641, -5.047])
      b.block([0, v, 2.737], [22.141, 0.122, 0.354], brass, undefined, 0.443);
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 3.066;
      b.block([x, -4.591, 2.221], [0.547, 0.54, 0.597], iron);
      b.block([x, -4.394, 2.221], [0.527, 0.103, 0.591], brass);
      b.block([x, -2.641, -2.622], [0.411, 4.431, 0.39], col, undefined, 0.547);
      b.rail([x, -0.647, -2.624], [x, -4.483, 2.243], 0.216, iron);
      b.block([x, -0.749, 0], [0.393, 0.318, 5.782], col);
      if (i < 7) {
        b.rail([x, -0.724, 2.217], [x + 3.066, -4.427, 2.217], 0.136, iron);
        b.rail([x, -4.427, 2.128], [x + 3.066, -0.724, 2.128], 0.123, col);
        b.block([x + 1.533, -2.575, 2.268], [0.328, 0.328, 0.112], brass, [0, 0, PI / 4]);
      }
    }
  });
}

// The release levers are on the inboard ends of the two enamel signs.
export function signal(board: Paint, direction: number, pin: number) {
  const { b, l } = board;
  const arm = new Landscape();
  const front: Point = [PI / 2, 0, 0];
  b.cyl(0.313, 0.313, 0.617, iron, [pin, 4.204, 0.127], front, 16);
  b.cyl(0.241, 0.241, 0.153, brass, [pin, 4.204, 0.434], front, 16);
  b.cyl(0.146, 0.146, 0.137, ink, [pin, 4.204, 0.539], front);
  l.cyl(0.112, 0.112, 0.027, '#ffcf61', [pin, 4.204, 0.616], front, 12, 2.941);
  arm.b.block([0.653, 0, 0], [2.056, 0.121, 0.089], ink);
  arm.b.block([1.283, 0, 0], [1.786, 0.332, 0.096], rust, undefined, 0.586);
  arm.b.block([1.693, 0, 0], [0.284, 0.338, 0.107], milk);
  for (const side of sides) {
    arm.b.block([1.289, side * 0.149, 0], [1.837, 0.038, 0.132], gold);
    arm.b.column([0.523, side * 0.064, 0.064], 0.034, 0.042, brass, front, 8);
  }
  arm.b.column([-0.403, 0, 0], 0.156, 0.143, ink, front, 12);
  arm.b.column([-0.403, 0, 0.066], 0.093, 0.035, brass, front, 12);
  const boom = arm.finish();
  boom.position.z = 0.214;
  boom.name = 'Departure signal';
  const frame = new T.Group();
  frame.position.set(pin, 4.204, 0.127);
  frame.scale.x = direction;
  frame.add(boom);
  board.group.add(frame);
}
