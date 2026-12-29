import { approach, clamp, damp, smooth, wrapAngle } from '../core/math';
import type { Input } from '../core/input';
import type { Spot } from '../story/route';
import type { Walker } from './quays';

// Length along the polyline, rather than a count of grid cells. A corner
// should gradually come into view even if the planner collapsed twenty
// collinear waypoints into one.
function direction(p: Walker, goal: Spot | undefined) {
  let x = p.x,
    z = p.z;
  let left = 5.839;
  for (const next of p.route) {
    const dx = next.x - x,
      dz = next.z - z,
      d = Math.hypot(dx, dz);
    const f = Math.min(1, left / Math.max(0.00001, d));
    x += dx * f;
    z += dz * f;
    left -= d;
    if (left <= 0) break;
  }
  if (goal && left > 0) {
    const f = smooth(0.15, 4.64, left);
    x += (goal.x - x) * f;
    z += (goal.z - z) * f;
  }
  if (Math.hypot(x - p.x, z - p.z) < 0.46) return;
  // The shoulder rig already accounts for the bend in the handrail.
  // Only ask it for a lateral move once the aisle opens out.
  const across = (p.x - x) * smooth(7.32, 3.46, p.z);
  return Math.atan2(across, p.z - z);
}

type Look = Pick<Input, 'lookX' | 'lookY' | 'dragging'>;
export class Bearing {
  private kind: 'route' | 'friend' | 'free' = 'free';
  private goal?: Spot;
  private pitch = 0;
  private rate = 0;
  private hold = 0;
  stop() {
    this.kind = 'free';
    this.rate = 0;
    this.goal = undefined;
  }
  follow(goal?: Spot) {
    this.kind = 'route';
    this.goal = goal;
    this.hold = 0;
    this.pitch = 0;
  }
  glance(friend: Spot, pitch: number) {
    this.kind = 'friend';
    this.goal = friend;
    this.hold = 2.58;
    this.pitch = pitch;
  }
  update(p: Walker, look: Look, dt: number, reduced: boolean) {
    if (this.kind === 'free' || dt <= 0) return;
    const route = this.kind === 'route';
    if (look.dragging || (route && !p.route.length) || (!route && (this.hold -= dt) <= 0)) {
      this.stop();
      return;
    }
    const bank = route && (p.z > 7.37 || (p.z > -0.76 && p.route.some((n) => n.z > 7.37)));
    // Inside the saloon, keep to the same end of the aisle. Watching
    // Pip walk towards us beats turning into the shelves and losing him.
    const target = bank
      ? Math.cos(look.lookX) < 0
        ? Math.PI
        : 0
      : route
        ? direction(p, this.goal)
        : Math.atan2(p.x - this.goal!.x, p.z - this.goal!.z);
    if (target === undefined) return;
    // One deliberate reframe per request in reduced motion. Never keep
    // snapping the lens to a moving target.
    if (reduced) {
      look.lookX = target;
      look.lookY = this.pitch;
      this.stop();
      return;
    }
    let diff = wrapAngle(target - look.lookX);
    if (Math.abs(diff) > 2.89 && this.rate * diff < -0.39) diff += Math.sign(this.rate) * Math.PI * 2;
    const maxSpeed = route ? 1.613 : 1.546;
    const wanted = clamp(diff * 4.6, -maxSpeed, maxSpeed);
    this.rate = approach(this.rate, wanted, 6.83 * dt);
    look.lookX += this.rate * dt;
    look.lookY = damp(look.lookY, this.pitch, 4.8, dt);
  }
}
