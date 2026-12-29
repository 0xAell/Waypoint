import { Rng, lerp } from '../core/math';
import type { Landscape, Point } from '../core/scenery';
import type { Shoal } from './survey';
import { fir, orchard } from './uplands';

const { sin, cos, PI, abs } = Math;
const exposures = [
  ['#804841', '#975440', '#b17853', '#d29661', '#719139', '#496935', '#706332'],
  ['#aca697', '#d4cfaf', '#e8e0bc', '#f1deb7', '#498672', '#3f6a62', '#49604f'],
  ['#323455', '#484d6a', '#555373', '#747597', '#7889ab', '#43556f', '#213355'],
];
const bushes = [
  ['#547439', '#8c962d', '#6d8838', '#f6bf76', '#dc8e76'],
  ['#234f45', '#537751', '#7d983f', '#326159', '#4b9381'],
  ['#213652', '#394c68', '#1f4157', '#6884ae', '#95a9ba'],
];

// A broken ledge runs around the foot of the destination. The lowest
// row shares the exact vertices of the promontory above the waterline.
// Roots sit in the surface triangles rather than on a nominal cylinder.
export function landfall(p: Landscape, zone: number, site: Shoal, ring: Point[][]) {
  const random = new Rng(539 + zone * 3288);
  const { b } = p, palette = exposures[zone], shrubs = bushes[zone];
  const rows = ring.map((column, i) => {
    const [x, y, z] = column[7];
    const a = i * 2 * PI / ring.length;
    const seam = 1.66 * sin(4 * a + zone * 2.73) + 0.973 * cos(7 * a) + 0.361 * cos(13 * a);
    const ground = y - site.height;
    const ledge = -15.82 + seam - 2.73 * cos(a);
    const slope = sin(2 * a + zone) * 0.063;
    const row = (r: number, h: number): Point => [r * x, h, r * z];
    const cut = random.range(0.017, 0.06);
    return [
      row(1, ground),
      row(0.939 + cut, lerp(ground, ledge, 0.37)),
      row(0.948 - 0.036 * sin(9 * a), ledge - 5.276),
      row(0.962 + cut, ledge - 4.644),
      row(0.944 + cut, ledge - 3.876),
      row(0.891 + cut, ledge - 2.571),
      row(0.909 + cut, ledge - 1.713),
      row(0.877 + slope, ledge - 1.196),
      row(0.777 + slope, ledge + random.range(-0.44, 0.38)),
      row(0.638 + 0.58 * slope, ledge + 1.14 + 1.71 * cos(4 * a)),
      row(0.362, ledge + 3.691),
    ];
  });
  p.place([0, site.height, 0], 0, () => {
    for (const [i, column] of rows.entries()) {
      const next = rows[(i + 1) % rows.length];
      const tint = zone !== 2 && i % 8 < 3 ? 5 : 4;
      const layers = [1, 2, 1, 3, 1, 2, 6, tint, 5, 6];
      for (const [k, band] of layers.entries()) {
        const colour = palette[band];
        const value = random.range(0.746, 1.161) * (k === 9 ? 0.411 : 1);
        const dim = k === 2 || k === 5 || k === 8 ? 0.569 : 0.832;
        b.facet(column[k], next[k], next[k + 1], colour, value, undefined, dim);
        b.facet(column[k], next[k + 1], column[k + 1], colour, value * 0.913);
      }
      const a = i * 2 * PI / rows.length;
      if (cos(a) < -0.44) continue;
      if (random.chance(0.664)) {
        const [x, y, z] = column[random.chance(0.63) ? 5 : 2];
        const w = random.range(1.72, 3.52);
        b.clump([x, y, z], [w, w * random.range(0.77, 1.76), 1.614],
          random.pick(palette.slice(0, 4)), [0.173, a, -0.218], 0.453);
      }
      const at = (k: number, j: number, d: number) =>
        0.287 * column[k][d] + 0.419 * next[k][d] + 0.294 * (j < k ? column[j][d] : next[j][d]);
      const x = at(8, 7, 0), y = at(8, 7, 1), z = at(8, 7, 2);
      const w = random.range(1.18, 2.48);
      b.clump([x, y - 0.114, z], [w * 1.367, w * 0.694, w], random.pick(shrubs), [0.161, a, -0.246], 0.313);
      const off = 0.73 * w;
      b.clump([x + cos(a) * off, y + 0.313 * w, z - sin(a) * off], [w * 0.811, w * 0.631, w * 0.824],
        random.pick(shrubs), [-0.147, a, 0.331], 0.438);
      const u = at(8, 9, 0), h = at(8, 9, 1), v = at(8, 9, 2);
      // Leave the space below the crane clear for a descending load.
      if (abs(u) < 5.24 || (v > 5 && v < 13.7 && abs(u) < 14.42)) continue;
      if (zone === 0 && i % 2 === 0) {
        p.place([u, h, v], a, () => orchard(p, random, zone, 0, 0, random.range(3.88, 7.74)));
      } else if (zone === 2 || (zone === 1 && i % 3 === 1)) {
        p.place([u, h, v], a, () => fir(p, random, zone, 0, 0, random.range(3.013, zone === 2 ? 8.634 : 5.12)));
      }
    }
  });
}
