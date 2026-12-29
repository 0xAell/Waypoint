import { Rng, lerp, noise2, smooth } from '../core/math';
import type { Landscape, Point } from '../core/scenery';
import { seaLevel, type Shoal } from './survey';
import { fir } from './uplands';

const { sin, cos, abs, PI, max, min } = Math;
const tau = 2 * PI;
const bedrock = [
  ['#5c3f4b', '#865159', '#914d42', '#9f5e4e', '#b06c48', '#ce8662'],
  ['#274456', '#376671', '#466475', '#72878a', '#829296', '#99a4a2'],
  ['#202443', '#2c405d', '#385277', '#33476a', '#505980', '#605776'],
];
const turf = [
  ['#577323', '#7ca53f', '#aca842'],
  ['#23614d', '#438449', '#72a755'],
  ['#17213c', '#28465c', '#366570'],
];
const chalk = ['#315869', '#659291', '#b7b8a0', '#ddd2b0', '#e8dcb8', '#f3e3bf'];
export function geology(zone: number, id: number) {
  return { stone: zone === 1 && id % 4 !== 1 ? chalk : bedrock[zone], grass: turf[zone] };
}

// A long shoulder, a divided crest and a last high tooth of rock.
// Each entry is a peak's position, its two radii and prominence.
const profiles = [
  [[-1.31, -0.847, 6.741, 5.397, 10.88], [4.312, 1.234, 4.177, 3.336, 6.892]],
  [[-3.168, -1.761, 4.364, 5.182, 12.817], [2.745, -1.115, 4.229, 4.992, 10.23],
    [0.48, 3.17, 5.337, 3.846, 5.122]],
  [[1.384, -0.683, 6.318, 5.168, 12.617], [-4.381, -1.883, 4.186, 3.911, 8.54],
    [5.191, 1.536, 4.139, 3.518, 6.714]],
];
function crag(p: Landscape, site: Shoal, zone: number, id: number, rim: Point[]) {
  const { b } = p, { stone, grass } = geology(zone, id);
  const profile = profiles[id % profiles.length];
  const scale = site.village!.scale, r = new Rng(47111 * id + zone * 1769);
  const step = [1.741, 3.217, 2.279][zone], height = [0.852, 0.928, 1.123][zone];
  const slate = ['#34486d', '#47628a', '#657fa4', '#4d6294'];
  const tilt = r.range(-0.193, 0.224);
  const surface = (x: number, z: number) => {
    const u = x / scale, v = z / scale;
    let high = 0;
    for (const [a, c, w, d, lift] of profile) {
      const radius = Math.hypot((u - a) / w, (v - c + tilt * u) / d);
      high = max(high, lift * max(0, 1 - radius ** 1.18));
    }
    const grit = noise2(0.46 * u + 7.42 * id, 0.479 * v + 4.97 * zone);
    const raw = (high * height + 1.073 + 2.417 * grit + 0.523 * sin(1.087 * v + u)) / step;
    const band = Math.floor(raw), part = raw - band;
    return site.height + scale * step * (band + lerp(part, smooth(0.138, 0.587, part), 0.648));
  };
  const slices = 13;
  const columns = rim.map((foot) => {
    const stack = [foot];
    for (let i = 1; i < slices; i++) {
      const t = (i + r.range(-0.193, 0.192)) / slices;
      const x = foot[0] * (1 - t), z = foot[2] * (1 - t);
      stack.push([x, lerp(foot[1], surface(x, z), smooth(0, 0.468, t)), z]);
    }
    return stack;
  });
  const candidates: Point[] = [];
  const facet = (a: Point, q: Point, v: Point) => {
    const x = q[0] - a[0], y = q[1] - a[1], z = q[2] - a[2];
    const u = v[0] - a[0], h = v[1] - a[1], w = v[2] - a[2];
    const facing = z * u - x * w;
    const up = facing / Math.hypot(facing, y * w - z * h, x * h - y * u);
    const cx = a[0] + (x + u) / 3, cy = a[1] + (y + h) / 3, cz = a[2] + (z + w) / 3;
    const relief = (cy - site.height) / scale;
    const layer = Math.floor((relief - 0.114 * cx) / step + 1.097);
    const snow = zone === 2 && up > 0.786 - 0.056 * relief;
    const green = !snow && up > (zone === 1 && relief > 3.174 ? 0.88 : 0.718);
    let paint = zone === 2 ? slate[layer % 4] : stone[2 + (layer % 4)];
    if (green) paint = grass[up > 0.897 ? 1 : 0];
    if (snow) paint = up > 0.788 ? '#d8e6f9' : up > 0.394 ? '#a2bad9' : '#879dcb';
    b.facet(a, q, v, paint, r.range(0.867, 1.093), undefined, up > 0.724 ? 0.942 : 0.681);
    const radius = Math.hypot(cx / site.w, cz / site.d);
    if (up > 0.789 && radius < 0.839 && radius > 0.357) candidates.push([cx, cy, cz]);
  };
  const top: Point = [0, surface(0, 0), 0];
  for (const [k, a] of columns.entries()) {
    const c = columns[(k + 1) % columns.length];
    for (let i = 0; i + 1 < slices; i++) {
      facet(a[i], c[i], c[i + 1]);
      facet(c[i + 1], a[i + 1], a[i]);
    }
    facet(a[slices - 1], c[slices - 1], top);
  }
  // Root trees in the gentler faces. The exact triangle centroid
  // supplies both the tree's altitude and its patch of lichen.
  const planted: Point[] = [];
  for (const at of r.shuffle(candidates)) {
    const [x, y, z] = at;
    if (planted.some(([u, , v]) => Math.hypot(x - u, z - v) < 1.956)) continue;
    const h = r.range(2.873, 6.432) * smooth(12, 2, (y - site.height) / scale);
    if (h < 1.804) continue;
    const tint = zone === 2 ? '#657d9f' : r.pick(grass);
    b.clump(at, [0.738, 0.416, 0.911], tint, [0.161, x, z * 0.031]);
    p.place(at, [0.063, 0, zone === 1 ? 0.228 : 0], () => fir(p, r, zone, 0, 0, h));
    planted.push(at);
    if (planted.length === (zone === 1 ? 8 : 14)) break;
  }
}

