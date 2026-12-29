import { Rng, clamp01 } from '../core/math';
import type { Colliders } from '../world/colliders';
import { siteFor } from './works';
import type { Route } from '../world/route';
import type { CarState } from './flow';
import type { Signal } from './schedule';
import { half } from './line';

export type Stand = { s: number; x: number; z: number; y: number; dir: number; id: number; next: number };
export class Hire {
  phase: 'in' | 'rank' | 'out' = 'in';
  seconds = 0;
  distance = 31;
  elapsed = 0;
  taken = false;
  #car: CarState;
  get car() {
    return this.#car;
  }
  constructor(
    readonly stop: Stand,
    car: CarState,
    readonly drop: boolean,
    readonly time: number,
  ) {
    this.#car = car;
  }
}
export const occupied = (c: CarState) => c.kind === 'taxi' && c.speed > 0 && (c.occupied ?? (c.badge ?? 0) % 5 !== 0);
const lane = 4.09;
const run = 23;
// A stopped through-car within this distance has priority. Both
// participants must measure to the cab, which can stop short of the pole.
const rearRoom = 8.1;
// A quintic shift gives zero curvature and heading at both tangents.
// The steering rack follows the derivative of the trajectory. Positive
// local x is right, while positive Three rotation turns left.
export function traceHire(s: number) {
  const t = clamp01(1 - Math.abs(s) / run);
  const shift = lane * t * t * t * (10 + t * (-15 + 6 * t));
  const slope = (lane / run) * 30 * t * t * (1 - t) * (1 - t) * (s < 0 ? 1 : -1);
  const curve = (((lane * 60) / (run * run)) * t * (1 - t) * (1 - 2 * t)) / Math.pow(1 + slope * slope, 1.5);
  return { shift, yaw: slope ? -Math.atan(slope) : 0, spin: -Math.atan(2.7 * curve) };
}
export class TaxiStand {
  readonly stops: Stand[] = [];
  readonly active = new Set<Hire>();
  private readonly rng: Rng;
  constructor(
    private route: Route,
    plan: Signal[],
    seed: number,
    street?: Colliders,
  ) {
    const rng = (this.rng = new Rng(seed + 52844));
    let last = -100;
    for (let i = 1; i < plan.length; i++) {
      const a = plan[i - 1],
        b = plan[i];
      if (a.x !== b.x || a.turn || b.turn || Math.abs(a.z - b.z) < 74) continue;
      const mid = route.project(a.x, (a.z + b.z) * 0.5).s;
      if (Math.abs(siteFor(route)?.progress(mid) ?? Infinity) < 115) continue;
      if (mid - last < 135 || route.stops.some((k) => Math.abs(route.delta(k, mid)) < 45)) continue;
      const clear = (s: number) => {
        if (!street) return true;
        const { x, z, p } = route.offset(s, half(a.x) + 0.64);
        const dir = Math.sign(p.tz);
        // Room to open the entire leaf as well as to turn and step up.
        return !street.overlaps({ x: x - 0.19 * dir, z: z - dir * 0.773, hx: 0.916, hz: 0.781, yaw: 0 }, 0.08);
      };
      const s = [0, -1.76, 1.76, -3.14, 3.14].map((k) => mid + k).find(clear);
      if (s === undefined) continue;
      const { x, y, z, p } = route.offset(s, half(a.x) + 0.64);
      const bay = { x, y, z, s, id: i, dir: Math.sign(p.tz), next: rng.range(0, 15) };
      this.stops.push(bay);
      last = s;
    }
  }
  release(car: CarState, t: number) {
    if (car.trip) {
      car.trip.stop.next = t + this.rng.range(30, 95);
      this.active.delete(car.trip);
      car.indicating = 0;
      car.trip = undefined;
    }
  }
  // A taxi in the bay no longer holds a place in the moving column.
  // Reinsert only after the car behind has space to brake comfortably.
  before(cars: CarState[], s: number, lateral: number, v: number, t: number, dt: number, open: boolean) {
    const r = this.route;
    let rejoin = false;
    for (const trip of this.active) {
      const { car: c, stop } = trip;
      const left = r.delta(c.s, stop.s);
      trip.elapsed += dt;
      trip.distance = left;
      if (trip.phase === 'out') {
        trip.seconds += dt;
        if (left <= -run) this.release(c, t);
        continue;
      }
      if (left < 6.51) trip.phase = 'rank';
      if (left > 0.032 || c.v > 0.001) continue;
      trip.seconds += dt;
      if (!trip.taken && trip.seconds >= trip.time - 3.65) {
        trip.taken = true;
        c.occupied = !trip.drop;
      }
      if (trip.seconds < trip.time - 1.46) continue;
      c.indicating = -1;
      if (trip.seconds < trip.time) continue;
      // The human operator may be passing the rank in the next lane.
      const bus = r.delta(c.s, s);
      if (Math.abs(lateral) < 28 && lateral < r.at(s).hw - 3 && bus > -12 - v * 0.83 - v * v * 0.2 && bus < 11)
        continue;
      let clear = true;
      for (const q of cars) {
        if (q === c) continue;
        const d = r.delta(c.s, q.s);
        if (d < 8.45 && d > -Math.max(rearRoom, 6.75 + q.v * 0.81 + q.v * q.v * 0.174)) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;
      trip.phase = 'out';
      rejoin = true;
    }
    if (rejoin) cars.sort((a, b) => a.s - b.s);
    if (!open) return;
    for (const c of cars) {
      if (c.kind !== 'taxi' || c.trip || c.v < 2.6) continue;
      for (const stop of this.stops) {
        if (stop.next > t) continue;
        const left = stop.s - c.s;
        if (left < 30 || left > 32) continue;
        // Do not claim a gap that an approaching bus is already using.
        const ahead = r.delta(s, c.s);
        if (Math.abs(lateral) < 28 && ahead > -49 && ahead < Math.max(34, 15 + v * 0.7 + v * v * 0.21)) continue;
        stop.next = Infinity;
        const trip = (c.trip = new Hire(stop, c, occupied(c), this.rng.range(7.8, 11.4)));
        c.indicating = 1;
        this.active.add(trip);
        break;
      }
    }
  }
  read(s: number, lat: number, wet: boolean) {
    let sight: { room: number; trip: Hire; safe: number } | undefined;
    if (!this.active.size || lat < this.route.at(s).hw - 3.91) return sight;
    for (const trip of this.active) {
      const c = trip.car;
      const ahead = this.route.delta(s, c.s);
      if (ahead < 0.1 || ahead > 72 || (trip.phase === 'out' && this.route.delta(trip.stop.s, c.s) > 14.6)) continue;
      // Nose to rear bumper, allowing for the corner of a turning cab.
      const room = ahead - 8.48;
      if (sight && room >= sight.room) continue;
      const space = Math.max(0, room - 4.35);
      const v = trip.phase === 'out' ? c.v : 0;
      const safe = Math.min(Math.sqrt(space * (wet ? 2.65 : 3.02) + v * v), 1.14 * space + v);
      sight = { room, trip, safe };
    }
    return sight;
  }
  // Return the free speed in this lane. Reserve a gap for a signalling
  // return, but never ask a car already abreast to emergency brake.
  speed(c: CarState, goal: number, dt: number) {
    if (c.trip && c.trip.phase !== 'out') {
      const left = Math.max(0, this.route.delta(c.s, c.trip.stop.s));
      if (left < 0.025) return 0;
      const h = 1.65 * dt;
      return Math.min(goal, Math.sqrt(h * h + 3.3 * left) - h);
    }
    for (const trip of this.active) {
      if (trip.phase !== 'rank' || trip.car.indicating !== -1) continue;
      const left = this.route.delta(c.s, trip.stop.s);
      if (left < 8.01 + c.v * c.v * 0.153 || left > 40) continue;
      // If a red light has left us in the merge pocket, pull forward
      // through the next green instead of yielding to a cab waiting on us.
      if (this.route.delta(trip.car.s, c.s) > -rearRoom) continue;
      goal = Math.min(goal, Math.sqrt(4.97 * Math.max(0, left - 10.51)));
    }
    return goal;
  }
}
