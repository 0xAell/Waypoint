import { clamp, wrapAngle } from '../core/math';
import { BAY, type Route } from '../world/route';
import type { BusPhysics } from './physics';

export const berth = (route: Route, stop: number) => route.at(stop).hw + BAY / 2 + 0.1;

/** Aim a little further down the road as speed increases. Never operates
 * the pedals, opens a door or decides which passengers to accept. */
export function steering(route: Route, bus: BusPhysics, s: number, target: number) {
  if (bus.v < -0.1) return 0;
  const look = 5 + Math.max(0, bus.v) * 0.75;
  const dist = route.delta(s, target);
  const hw = route.at(s + look).hw;
  const leaving = route.stops.some((stop) => {
    const d = route.delta(stop, s);
    return d > -6 && d < 24;
  });
  const lane = leaving ? 2.4 : Math.min(hw - 2.2, hw > 7 ? 2.1 : 2.2);
  const offset = dist > -20 && dist < 34 ? berth(route, target) : lane;
  const q = route.offset(s + look, offset);
  const desired = Math.atan2(bus.x - q.x, bus.z - q.z);
  return clamp(wrapAngle(desired - bus.yaw) * 2.6 - bus.steer * 0.4, -1, 1);
}
