import * as T from 'three';
import { Rng, clamp, lerp, smooth, fbm, noise2 } from '../core/math';
import { Landscape, type Point } from '../core/scenery';
import { canvasTexture } from '../core/builder';
import { groundLight, type GroundLight } from './ground-light';
import { cottage, copse } from './river-villages';
import { riverEdge, seaLevel, fruitLine, nightLift, type Shoal } from './survey';
import { finish } from './assembly';
import { landfall } from './landfall';
import { chalk, saltCuts, skerries } from './chalk';
import { hedgerows } from './pastures';
import { millstream, rockpools, waterGap, type Millstream } from './spillway';
import { geology, summit } from './summit';
import { shoreSteps } from './steps';
import { skiff } from './skiff';

const { abs, min, max, sin, cos, PI } = Math;
const tau = 2 * PI;
const margins = [-6, 0, 1.8, 3.6, 6.1, 8.3, 11.4, 15, 20, 26, 33, 41, 50, 60, 73, 89, 109, 132, 159, 193, 232,
  284, 352, 436, 541];
const start = -160, stride = 8, rows = 221;

// Intersect the actual triangles with a cross section through a lot.
// The inner and outer bank widths vary from one row to the next, so
// sampling the height function again would miss the sloping diagonal.
export function bankHeight(points: ArrayLike<number>, x: number, z: number) {
  const along = clamp((-z - start) / stride, 0, rows - 1);
  const row = min(rows - 2, Math.floor(along)), t = along - row;
  const side = x < 0 ? -1 : 1, reach = abs(x), width = margins.length * 3;
  let a = ((side < 0 ? 0 : rows) + row) * width;
  const section = (i: number) => lerp(points[i], points[i + width], t);
  let left = side * section(a), low = section(a + 1);
  for (let j = 1; j < margins.length; j++, a += 3) {
    if (reach <= left) return low;
    const right = side * section(a + 3), high = section(a + 4);
    if (reach < right) {
      const k = a + 3 + width;
      const cut = side * lerp(points[a], points[k], t);
      const seam = lerp(points[a + 1], points[k + 1], t);
      return reach < cut ?
        lerp(low, seam, (reach - left) / (cut - left)) :
        lerp(seam, high, (reach - cut) / (right - cut));
    }
    left = right;
    low = high;
  }
  return low;
}

