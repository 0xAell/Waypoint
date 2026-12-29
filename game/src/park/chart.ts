import { lerp, smooth } from '../core/math';
import { elevation, latitude, width } from '../manhattan/line';
import { blocks } from '../manhattan/survey.json';
import { waters, trails } from './survey.json';

export type XZ = [number, number];
export interface Body {
  name: string;
  level: number;
  points: XZ[];
  west: number;
  east: number;
  north: number;
  south: number;
}
function pairs(values: number[]) {
  const list: XZ[] = [];
  for (let i = 0; i < values.length; i += 2) list.push([values[i] * 0.1, values[i + 1] * 0.1]);
  return list;
}
function pond(name: string, level: number, outline: number[]): Body {
  const points = pairs(outline);
  const xs = points.map((p) => p[0]),
    zs = points.map((p) => p[1]);
  return {
    name,
    level,
    points,
    west: Math.min(...xs),
    east: Math.max(...xs),
    north: Math.min(...zs),
    south: Math.max(...zs),
  };
}
export const bodies = [
  pond('Reservoir', 32.12, waters.reservoir),
  pond('Conservatory Water', 19.03, waters.basin),
  pond('The Pond', 14.64, waters.pond),
];
export const gates = [61, 64, 67, 72, 76, 85, 90, 93, 96].map((street) => ({
  street,
  name: street === 90 ? 'Engineers’ Gate' : 'East ' + street + ' St',
  z: latitude(street) - 5,
}));

export interface Path {
  name: string;
  points: XZ[];
  radius: number;
}
export const paths: Path[] = trails.map(([label, ...values]) => {
  const name = String(label);
  return {
    name,
    points: pairs(values as number[]),
    radius: name === 'EAST DR' ? 5.34 : name === 'TERRACE DR' ? 4.4 : name === 'BRIDLE PATH' ? 2.47 : 1.63,
  };
});
// Short author-placed links from the game's gates to the public centerlines.
// The model-yacht promenade is set back two metres from the survey.
const ends: XZ[] = [
  [-63, -168],
  [-42, -407],
  [-72, -647],
  [-62, -1037],
  [-120, -1332],
  [-88, -2111],
  [-68, -2520],
  [-72, -2760],
  [-121, -3006],
];
for (const [i, { z }] of gates.entries())
  paths.push({ name: 'Gate walk', radius: 2.67, points: [[-15, z], [-29, z], [-38, z], ends[i]] });
const basin = bodies[1];
const surround = basin.points.map(([x, z]): XZ => [x + (x + 103) * 0.083, z + (z + 1205) * 0.044]);
paths.push({ name: 'Model yacht walk', radius: 1.94, points: [...surround, surround[0]] });
paths.push({
  name: 'Boathouse',
  radius: 1.86,
  points: [
    [-46, -1228],
    [-57, -1234],
    [-65, -1232],
  ],
});
paths.push({
  name: 'Boathouse',
  radius: 1.86,
  points: [
    [-26, -1178],
    [-50, -1184],
    [-66, -1178],
  ],
});
paths.push({
  name: 'Boathouse',
  radius: 2.14,
  points: [
    [-120, -1332],
    [-110, -1297],
    [-91, -1278],
  ],
});

interface Line {
  x: number;
  z: number;
  dx: number;
  dz: number;
  inv: number;
  w: number;
  body: Body | null;
}
const bins = (v: number) => Math.floor(v / 14);
const index = (x: number, z: number) => x * 1024 + z;
const shores = new Map<number, Line[]>();
const ways = new Map<number, Line[]>();
const scan = new Map<number, Line[]>();
function store(k: number, l: Line, grid: Map<number, Line[]>) {
  const q = grid.get(k);
  if (q) q.push(l);
  else grid.set(k, [l]);
}
function section([x, z]: XZ, [u, v]: XZ, w: number, body: Body | null) {
  const dx = u - x,
    dz = v - z;
  if (!(dx || dz)) return;
  const edge = { x, z, dx, dz, inv: 1 / (dx * dx + dz * dz), w, body };
  const d = body ? 33 : w + 10;
  for (let j = bins(Math.min(z, v) - d); j <= bins(Math.max(z, v) + d); j++)
    for (let i = bins(Math.min(x, u) - d); i <= bins(Math.max(x, u) + d); i++)
      store(index(i, j), edge, body ? shores : ways);
  if (body) for (let i = bins(Math.min(z, v)); i <= bins(Math.max(z, v)); i++) store(i, edge, scan);
}
for (const b of bodies)
  for (let i = 0; i < b.points.length; i++) section(b.points[i], b.points[(i + 1) % b.points.length], 0, b);
