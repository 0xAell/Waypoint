import type { Point } from '../borough/addresses';
import type { Box } from '../world/colliders';
import { bounds } from '../borough/streets';
import { bodies } from '../park/chart';
import { streets } from '../manhattan/survey.json';
import { FIFTH, MADISON } from '../manhattan/line';

// A paper walking itinerary, computed only when the player asks for one.
// Obstacles share the street collision footprints. Never drive a person
// by these directions. They must make their own crossing with live traffic.
const { west, north, east, south } = bounds;
const W = (east - west) * 2 + 1,
  H = (south - north) * 2 + 1;
const X = (x: number) => 2 * (x - west),
  Z = (z: number) => 2 * (z - north);
const point = (index: number) => ({ x: west + (index % W) * 0.5, z: north + Math.floor(index / W) * 0.5 });
const solid = 255;

function blank() {
  const grid = new Uint8Array(W * H);
  // Discourage long stretches in the lane, including diagonal crossings
  // through the box. The lower costs just beyond a corner form crosswalks.
  const row = new Uint8Array(W);
  const first = X(FIFTH - 7);
  const e = Math.ceil(first);
  for (let x = 1; x < W - 1; x++) {
    const u = west + x / 2;
    if (Math.abs(u - FIFTH) < 7 || Math.abs(u - MADISON) < 8) row[x] = 94;
  }
  for (let j = 1; j < H - 1; j++) grid.set(row, j * W);
  for (const [z, width] of streets) {
    const a = width * 0.5;
    for (let j = Math.max(1, Math.ceil(Z(z - a - 4))); j <= Math.min(H - 2, Z(z + a + 4)); j++) {
      const edge = Math.abs(north + j / 2 - z) - a;
      if (edge > 0) {
        for (let i = e; i < W - 1; i++) if (row[i]) grid[j * W + i] = 1;
        continue;
      }
      if (edge === 0) continue;
      for (let i = e; i < W - 1; i++) {
        const x = west + i / 2,
          side = Math.min(Math.abs(x - FIFTH) - 7, Math.abs(x - MADISON) - 8);
        grid[j * W + i] = side >= 0 && side <= 4 ? 1 : side < 0 ? 32 : 94;
      }
    }
  }
  // Scanline fill the three real outlines. The urban lakes are not shortcuts.
  for (const { points, north: n, south: s } of bodies) {
    const hits: number[] = [];
    for (let j = Math.max(1, Math.ceil(Z(n))); j <= Math.min(H - 2, Z(s)); j++) {
      const y = north + j / 2;
      hits.length = 0;
      let a = points.at(-1)!;
      for (const b of points) {
        if (a[1] > y !== b[1] > y) hits.push(X(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])));
        a = b;
      }
      hits.sort((a, b) => a - b);
      for (let k = 0; k < hits.length - 1; k += 2)
        if (hits[k + 1] > 0)
          grid.fill(solid, j * W + Math.max(0, Math.floor(hits[k]) - 1), j * W + Math.ceil(hits[k + 1]) + 1);
    }
  }
  grid.fill(solid, 0, W);
  grid.fill(solid, (H - 1) * W);
  for (let j = 0; j < H; j++) {
    grid[j * W] = solid;
    grid[j * W + W - 1] = solid;
  }
  return grid;
}
function mark(grid: Uint8Array, box: Box) {
  if (box.disabled) return;
  const { x, z, yaw } = box,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const hx = box.hx + 0.36,
    hz = box.hz + 0.36;
  const dx = hx * Math.abs(c) + hz * Math.abs(s),
    dz = hx * Math.abs(s) + hz * Math.abs(c);
  const a = Math.max(1, Math.ceil(X(x - dx))),
    b = Math.min(W - 2, X(x + dx));
  const l = Math.max(1, Math.ceil(Z(z - dz))),
    r = Math.min(H - 2, Z(z + dz));
  for (let j = l; j <= r; j++) {
    const v = north + j * 0.5 - z;
    for (let i = a; i <= b; i++) {
      const u = west + i * 0.5 - x;
      if (Math.abs(c * u - s * v) < hx && Math.abs(s * u + c * v) < hz) grid[j * W + i] = solid;
    }
  }
}