const street = (row: number, x: number) => (row + (x > 0 ? 7 : 16)) % 23;
const lots = (zone: number) => zone === 2 ? 9 : 5;
// The towpath runs between the lamp row and the cottage doorsteps.
// Sample the drawn bank so that every spur reaches the same path.
export function towpath(dst: ArrayLike<number>, side: number, z: number) {
  const along = clamp((-z - start) / stride, 0, rows - 1);
  const i = Math.min(rows - 2, Math.floor(along));
  const at = (j: number) => {
    const k = (((side < 0 ? 0 : rows) + j) * margins.length + 5) * 3;
    return lerp(dst[k], dst[k + 3], 0.468);
  };
  return lerp(at(i), at(i + 1), along - i);
}
const coast = [
  ['#e9af7e', '#b49052', '#9f9c42', '#74a455', '#588544', '#514454', '#7e5360'],
  ['#fff6d6', '#e2c992', '#96af64', '#508c5b', '#276b61', '#769899', '#f4f5d9'],
  ['#5783a6', '#3c6074', '#174953', '#1c4954', '#202f49', '#56558c', '#e0eaff'],
];
// Draw terraces, bridle paths and hedges in coordinates that follow
// the actual bends. A single tile covers 256 metres on each bank.
function furrows(zone: number) {
  const r = new Rng(61943 + zone * 4717);
  const chart = canvasTexture(1024, 1024, (g, w, h) => {
    g.fillStyle = '#fcfff9';
    g.fillRect(0, 0, w, h);
    const cells = zone === 0 ? [0, 27, 74, 133, 204, 302, 466, 692, 918, w] :
      [0, 27, 61, 99, 165, 302, 466, 692, 918, w];
    for (let i = 1; i < cells.length; i++) {
      const l = cells[i - 1], span = cells[i] - l;
      let y = 0;
      while (y < h) {
        const n = zone === 0 ? r.range(52, 171) : r.range(31, 164);
        if (zone === 0 && i > 2) {
          g.fillStyle = r.pick(['#e8f9ed', '#e6fcac', '#efda92', '#fbb369', '#99d9c5', '#faea91', '#bfce8a']);
          g.fillRect(l, y, span, n);
          g.fillStyle = '#73602a2d';
          g.fillRect(l, y, span, 1.5);
          g.fillRect(l, y, 1.5, n);
          g.fillStyle = '#ffedc05d';
          if (r.chance(0.5)) {
            for (let u = 4; u < span; u += 7) g.fillRect(l + u, y + 2, 2.4, n - 2);
          } else {
            for (let u = 4; u < n; u += 7) g.fillRect(l + 2, y + u, span - 2, 2.9);
          }
          for (let u = 0; u < span; u += 4) {
            g.fillStyle = r.pick(['#67813f5f', '#89763868', '#50694777']);
            g.fillRect(l + u, y, 5, r.range(0.71, 4));
          }
        }
        y += n;
      }
    }
    for (let j = 0; j < 11531; j++) {
      const x = r.range(0, w), y = r.range(0, h), a = r.range(2, 17);
      g.fillStyle = r.pick(['#47374510', '#38534115', '#46364016', '#ffffee2d', '#5a477615']);
      g.beginPath();
      g.ellipse(x, y, a, a * 0.412, r.range(-1.1, 1.1), 0, tau);
      g.fill();
    }
    if (zone !== 1) return;
    saltCuts(g, h);
    for (const shift of [0, 82]) {
      const beach = !shift;
      g.beginPath();
      for (let j = 0; j <= 128; j++) {
        const phase = j * tau / 128 + shift * 0.1;
        const wave = 2.8 * sin(phase * 4) + 2.9 * cos(phase * 7);
        const x = beach ? 17.54 + wave * 0.33 : 32 + wave + shift;
        g.lineTo(x, j * 8);
      }
      g.strokeStyle = '#472f379f';
      g.lineWidth = beach ? 5.4 : 8.1;
      g.stroke();
      g.lineWidth = beach ? 4.6 : 3.8;
      g.strokeStyle = '#ffeabb';
      g.stroke();
    }
  });
  chart.wrapS = chart.wrapT = T.RepeatWrapping;
  chart.anisotropy = 2;
  return chart;
}

