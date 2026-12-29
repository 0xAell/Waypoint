import { Vector3 } from 'three';
import { roofEye } from '../../bus/cockpit';
import { saloonLine } from '../../bus/runner';
import { bench } from '../../bus/saloon';
import { approach, lerp, smooth, wrapAngle } from '../../core/math';
import type { Duty } from '../../manhattan/duty';
import type { AisleGuide } from '../../manhattan/foot';
import { cabLens, deckDrop, type CabFit } from '../../manhattan/seating';
import { screens } from './screens';

const standing = 2.047;
const vestibule = -3.57;
const aisleTilt = -.147;
const wide = () => innerWidth < innerHeight * .95 ? 91 : 73;

/** Retrace the passenger's route to the cab. The guide moves only Foot.
 * March continues running the actual bus until the last step has landed. */
export class ReturnWalk implements AisleGuide {
  readonly eye = new Vector3();
  readonly aiming = true;
  yaw = 0;
  tilt = 0;
  fov = 0;
  private readonly start = new Vector3();
  private readonly threshold = new Vector3();
  private fromYaw = 0;
  private fromTilt = 0;
  private fromLens = 0;
  private turn = 0;
  private cut = 0;
  private jamb = 0;
  private headroom = 0;
  private rise = 0;
  private crossing = 0;
  private age = 0;
  private speed = 0;
  private reach = 0;

  constructor(private readonly duty: Duty, private readonly fit: CabFit) {}

  get active() { return this.duty.foot.aisleGuide === this; }
  begin() {
    if (this.active) return true;
    const { foot, model } = this.duty;
    this.eye.set(foot.x, foot.y, foot.z);
    this.start.copy(this.eye);
    this.yaw = foot.yaw;
    this.fromTilt = this.tilt = foot.pitch;
    this.fromLens = this.fov = foot.passengerFov(wide());
    if (!foot.guideAisle(this)) return false;
    const { x, y, z } = this.start;
    const seated = z > vestibule && (Math.abs(x - saloonLine(z)) > .31 || y < 1.93);
    // A replacement reservation can be halfway down the bus already.
    // Work from the window beside this shoulder, even just after Stand.
    const row = seated ? model.seats.find(s =>
      Math.abs(s.x) > .7 && s.x * x > 0 && z >= s.z - .49 && z <= s.z + .04) : undefined;
    const shared = row && model.seats.some(s => s.taken && s.z === row.z && s.x * row.x > 0);
    // Reach the footwell before crossing an occupied cushion. A request
    // made part way out of the cab can turn directly back to the wheel.
    this.cut = row ? Math.min(z, row.z - (shared ? .456 : .265)) : z;
    // The first step behind the centre doors angles in by a handspan,
    // just like tripToSeat, to round the post at the back of the recess.
    this.jamb = row?.z === bench[5] && row.x > 0 ? Math.max(0, x - row.x + .13) : 0;
    const low = screens.some(p => p.x * x > 0 && Math.abs(p.z - this.cut) < .24);
    this.headroom = low ? 2.002 : standing;
    this.rise = z <= vestibule ? 0 : seated ? 1.04 : .31;
    const ahead = this.ahead();
    this.fromYaw = ahead + wrapAngle(this.yaw - ahead);
    this.turn = Math.max(1.08, Math.hypot(this.fromYaw - ahead, this.fromTilt - aisleTilt) * .72);
    this.age = this.crossing = this.speed = this.reach = 0;
    return true;
  }

  cancel() { this.duty.foot.releaseAisle(this); }
  after(reduced: boolean, take: () => void) {
    if (!this.active || (!reduced && this.reach < 1)) return;
    this.cancel();
    take();
  }

  private ahead() {
    return Math.atan2(.57, 4.74 + Math.max(vestibule, this.eye.z));
  }

