import type { Landscape, Point } from '../core/scenery';
import { brass, gold, half, ink, iron, milk } from '../inside/art';

const sides = [-1, 1];
const green = '#17605e', wine = '#922536', strap = '#573332';
const axle: Point = [0, 0, half];
const { sin, cos, PI } = Math;

// Four wheels with gilt hubs, foot brake, corner uprights and a hand
// rail on either end. The usable shelf is 1 metre wide at 48 cm.
export function handcart(p: Landscape, paint = green) {
  const { b } = p;
  for (const z of [-0.663, 0.663]) {
    b.column([0, 0.166, z], 0.048, 0.97, iron, axle);
    for (const d of sides) {
      const x = d * 0.435;
      b.column([x, 0.166, z], 0.167, 0.098, ink, axle, 16);
      b.column([x, 0.166, z], 0.126, 0.107, wine, axle, 16);
      b.column([x, 0.166, z], 0.069, 0.143, brass, axle);
      b.column([x, 0.166, z], 0.031, 0.16, iron, axle, 6);
      b.block([x - d * 0.091, 0.258, z], [0.078, 0.221, 0.087], iron);
    }
  }
  b.block([0, 0.407, 0], [1.117, 0.125, 1.933], paint, undefined, 0.381);
  b.block([0, 0.459, 0], [1.124, 0.042, 1.941], brass, undefined, 0.543);
  b.rail([0.422, 0.221, 0.463], [0.422, 0.347, 0.704], 0.038, iron);
  b.block([0.487, 0.21, 0.455], [0.128, 0.067, 0.117], wine);
  for (const d of sides) {
    const x = 0.523 * d, z = 0.871 * d;
    for (const v of sides) {
      b.column([x, 0.809, z * v], 0.03, 0.724, brass);
      b.column([x, 0.497, z * v], 0.05, 0.117, iron);
    }
    b.rail([-x, 1.156, z], [x, 1.156, z], 0.062, iron, 7);
    b.rail([x, 0.812, z], [x, 0.812, -z], 0.052, iron, 7);
    b.rail([-0.327, 1.156, z], [0.327, 1.156, z], 0.082, strap, 7);
  }
}

export function parcels(p: Landscape) {
  const { b } = p;
  for (let k = 0; k < 2; k++)
    for (let j = 0; j < 2; j++) {
      const d = 1 - 2 * k, x = d * 0.246, z = (1 - 2 * j) * 0.416;
      const h = (k === 0 ? 0.426 : 0.512) + j * 0.069;
      const y = 0.48 + h * 0.5;
      b.block([x, y, z], [0.476, h, 0.804], j !== k ? '#d99450' : '#a05838', undefined, 0.532);
      for (const off of [-0.227, 0.227]) b.block([x, y, z + off], [0.489, h + 0.014, 0.037], milk);
      b.block([x, y, z], [0.032, h + 0.019, 0.823], brass);
      b.block([x + 0.121, 0.483 + h, z - 0.06], [0.134, 0.008, 0.191], milk);
      b.block([x + 0.124, 0.484 + h, z - 0.107], [0.077, 0.011, 0.044], wine);
      b.block([x + 0.121, 0.484 + h, z - 0.028], [0.101, 0.011, 0.013], iron);
      b.block([x + d * 0.239, y - 0.042, z], [0.009, 0.139, 0.211], milk);
      b.block([x + d * 0.246, y - 0.007, z - 0.06], [0.01, 0.046, 0.049], wine);
      for (const v of [0, 0.031])
        b.block([x + d * 0.246, y - 0.052 - v, z], [0.009, 0.011, 0.143], ink);
    }
}

// Gusseted canvas bags. Vary the swollen seams and pinch the neck
// below the fan of folds. The leather ties meet at the brass button.
export function mailbags(p: Landscape) {
  const { b } = p;
  const palette = ['#d2a060', '#ae703d', '#a34a37', '#e2b369'];
  for (const [i, tint] of palette.entries()) {
    const x = i % 2 ? -0.241 : 0.241, z = i > 1 ? -0.414 : 0.414;
    const h = [0.852, 0.718, 0.777, 0.827][i];
    const columns = Array.from({ length: 16 }, (_, j) => {
      const a = PI / 8 * j, fold = 0.9 + 0.07 * sin(5 * a + i);
      const at = (radius: number, t: number, offset = 0): Point =>
        [x + radius * fold * 0.241 * sin(a), 0.48 + t * h, z + offset + radius * 0.388 * fold * cos(a)];
      return [at(0.879, 0), at(1.034, 0.098), at(0.943, 0.549), at(0.763, 0.733, 0.02),
        at(0.227, 0.832, 0.053), at(0.213, 0.888, 0.053),
        at(j % 2 ? 0.527 : 0.399, j % 2 ? 1.026 : 0.983, 0.047)];
    });
    for (const [j, a] of columns.entries()) {
      const next = columns[(j + 1) % columns.length];
      for (const [k, paint] of [tint, tint, tint, tint, strap, tint].entries()) {
        b.facet(a[k], next[k], next[k + 1], paint, j % 4 ? 1 : 0.819, a[k + 1], k === 5 ? 0.386 : 0.714);
        if (j === 0 || j === 8) b.rail(a[k], a[k + 1], 0.013, '#fdd697');
      }
      b.facet(a[6], next[6], [x, 0.48 + h * 0.916, z + 0.055], strap, 0.762);
    }
    const d = Math.sign(x), pin = columns[x > 0 ? 4 : 12];
    const seal = pin[5];
    const tie: Point = [x + d * 0.187, pin[3][1] - 0.018, z + 0.053];
    b.rail(seal, tie, 0.018, wine);
    b.block([x + d * 0.212, tie[1] - 0.067, tie[2]], [0.018, 0.137, 0.086], milk, [-0.104, 0, d * 0.383]);
    b.column([x + d * 0.211, tie[1] - 0.061, tie[2]], 0.032, 0.033, wine, axle);
    b.round(seal, [0.03, 0.037, 0.024], gold);
  }
}

export function valises(p: Landscape) {
  const { b } = p;
  for (const [j, tint] of [green, wine].entries()) {
    const z = j ? -0.416 : 0.416, h = j ? 0.521 : 0.453;
    const y = 0.48 + h * 0.5;
    b.block([0, y, z], [0.932, h, 0.77], tint, undefined, 0.513);
    b.block([0, y + 0.117, z], [0.957, 0.037, 0.793], strap);
    for (const d of sides) {
      b.block([0, y, z + 0.244 * d], [0.969, h + 0.037, 0.063], strap);
      b.block([0.489, y + 0.103, z + 0.244 * d], [0.03, 0.117, 0.082], brass);
      b.block([0, 0.509 + h, z + 0.115 * d], [0.056, 0.064, 0.042], brass);
    }
    b.block([0, 0.554 + h, z], [0.046, 0.038, 0.286], ink);
  }
}