function height(zone: number, x: number, s: number, m: number, shoals: Shoal[]) {
  if (m <= 0) return seaLevel + m * 0.62;
  const n = fbm(7 + x * 0.017, s * 0.013, 3);
  const p = fbm(139 - x * 0.0047, s * 0.0071);
  const rock = noise2(x * 0.09, s * 0.083);
  let h = smooth(0, 6.1, m) * (1.12 + 2 * n);
  if (zone === 0) {
    h += smooth(0, 34, m) * (5 + 14 * n) + smooth(0, 79, m) * (14 + 15 * p)
      + smooth(12, 219, m) * (30 + 55 * n) + smooth(0, 8, m) * 1.46 * rock;
  } else if (zone === 1) {
    h += smooth(7.2, 15.2 + 9 * rock, m) * (20 + 46 * p) + smooth(14, 68, m) * 9
      + smooth(85, 304, m) * (25 + 112 * n);
  } else {
    const cut = 1 - abs(2 * p - 1);
    const ribs = 1 - abs(2 * noise2(0.025 * x + 0.009 * s, 0.021 * s) - 1);
    const gap = 0.762 + 0.317 * cos(0.0157 * s + 1.2 * Math.sign(x));
    h += smooth(5, 34, m) * (4 + 26 * n) + smooth(22, 98, m) * (31 + 26 * cut)
      + smooth(58, 232, m) * (42 + 141 * n * cut + 47 * ribs) * gap + 3.1 * rock * smooth(0, 15, m);
  }
  let y = seaLevel + h;
  // Carry the village sites down into this surface, leaving a small
  // visible shelf and a lower valley for the span of the railway.
  if (zone !== 1 && abs(x) < 165) {
    for (const site of shoals) {
      const a = x - site.x, b = s + site.z;
      if (abs(a) > 68 || abs(b) > 65 || !site.x) continue;
      const radius = Math.hypot(a, b);
      const weight = smooth(49, 17, radius);
      const top = seaLevel + site.height;
      const grade = site.village?.kind === 'sluice' ? 2.53 - 0.143 * min(31, max(0, abs(site.x) - abs(x))) : 0;
      y = lerp(y, top - 5 - 8.7 * n + grade, weight * smooth(7, 24, m));
      y = min(y, top - 4 + 2.8 * max(0, radius - 26));
    }
    const bridgeX = 0.5 * (shoals[0].x + shoals[1].x), bridgeS = -0.5 * (shoals[0].z + shoals[1].z);
    const trough = smooth(37, 14, abs(x - bridgeX)) * smooth(79, 33, abs(s - bridgeS));
    y = lerp(y, min(y, -42 + 8 * n), trough);
  }
  if (zone !== 1 && m >= 6.1 && m <= 26) {
    // The riverside road has a gentle grade. Cut a terrace behind the
    // lamps wherever people live, extending one row past the last roof.
    const i = street((s - start) / stride, x);
    const outside = min(23 - i, max(0, i + 1 - lots(zone)));
    const apron = 1 - smooth(1, 3, outside);
    const road = (zone === 0 ? 4.84 : 6.37) + 0.823 * sin(0.0167 * s + Math.sign(x) * 1.847)
      + 0.386 * cos(0.0331 * s);
    const cut = seaLevel + road + (m - 15) * 0.074;
    const weight = m === 8.3 ? 1 : m === 6.1 ? 0.68 : m === 26 ? 0.37 * apron : apron;
    y = lerp(y, cut, weight);
  }
  if (zone === 1 && m >= 26 && m <= 41) {
    // The chalk cottages sit on the coastal path above the beach.
    const i = street((s - start) / stride, x);
    const outside = min(23 - i, max(0, i + 1 - lots(zone)));
    const shelf = -11.6 + 3.47 * sin(s * 0.0137 + Math.sign(x) * 2.26) + (m - 33) * 0.042;
    y = lerp(y, shelf, 1 - smooth(1, 3, outside));
  }
  if (zone === 0) {
    // Dig the cutting behind each platform. The bridge's abutments
    // bear on this grade rather than vanishing into uncut hillside.
    const cut = smooth(36, 12, abs(s - fruitLine.crossing)) * smooth(146, 114, abs(x));
    y = lerp(y, min(y, fruitLine.height - 1.72), cut);
  }
  if (zone === 2) {
    const pad = smooth(33, 13, abs(s - nightLift.crossing)) * smooth(49, 58, abs(x)) * smooth(88, 74, abs(x));
    y = lerp(y, nightLift.shore, pad);
  }
  // No branches rise into the launch envelope or the side lanes.
  if (abs(x) < 67) y = min(y, -30 + smooth(53, 67, abs(x)) * 57);
  return y;
}

