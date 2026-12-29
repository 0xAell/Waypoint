import { clamp } from '../core/math';
import { distance, type Spot } from './route';

/** Port bits clockwise from north, in a 5×3 arrangement. */
export const north = 1,
  east = 2,
  south = 4,
  west = 8;
export const spin = (n: number) => ((n << 1) & 15) | (n >> 3);
export const delivery = [6, 10, 12, 6, 12, 9, 10, 3, 12, 6, 3, 9, 6, 3, 9];
export const grain = [9, 5, 6, 12, 3, 6, 5, 6, 9, 6, 9, 6, 9, 12, 12];
export function flow(board: number[]) {
  const wet = new Set<number>(),
    pending: number[] = [];
  if (board[5] & west) pending.push(5);
  while (pending.length) {
    const i = pending.pop()!;
    if (wet.has(i)) continue;
    wet.add(i);
    for (const [dir, j, back] of [
      [north, i - 5, south],
      [east, i + 1, west],
      [south, i + 5, north],
      [west, i - 1, east],
    ]) {
      if ((i % 5 === 0 && dir === west) || (i % 5 === 4 && dir === east)) continue;
      if (board[i] & dir && board[j] & back) pending.push(j);
    }
  }
  return { wet, done: wet.has(9) && !!(board[9] & east) };
}

export function cross(board: number, i: number) {
  for (const dx of [0, 1, -1, 3, -3]) {
    if (i + dx < 0 || i + dx > 8 || (dx === 1 && i % 3 === 2) || (dx === -1 && i % 3 === 0)) continue;
    board ^= 1 << (i + dx);
  }
  return board;
}
export const allOn = 511;
export const dark = [0, 2, 3, 7].reduce(cross, allOn);
export function nextBulb(board: number) {
  for (let mask = 1; mask <= allOn; mask++) {
    let b = board;
    for (let i = 0; i < 9; i++) if ((1 << i) & mask) b = cross(b, i);
    if (b === allOn) return Math.log2(mask & -mask);
  }
  return -1;
}

// Slashes redirect a horizontal ray up or down. Track direction as well
// as cell so a loop exits safely even if a future room closes the path.
export const silver = [0, 2, 6, 9, 10, 13, 17, 19];
export const mirrors = [1, 0, 1, 1, 1, 0, 0, 1];
export const ballroom = [0, 1, 0, 0, 0, 0, 1, 0];
export function trace(light: number[]) {
  const path = [[-1, 2]],
    lit = new Set<number>();
  let x = -1,
    y = 2,
    u = 1,
    v = 0;
  const seen = new Set<number>();
  for (;;) {
    x += u;
    y += v;
    path.push([x, y]);
    if (x < 0 || x > 4 || y < 0 || y > 3) return { path, lit, done: x === 5 && y === 1 };
    const cell = x + y * 5,
      key = cell * 8 + u + 3 * v;
    if (seen.has(key)) return { path, lit, done: false };
    seen.add(key);
    const index = silver.indexOf(cell);
    if (index < 0) continue;
    lit.add(index);
    const dir = light[index] ? 1 : -1;
    [u, v] = [v * dir, u * dir];
  }
}

export const tune = [
  [0, 1, 2],
  [2, 1, 2, 0],
  [0, 0, 2],
];
export const recipe = [0, 1, 2, 0, 3];
export const produce = ['carrot', 'mushroom', 'onion', 'pepper', 'boot'];
export const arms = [0.182, 0.6, 0.314];
export const beat = (t: number, i: number) => 0.5 + 0.457 * Math.sin(t * (1.708 + i * 0.511) + i);
export const inBand = (t: number, i: number) => Math.abs(beat(t, i) - arms[i]) < 0.115;
export const plates = [0, 1, 2, 4, 3, 2, 0];

/** Rolling ball in instrument coordinates. Four solid rails, four drains,
 * a brass cup. A tap sets a tilt target, arrows apply a constant tilt. */
export const rails = [
  [211, 75, 211, 196],
  [359, 182, 359, 296],
  [467, 22, 467, 127],
  [526, 207, 644, 207],
];
export const holes = [
  [143, 152],
  [275, 256],
  [379, 63],
  [498, 169],
];
export const cup: Spot = { x: 596, z: 76 };
export const safeWay = [
  { x: 93, z: 59 },
  { x: 275, z: 46 },
  { x: 309, z: 131 },
  { x: 434, z: 162 },
  { x: 463, z: 243 },
  { x: 507, z: 235 },
  { x: 516, z: 201 },
  { x: 606, z: 144 },
  cup,
];
export class Marble {
  x = 78;
  z = 247;
  vx = 0;
  vz = 0;
  angle = 0;
  target?: Spot;
  falls = 0;
  time = 0;
  place(time = 0) {
    this.vx = this.vz = 0;
    this.x = 78;
    this.z = 247;
    this.time = time;
    this.target = undefined;
  }
  step(dt: number, right: number, down: number) {
    if (this.time > 0) {
      this.time -= dt;
      return 'wait';
    }
    if (right || down) this.target = undefined;
    let damping = 3.09;
    if (this.target) {
      right = clamp((this.target.x - this.x) / 38, -1, 1);
      down = clamp((this.target.z - this.z) / 38, -1, 1);
      damping = 5.6;
    }
    const r = Math.max(1, Math.hypot(right, down)),
      gravity = 848 / r;
    this.vx += (right * gravity - this.vx * damping) * dt;
    this.vz += (down * gravity - this.vz * damping) * dt;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.angle += (this.vx * dt) / 18;
    let bump = false;
    const wall = (x: number, z: number, d: number) => {
      const a = this.x - x,
        b = this.z - z,
        len = Math.hypot(a, b);
      if (len > d || len < 0.0001) return;
      const nx = a / len,
        nz = b / len;
      this.x = x + nx * d;
      this.z = z + nz * d;
      const inward = this.vx * nx + this.vz * nz;
      if (inward < 0) {
        this.vx -= 1.32 * inward * nx;
        this.vz -= 1.32 * inward * nz;
      }
      if (inward < -49) bump = true;
    };
    wall(24, this.z, 17);
    wall(656, this.z, 17);
    wall(this.x, 15, 17);
    wall(this.x, 308, 17);
    for (const [x1, y1, x2, y2] of rails) wall(clamp(this.x, x1, x2), clamp(this.z, y1, y2), 22);
    if (holes.some(([x, y]) => Math.hypot(this.x - x, this.z - y) < 21)) {
      this.falls++;
      this.place(0.39);
      return 'lost';
    }
    if (distance(this, cup) < 24) {
      this.x = cup.x;
      this.z = cup.z;
      this.vz = this.vx = 0;
      return 'cup';
    }
    return bump ? 'bump' : Math.hypot(this.vx, this.vz) > 60 ? 'roll' : 'wait';
  }
}
