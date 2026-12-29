import * as T from 'three';
import { Landscape, type Point } from '../core/scenery';
import { ink, wood, milk, iron, brass, half, PI } from '../inside/art';
import { windowBay, home, fence, door, tiles } from './houses';
import { millrace } from './uplands';
import { spout } from './spillway';
const { sin, cos } = Math;
const tau = 2 * PI;
const timber = '#553341',
  brick = '#a34328',
  lime = '#ddb57e',
  dark = '#353441';
const axis: Point = [half, 0, 0];

/** The axle runs through a cottage wall to an overshot wheel.
 * Follow the race on past the wheel and off the edge of the land. */
export function works(p: Landscape, race: ReturnType<typeof millrace>, zone: number) {
  const { b } = p;
  const wheel = new Landscape(),
    v = wheel.b;
  const rim = 2.431;
  const spokes = 10,
    segments = 20;
  const peg = (a: number, r: number, z: number): Point => [sin(a) * r, cos(a) * r, z];
  for (const d of [-1, 1]) {
    const z = 0.519 * d;
    for (let k = 0; k < spokes; k++) {
      const a = (tau * k) / spokes;
      v.rail([0, 0, z], peg(a, rim - 0.031, z), 0.169, timber);
      v.rail(peg(a, rim * 0.431, z), peg(a + tau / spokes, rim * 0.731, z), 0.119, wood);
    }
    for (let j = 0; j < segments; j++) {
      const a = (tau * j) / segments,
        c = (tau * (j + 1)) / segments;
      v.rail(peg(a, rim, z), peg(c, rim, z), 0.266, wood);
      v.rail(peg(a, rim, z + d * 0.137), peg(c, rim, z + d * 0.137), 0.051, brass);
      if (d > 0) v.block(peg(a, rim - 0.029, 0), [0.165, 0.482, 1.26], j % 2 ? timber : brick, [0, 0, -a + 0.165]);
    }
    v.column([0, 0, z], 0.588, 0.276, brass, axis, 12);
  }
  v.column([0, 0, 0], 0.312, 2.463, timber, axis);
  v.column([0, 0, 1.172], 0.264, 0.197, brass, axis);
  wheel.finish();
  wheel.root.position.set(1.927, 3.067, 2.256);
  p.root.add(wheel.root);
  home(p, 1.931, -1.49, 0, zone, 1, false, 1.017, true);
  // The front wall carries the axle. Walk around the left side to
  // reach the door without crossing the wheel pit.
  for (let j = 0; j < 7; j++)
    b.block([-1.39, 0.041, -1.339 + j * 0.593], [0.923, 0.115, 0.563], j % 2 ? '#a17b63' : '#815c51');
  for (const d of [-1, 1]) b.rail([1.927 + d * 1.087, -0.065, 3.18], [1.927, 3, 3.18], 0.266, timber);
  b.block([1.927, 2.91, 3.147], [0.852, 0.459, 0.342], ink);
  // A covered header pours over the outside of the wheel.
  const length = 3.881;
  b.block([6.296, 5.076, 2.26], [length, 0.348, 1.166], timber);
  b.block([6.296, 5.374, 2.26], [length, 0.348, 1.334], wood);
  b.block([6.296, 5.548, 2.261], [length, 0.144, 1.154], '#70bdcd');
  for (const d of [-1, 1]) b.block([6.296, 5.626, 2.262 + 0.631 * d], [length, 0.572, 0.149], brick);
  for (const k of [0, 1]) b.block([6.169 + 1.557 * k, 2.54, 2.261], [0.303, 5.144, 0.841], timber);
  b.block([7.714, 3.18, -0.699], [1.431, 6.471, 4.998], brick);
  b.block([7.714, 6.492, -0.698], [1.746, 0.192, 5.404], dark);
  b.block([7.712, 6.834, -1.828], [0.87, 0.743, 0.981], wood);
  // The stream hits the upper buckets, crosses the hub height and
  // lands in the same trough as the animated fall.
  for (let i = 0; i < 9; i++) {
    const x = 4.713 + (i % 3) * 0.092;
    const tint = i % 3 ? '#7bc0cd' : '#b7d9ce';
    const z = 1.737 + i * 0.135;
    b.rail([4.411, 5.543, z], [4.086, 5.349, z], 0.151, tint);
    b.rail([4.086, 5.349, z], [3.895, 4.739, z], 0.146, tint);
    b.rail([3.895, 4.739, z], [x, 3.581, z], 0.135, tint);
    b.rail([x, 3.581, z], [5.197, 0.349, z], 0.152, tint);
    b.round([5.197, 0.378, z], [0.311, 0.137, 0.127], '#c4e3dc');
  }
  b.block([5.345, 0.235, 2.578], [1.991, 0.317, 2.739], '#75b6c9');
  b.block([5.345, 0.261, 1.116], [2.431, 0.642, 0.239], timber);
  for (const x of [4.302, 6.403]) b.block([x, 0.272, 2.527], [0.246, 0.651, 2.932], timber);
  race.add(p, ...spout, 0);
  return wheel.root;
}