function tint(zone: number, x: number, y: number, s: number, m: number) {
  const q = fbm(x * 0.031, 9 + s * 0.027, 3), h = y - seaLevel;
  const [sand, bank, moss, grass, wood, rock, snow] = coast[zone];
  const c = new T.Color(sand);
  c.lerp(new T.Color(bank), smooth(-0.3, 2.6, h))
    .lerp(new T.Color(moss), smooth(1.1, 5.2, h + q))
    .lerp(new T.Color(grass), smooth(1, 18, m + 7 * q))
    .lerp(new T.Color(wood), smooth(15, 102, m + 34 * q));
  if (zone === 1) {
    c.lerp(new T.Color('#ecead2'), smooth(5, 10.9, m) * smooth(24, 16, m));
  } else {
    c.lerp(new T.Color(rock), smooth(44, 93, h + 17 * q));
    if (zone === 2) c.lerp(new T.Color(snow), smooth(79, 108, h + 33 * q));
  }
  return c.multiplyScalar((zone === 2 ? 1.19 : 1) * (0.66 + 0.58 * q));
}

// Scatter each grove within actual ground triangles. Keep the houses
// on the surveyed rows, leaving space for a path and two-sided lots.
function plant(p: Landscape, zone: number, light: GroundLight, r: Rng, dst: number[], vertex: number,
  m: number, row: number, shoals: Shoal[], streams: Millstream[]) {
  const x = dst[vertex * 3], y = dst[vertex * 3 + 1], z = dst[vertex * 3 + 2];
  if (m < 1 || abs(x) > 183) return;
  if (zone === 0 && abs(z + fruitLine.crossing) < 17 && abs(x) < 116) return;
  if (zone === 2 && abs(z + nightLift.crossing) < 26 && abs(x) > 43 && abs(x) < 92) return;
  if (m <= 3.6 && r.chance(0.56)) {
    const beach = zone === 1, surf = beach && m === 3.6;
    const at = surf ? dst[(vertex - 2) * 3] : x, v = surf ? seaLevel + 0.086 : y;
    const w = r.range(0.79, 3.78) * (beach ? surf ? 0.783 : 0.371 : 1), h = r.range(0.71, 1.84);
    p.b.clump([at, v - 0.16, z], [w, h, w * 1.23], coast[zone][r.chance(0.41) ? 1 : 5], [0.22, x, 0.14]);
    light.cast(at, z, w, h);
  } else if (m === (zone === 1 ? 6.1 : 8.3) && (zone === 2 || row % 3 === 0)) {
    p.b.block([x, y + 0.82, z], [0.144, 2.181, 0.144], '#583647');
    p.l.block([x, y + 1.963, z], [0.467, 0.47, 0.467], '#ffba51', undefined, 0.54, 3.8);
    p.b.cone([x, y + 2.304, z], 0.44, 0.29, '#422d4c');
    light.pool(x, z, 3.19, zone === 2 ? 0.451 : 0.261);
  } else if (m > (zone === 1 ? 24 : 9) && y < 36) {
    for (const a of shoals) if (abs(x - a.x) < 22 && abs(z - a.z) < 28) return;
    const farm = street(row, x) < lots(zone);
    const lot = zone === 1 ? 33 : 15;
    if (farm && abs(m - lot) < 8) {
      if (m === lot && r.chance(0.78)) {
        const a = dst[(vertex - margins.length) * 3], b = dst[(vertex + margins.length) * 3];
        const yaw = Math.atan((a - b) / (2 * stride)) - Math.sign(x) * PI / 2;
        cottage(p, zone, light, r, x, y, z, yaw, (u, v) => bankHeight(dst, u, v));
        if (zone !== 1) {
          const end = z + cos(yaw) * 4.431;
          light.path([[x + sin(yaw) * 2.911, z + cos(yaw) * 2.911], [towpath(dst, x, end), end]], 1.276);
        }
      }
      return;
    }
    const stand = noise2(x * 0.043, z * 0.045);
    if (stand < 0.324 || !r.chance(0.164 + 0.543 * stand)) return;
    const n = stand > 0.723 && m > 19 ? 3 : 1;
    for (let j = 0; j < n; j++) {
      const a = vertex - margins.length - 1, b = j % 2 === 0 ? a + 1 : vertex - 1;
      const u = r.range(0.042, 0.772), v = r.range(0.091, 1) * (1 - u);
      const point = (k: number) => dst[3 * a + k] * u + dst[3 * b + k] * v + dst[vertex * 3 + k] * (1 - u - v);
      let dx = point(0), dy = point(1), dz = point(2);
      const h = r.range(2.39, zone === 0 ? 6.83 : 10.92) * (0.627 + stand * 0.664);
      if (abs(dx) < 59 && dy + h * 1.14 > -23.71) continue;
      const moved = waterGap(streams, dx, dz, 1.997 + 0.264 * h);
      if (moved) {
        dz += moved;
        dy = bankHeight(dst, dx, dz);
      }
      if (zone !== 1 && m <= 26) {
        const road = towpath(dst, dx, dz), side = Math.sign(dx);
        const i = street((-dz - start) / stride, dx);
        const nearHouse = i >= 22.211 || i < lots(zone) - 0.217;
        const slope = (towpath(dst, dx, dz + 1) - towpath(dst, dx, dz - 1)) * 0.5;
        const gap = nearHouse ? 12.241 : 1.984 * Math.hypot(1, slope);
        if ((dx - road) * side < gap) {
          dx = road + side * (gap + 1.51 * v);
          dy = bankHeight(dst, dx, dz);
        }
      }
      copse(p, zone, light, r, dx, dy, dz, h, (u, v) => bankHeight(dst, u, v));
    }
  }
}

