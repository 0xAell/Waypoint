import { Landscape, type Point } from '../core/scenery';
import { Rng } from '../core/math';
import { brass, iron, milk } from '../inside/art';
import { quayEdge } from './survey';

const { cos, sin, PI } = Math;
const sides = [-1, 1];
const wall = [
  ['#80402e', '#ad6441', '#d68c59', '#ffdb91', '#623332'],
  ['#535364', '#907b6d', '#b1a790', '#ffe6b8', '#225052'],
  ['#422d44', '#763439', '#a65643', '#df9762', '#442c3a'],
];
const trim = ['#ad2f24', '#267575', '#853040'];
const gallery = -5.187;

// The lower rooms look out through the arches carrying the courtyard.
// The fanlights share a centre with the stone voussoirs and iron bars.
function fanlight(p: Landscape, zone: number, width: number, side: number) {
  const { b, l } = p, [shade, , stone, sill, frame] = wall[zone];
  const y = -2.637, floor = gallery + 0.431;
  const r = Math.min(0.987, 0.281 * width);
  const arch = (a: number, radius: number, z: number): Point => [radius * cos(a), y + radius * sin(a), z];
  const glow = ['#ffb656', '#ffde87', '#ffa438'][zone], shine = [1.687, 0.881, 2.459][zone];
  l.block([0, (y + floor) * 0.5, 0.043], [2 * r, y - floor, 0.038], glow, undefined, 0.567, shine);
  for (let j = 0; j < 11; j++) {
    const a = PI * j / 11, d = PI / 11;
    const top = r + (j === 5 ? 0.381 : 0.266);
    b.facet(arch(a, r, 0.152), arch(a, top, 0.152), arch(a + d - 0.023, top, 0.152),
      j % 2 ? sill : stone, 0.907, arch(a + d - 0.023, r, 0.152));
    l.facet([0, y, 0.062], arch(a, r, 0.062), arch(a + d, r, 0.062), glow, shine);
    b.rail(arch(a, r, 0.112), arch(a + d, r, 0.112), 0.078, frame);
  }
  for (let j = 0; j < 5; j++) b.rail([0, y, 0.11], arch((j + 1) * PI / 6, r, 0.111), 0.072, frame);
  for (const d of sides) {
    for (let j = 0; j < 5; j++)
      b.block([d * (r + 0.121), floor + (j + 0.5) * 0.422, 0.071], [0.234, 0.402, 0.181],
        j % 2 ? stone : sill, undefined, 0.817);
    b.block([d * r, (y + floor) * 0.5, 0.084], [0.128, y - floor, 0.158], frame);
  }
  for (let k = -1; k <= 1; k++) {
    b.block([k * r * 0.5, (y + floor) * 0.5, 0.117], [0.071, y - floor, 0.096], frame);
    b.block([0, y + (k - 1) * 0.696, 0.113], [r * 2.17, k === 1 ? 0.119 : 0.067, 0.126], frame);
  }
  if (zone === 0) {
    // Striped canvas shades and flower boxes along the school kitchens.
    for (let i = -4; i <= 4; i++) {
      const c = i % 2 ? '#efca7e' : '#812f2b';
      b.block([i * 0.261, y + 0.164, 0.618], [0.262, 0.088, 1.126], c, [0.281, 0, 0]);
      b.block([i * 0.261, y - 0.071, 1.157], [0.262, 0.171, 0.069], c);
    }
    b.block([0, floor + 0.074, 0.36], [1.964, 0.376, 0.434], shade);
    for (let k = -4; k <= 4; k++) {
      const u = 0.217 * k;
      b.clump([u, floor + 0.291, 0.406], [0.193, 0.239, 0.166], k % 2 ? '#52903a' : '#819b3b');
      b.clump([u, floor + 0.418 + 0.102 * cos(k), 0.449], [0.114, 0.119, 0.103],
        k % 3 ? '#ffca56' : '#ec7254', [0, k, 0.193]);
    }
  } else if (zone === 2) {
    // Sprung shelving with little parcels at every lit window.
    for (let j = 0; j < 2; j++) {
      const v = floor + 0.151 + j * 0.693;
      b.block([0, v, 0.19], [1.928, 0.083, 0.251], frame);
      for (let k = -2; k <= 2; k++) {
        const h = 0.287 + 0.137 * sin(k * 2.349 + side + j);
        b.block([k * 0.361, v + h / 2 + 0.036, 0.214], [0.319, h, 0.224], k % 2 ? '#b1744c' : stone);
        b.block([k * 0.361, v + h / 2 + 0.036, 0.223], [0.057, h + 0.013, 0.228], milk);
      }
    }
  }
}

