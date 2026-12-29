import { type Landscape, type Point } from '../core/scenery';
import { Rng } from '../core/math';
import type { GroundLight } from './ground-light';

const tau = Math.PI * 2;
const gardens = [
  ['#519044', '#316942', '#b7c842', '#759d43', '#dbab31', '#fee380', '#e39279', '#f6c0a4'],
  ['#3a8263', '#286b53', '#9bbe5e', '#438954', '#337245'],
  ['#233959', '#182839', '#2b415f', '#4c5884', '#1c575e'],
];
const blossom = ['#8eb556', '#679749', '#d9dd79', '#a5c251', '#f7c862', '#f9e9ac', '#f49f8a', '#ffdee1'];
const roofs = [
  ['#9d432d', '#c64524', '#9e6051', '#813443'],
  ['#7d3f29', '#c15334', '#37666e', '#365469'],
  ['#344257', '#653946', '#273752', '#674057'],
];

export function copse(p: Landscape, zone: number, light: GroundLight, r: Rng, x: number, y: number,
  z: number, h: number, bank: (x: number, z: number) => number) {
  const { b } = p;
  const w = h * (zone === 0 ? 0.416 : 0.269);
  const colour = r.pick(gardens[zone]);
  light.cast(x, z, w * 1.32, h);
  // The centre of a trunk alone isn't sufficient on a steep bank.
  // Set the bottom below its lowest corner and send two exposed roots
  // down the bank, following the actual grade beneath this tree.
  const r0 = 0.0545 * h, top = y + 0.486 * h;
  const a = bank(x - r0, z - r0), c = bank(x + r0, z - r0);
  const d = bank(x - r0, z + r0), e = bank(x + r0, z + r0);
  const bottom = Math.min(y - 0.142 * h, Math.min(a, c, d, e) - 0.104);
  const steep = y - bottom > 0.143 * h;
  b.block([x, (top + bottom) * 0.5, z], [2 * r0, top - bottom, 2 * r0], '#5c3d37', undefined, 0.42);
  if (steep) {
    const slope = Math.atan2(a + c - d - e, a + d - c - e);
    for (const k of [-0.754, 0.754]) {
      const u = x + h * 0.139 * Math.cos(slope + k), v = z + h * 0.139 * Math.sin(slope + k);
      b.rail([x, y + 0.14 * h, z], [u, bank(u, v) - 0.051 * h, v], 0.063 * h, '#442e32', 0, 0.644);
    }
  }
  if (zone === 0) {
    b.clump([x, y + h * 0.606, z], [w * 1.07, h * 0.399, w], colour, [0.328, h, 0.121], 0.31);
    const n = r.chance(0.53) ? 2 : 1;
    const nearby = Math.abs(x) < 84 && h > 3.37;
    const sunlit = blossom[gardens[0].indexOf(colour)];
    for (let i = 0; i < n; i++) {
      const a = i * 3 + h, off = 0.66 * w;
      const centre: Point = [x + Math.cos(a) * off, y + h * 0.564, z + Math.sin(a) * off];
      b.clump(centre,
        [w * 0.754, h * 0.297, w * 0.85], colour, [0.21, a, 0.333], 0.38);
      if (nearby || steep) b.rail([x, y + h * 0.148, z], centre, h * 0.064, '#54362f', 0, 0.654);
      if (nearby) {
        b.clump([centre[0] + 0.041 * h, centre[1] + 0.17 * h, centre[2] - 0.058 * h],
          [w * 0.628, h * 0.189, w * 0.718], sunlit, [0.53, a * 1.53, -0.14], 0.438);
      }
    }
    if (nearby) b.clump([x - 0.057 * h, y + h * 0.834, z + 0.041 * h],
      [w * 0.613, h * 0.194, w * 0.67], sunlit, [0.21, z, 0.318], 0.483);
  } else {
    // Irregular, overlapping whorls stop the conifers looking like
    // stakes as they pass beneath the wing. Snow sits on the shoulders.
    const ice = zone === 2 && r.chance(0.73);
    const turn = r.next() * tau;
    const n = h < 4 ? 2 : 3;
    for (let j = 0; j < n; j++) {
      const f = j / n, radius = w * (1 - f * 0.62);
      const up = 0.186 + f * 0.791;
      const tip: Point = [x + f * 0.036 * h, y + h * Math.min(1.06, up + 0.415 + 0.44 / n), z];
      const at = (k: number): Point => {
        const a = turn + k * tau / 8 + j;
        const extent = radius * (k % 2 ? 1 + 0.117 * Math.sin(7 * a) : 0.732);
        return [x + Math.cos(a) * extent, y + h * up + (k % 2 ? -0.092 : 0.076) * radius,
          z + Math.sin(a) * extent];
      };
      let prev = at(8);
      for (let k = 7; k >= 0; k--) {
        const next = at(k);
        const highlighted = ice && j > 0 && (j === n - 1 || k % 3 !== 1);
        const paint = highlighted ? (j === n - 1 ? '#8293ae' : '#526c87') : colour;
        const shade = r.range(0.847, 1.149);
        if (zone === 2 && h > 5.317 && Math.abs(x) < 98 && j !== n - 1) {
          const lip: Point = [x + ((prev[0] + next[0]) * 0.5 - x) * 1.124,
            Math.min(prev[1], next[1]) - 0.109 * radius,
            z + ((prev[2] + next[2]) * 0.5 - z) * 1.124];
          b.facet(prev, lip, tip, paint, shade, undefined, 0.41);
          b.facet(lip, next, tip, paint, shade * 0.973, undefined, 0.418);
        } else b.facet(prev, next, tip, paint, shade, undefined, 0.463);
        prev = next;
      }
    }
  }
}