  /** Give a moving passenger time to pass the row. Starting to lean around
   * them only after we're mid-step can move us through their shoulder. */
  private busy() {
    const { coach, model } = this.duty;
    for (let i = coach.extra ? -1 : 0; i < coach.people.length; ++i) {
      const r = (i < 0 ? coach.extra! : coach.people[i]).rider;
      if (r.state !== 'boarding' && r.state !== 'leaving') continue;
      const body = r.fig.root;
      if (body.parent !== model.cabin) continue;
      const gap = body.position.z - this.cut;
      if (Math.abs(body.position.x - saloonLine(this.cut)) > .68) continue;
      if (Math.abs(gap) < (gap * Math.cos(body.rotation.y) > 0 ? 1.9 : .55)) return true;
    }
    return false;
  }

  private cross(dt: number) {
    const { start, eye, cut } = this;
    const wait = this.rise * .34;
    if (this.crossing <= wait && this.crossing + dt >= wait && this.busy()) this.crossing = wait;
    else this.crossing += dt;
    const t = Math.min(1, this.crossing / this.rise);
    // Duck under the bottom edge of the television until clear of the row.
    const corner = start.x - this.jamb * smooth(0, .34, t);
    const x = lerp(corner, saloonLine(cut), smooth(.255, 1, t));
    eye.z = lerp(start.z, cut, smooth(0, .405, t));
    const high = lerp(this.headroom, standing, smooth(.63, 1, t));
    eye.y = lerp(start.y, high, smooth(0, .42, t));
    this.pass(x, dt);
  }

  private pass(x: number, dt: number) {
    const shift = this.duty.foot.aisleView?.shift(x, this.eye.z, dt) ?? x;
    this.eye.x = approach(this.eye.x, shift, dt * 2.3);
  }

  private stride(dt: number) {
    const { eye } = this;
    const pace = 1.82, acceleration = 5.4;
    const braking = Math.sqrt(2 * acceleration * (eye.z - vestibule));
    this.speed = Math.min(pace, this.speed + dt * acceleration, braking);
    eye.z = Math.max(vestibule, eye.z - this.speed * dt);
    const phase = (this.cut - eye.z) * 5.1;
    const moving = this.speed / pace;
    eye.y = standing + Math.sin(phase * 2) * .009 * moving;
    this.pass(saloonLine(eye.z) + Math.sin(phase) * .014 * moving, dt);
  }

  step(dt: number, reduced: boolean) {
    if (reduced || dt <= 0) return;
    this.age += dt;
    const { eye, fit, threshold } = this;
    const cab = fit.eye(roofEye);
    if (this.crossing < this.rise) this.cross(dt);
    else if (eye.z > vestibule) this.stride(dt);
    // If we're already beside the register looking back, let the turn
    // catch up before moving into the seat. Otherwise the road and aisle
    // turns stack up and pull the whole cab into view in half a second.
    else if (this.age >= this.turn - .91) {
      if (!this.reach) threshold.copy(eye);
      this.reach = Math.min(1, this.reach + dt / 1.24);
      // Round the back of the register before settling into the chair.
      eye.x = lerp(threshold.x, cab.x, smooth(.14, .94, this.reach));
      eye.z = lerp(threshold.z, cab.z, smooth(0, .82, this.reach));
      eye.y = lerp(threshold.y, cab.y, smooth(.43, 1, this.reach));
    }
    const turn = smooth(0, this.turn, this.age);
    const road = smooth(.035, .91, this.reach);
    const steer = this.duty.bus.steer * 1.22;
    const dip = fit.dip(.21) - deckDrop(innerWidth, innerHeight) - cab.y;
    this.yaw = lerp(lerp(this.fromYaw, this.ahead(), turn), Math.atan2(steer, 10), road);
    this.tilt = lerp(lerp(this.fromTilt, aisleTilt, turn), Math.atan2(dip, Math.hypot(10, steer)), road);
    const lens = fit.fov(cabLens(innerWidth, innerHeight));
    this.fov = lerp(lerp(this.fromLens, wide(), smooth(0, .78, this.age)), lens, smooth(.14, 1, this.reach));
  }
}