// Break up the cut faces at the foot of each high village. Take both
// the angle and the width from its foundation in the current season.
function terraces(p: Landscape, zone: number, site: Shoal, points: number[], light: GroundLight, id: number,
  streams: Millstream[]) {
  const r = new Rng(4423 + 261 * id);
  const stone = zone === 2 ? ['#353452', '#4c4966', '#363c58'] : ['#905940', '#814b3e', '#9c684b'];
  const scrub = zone === 2 ? ['#1b3f55', '#193443', '#214951'] : ['#657e42', '#658629', '#607733'];
  for (let k = 0; k < 30; k++) {
    const a = (k + r.range(-0.33, 0.33)) * tau / 30;
    const pine = r.chance(0.357);
    const radius = pine ? r.range(1.194, 1.683) : r.range(0.932, 1.236);
    const u = radius * site.w * sin(a), v = radius * site.d * cos(a);
    const x = site.x + cos(site.yaw) * u + sin(site.yaw) * v;
    const z = site.z - sin(site.yaw) * u + cos(site.yaw) * v;
    if (abs(x) < 63 || abs(z + fruitLine.crossing) < 10 || abs(z + nightLift.crossing) < 19) continue;
    if (waterGap(streams, x, z, 4.812)) continue;
    const y = bankHeight(points, x, z), rise = seaLevel + site.height - y;
    if (rise < 1.97 || rise > 19.6) continue;
    if (pine) {
      copse(p, zone, light, r, x, y, z, min(r.range(3.42, 11.63), rise + 2.1), (u, v) => bankHeight(points, u, v));
      continue;
    }
    const w = r.range(1.682, 4.631), h = rise * r.range(0.413, 0.797);
    p.b.clump([x, y + 0.173 * h, z], [w, h, w * 0.83], r.pick(stone), [0.142, a, 0.054], 0.393);
    p.b.clump([x, y + 0.941 * h, z], [w * 0.718, w * 0.482, w * 0.79],
      r.pick(scrub), [0.137, a, -0.243], 0.431);
    light.cast(x, z, w, h);
  }
}

