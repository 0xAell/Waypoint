import { lerp } from '../core/math';
import type { Landscape, Point } from '../core/scenery';
import { mooring, seaLevel, type Landing, type Shoal } from './survey';

const { abs, ceil, floor, min, max } = Math;
type Face = (x: number, y: number) => number;

// Read the outward face of the cliff in the village's own coordinates.
// A one-metre index keeps the cost of fitting a timber to its triangle
// independent of the height of the island.
function section(lower: Point[][], upper: Point[][]) {
  const rows = lower.map((column, i) => [...column, ...upper[i].slice(1)]);
  const bins: Face[][] = [];
  const triangle = ([x, y, z]: Point, a: Point, b: Point) => {
    if (z < 0 && a[2] < 0 && b[2] < 0) return;
    const ax = a[0] - x, ay = a[1] - y, az = a[2] - z;
    const bx = b[0] - x, by = b[1] - y, bz = b[2] - z;
    const area = ax * by - ay * bx;
    if (abs(area) < 0.00001) return;
    const at = (u: number, v: number) => {
      const p = ((u - x) * by - (v - y) * bx) / area;
      const q = ((v - y) * ax - (u - x) * ay) / area;
      return p >= 0 && q >= 0 && p + q <= 1 ? z + p * az + q * bz : 0;
    };
    const first = max(0, floor(min(y, a[1], b[1]))), last = floor(max(y, a[1], b[1]));
    for (let j = first; j <= last; j++) (bins[j] ??= []).push(at);
  };
  for (let k = 0; k < rows.length; k++) {
    const a = rows[k], b = rows[(k + 1) % rows.length];
    for (let j = 0; j + 1 < a.length; j++) {
      triangle(a[j], b[j], b[j + 1]);
      triangle(b[j + 1], a[j + 1], a[j]);
    }
  }
  return (x: number, y: number) => {
    let z = 0;
    for (const face of bins[floor(y)] ?? []) z = max(z, face(x, y));
    return z;
  };
}

const landing = 0.871, halfWidth = 0.817;
function flights(site: Shoal, rock: Face) {
  const high = site.height + 0.115, low = mooring.deck;
  const n = ceil((high - low) / (8 * 0.198)), rise = (high - low) / (8 * n);
  const width = n * 0.289 + 2 * landing;
  const stops = [0, width, -width, width, -width, 0];
  const route = [];
  let z = 0, h = high;
  for (let i = 0; i < 5; i++) {
    const steps = i === 0 || i === 4 ? n : 2 * n;
    const sign = i % 2 === 0 ? 1 : -1;
    const x = stops[i] + sign * landing, end = stops[i + 1] - sign * landing;
    const foot = h - steps * rise;
    // Allow room for the full width of a tread and the hand that
    // reaches for its rail, even under an overhanging lip of chalk.
    z += 2 * halfWidth + 0.236;
    for (let k = -4; k <= steps + 4; k++) {
      const u = lerp(x, end, k / steps), v = lerp(h, foot, min(1, max(0, k / steps)));
      for (const y of [v - 0.583, v, v + 0.39, v + 0.78, v + 1.18])
        z = max(z, rock(u, y) + halfWidth + 0.428);
    }
    route.push({ x, end, h, foot, z, steps, rise, sign });
    h = foot;
  }
  let edge = 0;
  for (let x = -4; x <= 4; x += 0.28) edge = max(edge, rock(x, 0));
  const pier = max(edge + 3.93, z + 5.84);
  return { route, stops, high, low, pier };
}