function brickwork(p: Landscape, zone: number, width: number, r: Rng) {
  const { b } = p, [edge, brick, stone, sill, frame] = wall[zone];
  b.block([0, -13.126, -1.496], [width + 0.193, 26.13, 3.044], brick, undefined, 0.27);
  for (let i = 0; i < 38; i++) {
    const lower = i >= 14;
    const y = lower ? -5.391 - (i - 14) * 0.647 : -0.536 - i * 0.337;
    const split = r.range(0.29, 0.74) * width;
    for (const [x, w] of [[(split - width) / 2, split], [split / 2, width - split]])
      b.block([x, y, 0.024], [w - 0.026, lower ? 0.616 : 0.314, 0.031], r.chance(0.237) ? edge : brick,
        undefined, 0.821, r.range(0.861, 1.166) * (lower ? Math.max(0.34, 1.143 + y * 0.041) : 1));
  }
  for (const d of sides) {
    const x = width * 0.5 * d;
    b.block([x, -12.744, 0.066], [0.317, 25.17, 0.491], edge, undefined, 0.47);
    b.block([x, -16.384, 0.19], [0.598, 12.457, 0.613], edge, [-0.069, 0, 0], 0.339);
    for (const y of [-0.633, -1.174, -5.513, -9.992])
      b.block([x, y, 0.113], [0.458, 0.176, 0.475], stone, undefined, 0.617);
  }
  b.block([0, -0.317, 0.116], [width + 0.176, 0.299, 0.661], frame);
  b.block([0, -0.105, -0.193], [width + 0.208, 0.161, 1.441], zone === 2 ? '#9bafcb' : sill, undefined, 0.791);
  b.block([0, -9.998, 0.057], [width + 0.107, 0.211, 0.413], stone, undefined, 0.631);
  for (let j = 0; j < width * 1.413; j++) {
    const x = r.range(-0.5, 0.5) * width, n = r.int(2, 9);
    for (let k = 0; k < n; k++) {
      const size = 0.321 * (1 - k / n);
      b.clump([x + 0.061 * sin(k), -10.154 - k * 0.141, 0.124],
        [size * 1.211, size + 0.118, 0.256], zone === 2 ? '#173148' : k % 2 ? '#2d553b' : '#4d763a',
        [0.164, k, 0.396], 0.521);
    }
  }
}

function balcony(p: Landscape, zone: number, width: number) {
  const { b, l } = p;
  b.block([0, gallery - 0.17, 0.697], [width + 0.544, 0.342, 1.641], wall[zone][0], undefined, 0.413);
  b.block([0, gallery - 0.061, 1.481], [width + 0.461, 0.084, 0.171], brass);
  for (const d of sides) {
    const x = d * width * 0.413;
    b.rail([x, gallery - 0.187, 1.331], [x, gallery - 1.673, -0.037], 0.161, iron);
    b.rail([x, gallery - 0.226, 0.763], [x, gallery - 0.826, 0.755], 0.081, brass);
  }
  for (const level of [gallery, -0.037]) {
    const z = level === gallery ? 1.387 : 0.147;
    for (let j = -2; j <= 2; j++) {
      const x = j * width * 0.246;
      b.block([x, level + 0.476, z], [0.092, 1.107, 0.106], trim[zone], undefined, 0.51);
      if (j === 0) {
        b.block([x, level + 0.933, z], [0.167, 0.118, 0.169], iron);
        l.block([x, level + 1.068, z], [0.137, 0.194, 0.139], '#ffbc61', undefined, 0.609, 2.827);
        b.cone([x, level + 1.247, z], 0.161, 0.19, iron);
      }
    }
    for (const y of [0.52, 0.916])
      b.block([0, level + y, z], [width + 0.368, 0.089, 0.109], y > 0.8 ? brass : iron);
  }
}

export function abutment(p: Landscape, zone: number) {
  const r = new Rng(352 + 441 * zone), { b } = p;
  const front = (x: number) => quayEdge(x) + 0.471;
  // Four cast columns carry the two banks of diagonal braces. Each
  // pair of heels seats inside the common crossbeam and the masonry.
  p.place([0, 0, front(0)], 0, () => {
    brickwork(p, zone, 9.372, r);
    for (const x of [-3.616, -1.414, 1.414, 4.164]) {
      b.block([x, -11.711, 0.132], [0.457, 23.091, 0.611], wall[zone][4], undefined, 0.493);
      for (const y of [-0.66, -3.79, -4.443, -9.87])
        b.block([x, y, 0.18], [0.592, 0.216, 0.663], iron);
    }
    b.block([0, -4.144, 0.107], [9.68, 1.092, 0.717], iron);
    for (const y of [-3.677, -4.613]) b.block([0, y, 0.413], [9.66, 0.074, 0.241], brass);
    for (const x of [-2.591, 0, 2.591]) {
      b.block([x, -12.137, 0.112], [1.812, 1.981, 0.251], wall[zone][4]);
      b.block([x, -12.137, 0.199], [1.483, 1.522, 0.158], iron, undefined, 0.423);
      for (let k = -2; k <= 2; k++)
        b.block([x + k * 0.269, -12.137, 0.283], [0.069, 1.546, 0.089], brass);
    }
    // Raised winged envelope on the central beam.
    const y = -7.12;
    b.column([0, y, 0.44], 1.569, 0.228, brass, [PI / 2, 0, 0], 36);
    b.column([0, y, 0.497], 1.463, 0.251, trim[zone], [PI / 2, 0, 0], 36);
    b.block([0, y, 0.644], [1.897, 1.197, 0.069], milk);
    b.column([0, y - 0.171, 0.738], 0.224, 0.071, '#972535', [PI / 2, 0, 0], 16);
    for (const d of sides) {
      b.rail([d * 0.937, y + 0.59, 0.681], [0, y - 0.218, 0.684], 0.081, trim[zone]);
      for (let j = 0; j < 3; j++)
        b.rail([d * 1.451, y + 0.221 - 0.312 * j, 0.49],
          [d * (3.787 - j * 0.49), y + 0.738 - 0.406 * j, 0.496], 0.195, brass);
    }
  });
  for (const side of sides) {
    for (const [a, c] of [[4.683, 7.962], [7.962, 11.372]]) {
      const z0 = front(a), z1 = front(c);
      const x = (a + c) * side * 0.5, z = (z0 + z1) * 0.5;
      const turn = side * Math.atan2(z0 - z1, c - a), w = Math.hypot(c - a, z0 - z1);
      p.place([x, 0, z], turn, () => {
        brickwork(p, zone, w, r);
        fanlight(p, zone, w, side);
        balcony(p, zone, w);
      });
    }
  }
}