function* escarpment(zone: number, shoals: Shoal[], patches: Landscape[]) {
  const r = new Rng(70931 + 3193 * zone), light = groundLight(zone);
  const path = margins.indexOf(6.1), cliff = margins.indexOf(20);
  const points: number[] = [], colours: number[] = [], uv: number[] = [], triangles: number[] = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < rows; i++) {
      const s = start + i * stride;
      const edge = riverEdge(zone, s, side);
      for (let j = 0; j < margins.length; j++) {
        const m = margins[j];
        const shift = (noise2(17 * j + 3.07 * side, 0.048 * s) - 0.5) * 0.148;
        const x = side * (edge + m + shift * max(0, m));
        const y = height(zone, x, s, m, shoals);
        const k = points.length / 3;
        points.push(x, y, -s);
        const c = tint(zone, x, y, s, m);
        colours.push(c.r, c.g, c.b);
        uv.push(m / 256, s / 256 + side * 0.27);
        if (i && j) {
          const a = k - margins.length - 1, b = a + 1, d = k - 1;
          if (side === 1) triangles.push(a, b, k, a, k, d);
          else triangles.push(a, k, b, a, d, k);
        }
      }
      if (i % 84 === 83) yield;
    }
  }
  yield;
  const streams = shoals.filter((site) => site.village?.kind === 'sluice').map((site) => millstream(site, zone,
    (x, z) => bankHeight(points, x, z), (x, z) => towpath(points, x, z), (x, z) => {
      const i = street((-z - start) / stride, x);
      return i >= 22 || i <= lots(zone);
    }));
  // Where a tributary meets the road, cut a continuous downhill
  // channel beneath the bridge before seating its piers and lamps.
  for (const { crossing } of streams) if (crossing) {
    const [x, , z] = crossing;
    const i = Math.floor((-z - start) / stride) + (x < 0 ? 0 : rows);
    for (const row of [i, i + 1]) {
      for (let j = margins.indexOf(8.3); j > 1; j--) {
        const k = 3 * (row * margins.length + j) + 1;
        points[k] = min(points[k], points[k + 3] - 0.113 * (margins[j + 1] - margins[j]));
      }
    }
    crossing[1] = bankHeight(points, x, z);
  }
  for (const side of [-1, 1]) {
    if (zone !== 1) {
      const route: [number, number][] = [];
      for (let i = 0; i < rows; i++) {
        const z = -(start + i * stride);
        route.push([towpath(points, side, z), z]);
      }
      light.path(route, zone === 2 ? 1.913 : 2.17);
    }
    if (zone === 2) {
      light.cast(side * 63, -nightLift.crossing, 8.913, 18.153);
      for (const d of [-1, 1]) light.pool(side * 57.76, -nightLift.crossing + d * 7.362, 9.17, 0.772);
    }
    for (let i = 0; i < rows; i++) {
      const s = start + i * stride;
      if (s < -80 || s >= 1440) continue;
      const patch = patches[Math.floor((s + 80) / 190)];
      const offset = ((side < 0 ? 0 : rows) + i) * margins.length;
      if (zone === 1 && i % 2) {
        const k = (offset + path) * 3, dx = margins.length * 3;
        chalk(patch, light, points[k], -s, points[k - dx], points[k + dx], points[(offset + cliff) * 3 + 1]);
      }
      for (let j = 0; j < margins.length; j++)
        plant(patch, zone, light, r, points, offset + j, margins[j], i, shoals, streams);
      if (i % 84 === 83) yield;
    }
  }
  yield;
  if (zone !== 1) {
    for (const [i, site] of shoals.entries())
      if (site.x) terraces(patches[Math.floor((80 - site.z) / 190)], zone, site, points, light, i, streams);
    yield;
  }
  if (zone === 0) {
    hedgerows(patches, light, (side, s, rise) => {
      const x = towpath(points, side, -s) + side * rise;
      return [x, bankHeight(points, x, -s), -s];
    });
    yield;
  }
  if (zone !== 1) {
    for (const stream of streams)
      rockpools(patches[Math.floor((80 - stream.impact[2]) / 190)], light, stream,
        (x, z) => bankHeight(points, x, z), (x, z) => towpath(points, x, z), zone === 2);
    for (const stream of streams) light.stream(stream.route);
    yield;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(triangles);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const mat = light.material(furrows(zone));
  return { hillside: new T.Mesh(g, mat), streams, clock: light.clock };
}

