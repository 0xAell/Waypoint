import type { Point } from '../../../borough/addresses';
import { clamp, lerp, smooth } from '../../../core/math';
import { FIFTH, elevation, half } from '../../../manhattan/line';
import type { Box } from '../../../world/colliders';
import { pavedReach, type Outing } from '../platform';
import { plots } from '../world';

// Everything at this stop uses one survey, with u measured along Fifth
// and d from its west kerb. The door, prints, porch and feet all follow it.
export const lot = plots.find(p => p.i === 94 && p.lane === 0)!;
const kerb = FIFTH - half(FIFTH);
export const point = (u: number, d: number): Point => ({
  x: kerb - d,
  z: lot.z - u,
});
export const coords = (p: Point) => ({
  u: lot.z - p.z,
  d: kerb - p.x,
});
export const desk = 7.3,
  entry = 9.12,
  span = 5,
  wing = 0.852,
  front = 19.5,
  rear = 25.8;
export const rail = 1.53,
  apron = 16.08,
  slope = 12.68,
  bay = 5.93;
export const sill = elevation(lot.z - entry) + 0.435;
export const snowAt = (u: number, d: number) => elevation(lot.z - u) + (d <= 6.3 ? 0.17 : 0.095);
export const planks = (u: number, d: number) =>
  lerp(snowAt(u, slope), sill, clamp((d - slope) / (apron - slope), 0, 1));
const wood = (u: number, d: number) =>
  (d >= slope && d < apron && Math.abs(u - entry) < rail) ||
  (d >= apron && d <= front && Math.abs(u - desk) < bay) ||
  (d > front && d <= rear && Math.abs(u - desk) < span);
export const lodgeLevel = (x: number, z: number) => {
  const u = lot.z - z,
    d = kerb - x;
  return wood(u, d) ? planks(u, d) : snowAt(u, d);
};
export const weave = {
  x: 0.093,
  z: -3.049,
  width: 6.28,
  length: 3.14,
};
export const sentries = [entry - 2.12, entry + 2.12] as const;
export const archway = 5.18;
export const yard = {
  left: -0.26,
  right: 14.86,
  end: 30.94,
};
const underRoof = (u: number, d: number) =>
  d >= front - 0.1 && d <= rear && Math.abs(u - desk) <= span;