for (const p of paths) for (let i = 1; i < p.points.length; i++) section(p.points[i - 1], p.points[i], p.radius, null);
const empty: Line[] = [];
function to(l: Line, x: number, z: number) {
  const a = x - l.x,
    b = z - l.z;
  const t = Math.min(1, Math.max(0, (a * l.dx + b * l.dz) * l.inv));
  return (a - t * l.dx) ** 2 + (b - t * l.dz) ** 2;
}
/** Half-open scanline bins share the exact same rings as the path mesh. */
export function waterAt(x: number, z: number): Body | null {
  let hit: Body | null = null;
  for (const e of scan.get(bins(z)) ?? empty) {
    if (e.z > z !== e.z + e.dz > z && e.x + ((z - e.z) * e.dx) / e.dz > x) hit = hit ? null : e.body;
  }
  return hit;
}
export function bank(x: number, z: number) {
  let body: Body | null = null,
    best = 33 ** 2;
  for (const e of shores.get(index(bins(x), bins(z))) ?? empty) {
    const d = to(e, x, z);
    if (d < best) {
      best = d;
      body = e.body;
    }
  }
  const wet = waterAt(x, z);
  return { body: body ?? wet, distance: (wet ? -1 : 1) * Math.sqrt(best) };
}
export function along(x: number, z: number, margin = 0) {
  for (const e of ways.get(index(bins(x), bins(z))) ?? empty) if (to(e, x, z) < (margin + e.w) ** 2) return true;
  return false;
}
export function openSpace(x: number, z: number, r: number) {
  return !along(x, z, r) && bank(x, z).distance > r + 1.25;
}

// Retain the flat approaches to each existing building, cross street and entrance.
const doors = blocks
  .filter(([x, z]) => +x < 0 && +z < 0)
  .map(([x, z, , , p]) => {
    const xs = (p as number[]).filter((_, i) => !(i % 2)),
      zs = (p as number[]).filter((_, i) => i % 2);
    return {
      west: +x + Math.min(...xs) * 0.1,
      east: +x + Math.max(...xs) * 0.1,
      north: +z + Math.min(...zs) * 0.1,
      south: +z + Math.max(...zs) * 0.1,
    };
  });
export const tunnel = -72;
const transverse = [59, 65, 79, 86, 97].map((n) => ({ west: n === 86 ? tunnel : -232, z: latitude(n), w: width(n) }));
export function clearGround(x: number, z: number) {
  let dist = -x - 20;
  for (const p of transverse) dist = Math.min(dist, Math.max(p.west - x, Math.abs(z - p.z) - p.w) + 1);
  for (const b of doors) {
    const d = Math.max(b.north - z, z - b.south);
    if (d < dist) dist = Math.min(dist, Math.max(d, b.west - x, x - b.east) - 2);
  }
  for (const g of gates) dist = Math.min(dist, Math.max(Math.abs(z - g.z) - 5, -x - 28) + 1);
  return dist;
}

export function rise(x: number, z: number) {
  const base = elevation(z) - 0.15;
  if (x > -21 || z > 0 || z < latitude(97)) return base;
  const { distance, body } = bank(x, z);
  if (body && distance <= 0) return body.level + 0.4 + Math.max(-1.4, distance * 0.44);
  const margin = clearGround(x, z);
  const hills =
    1.06 +
    0.62 * Math.sin(z * 0.101 + x * 0.055) +
    0.64 * Math.cos(x * 0.13 + z * 0.05) +
    0.21 * Math.sin(z * 0.323 - x * 0.22);
  const land = base + hills * smooth(1, 14, margin);
  if (!body) return land;
  // A level sheet of water rather than the roadway grade. Blend gently back
  // into the avenue at the rim and make room for the transverse underpass.
  const rim = body.level + 0.4;
  const span = Math.min(32, Math.max(9, Math.abs(base - rim) * 4.65));
  return lerp(land, rim, (1 - smooth(0.82, span, distance)) * smooth(1, 11, margin));
}