// Broad shelves of bedrock carry the villages above the tide line.
// Each one has its own prevailing fracture angle and depth of beach.
// The lower ring and water shader share precisely the same shoreline.
function foot(p: Landscape, zone: number, a: Shoal, seed: number) {
  const r = new Rng(3821 + seed * 941);
  const terminal = !a.x, count = 68;
  const beam = terminal ? 2.31 : r.range(1.81, 2.26);
  const phase = r.range(0, tau), lean = r.range(0.007, 0.187);
  const { stone, grass: turf } = geology(zone, seed);
  const ring: Point[][] = [];
  const beach = r.range(0.973, 1.079);
  const ledges: number[] = [];
  const line = 0.623 + 0.132 * sin(seed * 2.047);
  for (let k = 0; k < count; k++) {
    const angle = tau * k / count;
    const arch = sin(3 * angle - phase);
    const n = 1 + 0.094 * cos(phase + 3 * angle) + 0.061 * sin(7 * angle) + 0.037 * cos(16 * angle + phase);
    const u = sin(angle) * a.w, v = cos(angle) * a.d;
    const h = 0.801 + lean * sin(angle + phase) + 0.057 * cos(4 * angle) + r.range(-0.027, 0.027);
    const layer = (radius: number, dy: number): Point => {
      const x = u * radius, z = v * radius;
      const side = a.x + cos(a.yaw) * x + sin(a.yaw) * z;
      const s = -a.z + sin(a.yaw) * x - cos(a.yaw) * z;
      // Close to the final berth the shelf falls away under the pier.
      const safe = terminal ? smooth(1138, 1158, s) : smooth(56, 69, abs(side));
      return [x, min(dy, 27.4 + 43 * safe), z];
    };
    const shelf = n * beam * (1 + 0.113 * sin(2 * angle + phase)) * beach;
    // A strip of softer material has worn through in some places.
    // Where it survives there is a shelf broad enough to hold grass.
    const ledge = a.village ? smooth(-0.31, 0.951, sin(2 * angle + phase) +
      cos(5 * angle - phase) * 0.42 + 0.36 * sin(seed * 1.979)) : 1;
    ledges.push(ledge);
    const crown = 1.164 + (n - 1) * 0.452;
    const fault = 0.052 * sin(21 * angle + phase) + 0.014 * cos(29 * angle - phase);
    const width = n * (1.431 + arch * 0.103) + 0.032 * cos(13 * angle);
    const face = a.village ? max(crown + 0.061, lerp(crown + 0.1, width, ledge * 0.769 + 0.231) + fault) : width;
    const height = a.height * (a.village ? min(0.839, max(0.434, line + 0.691 * (h - 0.779))) : h);
    const shelfEdge = a.village ? max(face, crown + 0.074 + 0.216 * ledge) : face;
    ring.push([
      layer(shelf * 1.18, -6),
      layer(shelf, 0.68 + 0.39 * arch),
      layer(0.961 * shelf, 1.234 + 0.539 * arch),
      layer(lerp(shelf, face, 0.58), 2.683 * h),
      layer(face * 1.063, 7.164 * h),
      layer(face * 1.042, height * 0.331),
      layer(face * 1.016, height * 0.422),
      layer(face * 1.029, height * 0.486),
      layer(face * 0.981, height * 0.821),
      layer(shelfEdge, height * 0.853),
      layer(shelfEdge * 1.013, height * 0.872),
      layer(shelfEdge * (a.village ? 0.967 : 0.947), height * 0.911),
      layer(a.village ? crown : 0.641, height),
    ]);
  }
  const highWater = ring.map(([low, high]): [number, number] => {
    const k = -low[1] / (high[1] - low[1]);
    const x = lerp(low[0], high[0], k), z = lerp(low[2], high[2], k);
    return [a.x + x * cos(a.yaw) + z * sin(a.yaw), a.z + z * cos(a.yaw) - x * sin(a.yaw)];
  });
  p.place([a.x, seaLevel, a.z], a.yaw, () => {
    const bands = [stone[0], stone[1], stone[2], stone[3], stone[3], stone[4], stone[3], stone[5],
      stone[4], turf[0], turf[1], turf[1]];
    for (let k = 0; k < count; k++) {
      const col = ring[k], next = ring[(k + 1) % count];
      for (let j = 0; j < (terminal ? 7 : bands.length); j++) {
        const c = j >= 9 && ledges[k] < 0.48 ? stone[j === 9 ? 2 : 4] : bands[j];
        const shade = r.range(0.857, 1.108);
        const low = j === 3 || j === 7 || j === 9 ? 0.597 : 0.88;
        p.b.facet(col[j], next[j], next[j + 1], c, shade, undefined, low);
        p.b.facet(col[j + 1], col[j], next[j + 1], c, shade * 0.886);
      }
      if (a.village?.kind === 'cottages' && col[4][2] > 0 && abs(col[4][0]) < 15.4) continue;
      if (k % 3 === 0) {
        const [x, y, z] = col[1];
        const h = r.range(1.3, 4.52);
        p.b.clump([x * 1.022, y - 0.72, z * 1.041], [2.63, h, 3.54], stone[r.int(0, 3)], [0.46, phase + k, 0.182]);
      }
      if (!terminal && r.chance(ledges[k] * 0.638)) {
        const [x, y, z] = col[10];
        const w = r.range(0.87, 2.34);
        p.b.clump([x * 0.982, y, z * 0.984], [w * 1.322, w * 0.756, w], r.pick(turf), [0.115, k, 0.18], 0.436);
      }
      if (k % 2 === 0 && r.chance(0.766)) {
        const [x, y, z] = col[4];
        const h = r.range(2.83, 9.32);
        p.b.clump([x, y, z], [2.331, h, 2.514], stone[r.int(2, 4)], [0.136, phase + k, -0.121], 0.511);
      }
    }
    if (terminal) landfall(p, zone, a, ring);
  });
  if (a.village) {
    const cap = summit(p, zone, a, seed, ring.map((column) => column[12]));
    if (a.village.kind === 'cottages') return { rim: highWater, landing: shoreSteps(p, a, ring, cap) };
  }
  return { rim: highWater };
}