// Working tiles for the A* frontier are allocated only as visited.
// Scores are in tenths of metres, low bits store the inward link.
// Reuse the tiles and pay for clearing just the cells used on the last search.
const dirs = [1, W, -1, -W, 1 + W, W - 1, -1 - W, 1 - W];
const tile = 4096;
type Node = { id: number; cost: number; score: number };
function enqueue(q: Node[], v: Node) {
  let i = q.length;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (q[parent].score <= v.score) break;
    q[i] = q[parent];
    i = parent;
  }
  q[i] = v;
}
function take(q: Node[]) {
  const root = q[0],
    end = q.pop()!;
  if (q.length) {
    let i = 0;
    for (;;) {
      let a = i * 2 + 1;
      if (a >= q.length) break;
      if (a + 1 < q.length && q[a + 1].score < q[a].score) a++;
      if (q[a].score >= end.score) break;
      q[i] = q[a];
      i = a;
    }
    q[i] = end;
  }
  return root;
}
export function distanceAlong(path: Point[]) {
  let m = 0;
  for (let n = 1; n < path.length; n++) m += Math.hypot(path[n].x - path[n - 1].x, path[n].z - path[n - 1].z);
  return m;
}

export function sidewalks(...sets: (readonly Box[])[]) {
  const grid = blank();
  for (const boxes of sets) for (const box of boxes) mark(grid, box);
  const explored: Uint32Array[] = [];
  const touched: Uint32Array[] = [];
  const q: Node[] = [];
  const cell = (id: number) => explored[id >>> 12]?.[id & (tile - 1)] ?? 0;
  const write = (id: number, value: number) => {
    const idx = id >>> 12;
    const values = (explored[idx] ??= new Uint32Array(tile + 1));
    if (!values[tile]) {
      values[tile] = 1;
      touched.push(values);
    }
    values[id & (tile - 1)] = value;
  };
  function anchor(p: Point) {
    const x = X(p.x),
      z = Z(p.z);
    if (!Number.isFinite(x + z)) return -1;
    let id = -1,
      d = 16;
    for (let j = Math.max(1, Math.ceil(z - 4)); j <= Math.min(z + 4, H - 2); j++) {
      for (let i = Math.max(1, Math.ceil(x - 4)); i <= Math.min(x + 4, W - 2); i++) {
        const gap = (i - x) ** 2 + (j - z) ** 2;
        if (gap < d && grid[i + j * W] !== solid) {
          id = i + j * W;
          d = gap;
        }
      }
    }
    return id;
  }
  return (from: Point, to: Point): Point[] => {
    for (const v of touched) v.fill(0);
    touched.length = q.length = 0;
    const first = anchor(from),
      goal = anchor(to);
    if (goal < 0 || first < 0) return [];
    const gx = goal % W,
      gz = Math.floor(goal / W);
    write(first, 16);
    enqueue(q, { id: first, cost: 1, score: 0 });
    while (q.length) {
      const { id, cost } = take(q);
      if (id === goal) {
        const path: Point[] = [point(goal)];
        let dir = -1,
          p = id;
        while (p !== first) {
          const next = cell(p) & 7;
          if (next !== dir && dir !== -1) path.push(point(p));
          p -= dirs[next];
          dir = next;
        }
        if (first !== goal) path.push(point(first));
        return path.reverse();
      }
      const entry = cell(id);
      if (entry & 8 || entry >>> 4 !== cost) continue;
      write(id, entry | 8);
      for (let d = 0; d < 8; d++) {
        const peer = id + dirs[d],
          toll = grid[peer];
        if (toll === solid) continue;
        const known = cell(peer);
        if (known & 8) continue;
        const next = cost + (d < 4 ? 5 : 7) + toll;
        if (known && next >= known >>> 4) continue;
        if (d >= 4 && (grid[id + dirs[d - 4]] === solid || grid[id + dirs[(d + 1) & 3]] === solid)) continue;
        write(peer, next * 16 + d);
        const dx = Math.abs((peer % W) - gx),
          dz = Math.abs(Math.floor(peer / W) - gz);
        // Small goal bias keeps an end-to-end request out of distant alleys.
        const h = 5 * Math.max(dx, dz) + 2 * Math.min(dx, dz);
        enqueue(q, { id: peer, cost: next, score: next + 1.18 * h });
      }
    }
    return [];
  };
}