const tie = '#563d36', post = '#48363a', rail = '#e6b970', cream = '#fff1c0', paint = '#bc4b29';
const brace = '#4a393b', iron = '#323440', stone = '#857773';
const sides = [-1, 1];
// Five flights of weathered timber descend from the kitchen gardens.
// Each turn steps out from the earlier run, giving the walkers below
// headroom. The lower trestles meet the beach, or end in the seabed.
export function shoreSteps(p: Landscape, site: Shoal, lower: Point[][], upper: Point[][]): Landing {
  const { b, l } = p, rock = section(lower, upper);
  const { high, low, pier, route, stops } = flights(site, rock);
  const a = Math.sin(site.yaw), c = Math.cos(site.yaw);
  const positions: [number, number][] = [];
  let previous: { x: number; y: number; z: number; foot: number } | undefined;
  const stake = (x: number, y: number, z: number) => {
    let foot = y - 0.684;
    while (foot > 0 && rock(x, foot) < z + 0.26) foot -= 0.447;
    if (foot <= 0) {
      foot = -1.374;
      positions.push([site.x + c * x + a * z, site.z + c * z - a * x]);
    }
    b.block([x, (y + foot) * 0.5, z], [0.289, y - foot, 0.289], post, undefined, 0.432);
    const shoe = foot < 0 ? 0.173 : foot + 0.371;
    b.block([x, shoe, z], [0.518, 0.828, 0.518], stone, undefined, 0.396);
    b.block([x, shoe + 0.347, z], [0.577, 0.129, 0.577], iron);
    if (previous && previous.z === z && abs(previous.x - x) < 4.5) {
      const low = max(previous.foot, foot, 0) + 0.683, high = min(previous.y, y) - 0.318;
      const count = ceil((high - low) / 3.71);
      for (let i = 0; i < count && high - low > 1.18; i++) {
        const u = lerp(low, high, i / count), v = lerp(low, high, (i + 1) / count);
        b.rail([x, u, z + 0.106], [previous.x, v, z + 0.106], 0.143, tie);
        b.rail([x, v, z - 0.106], [previous.x, u, z - 0.106], 0.143, tie);
      }
    }
    previous = { x, y, z, foot };
  };
  const anchor = (x: number, y: number, z: number) => {
    const heel = rock(x, y) - 0.422;
    const reach = z + halfWidth - heel;
    b.block([x, y, heel + reach / 2], [0.164, 0.229, reach], tie);
    if (y < 10.3 || (reach > 6.12 && y < 15.2)) stake(x, y + 0.1, z + 0.57);
    const v = max(0.365, y - max(1.226, min(4.617, 0.813 * reach)));
    const w = min(z - 0.534, rock(x, v) - 0.337);
    const tip = z + 0.533;
    b.rail([x, v, w], [x, y, tip], 0.211, brace);
    // The lower shoe sits where the diagonal actually enters the
    // cliff. This can be well above its heel on a sloping shelf.
    let left = 0, right = 1;
    for (let i = 0; i < 10; i++) {
      const t = (left + right) / 2;
      if (lerp(w, tip, t) > rock(x, lerp(v, y, t))) right = t;
      else left = t;
    }
    const bottom = lerp(v, y, left), foot = lerp(w, tip, left);
    b.block([x, bottom, foot], [0.587, 0.624, 0.631], stone, undefined, 0.576);
    b.block([x, bottom, foot + 0.331], [0.413, 0.531, 0.103], iron);
    if (reach > 5.48 && right < 0.4)
      b.rail([x, y, heel], [x, lerp(v, y, 0.611), lerp(w, tip, 0.611)], 0.16, tie);
  };
  const lamp = (x: number, y: number, z: number) => {
    b.block([x, y + 0.83, z], [0.145, 2.012, 0.145], post);
    b.block([x, y + 1.756, z], [0.393, 0.141, 0.393], paint);
    l.block([x, y + 2.057, z], [0.318, 0.462, 0.318], '#ffc15b', undefined, 0.796, 4.371);
    b.cone([x, y + 2.363, z], 0.336, 0.271, post);
  };
  const guard = (x: number, h: number, start: number, end: number) => {
    for (const z of [start, end]) b.block([x, h + 0.411, z], [0.114, 1.35, 0.114], paint);
    for (const y of [0.514, 1.012]) b.rail([x, h + y, start], [x, h + y, end], 0.103, y > 1 ? cream : rail);
  };
  p.place([site.x, seaLevel, site.z], site.yaw, () => {
    for (const [i, run] of route.entries()) {
      const { x, end, z, h, foot, steps, rise, sign } = run;
      const width = (end - x) / steps;
      for (let k = 0; k < steps; k++) {
        const y = h - (k + 1) * rise;
        b.block([x + width * (k + 0.5), y - 0.105, z], [abs(width) + 0.009, 0.21, halfWidth * 2],
          k % 2 === 0 ? '#b68052' : '#c3935d', undefined, 0.54);
      }
      for (const d of sides) {
        const v = z + d * (halfWidth - 0.091);
        for (const y of [-0.316, 0.476, 0.977])
          b.rail([x, h + y, v], [end, foot + y, v], y < 0 ? 0.232 : 0.093, y < 0 ? tie : y > 0.9 ? cream : rail);
      }
      const count = ceil(steps / 5);
      for (let k = 0; k <= count; k++) {
        const u = lerp(x, end, k / count), y = lerp(h, foot, k / count);
        for (const d of sides)
          b.block([u, y + 0.324, z + d * (halfWidth - 0.091)], [0.116, 1.44, 0.116], paint);
        if (k % 2 === 0 || k === count) anchor(u, y - 0.458, z);
      }
      const u = stops[i + 1];
      const finish = i + 1 < route.length ? route[i + 1].z + halfWidth : pier - 1.28;
      const from = z - halfWidth;
      b.block([u, foot - 0.113, (from + finish) / 2], [landing * 2, 0.23, finish - from], '#9b6844');
      guard(u + sign * 0.771, foot, from + 0.081, finish - 0.081);
      for (const side of sides) {
        if (i === 4 && side > 0) continue;
        const v = side < 0 ? from + 0.091 : finish - 0.091;
        for (const y of [0.485, 1])
          b.rail([u - landing * sign, foot + y, v], [u + sign * 0.773, foot + y, v], 0.093, rail);
      }
      if (i < 4) {
        lamp(u + sign * 0.771, foot, (from + finish) / 2);
        anchor(u + sign * 0.701, foot - 0.287, (from + finish) / 2);
      } else guard(-0.771, foot, z + 0.735, finish);
    }
    const entrance = 6.76 * site.village!.scale, turn = route[0].z;
    b.block([0, high - 0.102, (turn + halfWidth + entrance) / 2],
      [landing * 2, 0.216, turn + halfWidth - entrance], '#b77e4d');
    guard(-0.772, high, entrance + 0.13, turn + 0.733);
    guard(0.772, high, entrance + 0.13, turn - 0.728);
    for (const y of [0.469, 0.971]) b.rail([-0.77, high + y, turn + 0.733], [0.871, high + y, turn + 0.733], 0.099, cream);
    anchor(-0.722, high - 0.34, turn);
    for (let k = 0; k < 22; k++)
      b.block([(k - 10.5) * 0.291, low - 0.102, pier], [0.284, 0.209, 2.62],
        k % 2 === 0 ? '#985e3c' : '#c98353');
    for (const d of sides) {
      const v = pier + d * 1.081;
      b.block([0, low - 0.326, v], [6.431, 0.298, 0.238], tie);
      for (const x of [-mooring.post, mooring.post]) {
        stake(x, low + 0.358, v);
        b.block([x, low + 0.327, v], [0.291, 0.143, 0.286], cream);
        b.rail([x, low - 0.874, v], [x * 0.664, low - 0.31, v], 0.151, post);
      }
      lamp(2.878 * d, low + 0.28, pier - 1.076);
      b.block([mooring.post * d, mooring.hook, pier + mooring.edge - 0.057], [0.333, 0.117, 0.185], iron);
      b.block([d * 0.342, 1.215, pier + 1.416], [0.103, 2.46, 0.114], rail);
      b.block([d * 0.342, low + 0.42, pier + 1.416], [0.115, 0.201, 0.127], cream);
    }
    for (let k = 0; k < 6; k++)
      b.block([0, 0.263 + 0.297 * k, pier + 1.405], [0.72, 0.087, 0.125], rail);
    b.block([0, low - 0.118, pier + 1.327], [0.805, 0.196, 0.178], iron);
  });
  return { x: site.x + a * pier, z: site.z + c * pier, yaw: site.yaw, posts: positions };
}
