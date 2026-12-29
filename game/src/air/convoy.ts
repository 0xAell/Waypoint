import { clamp, lerp, smooth } from '../core/math';
import { distance, STEP, waypoint, type Flight } from './courier';

const { sin, cos, PI, atan2 } = Math;
type Point = { x: number; y: number; z: number };
const sizes = [1.019, 0.618];
const last = distance / STEP;
const lanes = sizes.map((size, i) => {
  const side = i ? 1 : -1;
  return [0, 1, 2].map((course) =>
    Array.from({ length: last + 1 }, (_, k) => {
      if (!k) return i ? 15 : 10.4;
      if (k === last) return i ? 33.2 : 34.1;
      const g = waypoint(course, k - 1);
      // The companions pass outside the floats one length before
      // Marigold arrives. They can drift in closer on an inside bend.
      const radius = 3.53 + size * 4.942;
      return Math.max(g.x * side + g.radius + radius, 10.13 + 3.31 * sin(1.745 * k + 3 * i + course));
    }),
  );
});
export function sailing(s: number, i: number, course: number, p: Point) {
  const side = i ? 1 : -1;
  const lane = lanes[i][course];
  const k = clamp(Math.floor(s / STEP), 0, last - 1);
  const onBend = smooth(9.8, STEP - 10.7, s - k * STEP);
  const after = smooth(distance - 28, distance + 73, s);
  const b = sin(0.034 * s + i * 3.244 + course);
  const off = 2.81 + 2.76 * cos(0.0214 * s - i * 3.07 + 1.113);
  p.x = side * (lerp(lane[k], lane[k + 1], onBend) + off + after * 4.23);
  p.y = 1.81 + sin(s * 0.0236 + i * 3.217 + course) * 6.44 + b * 2.731 + after * 12.77;
  p.z = -s;
}

const before = { x: 0, y: 0, z: 0 },
  after = { ...before };
type Actor = {
  position: Point;
  rotation: { set: (x: number, y: number, z: number, order: 'YXZ') => unknown };
  scale: { setScalar: (s: number) => unknown };
};
export function escort(p: Actor, f: Pick<Flight, 's' | 'course' | 'end'>, i: number) {
  const { s, course, end } = f;
  const lead = 27.41 + 8.63 * cos(s * 0.0243 + 2.98 * i + course * 0.737);
  // As Marigold slows the two keep their speed and peel past the pier.
  const slip = smooth(distance - 58, distance, s);
  const n = s + lead + slip * 12.43 + end * 9.18;
  sailing(n - 3.83, i, course, before);
  sailing(n + 3.83, i, course, after);
  sailing(n, i, course, p.position);
  const dx = after.x - before.x,
    dy = after.y - before.y;
  const yaw = atan2(dx, 7.66),
    rise = atan2(dy, 7.66);
  const bend = after.x + before.x - 2 * p.position.x;
  // Roll into the turn around the length of the animal (local +X).
  p.rotation.set(clamp(-bend * 0.382, -0.291, 0.291), PI / 2 - yaw, rise, 'YXZ');
  p.scale.setScalar(sizes[i]);
}
