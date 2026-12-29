import { approach, smooth } from '../core/math';
import type { Route } from '../world/route';
import type { CarState } from './flow';
import { elevation, latitude, width } from './line';

// A small municipal feeder, not a copy of the player's full-size bus.
// Each one has two street stops, one on each side of its square.
// The six alignments are one-way streets with an unobstructed kerb.
export const circles = [95, 89, 83, 77, 71, 63];
export const coachSize = { hx: 1.15, hz: 3.65 } as const;
export type Stand = { s: number; street: number; east: boolean; x: number; z: number; side: number; post: number };
export interface Connection {
  id: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  carried: boolean;
  walk: number;
  step: number;
}
const aboardZ = -1.456;
// Coordinates in the short coach. The alighting rider waits on the
// upstream side of the doorway until the other has cleared the threshold.
type Beat = [number, number, number, number];
const leaving: Beat[] = [
  [1.55, 0, aboardZ, 0],
  [2.35, 0, -2.51, -0.3],
  [2.62, 0.23, -2.787, -1.44],
  [3.59, 1.67, -2.787, -1.57],
  [4, 2.139, -2.645, -2.2],
  [4.56, 2.49, -1.91, -3.15],
  [5.48, 2.49, -1.91, -4.52],
  [5.89, 2.49, -1.91, -6.13],
  [7.48, 2.72, -3.725, -6.24],
  [8.26, 2.72, -3.725, -4.89],
];
const boarding: Beat[] = [
  [3.68, 2.72, -3.725, 1.393],
  [4.03, 2.69, -3.72, 2.413],
  [4.62, 2.152, -2.852, 1.98],
  [4.86, 1.81, -2.787, 1.57],
  [5.98, 0.317, -2.787, 1.57],
  [6.28, 0.004, -2.542, 2.867],
  [7.16, 0, aboardZ, 3.12],
  [8.02, 0, aboardZ, 6.283],
];
function follow(t: number, marks: Beat[]) {
  let index = 1,
    walk = 0;
  for (; index < marks.length - 1 && t > marks[index][0]; index++) {
    walk += Math.hypot(marks[index][1] - marks[index - 1][1], marks[index][2] - marks[index - 1][2]);
  }
  const [at, x, z, yaw] = marks[index - 1];
  const [to, u, v, angle] = marks[index];
  const dt = Math.max(0, Math.min(1, (t - at) / (to - at)));
  const length = Math.hypot(u - x, v - z);
  const idle = index === 1 || index === marks.length - 1;
  const k = length === 0 ? smooth(0, 1, dt) : idle ? dt * dt * (2 - dt) : dt;
  return {
    a: x + (u - x) * k,
    b: z + (v - z) * k,
    yaw: yaw + (angle - yaw) * smooth(0, 1, dt),
    walk: walk + k * length,
    step: Math.min(1, length / 0.33) * smooth(at - 0.09, at + 0.11, t) * smooth(to + 0.07, to - 0.065, t),
  };
}
export class Shuttle {
  readonly stands: Stand[];
  door = 0;
  visits = 0;
  elapsed = 0;
  dwell = 0;
  private next = 0;
  constructor(
    readonly route: Route,
    readonly north: number,
    south: number,
    c: CarState,
  ) {
    this.stands = [north, south].map((street, i) => {
      const east = i === 1;
      const x = east ? 226.3 : 73.4;
      const z = latitude(street) + (east ? 1 : -1) * (width(street) - coachSize.hx - 0.22);
      const s = route.project(x, z).s;
      const side = Math.abs(route.at(s).z - z);
      return { s, x, z, east, street, side, post: latitude(street) + (east ? 1 : -1) * (width(street) + 0.57) };
    });
    this.next = route.wrap(this.stands[0].s - c.s) < route.wrap(this.stands[1].s - c.s) ? 0 : 1;
    Object.assign(c, coachSize);
    c.kind = 'van';
    c.speed = 8.52;
    this.place(c);
  }
  private riding = 0;
  private waiting = [1, 2];
  people(c: CarState): Connection[] {
    const { x, z, yaw } = c;
    const co = Math.cos(yaw),
      s = Math.sin(yaw);
    const onPath = (id: number, points: Beat[]): Connection => {
      const p = follow(this.elapsed, points);
      const wx = x + co * p.a + s * p.b,
        wz = z - s * p.a + co * p.b;
      const ground = elevation(wz) + 0.17;
      const deck = elevation(z) + 0.485;
      return {
        id,
        x: wx,
        z: wz,
        y: deck + (ground - deck) * smooth(0.929, 1.57, p.a),
        yaw: yaw + p.yaw,
        carried: p.a <= 1.177,
        walk: p.walk,
        step: p.step,
      };
    };
    const load: Connection[] = [
      this.dwell
        ? onPath(this.riding, leaving)
        : {
            id: this.riding,
            x: x + aboardZ * s,
            z: z + aboardZ * co,
            y: elevation(z) + 0.485,
            yaw,
            carried: true,
            walk: 0,
            step: 0,
          },
    ];
    this.stands.forEach((p, i) => {
      const dir = p.east ? 1 : -1;
      const wx = p.x + dir * 3.725,
        wz = p.z + dir * 2.72;
      load.push(
        this.dwell && this.next === i
          ? onPath(this.waiting[i], boarding)
          : {
              id: this.waiting[i],
              x: wx,
              z: wz,
              y: elevation(wz) + 0.17,
              yaw: 1.393 - (dir * Math.PI) / 2,
              carried: false,
              walk: 0,
              step: 0,
            },
      );
    });
    return load;
  }
  get stop() {
    return this.stands[this.next];
  }
  // Settle into the kerb with a flat landing throughout the width of
  // the front step, smooth steering on approach and an independent dwell.
  private pull(d: number) {
    return smooth(25, 3, Math.abs(d));
  }
  place(c: CarState) {
    const r = this.route;
    const a = r.at(c.s);
    c.x = a.x;
    c.z = a.z;
    c.yaw = Math.atan2(-a.tx, -a.tz);
    for (const q of this.stands) {
      const d = r.delta(c.s, q.s);
      if (Math.abs(d) > 25.2) continue;
      const side = q.side * this.pull(d);
      c.z += a.tx * side;
      const heading = Math.atan((q.side * (this.pull(d - 0.1) - this.pull(d + 0.1))) / 0.2);
      c.yaw -= heading;
      c.spin = -Math.atan((3.88 * q.side * (this.pull(d + 0.1) + this.pull(d - 0.1) - 2 * this.pull(d))) / 0.01);
      break;
    }
  }
  govern(c: CarState, goal: number, dt: number) {
    let d = this.route.delta(c.s, this.stop.s);
    if (d > 44 || d < -0.1) {
      return goal;
    }
    if (d > 0.025 || c.v > 0.055) {
      if (d < 34) c.indicating = 1;
      // Solve stopping with a discrete coast step before braking.
      const a = 1.51 * dt;
      return Math.min(goal, Math.max(0, Math.sqrt(a * a + 3.02 * Math.max(0, d)) - a));
    }
    if (!this.dwell) {
      this.elapsed = 0;
      this.dwell = 9.08 + ((this.north + this.visits * 3) % 4) * 0.44;
      this.visits++;
    }
    this.elapsed += dt;
    const remaining = this.dwell - this.elapsed;
    c.indicating = remaining < 1.9 ? -1 : 0;
    this.door = approach(this.door, this.elapsed > 0.63 && remaining > 1.45 ? 1 : 0, dt * 1.27);
    if (remaining <= 0 && this.door === 0) {
      const other = this.waiting[this.next];
      this.waiting[this.next] = this.riding;
      this.riding = other;
      this.next = 1 - this.next;
      this.dwell = 0;
    }
    return 0;
  }
}
