import { siteFor } from './works';
import { merge } from './flank';
import { traceHire, type Hire, type TaxiStand } from './taxiStand';
import type { Shuttle } from './shuttle';
import type { Hazard } from './incident';
import { approach, Rng, smooth } from '../core/math';
import type { Route } from '../world/route';
import { lamp, nextLight, type Signal } from './schedule';

export type Kind = 'taxi' | 'van' | 'car';
export interface CarState {
  givingWay?: boolean;
  occupied?: boolean;
  trip?: Hire;
  shuttle?: Shuttle;
  hx?: number;
  hz?: number;
  id: number;
  kind: Kind;
  s: number;
  x: number;
  z: number;
  yaw: number;
  v: number;
  speed: number;
  braking: boolean;
  spin: number;
  roll: number;
  indicating?: -1 | 0 | 1;
  badge?: number;
}
export function motor(id: number, kind: Kind, s = 0, speed = 0): CarState {
  return { id, kind, s, x: 0, z: 0, yaw: 0, v: 0, speed, braking: false, spin: 0, roll: 0 };
}

/** The centre lane tapers towards the inside of four left turns.
 * A long coach sweeps its overhangs through both ends of each bend.
 * Ease in over twenty metres. Aim the vans along that path as the width
 * of a cross street changes, independent of stops, queues or the bus.
 * One metre stations wrap at the last turn on this circular service. */
function bendRoom(r: Route, plan: Signal[], inset: number) {
  const depth = inset < 7 ? 0.46 : 0;
  const offset = new Float32Array(r.length + 1);
  const angle = new Float32Array(r.length + 1);
  for (const light of plan) {
    if (!light.turn) continue;
    const start = Math.floor(light.s);
    for (let i = -21; i <= 47; i++) {
      const s = r.wrap(start + i);
      const y = (u: number) => r.at(s + u).hw - inset - depth * smooth(-20, 1, i + u) * smooth(46, 25, i + u);
      const p = r.at(s);
      const track = y(0);
      offset[s] = p.hw - inset - track;
      angle[s] = -Math.atan2(y(1) - y(-1), 2 * (1 + track * p.curve));
    }
  }
  offset[r.length] = offset[0];
  angle[r.length] = angle[0];
  return { offset, angle };
}
function sample(points: Float32Array, s: number) {
  const i = Math.floor(s);
  return points[i] + (s - i) * (points[i + 1] - points[i]);
}

/** A continuous stream alongside the transit lane. Stop before the front
 * bumper, reserve a gap for the leading car and let a pulling bus merge. */
export class Platoon {
  stand?: TaxiStand;
  private readonly bends;
  readonly cars: CarState[] = [];
  constructor(
    private route: Route,
    private plan: Signal[],
    seed: number,
    private inset = 5.53,
    now = 0,
  ) {
    this.bends = bendRoom(route, plan, inset);
    const rng = new Rng(seed);
    const n = Math.ceil(route.length / (inset > 7 ? 72 : 53));
    for (let i = 0; i < n; i++) {
      this.cars.push(
        motor(
          i,
          rng.pick<Kind>(['taxi', 'car', 'taxi', 'van', 'car', 'car']),
          (route.length * (i + rng.range(0.03, 0.53))) / n,
          rng.range(8.96, 11.12),
        ),
      );
    }
    for (let i = 0; i < 240; i++) this.step(now + i / 15 - 16, 1 / 15, 0, 90, 0);
  }
  step(t: number, dt: number, s: number, lateral: number, v: number, person?: Hazard, open = true, turn = 0) {
    const r = this.route;
    const crew = siteFor(r),
      move = this.inset > 7 ? 1.2 : 2;
    this.stand?.before(this.cars, s, lateral, v, t, dt, open);
    for (let i = 0; i < this.cars.length; i++) {
      const car = this.cars[i];
      let j = (i + 1) % this.cars.length;
      while (j !== i && this.cars[j].trip?.phase === 'rank') j = (j + 1) % this.cars.length;
      const leader = car.trip?.phase === 'rank' ? car : this.cars[j];
      const { signal, distance } = nextLight(this.plan, r, car.s - 3.1);
      const color = lamp(signal, t);
      const p = r.at(car.s);
      // At a turn the outside wheels track a longer radius. Give way
      // before the junction if a driver is already straddling both lanes.
      const track = p.hw - this.inset - sample(this.bends.offset, car.s) - (crew?.shift(car.s, move) ?? 0);
      let goal = crew ? Math.min(car.speed, crew.limit(car.s)) : car.speed;
      if (color === 'red' || (color === 'amber' && distance > car.v * 0.94))
        goal = Math.min(goal, Math.sqrt(5.7 * Math.max(0, distance - 0.86)));
      const gap = leader === car ? r.length : r.wrap(leader.s - car.s);
      const safe = (d: number, v: number) =>
        Math.max(0, Math.min((d - 1.17) * 0.7, Math.sqrt(Math.max(0, v * v + 4.8 * (d - 2.61)))));
      goal = Math.min(goal, safe(gap - 4.83, leader.v));
      const q = r.wrap(s - car.s);
      if (Math.abs(lateral - track) < 2.69) {
        car.givingWay = false;
        if (q < 70) goal = Math.min(goal, safe(q - 8.4, Math.max(0, v)));
      } else if (turn || car.givingWay) goal = merge(car, q, v, lateral - track, turn, goal, dt);
      if ((signal.turn && distance < 21) || Math.abs(p.curve) > 0.012 || Math.abs(r.at(car.s + 12).curve) > 0.012)
        goal = Math.min(goal, 5.2);
      if (this.stand) goal = this.stand.speed(car, goal, dt);
      car.braking = goal < car.v - 0.26 || goal < 0.25;
      car.v = approach(car.v, goal, dt * (car.v > goal ? 4.3 : 1.81));
      if (person) {
        const rate = Math.max(0.68, 1 + track * p.curve);
        car.v = person.limit(car, car.v, rate);
      }
      // A pedestrian can stop the leader faster than an ordinary red light.
      if (gap < 17) {
        const top =
          leader.v +
          Math.min(Math.sqrt(12 * Math.max(0, gap - 5.1)), Math.max(0, gap - 5.1) / Math.max(0.0001, dt));
        if (car.v > top) {
          car.v = top;
          car.braking = true;
        }
      }
      car.s = r.wrap(car.s + dt * car.v);
      car.roll = (car.roll - (dt * car.v) / 0.33) % (Math.PI * 2);
      const a = r.at(car.s);
      const curb = car.trip ? traceHire(r.delta(car.trip.stop.s, car.s)) : undefined;
      const off =
        a.hw - this.inset - sample(this.bends.offset, car.s) - (crew?.shift(car.s, move) ?? 0) + (curb?.shift ?? 0);
      car.x = a.x - a.tz * off;
      car.z = a.z + a.tx * off;
      car.yaw =
        Math.atan2(-a.tx, -a.tz) +
        sample(this.bends.angle, car.s) +
        (curb?.yaw ?? 0) +
        (crew ? Math.atan(crew.slope(car.s, move)) : 0);
      car.spin = curb?.spin ?? Math.atan(2.7 * a.curve);
    }
  }
}