export function windmill(p: Landscape, zone: number) {
  const { b, l } = p;
  const tile = tiles[zone];
  const point = (a: number, r: number, y: number): Point => [r * sin(a), y, r * cos(a)];
  const shape = (a: number, bottom: number, top: number, h: number, y: number, clr: string) => {
    b.add(new T.CylinderGeometry(top, bottom, h, 16), clr, [0, y + h * 0.5, 0], [0, a, 0], [1, 1, 1], 1, 0.758);
  };
  const col = zone === 2 ? '#b65745' : lime;
  shape(0, 3.57, 3.124, 1.222, 0, timber);
  shape(0, 3.144, 2.777, 3.122, 1.22, col);
  shape(0, 2.799, 2.107, 6.696, 4.339, col);
  shape(0, 3.231, 3.113, 0.329, 4.322, timber);
  shape(0, 2.321, 2.46, 0.418, 10.901, brick);
  shape(0, 2.476, 1.96, 1.217, 11.318, tile[0]);
  shape(0, 1.96, 0.217, 1.431, 12.531, tile[2]);
  b.column([0, 14.19, 0], 0.112, 0.592, brass);
  l.round([0, 14.556, 0], [0.197, 0.243, 0.197], milk);
  for (let k = 0; k < 16; k++) {
    const a = (tau * k) / 16,
      c = a + tau / 16;
    b.rail(point(a, 3.963, 3.558), point(c, 3.963, 3.558), 0.272, timber);
    b.rail(point(a, 3.832, 4.667), point(c, 3.832, 4.667), 0.093, milk);
    b.rail(point(a, 2.984, 2.023), point(a, 3.856, 3.608), 0.163, wood);
    b.rail(point(a, 3.832, 3.622), point(a, 3.832, 4.682), 0.122, wood);
    b.rail(point(a, 2.853, 4.426), point(a, 2.116, 10.882), 0.104, wood);
    if (k % 2 === 0) continue;
    p.place([0, 0, 0], a, () => {
      if (k === 3) {
        b.block([0, 1.194, 3.114], [1.795, 2.389, 0.73], timber);
        door(p, 0, 3.418, 1.535, iron, timber, false);
      }
      else windowBay(p, 0, 1.993, 3.178, 0.631, 0.955, ink, k !== 7);
      windowBay(p, 0, 6.092, 2.663, 0.756, 1.26, ink, true);
      if (k % 4 === 1) windowBay(p, 0, 8.662, 2.383, 0.676, 1.042, ink, true);
    });
  }
  b.column([0, 3.524, 0], 4.023, 0.252, wood, undefined, 16);
  // The sails need room to turn ahead of the full balcony.
  const h = 10.58;
  b.column([0, h, 2.817], 0.514, 4.091, timber, axis);
  b.column([0, h, 2.257], 0.912, 0.717, ink, axis, 12);
  b.rail([0, h - 2.262, 2.273], [0, h - 0.235, 4.403], 0.234, timber);
  const sails = new Landscape();
  for (let i = 0; i < 4; i++) {
    sails.place([0, 0, 0], [0, 0, half * i], () => {
      const { b } = sails;
      b.block([0, 4.193, 0], [0.248, 8.378, 0.248], timber);
      b.block([1.641, 5.746, 0], [0.073, 5.318, 0.118], timber);
      for (let j = 0; j < 10; j++) {
        const y = 3.173 + j * 0.566;
        b.block([0.762, y, 0], [1.966, 0.102, 0.137], wood);
        if (j < 8)
          b.block(
            [0.831, y + 0.276, 0.016],
            [1.548, 0.564, 0.06],
            j === 6 || j === 0 ? tile[2] : milk,
            [0.132, 0, 0],
          );
      }
      b.rail([0, 1.218, 0], [1.669, 3.177, 0], 0.119, timber);
      b.rail([1.518, 3.116, 0], [3.129, -0.04, 0], 0.072, wood);
    });
  }
  sails.b.column([0, 0, 0], 0.733, 0.941, iron, axis, 16);
  sails.b.column([0, 0, 0.48], 0.579, 0.163, brass, axis, 16);
  sails.l.round([0, 0, 0.566], [0.223, 0.223, 0.191], milk);
  sails.finish();
  sails.root.position.set(0, h, 4.957);
  p.root.add(sails.root);
  home(p, -8.222, -1.516, 0.274, zone, zone === 1 ? 3 : 0);
  fence(p, [-8.941, 0, 4.837], [-9.781, 0, 1.93], 3);
  return sails.root;
}
