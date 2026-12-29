import type { CarState } from './flow';
import type { Crossing } from './giveWay';
import type { Body } from '../world/impact';

export type Hazard = Pick<Crossing, 'limit'>;

type Pose = { x: number; z: number; yaw: number };

/** Distance to the near edge of an oriented obstacle projected into the
 * wheel path. Coordinates are local to the actual vehicle, including on
 * side streets. The wreck may have left its original lane altogether. */
export function obstruction(p: Pose, q: Body, halfWidth: number, nose: number) {
  const x = q.x - p.x,
    z = q.z - p.z;
  if (Math.abs(x) > 52 || Math.abs(z) > 52) return Infinity;
  const s = Math.sin(p.yaw),
    c = Math.cos(p.yaw),
    forward = -x * s - z * c;
  if (forward <= 0) return Infinity;
  const ca = Math.abs(Math.cos(q.yaw - p.yaw)),
    sa = Math.abs(Math.sin(q.yaw - p.yaw));
  if (Math.abs(x * c - z * s) > halfWidth + ca * q.hx + sa * q.hz + 0.19) return Infinity;
  return forward - nose - (ca * q.hz + sa * q.hx);
}

export class Incident implements Hazard {
  private person?: Crossing;
  private dt = 1 / 60;
  constructor(readonly bodies: Map<CarState, Body>) {}
  watch(person: Crossing | undefined, dt: number): Hazard | undefined {
    this.person = person;
    this.dt = dt;
    return this.bodies.size ? this : person;
  }
  clearance(p: Pose, width: number, nose: number) {
    let room = Infinity;
    for (const q of this.bodies.values()) room = Math.min(room, obstruction(p, q, width, nose));
    return room;
  }
  limit(c: CarState, intended: number, rate = 1) {
    const v = this.person?.limit(c, intended, rate) ?? intended;
    const room = this.clearance(c, c.hx ?? 0.91, c.hz ?? (c.kind === 'van' ? 2.28 : 2.14));
    if (!Number.isFinite(room)) return v;
    const leaving = Math.max(0, room - 1.34);
    // Take up the brakes over successive ticks. Only an obstacle appearing
    // inside ordinary braking distance can engage the emergency envelope.
    const service = Math.sqrt(5.62 * leaving) / rate;
    const imminent = Math.sqrt(13.7 * Math.max(0, room - 0.61)) / rate;
    const safe = Math.min(imminent, Math.max(service, v - 7 * this.dt));
    if (safe >= v) return v;
    c.braking = true;
    return safe;
  }
}

/** Once struck, the rigid body owns the car. Remove it from all progress
 * lists immediately to close the gap in the old column. Keep the lifetime
 * list intact for the world, mirrors and collision broad phase. */
export function leaveColumn(c: CarState, columns: CarState[][]) {
  for (const list of columns) {
    const i = list.indexOf(c);
    if (i !== -1) list.splice(i, 1);
  }
  c.v = 0;
  c.braking = true;
  c.indicating = 0;
}
