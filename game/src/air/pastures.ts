import { Rng } from '../core/math';
import type { Landscape, Point } from '../core/scenery';
import type { GroundLight } from './ground-light';

const { abs, atan2, cos, hypot, sin } = Math;
const sides = [-1, 1];
const leaf = ['#5b7730', '#486e2b', '#798230', '#668038'];
const buds = ['#ffdfa5', '#eacc4f', '#d3c151', '#f9b373', '#f5b193'];
const rail = '#a46a3e';

// Low hawthorn hedges break up the fields on the wall of the valley.
// The cut ends turn downhill. Leave a way through the fence at the
// shallower part of each bend where a five-bar gate can actually swing.
export function hedgerows(patches: Landscape[], light: GroundLight,
  position: (side: number, s: number, rise: number) => Point) {
  const r = new Rng(519283);
  for (const side of sides) {
    const bends = side < 0 ? [16, 76, 231, 382, 567, 701, 829, 952, 1046] :
      [45, 99, 244, 281, 364, 461, 584, 709, 796, 940, 1013, 1091];
    for (const start of bends) {
      const { b } = patches[Math.floor((start + 80) / 190)];
      const rise = r.range(12.37, 29.51), n = r.int(10, 19);
      const step = r.range(2.176, 2.958);
      const shape = (j: number) => rise + 1.768 * sin((j + start) * 0.267) + 0.12 * j * side;
      const edge = Array.from({ length: n + 1 }, (_, j) =>
        position(side, start + j * step, shape(j)));
      const slope = (j: number) => abs(edge[j + 1][1] - edge[j][1]) / step;
      let gate = 3;
      for (let j = 4; j < n - 2; j++) if (slope(j) < slope(gate)) gate = j;
      const paint = r.pick(leaf);
      const hedge = (a: Point, e: Point, at: Point) => {
        const [x, y, z] = at;
        const dx = e[0] - a[0], dy = e[1] - a[1], dz = e[2] - a[2];
        const h = r.range(1.061, 1.836), w = r.range(0.744, 1.352);
        const span = hypot(dx, dy, dz) * 0.728;
        const rotation: Point = [-atan2(dy, hypot(dx, dz)), atan2(dx, dz), 0];
        // Yaw before tipping the axis into the slope. The buried base
        // keeps the hedge rooted on both sides of the path.
        const axis = sin(rotation[1]), down = cos(rotation[1]);
        b.place([x, y + 0.371 * h, z], rotation[1], () => {
          b.clump([0, 0, 0], [w, h * 0.771, span], paint, [rotation[0], 0, 0.137], 0.266);
        });
        if (r.chance(0.76)) {
          const drift = r.range(-0.334, 0.334);
          const tint = r.chance(0.331) ? r.pick(buds) : r.pick(leaf);
          b.clump([x + axis * drift, y + 0.899 * h, z + down * drift], [w * 0.653, h * 0.437, span * 0.523],
            tint, rotation, 0.417);
        }
        light.cast(x, z, w * 1.24, 1.37 * h);
      };
      const lift = ([x, y, z]: Point, value: number): Point => [x, y + value, z];
      const railStart = gate - 2, railEnd = gate + 2;
      for (let j = 0; j < n; j++) {
        const a = edge[j], e = edge[j + 1];
        if (j >= railStart && j < railEnd && slope(gate) < 0.367) {
          for (const at of j === railStart ? [a, e] : [e]) {
            b.block(lift(at, 0.362), [0.238, 1.922, 0.238], '#714127', undefined, 0.31);
            b.block(lift(at, 1.273), [0.253, 0.159, 0.253], '#f6db79');
            light.cast(at[0], at[2], 0.45, 1.281);
          }
          const levels = j === gate ? [0.263, 0.491, 0.717, 0.942, 1.167] : [0.526, 1.079];
          for (const dy of levels)
            b.rail(lift(a, dy), lift(e, dy), 0.139, j === gate ? '#e4b770' : rail);
          if (j === gate) b.rail(lift(a, 0.283), lift(e, 1.167), 0.161, rail);
        } else {
          const at = position(side, start + step * (j + 0.5), shape(j + 0.5));
          hedge(a, e, at);
        }
      }
      for (const j of [0, n]) {
        let last = edge[j];
        const run = r.int(3, 6);
        for (let k = 0; k < run && shape(j) - 2.482 * (k + 1) > 9.357; k++) {
          const at = (q: number) => position(side, start + step * j + 0.686 * sin((k + q) * 0.671),
            shape(j) - 2.482 * (k + q));
          const e = at(1);
          hedge(last, e, at(0.5));
          last = e;
        }
      }
    }
  }
}
