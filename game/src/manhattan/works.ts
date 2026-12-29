import { Rng, smooth } from '../core/math';
import type { Route } from '../world/route';
import type { Signal } from './schedule';

// A work order belongs to a particular run. Rebuilding from a relief
// slip picks the same block, independent of the fleet and rider draws.
const active = new WeakMap<Route, WorkOrder>();
export const siteFor = (route: Route) => active.get(route);
export const taper = 72,
  hold = 23,
  posted = 74;
export class WorkOrder {
  constructor(
    private route: Route,
    readonly mid: number,
    readonly start: number,
    readonly end: number,
  ) {}
  release() {
    if (siteFor(this.route) === this) active.delete(this.route);
  }
  progress(s: number) {
    return this.route.delta(this.mid, s);
  }
  onSite(s: number) {
    return Math.abs(this.progress(s)) <= posted;
  }
  shift(s: number, amount: number) {
    return amount * smooth(taper, hold, Math.abs(this.progress(s)));
  }
  slope(s: number, amount: number) {
    const d = this.progress(s);
    const t = (Math.abs(d) - hold) / (taper - hold);
    return t <= 0 || t >= 1 ? 0 : (-Math.sign(d) * amount * 6 * t * (1 - t)) / (taper - hold);
  }
  // Keep the tail under the sign until it clears. Approach at a
  // passenger-friendly 1.32 m/s² before the front reaches the sign.
  limit(s: number) {
    const d = Math.abs(this.progress(s));
    return d > 114 ? 10.7 : Math.min(10.7, Math.sqrt(6.32 ** 2 + 2.64 * Math.max(d - posted - 7, 0)));
  }
}
export function installWorks(route: Route, plan: Signal[], seed: number) {
  const candidates: WorkOrder[] = [];
  for (let i = 1; i < plan.length; i++) {
    const a = plan[i - 1],
      b = plan[i];
    if (a.x !== b.x || a.turn || b.turn || Math.abs(a.z - b.z) < 73) continue;
    const mid = route.project(a.x, (a.z + b.z) * 0.5).s;
    if (route.stops.some((s) => Math.abs(route.delta(s, mid)) < 106)) continue;
    if (Math.abs(route.at(mid - 96).tz) < 0.9999 || Math.abs(route.at(mid + 96).tz) < 0.9999) continue;
    candidates.push(new WorkOrder(route, mid, a.street, b.street));
  }
  if (!candidates.length) return;
  const order = new Rng(seed ^ 0x3035057).pick(candidates);
  active.set(route, order);
  return order;
}
