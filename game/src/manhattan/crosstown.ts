import { circles, Shuttle } from './shuttle';
import { approach, Rng } from '../core/math';
import { Route } from '../world/route';
import { direction, elevation, FIFTH, MADISON, latitude, width } from './line';
import { motor, type CarState, type Kind } from './flow';
import { phase, type Signal } from './schedule';
import { walk, type Pace } from './crossing';
import type { Hazard } from './incident';

const PARK = 302;
const west = FIFTH + 5.05,
  east = PARK + 1.94;
const yawFrom = (tx: number, tz: number) => Math.atan2(-tx, -tz);
const kinds: Kind[] = ['taxi', 'car', 'van', 'car', 'taxi', 'car'];

/** An actual circuit. A westbound side street feeds the curb lane on Fifth.
 * The next eastbound street takes the car to Park via two lights on Madison.
 * The same car can come back around during a layover, never snapping home. */
class Circuit {
  readonly route: Route;
  readonly cars: CarState[] = [];
  readonly lights: Signal[];
  private gates: { s: number; lamp: Signal; kind: 'join' | 'leave' | 'across'; crowd: Pace[] }[] = [];
  private bends: number[] = [];
  constructor(
    readonly north: number,
    readonly south: number,
    plan: Signal[],
    rng: Rng,
    id: number,
    walks: Map<Signal, Pace[]>,
    late: boolean,
    now = 0,
  ) {
    const top = latitude(north) - (width(north) > 6 ? 1.76 : 0.23);
    const base = latitude(south) + (width(south) > 6 ? 1.76 : 0.23);
    const r = (this.route = new Route({
      turns: [
        [west, top, 7.68],
        [west, base, 7.68],
        [east, base, 9.2],
        [east, top, 9.2],
      ],
      altitude: elevation,
      width: () => 1.68,
      stops: [],
      signals: [
        [west, top],
        [west, base],
        [east, base],
        [east, top],
      ],
    }));
    this.bends = r.signals;
    this.lights = plan.filter((l) => l.axis && !l.turn && (l.street === north || l.street === south));
    for (const lamp of this.lights) {
      const isTop = lamp.street === north;
      const kind = lamp.x === MADISON ? 'across' : isTop ? 'join' : 'leave';
      const s =
        kind === 'join'
          ? r.project(FIFTH + 14.68, top).s
          : kind === 'leave'
            ? r.project(west, latitude(south) - width(south) - 7.61).s
            : r.project(lamp.x + (isTop ? 15.95 : -15.95), isTop ? top : base).s;
      this.gates.push({ s, lamp, kind, crowd: walks.get(lamp)?.filter((p) => p.row > 0) ?? [] });
    }
    const count = late ? rng.int(3, 5) : rng.int(6, 8);
    for (let i = 0; i < count; i++) {
      const c = motor(id + i, rng.pick(kinds), (r.length * (i + rng.range(0.08, 0.79))) / count, rng.range(7.8, 10.21));
      const p = r.at(c.s);
      c.x = p.x;
      c.z = p.z;
      c.yaw = yawFrom(p.tx, p.tz);
      this.cars.push(c);
    }
    if (circles.includes(north)) {
      const c = this.cars[(id + north) % count];
      c.shuttle = new Shuttle(r, north, south, c);
    }
    for (let i = 0; i < 175; i++) this.step(now + i * 0.2 - 35, 0.2);
  }
  step(t: number, dt: number, person?: Hazard) {
    const { route: r, cars } = this;
    for (let j = 0; j < cars.length; j++) {
      const c = cars[j],
        lead = cars[(j + 1) % cars.length],
        gap = lead === c ? r.length : r.wrap(lead.s - c.s);
      const extra = (c.shuttle ? 1.51 : 0) + (lead.shuttle ? 1.51 : 0);
      let target = c.speed,
        ceiling = Infinity;
      const stop = (dist: number) => {
        // A large warm-up tick must not carry a stopped bumper past the
        // line and cause the following tick to skip its red-light test.
        const room = Math.max(0, dist - 0.12);
        ceiling = Math.min(ceiling, room / dt);
        // Solve v'·dt + v'²/2a ≤ room. Continuous stopping distance alone
        // misses the last tick, particularly just before coming to rest.
        const adt = 2.9 * dt;
        target = Math.min(target, Math.sqrt(adt * adt + 5.8 * room) - adt);
      };
      let turn = 500;
      for (const s of this.bends) {
        const ds = r.delta(c.s, s);
        if (ds > -7.1 && ds < turn) turn = ds;
      }
      c.indicating = turn < 26 ? -1 : 0;
      if (turn < 36) target = Math.min(target, Math.sqrt(14.82 + 4.56 * Math.max(0, turn - 6.1)));
      for (const gate of this.gates) {
        const left = r.delta(c.s, gate.s) - (c.shuttle ? 1.51 : 0);
        if (left < -0.025 || left > 48) continue;
        // Amber decision distance. Once service braking cannot keep the
        // bumper behind the line, finish the crossing. Estimate the last
        // entry before this point, including cars still accelerating.
        if (c.v > 0.12 && left - 0.12 < (c.v * c.v) / 8.08) continue;
        const { lamp, kind, crowd } = gate;
        const h = phase(lamp, t);
        if (kind === 'leave') {
          // Keep the entire wheelbase clear of the walk when yielding.
          if (h + left / Math.max(3.8, c.v) >= lamp.green + 0.93) stop(left);
          continue;
        }
        // Allow enough of the all-red interval to clear the whole junction.
        const entering = h > lamp.green + 5;
        const last = lamp.period - (kind === 'join' ? 0.46 : Math.max(3.45, 5.76 - c.v * 0.41));
        const etaLine = (2 * left) / (c.v + Math.sqrt(c.v * c.v + 4.38 * left) || 1);
        if (!entering || h + etaLine > last) {
          stop(left);
          continue;
        }
        if (kind === 'join' && crowd.length) {
          // A left turn crosses the eastern end of the near crosswalk.
          // Predict where those walkers will be at the front and rear axles.
          const eta = Math.max(0.7, (left + 9) / Math.max(3.35, Math.min(c.v, 4.12)));
          for (const path of crowd) {
            const a = walk(lamp, t + eta - 0.74, path),
              b = walk(lamp, t + eta + 2.18, path);
            if (Math.min(a.x, b.x) < west + 2.53 && Math.max(a.x, b.x) > west - 1.8) {
              stop(left);
              break;
            }
          }
        }
      }
      if (c.shuttle) target = c.shuttle.govern(c, target, dt);
      if (gap < 40)
        target = Math.min(
          target,
          Math.max(0, (gap - 6.24 - extra) * 0.75),
          Math.sqrt(Math.max(0, lead.v * lead.v + 4.91 * (gap - 6.36 - extra))),
        );
      c.braking = target < c.v - 0.25 || target < 0.24;
      c.v = approach(c.v, target, dt * (target > c.v ? (c.shuttle ? 1.47 : 2.19) : 4.9));
      c.v = Math.min(c.v, ceiling);
      if (person) c.v = person.limit(c, c.v);
      if (gap < 14)
        c.v = Math.min(
          c.v,
          lead.v + Math.min(Math.sqrt(11.8 * Math.max(0, gap - 5.67 - extra)), Math.max(0, gap - 5.67 - extra) / dt),
        );
      c.s = r.wrap(c.s + c.v * dt);
      c.roll = (c.roll - (dt * c.v) / (c.shuttle ? 0.415 : 0.33)) % (2 * Math.PI);
      const p = r.at(c.s);
      c.x = p.x;
      c.z = p.z;
      c.yaw = yawFrom(p.tx, p.tz);
      c.spin = Math.atan((c.shuttle ? 3.88 : 2.68) * p.curve);
      c.shuttle?.place(c);
    }
  }
}

export class Crosstown {
  readonly lines: Circuit[] = [];
  readonly cars: CarState[] = [];
  readonly curb = new Set<number>();
  constructor(plan: Signal[], seed: number, walks: Map<Signal, Pace[]>, late: boolean, now = 0) {
    const ends = new Set(plan.filter((l) => l.turn).map((l) => l.street));
    const rng = new Rng(seed + 5411);
    let north = 0;
    for (let n = 95; n >= 59; n--) {
      if (ends.has(n)) {
        north = 0;
        continue;
      }
      if (north && direction(n) >= 0) {
        const q = new Circuit(north, n, plan, rng, 1000 + this.cars.length, walks, late, now);
        this.lines.push(q);
        this.cars.push(...q.cars);
        for (let i = n; i < north; i++) this.curb.add(i);
        north = 0;
      } else if (direction(n) <= 0) north = n;
    }
  }
  step(t: number, dt: number, person?: Hazard) {
    for (const q of this.lines) q.step(t, dt, person);
  }
}
