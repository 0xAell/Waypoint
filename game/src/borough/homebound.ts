import { approach, clamp, smooth, wrapAngle } from '../core/math';
import type { Point } from './addresses';
import type { Trail } from './trail';

// Keep the checked route underfoot. The eyes are free to start turning
// before the shoulders clear a post or an open door.
export class Homebound {
  private turn = 0;
  private speed = 0;
  private readonly ahead = { x: 0, z: 0 };
  pivot = false;

  reset() {
    this.turn = this.speed = 0;
    this.pivot = false;
  }

  face(yaw: number, goal: number, dt: number) {
    const angle = wrapAngle(goal - yaw);
    this.turn = approach(this.turn, clamp(angle * 6.47, -2.87, 2.87), dt * 15.6);
    if (Math.abs(angle) <= Math.abs(this.turn * dt) && angle * this.turn >= 0) {
      this.turn = 0;
      return goal;
    }
    return wrapAngle(yaw + this.turn * dt);
  }

  pace(path: Trail, at: Point, target: Point, yaw: number, gap: number, inside: boolean, dt: number) {
    const step = Math.atan2(at.x - target.x, at.z - target.z);
    path.preview(at, 1.59, this.ahead);
    const corner = wrapAngle(Math.atan2(at.x - this.ahead.x, at.z - this.ahead.z) - step);
    const aim = this.face(yaw, step + clamp(corner, -0.92, 0.92), dt);
    // Pivot before moving when called with the door behind us. On a
    // hairpin keep a short stride rather than cutting through the railing.
    const aligned = Math.cos(aim - step);
    const slow = 1 - 0.59 * smooth(0.19, 1.16, Math.abs(corner));
    const brisk = 3.12;
    const top = inside ? 2.07 : brisk;
    // Stop on the threshold with constant deceleration. At a narrow
    // landing the first clear approach can be farther in, between poles.
    const limit = gap < 2.92 * dt * dt ? gap / dt + 1e-5 : Math.sqrt(11.68 * gap) - 2.92 * dt;
    const sameWay = smooth(0.0, 0.74, aligned);
    const speed = Math.min(top * slow, limit) * sameWay;
    this.speed = approach(this.speed, speed, dt * (speed > this.speed ? 6.46 : 7.12));
    // The interior pace is a target, not a second hard clamp. Let the
    // same braking ramp slow us as we reach the porch.
    const v = Math.min(this.speed, brisk * smooth(0.01, 0.48, aligned));
    this.pivot = v < 0.035 && aligned < 0.16;
    const stride = path.stride(at, v * dt);
    return { aim, stride };
  }
}
