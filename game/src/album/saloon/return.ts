import { type PerspectiveCamera, Vector3 } from 'three';
import { aisleLens } from '../../core/stride.ts';
import { roofEye } from '../../bus/cockpit';
import { saloonLine } from '../../bus/runner';
import { bench } from '../../bus/saloon';
import { approach, lerp, smooth, wrapAngle } from '../../core/math';
import type { Duty } from '../../manhattan/duty';
import { frontBay, type AisleGuide } from '../../manhattan/foot';
import { cabLens, deckDrop, type CabFit } from '../../manhattan/seating';
import { screens } from './screens';

const standing = 2.047;
const vestibule = -3.57;
const aisleTilt = -.147;
const wide = () => aisleLens(innerWidth / Math.max(1, innerHeight));

type Destination = 'wheel' | 'rear' | 'aisle' | 'step' | 'cabinet';

/** Walk either way through the coach. The guide moves only Foot.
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
  private destination: Destination = 'wheel';
  private walkThrough = false;
  private fromCab = false;
  get settlingAtWheel() { return this.destination === 'wheel' && this.reach > 0; }
  get toStep() { return this.destination === 'step'; }
  get atCabinet(): boolean { return this.active && this.destination === 'cabinet' && this.reach >= 1; }
  get toRear() { return this.destination === 'rear' || this.destination === 'cabinet'; }
  /** A second forward command during the walk extends it through the
   * bend without starting the trip again, or moving the camera twice. */
  continuePastCabinet() {
    if (!this.active || this.destination !== 'cabinet' || this.atCabinet) return false;
    if (this.walkThrough) return false;
    // Once the lean towards the record rack has started, finish it
    // before handing the lens to the promenade. Aborting that motion
    // in the last half step would drop the eye and widen the lens.
    if (this.eye.z > 2.45) this.walkThrough = true;
    else this.destination = 'rear';
    return true;
  }

  constructor(private readonly duty: Duty, private readonly fit: CabFit) {}

  get active(): boolean { return this.duty.foot.aisleGuide === this; }
  begin(destination: Destination = 'wheel', camera?: PerspectiveCamera) {
    if (this.active && destination === this.destination) return true;
    const { foot, model } = this.duty;
    if (this.active) this.cancel();
    this.walkThrough = false;
    this.destination = destination;
    this.fromCab = !!camera;
    this.eye.set(foot.x, foot.y, foot.z);
    this.yaw = foot.yaw;
    this.tilt = foot.pitch;
    this.fov = foot.passengerFov(wide());
    if (camera) {
      const inverse = model.body.matrixWorld.clone().invert();
      const cab = this.fit.eye(roofEye);
      this.eye.copy(camera.position).applyMatrix4(inverse);
      // The overhead/chase lenses are observer views. Start from the
      // driver's fitted eye if the current lens is outside the bus.
      if (this.eye.distanceTo(cab) < .5) {
        const aim = camera.getWorldDirection(new Vector3()).transformDirection(inverse);
        this.yaw = Math.atan2(-aim.x, -aim.z);
        this.tilt = Math.asin(Math.max(-1, Math.min(1, aim.y)));
        this.fov = camera.fov;
      } else {
        this.eye.copy(cab);
        this.yaw = 0;
        this.tilt = -.16;
        this.fov = this.fit.fov(cabLens(innerWidth, innerHeight));
      }
    }
    this.start.copy(this.eye);
    this.fromTilt = this.tilt;
    this.fromLens = this.fov;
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
    const ahead = this.toRear ? Math.PI : this.ahead();
    this.fromYaw = ahead + wrapAngle(this.yaw - ahead);
    this.turn = Math.max(1.08, Math.hypot(this.fromYaw - ahead, this.fromTilt - aisleTilt) * .72);
    this.age = this.crossing = this.speed = this.reach = 0;
    if (destination === 'wheel' && foot.arriving && foot.arriving.along < 0) {
      // We are already standing and moving. Starting a rise here would
      // stop the player at the threshold for a third of a second.
      this.rise = 0;
      this.speed = -foot.arriving.along;
    }
    return true;
  }

  cancel() { this.duty.foot.releaseAisle(this); }
  after(reduced: boolean, take: (destination: Destination) => void) {
    if (!this.active || (this.atCabinet && !this.walkThrough)) return;
    if (this.reach < 1 && !(reduced && this.destination === 'wheel')) return;
    const destination = this.walkThrough ? 'rear' : this.destination;
    this.cancel();
    take(destination);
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
    const bob = Math.sin(phase * 2) * .009 * moving;
    eye.y = lerp(this.start.y, standing + bob, this.rise ? 1 : smooth(0, .23, this.age));
    this.pass(saloonLine(eye.z) + Math.sin(phase) * .014 * moving, dt);
  }

  private leaveWheel() {
    const { eye, start } = this;
    const t = Math.min(1, this.age / 1.14);
    const u = smooth(0, 1, t);
    // Stand, slide behind the fare reader, then turn toward the requested
    // step. The camera and the driver's sleeves share the same flight.
    eye.y = lerp(start.y, standing, smooth(0, .56, t));
    eye.z = lerp(start.z, frontBay, smooth(.09, 1, t));
    eye.x = lerp(start.x, .131, smooth(.18, .91, t));
    const bearing = this.toStep ? -.92 : .62;
    this.yaw = this.fromYaw + wrapAngle(bearing - this.fromYaw) * u;
    this.tilt = lerp(this.fromTilt, this.toStep ? -.187 : -.317, u);
    this.fov = lerp(this.fromLens, wide(), u);
    if (t < 1) return;
    if (!this.toRear) {
      this.reach = 1;
      return;
    }
    this.age = 0;
    this.fromCab = false;
    this.fromYaw = this.yaw;
    this.fromTilt = this.tilt;
    this.fromLens = this.fov;
    this.cut = frontBay;
    this.rise = 0;
    this.turn = 1.39;
  }

  private towardRear(dt: number) {
    if (this.atCabinet) return;
    const turn = smooth(0, this.turn, this.age);
    this.yaw = lerp(this.fromYaw, Math.PI, turn);
    this.tilt = lerp(this.fromTilt, -.084, turn);
    this.fov = lerp(this.fromLens, wide(), smooth(0, .78, this.age));
    if (this.crossing < this.rise) return this.cross(dt);
    if (Math.cos(this.yaw) > -.48) return;
    // Walk down the runner to the same tread as manual movement. A
    // fresh directional input will have released the guide already.
    const rack = this.destination === 'cabinet';
    const narrow = smooth(1.43, .56, innerWidth / innerHeight);
    const mark = rack ? 3.134 - .13 * narrow : 4.46;
    const braking = rack ? Math.sqrt(9 * Math.abs(this.eye.z - mark)) :
      lerp(1.85, 1.28, smooth(3.42, 4.41, this.eye.z));
    this.speed = Math.min(1.85, this.speed + dt * 4.5, braking);
    this.eye.z = approach(this.eye.z, mark, this.speed * dt);
    this.eye.y = standing + Math.sin((this.eye.z - this.cut) * 10.2) * .009 * this.speed / 1.85;
    if (rack) {
      // The same view as the opening glance, reached on foot. Lean in
      // long enough to read the plates, staying in the centre of the lane.
      const settle = smooth(.66, 0, Math.abs(this.eye.z - mark)) * turn;
      this.pass(lerp(saloonLine(this.eye.z), .136 + .068 * narrow, settle), dt);
      this.yaw += (.066 + .088 * narrow) * settle;
      this.tilt = lerp(this.tilt, -.058, settle);
      this.fov = lerp(this.fov, 63 + narrow * 29, settle);
      this.eye.y = lerp(this.eye.y, 1.77 + .065 * narrow, settle);
      if (settle >= 1) this.reach = 1;
    } else {
      this.pass(saloonLine(this.eye.z), dt);
      if (this.eye.z >= 4.416 && turn >= 1) this.reach = 1;
    }
  }

  step(dt: number, reduced: boolean) {
    if (dt <= 0) return;
    this.age += reduced ? 4 : dt;
    if (this.fromCab) return this.leaveWheel();
    if (this.toRear) return this.towardRear(dt);
    if (reduced) return;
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