// Face the bend in the river. Sample the ground in the house's own
// frame so the cellar, door sill and last step all meet their terrace.
export function cottage(p: Landscape, zone: number, light: GroundLight, r: Rng, x: number, y: number, z: number,
  yaw: number, land: (x: number, z: number) => number) {
  const { b, l } = p;
  const side = Math.sign(x);
  const size = r.range(0.853, 1.113), height = r.chance(0.376) ? 4.619 : 3.109;
  const roof = r.pick(roofs[zone]);
  const wall = zone === 2 ? r.pick(['#9a574c', '#ac7047', '#735366']) :
    r.pick(['#e4a757', '#fff1b6', '#dda874', '#c67a5f', '#ded7ac']);
  const beam = '#573744';
  const glow = zone === 0 ? '#ffd771' : '#ffaf40';
  const a = Math.sin(yaw), c = Math.cos(yaw);
  const ground = (u: number, v: number) => (land(
    x + size * (c * u + a * v), z + size * (c * v - a * u)) - y) / size;
  const corners = [-2.29, 2.29].flatMap((u) => [ground(u, -2.31), ground(u, 2.31)]);
  const floor = Math.max(0.219, Math.max(...corners) + 0.042, ground(0, 3.37) + 0.376);
  const depth = floor - Math.min(...corners) + 0.27;
  const facing = (u: number, v: number, at: number, w: number, h: number, col: string) =>
    b.facet([u - w, v - h, at], [u + w, v - h, at], [u + w, v + h, at], col, 1, [u - w, v + h, at]);
  p.place([x, y + size * floor, z], yaw, () => {
    b.block([0, 0.052 - depth * 0.5, 0], [4.572, depth + 0.11, 4.611],
      zone === 2 ? '#424059' : '#745957', undefined, 0.36);
    b.block([0, 0.036, 0], [4.733, 0.28, 4.827], beam);
    b.block([0, height * 0.5, 0], [4.232, height, 4.016], wall, undefined, 0.611);
    for (const d of [-1, 1]) {
      b.block([1.24 * d, height + 0.733, 0], [3.191, 0.257, 4.622], roof, [0, 0, -0.609 * d], 0.718);
      if (zone === 2 && r.chance(0.61))
        b.block([1.24 * d, height + 0.896, 0.061], [2.923, 0.13, 4.323], '#b7c7ef', [0, 0, -0.609 * d]);
      b.facet([-2.15 * d, height - 0.09, 1.991 * d], [2.15 * d, height - 0.09, 1.991 * d],
        [0, height + 1.635, 1.991 * d], wall);
      b.block([d * 2.011, height * 0.5, 1.939], [0.229, height, 0.242], beam);
      b.rail([d * 2.201, height, 2.042], [0, height + 1.563, 2.042], 0.118, beam);
      for (let j = 0; j < (height > 4 ? 2 : 1); j++) {
        const up = 1.46 + 1.791 * j, value = r.range(1.947, 3.81);
        const lit = r.chance(zone === 2 ? 0.916 : 0.583);
        b.block([1.326 * d, up, 1.998], [0.889, 1.139, 0.169], beam);
        b.block([side * 2.121, up, 0.872 * d], [0.141, 1.139, 0.889], beam);
        if (lit) {
          l.block([1.326 * d, up, 2.09], [0.664, 0.894, 0.069], glow, undefined, 0.779, value);
          l.block([side * 2.217, up, 0.872 * d], [0.047, 0.894, 0.654], glow, undefined, 0.779, value);
          facing(1.326 * d, up, 2.129, 0.038, 0.461, beam);
          facing(1.326 * d, up + 0.089, 2.129, 0.342, 0.038, beam);
        }
        facing(1.326 * d, up - 0.566, 2.128, 0.514, 0.058, zone === 2 ? '#acbedb' : '#efd6a1');
      }
    }
    b.block([0, 1.13, 2.032], [1.027, 2.129, 0.161], beam);
    facing(0, 1.117, 2.123, 0.405, 0.951, zone === 2 ? '#6e3140' : '#12615a');
    l.block([0, 1.571, 2.14], [0.381, 0.46, 0.044], glow, undefined, 0.56, 1.88);
    l.block([0, height + 0.47, 2.011], [0.64, 0.526, 0.089], glow, undefined, 0.667, 2.77);
    b.block([0.847, height + 1.512, -0.863], [0.603, 2.655, 0.596], '#893d33', undefined, 0.52);
    b.block([0.847, height + 2.834, -0.863], [0.779, 0.236, 0.788], beam);
    const run = 0.318, sill = 0.158;
    let n = 2;
    while (n < 11 && (floor + sill - ground(0, 2.29 + n * run)) / n > 0.217) n++;
    const rise = (floor + sill - ground(0, 2.29 + n * run)) / n;
    const tread = (j: number) => 2.29 + (j + 0.5) * run;
    for (let j = 0; j < n; j++) {
      const top = sill - rise * j, v = tread(j);
      const foot = Math.min(ground(-0.76, v + 0.147), ground(0.76, v + 0.147)) - floor;
      const h = Math.max(0.175, top - foot + 0.163);
      b.block([0, top - h * 0.5, v], [1.53, h, run + 0.015], j % 2 ? '#ad8770' : '#a17a68', undefined, 0.61);
    }
    if (n >= 3) {
      const rail = side * 0.701;
      for (const j of [0, n - 1]) b.block([rail, sill - j * rise + 0.412, tread(j)], [0.09, 0.859, 0.09], beam);
      b.rail([rail, sill + 0.818, tread(0)], [rail, sill + 0.818 - rise * (n - 1), tread(n - 1)], 0.097, beam);
    }
  }, size);
  light.cast(x, z, size * 4.6, height + 2.41);
  light.pool(x + a * size * 3.571, z + c * size * 3.571, size * 5.8, zone === 2 ? 0.86 : 0.34);
}