// A paired swing door opens away from an approaching shoulder. Both
// directions share one pair of hinges. Hold the spring until the whole
// sweep clears, including a passenger who turned back in the doorway.
function leaf(side: number, turn: number): Box {
  const a = -turn * side;
  const u = entry + side * wing * (1 - 0.5 * Math.cos(a));
  const d = front - side * wing * 0.5 * Math.sin(a);
  return {
    ...point(u, d),
    yaw: Math.PI / 2 + a,
    hx: wing / 2,
    hz: 0.062,
    surface: 'timber',
  };
}
export class NightOffice implements Outing {
  souvenir?: Outing['souvenir'];
  veranda?: import('../winter/veranda').Veranda;
  items?: import('./items').Fixtures;
  obscures?: (ray: import('three').Ray, reach: number) => boolean;
  pick(ray: import('three').Ray) {
    return this.veranda?.pick(ray) ?? this.items?.pick(ray) ?? this.doorway(ray);
  }
  // The two leaves have one address, including the space between them
  // after they swing open. Keep the walk inside the centre of the gate,
  // then line up with the counter. Leave the way back on the verandah.
  private doorway(ray: import('three').Ray) {
    const { u, d } = coords(ray.origin);
    if (d < 0.12 || d > front + 4.51 || Math.abs(d - front) < 0.2)
      return;
    const inside = d > front;
    const dx = ray.direction.x;
    if ((inside ? dx : -dx) < 0.18) return;
    const t = (d - front) / dx;
    const v = u - ray.direction.z * t;
    const y = ray.origin.y + ray.direction.y * t - sill;
    const margin = clamp((t - 6) * 0.027, 0, 0.36);
    if (Math.abs(v - entry) > wing + margin || y < 0 || y > 2.41 + margin) return;
    const gap = Math.abs(d - front);
    if (Math.abs(u - entry) > Math.min(1.16, 0.43 + gap * 0.18)) return;
    return inside ? this.leave : this.enter;
  }
  // Keep a stable handle between pressing and releasing the glass.
  private handle(inside: boolean) {
    const end = point(entry, inside ? apron + 0.72 : front + 3.69);
    return {
      visit: 'front door',
      walk(from: Point) {
        const { d } = coords(from),
          gap = Math.abs(d - front);
        const via = [];
        if (gap > 1.26) via.push(point(entry, d + (inside ? -1 : 1) * Math.min(3.4, gap - 0.83)));
        via.push(end);
        return { via, end };
      },
    };
  }
  private readonly leave = this.handle(true);
  private readonly enter = this.handle(false);
  readonly stop = point(entry, 0);
  readonly walls: Box[] = [];
  readonly leaves = [leaf(-1, 0), leaf(1, 0)];
  // Snow tracks keep this function to sample both edges of each print.
  readonly level = (x: number, z: number) => this.veranda?.level(x, z) ?? lodgeLevel(x, z);
  private travel = 0;
  private side = 1;
  private hold = 0;
  get angle() {
    return this.side * smooth(0, 1, this.travel) * Math.PI * 0.48;
  }
  get open() {
    return this.travel;
  }
  constructor() {
    const block = (l: number, r: number, n: number, f: number) => {
      this.walls.push({
        ...point((l + r) / 2, (n + f) / 2),
        hx: (f - n) / 2,
        hz: (r - l) / 2,
        yaw: 0,
        surface: 'timber',
      });
    };
    // Picketed garden, with a clear apron continuing onto the pavement.
    for (const u of [yard.left, yard.right]) block(u - 0.1, u + 0.1, 3.46, yard.end);
    block(yard.left, yard.right, yard.end - 0.1, yard.end + 0.1);
    const left = desk - span,
      right = desk + span;
    for (const u of [left, right]) block(u - 0.106, u + 0.106, front, rear);
    block(left, right, rear - 0.106, rear + 0.106);
    block(left, entry - wing, front - 0.106, front + 0.106);
    block(entry + wing, right, front - 0.106, front + 0.106);
    // The verandah is fenced except where it meets the slatted ramp.
    for (const s of [-1, 1]) {
      const u = desk + s * bay,
        r = entry + s * rail;
      block(u - 0.093, u + 0.093, apron, front);
      block(Math.min(u, r), Math.max(u, r), apron - 0.093, apron + 0.093);
      block(r - 0.088, r + 0.088, slope, apron);
    }
    for (const x of sentries) block(x - 0.126, x + 0.126, archway - 0.126, archway + 0.126);
    block(desk - bay, left, front - 0.1, front + 0.1);
    block(right, desk + bay, front - 0.1, front + 0.1);
  }
  contains(p: Point) {
    const { u, d } = coords(p);
    return (d >= 3 && d <= yard.end + 0.14 && u >= yard.left - 0.13 && u <= yard.right + 0.13) || !!this.veranda?.contains(u,d);
  }
  near(x: number, z: number, range: number) {
    const veranda=this.veranda?.near(x,z,range);
    if (
      x > kerb - 3.36 - range ||
      x < kerb - yard.end - 0.11 - range ||
      z < lot.z - yard.right - 0.11 - range ||
      z > lot.z - yard.left + 0.11 + range
    )
      return veranda??[];
    const nearby = (b: Box) =>
      Math.abs(x - b.x) <= range + (b.yaw ? 0.437 : b.hx) &&
      Math.abs(z - b.z) <= range + (b.yaw ? 0.437 : b.hz);
    return [...this.walls.filter(nearby), ...this.leaves.filter(nearby), ...(veranda??[])];
  }
  place(p: Point) {
    const { u, d } = coords(p);
    return underRoof(u, d) ? 'Night Office' : undefined;
  }
  floor(p: Point) {
    const { u, d } = coords(p);
    if (
      Math.abs(u - desk - weave.x) < weave.width / 2 &&
      Math.abs(front - d - weave.z) < weave.length / 2
    )
      return 'cloth';
    return (wood(u, d) || (d>=pavedReach && this.veranda?.contains(u,d))) ? 'wood' : undefined;
  }
  step(p: Point, dt: number) {
    const { u, d } = coords(p);
    this.items?.step(dt, d);
    const range = Math.abs(d - front),
      along = Math.abs(u - entry);
    if (range < 1.92 && along < 1.04) {
      if (!this.travel) this.side = d < front ? 1 : -1;
      this.hold = 0.55;
    } else if (range > 1.31 || along > 1.24) this.hold = Math.max(0, this.hold - dt);
    const travel = clamp(this.travel + (this.hold ? 2.38 : -1.24) * dt, 0, 1);
    if (travel === this.travel) return;
    const before = this.travel;
    this.travel = travel;
    for (let i = 0; i < 2; i++) Object.assign(this.leaves[i], leaf(i * 2 - 1, this.angle));
    if (before === 0) return 'door';
    if (travel === 0) return 'use';
  }
}