// The buildings travel between routes. Their ground belongs to the
// valley itself. On the coast the lower ring is shared vertex for
// vertex with the cliff. Inland it follows the uneven grade underfoot.
export function summit(p: Landscape, zone: number, site: Shoal, id: number,
  foot: Point[] | ((x: number, z: number) => number)) {
  const village = site.village!;
  const wild = village.kind === 'ridge';
  const { w, d, yaw, height } = site;
  const { stone, grass } = geology(zone, id);
  const r = new Rng(81578 + id * 973 + 5347 * zone);
  const count = typeof foot === 'function' ? 48 : foot.length;
  const phase = r.range(0, tau), fold = r.range(0, tau);
  const rows: Point[][] = [];
  for (let k = 0; k < count; k++) {
    const a = k * tau / count, u = w * sin(a), v = d * cos(a);
    const radius = max(0.924, 0.986 + 0.041 * sin(3 * a + phase) + 0.048 * cos(7 * a + fold) + r.range(-0.021, 0.019));
    const crown = wild ? height + 1.426 + 0.864 * cos(3 * a + fold) + 0.491 * sin(5 * a - phase) : height;
    const edge: Point = [radius * u, crown, radius * v];
    let toe: Point;
    if (typeof foot === 'function') {
      const dx = cos(yaw) * u + sin(yaw) * v, dz = cos(yaw) * v - sin(yaw) * u;
      const lane = dx * site.x < 0 ? (abs(site.x) - 61.5) / abs(dx) : 2;
      const q = min(lane, radius + r.range(0.136, 0.289) + 0.077 * cos(a * 5 + fold));
      const y = foot(site.x + dx * q, site.z + dz * q);
      toe = [q * u, min(height - 3.27, y - seaLevel - 1.01), q * v];
    } else toe = foot[k];
    const seam = 0.321 + 0.113 * cos(a * 3 + phase) + 0.037 * sin(7 * a);
    const layer = (t: number, chip: number): Point => [
      lerp(toe[0], edge[0], t) + chip * sin(a),
      lerp(toe[1], crown, t),
      lerp(toe[2], edge[2], t) + chip * cos(a),
    ];
    const shift = r.range(-0.871, 0.616), ledge = r.range(0.053, 0.382);
    const brow = min(0.129, 0.74 / (crown - toe[1]));
    rows.push([
      toe,
      layer(0.163, shift),
      layer(seam, shift + ledge),
      layer(seam + 0.031, shift - 0.19),
      layer(seam + 0.097, shift - 0.132),
      layer(0.782, shift * 0.82),
      layer(1 - brow, -0.16),
      layer(1 - brow * 0.73, ledge),
      layer(1 - brow * 0.23, 0.163),
      edge,
    ]);
  }
  const { b } = p;
  const top: Point = [0, height, 0];
  const soil = zone === 2 ? '#335770' : grass[1];
  const cap = zone === 2 ? '#b6c7e6' : grass[2];
  const bands = [stone[3], stone[4], stone[2], stone[3], stone[5], stone[4], grass[0], grass[1], cap];
  p.place([site.x, seaLevel, site.z], yaw, () => {
    for (let k = 0; k < count; k++) {
      const a = rows[k], c = rows[(k + 1) % count];
      if (zone !== 1) {
        // Bury a skirt under the slope between each pair of samples.
        const [x, , z] = a[0], [s, , t] = c[0];
        b.facet([x, -4, z], [s, -4, t], c[0], stone[2], 0.66, a[0]);
      }
      const shade = r.range(0.8, 1.113);
      for (let j = 0; j < bands.length; j++) {
        const tint = j < 5 && r.chance(0.211) ? stone[3] : bands[j];
        const value = shade * r.range(0.869, 1.102);
        b.facet(a[j], c[j], c[j + 1], tint, value, undefined, j === 0 || j === 3 ? 0.629 : 0.891);
        b.facet(c[j + 1], a[j + 1], a[j], tint, value * 0.886);
      }
      if (!wild) b.facet(a[9], c[9], top, soil);
      if (zone === 1 && village.kind === 'cottages' && a[7][2] > 0 && abs(a[7][0]) < 13.63) continue;
      if (r.chance(0.453)) {
        const [x, y, z] = a[7], span = r.range(0.51, 1.277);
        b.clump([x, y, z], [span * 1.51, span * 0.571, span], r.chance(0.24) ? cap : r.pick(grass),
          [0.157, k * tau / count, 0.131], 0.398);
      }
      if (r.chance(0.197)) {
        const [x, y, z] = a[1];
        const size = r.range(0.576, 1.491);
        b.clump([x, y, z], [size, min(height - y - 0.528, size * r.range(1.88, 3.279)), size * 0.987], stone[r.int(2, 5)],
          [0.101, k, -0.158], 0.451);
      }
    }
    if (wild) crag(p, site, zone, id, rows.map((column) => column[9]));
    p.place(top, 0, () => {
      for (const [x, z, u, v] of village.shadows ?? []) {
        const at = (j: number): Point => [x + sin(j * tau / 17) * u, 0.008, z + cos(j * tau / 17) * v];
        for (let j = 0; j < 17; j++)
          b.facet(at(j), at(j + 1), [x, 0.017, z], soil, 0.263, undefined, 1 / 0.263);
      }
    }, village.scale);
  });
  return rows;
}