export function* surveyValley(zone: number, shoals: Shoal[]) {
  const root = new T.Group();
  const patches = Array.from({ length: 8 }, () => new Landscape());
  const { hillside, streams, clock } = yield* escarpment(zone, shoals, patches);
  yield;
  const shores = [];
  const land = hillside.geometry.attributes.position.array;
  const at = (s: number) => patches[Math.floor((80 + s) / 190)];
  for (const [i, site] of shoals.entries()) {
    shores.push(!site.x || zone === 1 ? foot(at(-site.z), zone, site, i) : undefined);
    if (zone !== 1 && site.village) summit(at(-site.z), zone, site, i, (x, z) => bankHeight(land, x, z));
    if (i % 4 === 3) yield;
  }
  const reefs = zone === 1 ? skerries(at) : [];
  const groves = patches.map((p) => p.finish());
  const boats = shores.flatMap((shore) => shore?.landing ? [shore.landing] : []).map(skiff);
  root.name = ['Apple river', 'Chalk promontories', 'Winter fjord'][zone];
  root.add(hillside, ...groves, ...boats.map((boat) => boat.root));
  return {
    root,
    hillside,
    rims: shores.map((shore) => shore?.rim),
    landings: shores.map((shore) => shore?.landing),
    reefs,
    streams,
    update(s: number, time = 0) {
      clock.value = time;
      for (const boat of boats) boat.update(s, time);
      for (let k = 0; k < groves.length; k++) {
        const ahead = 15 + 190 * k - s;
        groves[k].visible = ahead > -226 && ahead < 573;
      }
    },
  };
}

export function valley(zone: number, shoals: Shoal[]) {
  return finish(surveyValley(zone, shoals));
}
