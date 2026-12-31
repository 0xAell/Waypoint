import { CatmullRomCurve3, PerspectiveCamera, Vector3 } from 'three';
import type { Duty } from './duty';
import { aisleLens, aislePace, bob, type Stride } from '../core/stride.ts';
import type { Input } from '../core/input';
import type { Sound } from '../core/audio';
import type { Seat } from '../bus/model';
import { approach, clamp, damp, lerp, smooth, wrapAngle } from '../core/math';
import { stepWell } from '../borough/landing';
import { Stroll } from '../borough/stroll';

export const frontBay = -3.14;
const bay = frontBay;
const deck = 2.047;
const left = 0.62;
const firstLook = -0.317;
const onward = Math.PI;

/** Movement, turning, the stop request and the wheel always take priority
 * over a guided walk. Only a walk to a passenger seat needs a reservation. */
export interface AisleGuide {
  readonly eye: Vector3;
  readonly yaw: number;
  readonly tilt: number;
  readonly fov: number;
  readonly aiming: boolean;
  readonly toStep?: boolean;
  readonly atCabinet?: boolean;
  readonly settlingAtWheel?: boolean;
  step(dt: number, reduced: boolean): void;
}
export interface SeatGuide extends AisleGuide {
  readonly seat: Seat;
  release(): void;
}

/** The driving position, aisle and sidewalk use one vehicle. The only place
 * ownership changes is the actual front step, with empty open doors. */
export class Foot {
  readonly walk: Stroll;
  aisleView?: { shift(x: number, z: number, dt: number): number; end(): void };
  private stride = 0;
  private speed = 0;
  private along = 0;
  private across = 0;
  private landing?: Stride;
  get arriving() { return this.landing; }
  get strideAtRear(): Stride {
    return {along: this.along, across: this.across, metres: this.stride, heel: this.amount / .61};
  }
  private amount = 0;
  private angle = left;
  private tilt = firstLook;
  private path = 0;
  private intent?: { yaw:number; span:number; from:number; tilt:number; time:number; duration:number };
  private lift = 0;
  private reserved?: Seat;
  private viewing?: SeatGuide;
  private returning?: AisleGuide;
  private lens?: { from: number; tilt?: number; progress: number };
  private sidestep?: { x: number; z: number; lift: number; forward: number; age: number };
  /** A compact stop indicator and speech captions for a passenger. */
  observing = false;
  private get seated() {
    return this.reserved;
  }
  private set seated(s: Seat | undefined) {
    const guide = this.viewing ?? this.returning;
    if (s) {
      this.sidestep = undefined;
      this.lens = undefined;
    } else if (guide) {
      // Lower an automatic reading angle toward the aisle. A window or
      // hand-directed look keeps its pitch, even as the lens opens.
      const tilt = guide.aiming && this.tilt > .1 ? this.tilt : undefined;
      this.lens = { from: guide.fov, tilt, progress: 0 };
      this.makeRoom();
    }
    if (this.reserved) delete this.reserved.visitor;
    this.reserved = s;
    this.viewing = undefined;
    this.returning = undefined;
    if (s) s.visitor = true;
    else this.observing = false;
  }
  private makeRoom() {
    const neighbour = this.d.model.seats.find(p =>
      p.taken && Math.abs(p.x) < .7 && p.x * this.x > 0 && Math.abs(p.z - this.z) < .38);
    if (neighbour && Math.abs(this.x) > .7) {
      this.sidestep = { x:this.x, z:this.z, lift:this.lift, forward:neighbour.z - .373, age:0 };
    }
  }
  private readonly target = new Vector3();
  private readonly eye = new Vector3();
  private readonly outside = new Vector3();
  // Follow the foot of the aisle around the farebox, over the sill
  // and down onto the actual clear spot chosen on this particular curb.
  private readonly steps = new CatmullRomCurve3(
    [this.eye, new Vector3(), new Vector3(), this.outside], false, 'catmullrom', .44,
  );
  private readonly landingEye = new Vector3();
  private pavementYaw = 0;
  private pavementPitch = 0;
  x = 0.131;
  z = bay;
  private lane = 0.131;
  private standing = bay;
  private height = deck;

  constructor(
    private d: Duty,
    private audio: Sound,
  ) {
    const walk = (this.walk = new Stroll(d));
    walk.cars = () => d.fleet.bodies();
    walk.cue = (k, r) => {
      if (k === 'glass' || k === 'crash') audio.impact(k === 'glass' ? 'glass' : 'timber', r * 7, true);
      else if (k === 'door') audio.fx('gate');
      else if (k === 'use') audio.fx('paper');
      else if (k === 'snow') audio.fx('crunch', .72 + r * .46);
      else if (k === 'water' && d.district.winter) audio.fx('slush', .69 + r * .36);
      else if (k === 'water') audio.fx('splash', 1.18);
      else audio.fx('step', k === 'wood' ? 0.86 : k === 'cloth' ? 0.77 : 1.08);
    };
  }

  /** Always start a ticket in a real chair with a clear window. The positions
   * around the centre doors have two mullions and the rear bench is next to
   * a stair. Favour the unobstructed middle and forward sections first. */
  window(side: -1 | 1) {
    if (!this.d.relief.operating || this.walk.active || this.d.index !== 0) return;
    const seats = this.d.model.seats;
    const rank = (s: Seat) =>
      (seats.some(p => p.taken && p.x * s.x > 0 && p.z === s.z) ? 10 : 0) +
      (s.z > 4.7 ? 6 : 0) +
      (side > 0 && s.z > 1 && s.z < 1.5 ? 4 : 0) +
      Math.abs(s.z - (side > 0 ? 2.03 : .42));
    const pane = seats.filter(s => !s.taken && !s.stowed && !s.visitor && s.x * side > .7).sort((a,b) => rank(a) - rank(b))[0];
    if (!pane) return;
    this.seated = pane;
    this.standing = pane.z;
    this.lane = .065;
    this.x = pane.x;
    this.z = pane.z - .108;
    this.height = deck - .39;
    this.lift = 1;
    this.angle = -side * 1.17;
    this.tilt = .029;
    this.intent = undefined;
    this.observing = true;
  }

  private reset() {
    this.seated = undefined;
    this.sidestep = undefined;
    this.lens = undefined;
    this.lane = this.x = 0.131;
    this.z = this.standing = bay;
    this.angle = left;
    this.tilt = firstLook;
    this.height = deck;
    this.intent = undefined;
    this.landing = undefined;
    this.along = this.across = 0;
    this.speed = this.amount = this.stride = this.lift = this.path = 0;
  }
  stand() {
    if (!this.d.relief.stand(this.d)) return false;
    this.reset();
    return true;
  }
  take() {
    if (!this.d.relief.take(this.d)) return false;
    this.reset();
    return true;
  }
  /** Rejoin the coach at the actual tread, leaving the relief driver in place. */
  atRear(x:number,z:number,yaw:number,pitch:number,y:number,fov:number,gait?:Stride) {
    this.seated=undefined;
    this.sidestep=undefined;
    this.intent=undefined;
    // The opening glance can be interrupted between the runner and the
    // window. Constrain the feet to the lane, never the eye to its target.
    this.x=x;
    this.lane=clamp(x,-.26,.26);
    this.z=this.standing=clamp(z,-3.88,4.53);
    this.angle=wrapAngle(yaw);
    this.tilt=pitch;
    this.height=y;
    this.lift=gait?0:(deck-y)/.39;
    if(!gait)this.makeRoom();
    this.landing=gait;
    if(gait){
      this.stride=gait.metres;
      this.amount=.61*gait.heel;
    }
    this.lens={from:fov,progress:0};
    this.path=0;
    this.speed=gait?Math.hypot(gait.along,gait.across):0;
  }
  get yaw(){return this.angle}
  get y(){return this.height}
  get sitting() {
    return !!this.seated;
  }
  get passengerSeat() {
    return this.seated;
  }
  get pitch() {
    return this.tilt;
  }
  get seatGuide() {
    return this.viewing;
  }
  get aisleGuide() {
    return this.returning;
  }
  /** Input releases the guide at once. The eye still has to move out
   * of the driver's seat. Keep the cab visible through that first step,
   * then finish the handover as the passenger lens opens. */
  get cabOverlap() {
    if (!this.aisleView || this.walk.active) return 0;
    if (this.viewing || this.returning) return 1;
    return this.lens ? smooth(1, .56, this.lens.progress) : 0;
  }
  guideAisle(view: AisleGuide) {
    const { relief } = this.d;
    if (!this.d.active || this.path || this.walk.active || relief.position !== 'aisle' ||
        relief.exitRequested || !this.aisleView || this.returning) return false;
    this.seated = undefined;
    this.sidestep = undefined;
    this.lens = undefined;
    this.intent = undefined;
    this.returning = view;
    return true;
  }
  releaseAisle(view: AisleGuide) {
    if (this.returning === view) this.seated = undefined;
  }
  // A new walk can begin while the reading lens is still opening.
  passengerFov(wide: number) {
    if (this.viewing) return this.viewing.fov;
    if (this.returning) return this.returning.fov;
    return this.lens ? lerp(this.lens.from, wide, smooth(0, 1, this.lens.progress)) : wide;
  }
  reserveWindow(view: SeatGuide) {
    const place = view.seat;
    const { relief } = this.d;
    if (!this.d.active || this.walk.active || this.path || relief.exitRequested || relief.position === 'street') return false;
    if (!this.d.model.seats.includes(place) || place.taken || place.stowed || (place.visitor && place !== this.seated)) return false;
    if (!relief.operating && !this.stand()) return false;
    if (this.seated !== place) this.observing = true;
    this.seated = place;
    this.viewing = view;
    this.intent = undefined;
    view.step(0, false);
    this.follow(view);
    return true;
  }
  releaseWindow(view: SeatGuide, stand: boolean) {
    if (this.viewing !== view) return;
    if (stand) this.seated = undefined;
    else this.viewing = undefined;
  }
  private follow(view: AisleGuide, dt = 0) {
    this.landing = undefined;
    this.along = dt ? (view.eye.z - this.z) / dt : 0;
    this.across = dt ? (this.x - view.eye.x) / dt : 0;
    const distance = Math.hypot(this.along, this.across) * dt;
    this.stride += distance;
    this.amount = (this.amount + distance) % .61;
    this.x = view.eye.x;
    this.z = view.eye.z;
    this.height = view.eye.y;
    this.standing = clamp(this.z, -3.88, 4.53);
    this.lane = .065;
    this.lift = clamp((deck - this.height) / .39, 0, 1);
    this.speed = 0;
    if (view.aiming) {
      this.intent = undefined;
      this.angle = view.yaw;
      this.tilt = view.tilt;
    }
  }
  get neighbour() {
    return this.d.coach.company.near(this.x, this.z);
  }
  get front() {
    return this.standing < -2.85;
  }
  get rear() {
    return this.standing > 3.76;
  }
  // The walk starts on the simulation tick that locks the bus. The
  // camera and the player's feet still have to clear the stepwell.
  // Keep the visible action and the input guard on the same tick.
  private returnToStep = false;
  get crossingStep() {
    return this.path !== 0;
  }
  get prompt() {
    if (this.crossingStep) return '';
    if (this.walk.active) return this.walk.prompt;
    if (this.seated) return 'Stand';
    if (this.rear) return this.d.voyage.performance ? 'Lantern Arcade' : 'Long Aisle';
    if (this.front)
      return this.d.relief.exitRequested ? 'Cancel stop' : this.d.relief.atDoor(this.d) ? 'Get off' : 'Get off next';
    const free = this.chair();
    return free ? 'Sit down' : this.neighbour ? 'Say hello' : '';
  }
  private chair() {
    const seats = this.d.model.seats;
    let close = 1.03,
      chair: Seat | undefined;
    for (const s of seats) {
      if (s.taken || s.stowed || s.visitor || s.z > 4.72) continue;
      // Favor an unoccupied window pair on the side we're looking toward.
      const side = Math.sign(s.x);
      if (
        Math.abs(s.x) > 0.7 &&
        seats.some((p) => p.z === s.z && Math.sign(p.x) === side && Math.abs(p.x) < 0.7 && (p.taken || p.visitor))
      )
        continue;
      const reach =
        Math.abs(s.z - this.standing) + 0.185 * Math.sin(this.angle) * side - (Math.abs(s.x) > 0.7 ? 0.073 : 0);
      if (reach < close) {
        close = reach;
        chair = s;
      }
    }
    return chair;
  }
  private greet() {
    const who = this.neighbour;
    if (!who) {
      this.d.notice('Walk a little closer to a rider', 1.74);
      return;
    }
    if (this.d.coach.company.greet(this.x, this.z)) this.d.notice(who.name, 1.67);
  }
  private request(input: Input) {
    const d = this.d,
      r = d.relief;
    if (r.exitRequested) {
      r.exitRequested = false;
      d.notice('Staying aboard', 1.26,'courtesy');
      return;
    }
    if (d.status === 'closing') {
      // The parked coach may reopen before it releases the interlock.
      d.status = 'loading';
      d.model.doorTarget = 1;
      d.gear.door();
      this.audio.play('door');
    }
    const onTime = d.askForStop();
    r.exitRequested = true;
    d.queued = false;
    this.seated = undefined;
    input.clear();
    if (this.standing > bay + 0.38) this.snap(0, -0.103);
    if (!d.voyage.canLeave) d.notice('Getting off in Manhattan · March will wait', 3.28);
    else if (!onTime) d.notice('Too close to stop safely · getting off at ' + d.runningTo.stop.name, 3.15);
    else if (!r.atDoor(d))
      d.notice(
        d.status === 'approach' ? 'Mr. March will pull in where it’s clear' : 'Let the passengers through first',
        2.47,d.status==='approach'?'courtesy':undefined,
      );
    this.leave(input);
  }
  private leave(input: Input) {
    const d = this.d;
    if (!d.relief.exitRequested || this.standing > bay + 0.124 || !d.relief.wait(d)) return;
    this.walk.start();
    // If a damaged object or a vehicle blocks the whole landing, the
    // driver never crossed the sill. Leave the controls on the aisle.
    if(!this.walk.active) {
      d.relief.board();
      input.clear();
      return;
    }
    this.outside.set(this.walk.x, this.walk.y + 1.636, this.walk.z);
    this.path = 1;
    this.height = deck;
    this.lift = 0;
    input.clear();
    d.notice('Mr. March will wait here', 2.87,'courtesy');
  }
  private board(input: Input) {
    if (this.path || !this.walk.canBoard || !this.d.relief.board()) return;
    this.pavementYaw = this.walk.yaw;
    this.pavementPitch = this.walk.pitch;
    this.outside.set(this.walk.x, this.walk.y + 1.636, this.walk.z);
    this.returnToStep = false;
    this.walk.stop();
    this.reset();
    this.path = -1;
    input.clear();
    this.d.notice('Back on board', 1.23,'courtesy');
  }
  private freeLook() {
    if (this.returning) this.seated = undefined;
    this.viewing?.release();
    if (this.lens) this.lens.tilt = undefined;
  }
  private snap(yaw: number, tilt: number) {
    this.freeLook();
    const span = wrapAngle(yaw - this.angle);
    const length = Math.hypot(span, tilt - this.tilt);
    const duration = Math.max(.26, length * (this.d.relief.exitRequested ? .53 : .23));
    this.intent = { yaw: this.angle, span, from: this.tilt, tilt, time: 0, duration };
  }
  use(key: string, input: Input) {
    const w = this.walk,
      d = this.d,
      r = d.relief;
    if ((key === 'doors' || key === 'enter') && this.crossingStep) return;
    if (w.active) {
      this.returnToStep = false;
      if (key === 'board-step') {
        if (w.canBoard) this.board(input);
        else if (!w.inside && !w.seated) {
          this.returnToStep = true;
          w.home();
        }
      } else if (key === 'reset' || key === 'bags') {
        if (w.canBoard) d.notice('The front door is open', 1.5);
        else w.home();
      } else if (key === 'remind') {
        if (!w.strike()) d.notice('Look closer at a window or object', 1.5);
      } else if (key === 'doors' || key === 'enter') {
        const action = w.interact();
        if (action === 'board') this.board(input);
        if (action === 'none' && !w.prompt) d.notice(w.hint, 1.2);
      }
      return;
    }
    if (!r.operating) return;
    if (this.returning) this.seated = undefined;
    if (key === 'exit') {
      this.request(input);
      return;
    }
    if (key === 'seat-controls' && this.seated) {
      this.observing = !this.observing;
      return;
    }
    if (key === 'camera') {
      if (this.observing && this.seated) {
        const side = Math.sign(this.seated.x);
        const outward = this.angle * side >= -.24;
        this.snap(side * (outward ? -1.17 : 1.03), outward ? .029 : -.105);
      } else if (this.seated) {
        this.snap(Math.abs(this.angle) < 0.68 ? -Math.sign(this.seated.x) * 1.34 : 0, -0.128);
      } else this.snap(Math.abs(this.angle) < 1.57 ? onward : 0, -0.143);
    } else if (key === 'remind') this.greet();
    else if (key === 'reset') {
      this.snap(this.front ? left : 0, this.front ? firstLook : -0.12);
    } else if (key === 'doors' || key === 'enter') {
      if (this.seated) {
        this.seated = undefined;
        return;
      }
      if (this.front) {
        this.request(input);
        return;
      }
      const chair = this.chair();
      if (!chair || r.exitRequested) {
        this.greet();
        return;
      }
      this.seated = chair;
      input.clear();
      this.snap(-Math.sign(chair.x) * 0.84, -0.17);
    }
  }

  step(dt: number, input: Input, reduced: boolean, small: boolean, behind: boolean) {
    const { relief: r } = this.d;
    if (!this.walk.active) this.walk.drive(dt, reduced, small);
    if (this.returning && (behind || !this.d.active || r.position !== 'aisle' ||
        (r.exitRequested && !this.returning.toStep) || this.walk.active || !this.aisleView)) this.seated = undefined;
    if (!r.operating || behind) return;
    // Sit before taking pedal input. A forward press on the last step
    // must not drop the driver into the space behind the fare box.
    // Hand-off clears held controls before the bus is free to move.
    if (this.returning?.settlingAtWheel && !r.exitRequested) {
      this.returning.step(dt, reduced);
      this.follow(this.returning);
      return;
    }
    const c = input.controls();
    const f = c.throttle - c.reverse,
      right = -c.steer,
      run = input.running;
    const turn = -input.lookX,
      look = -input.lookY;
    input.lookX = input.lookY = 0;
    this.path = reduced ? 0 : approach(this.path, 0, dt / .92);
    if (this.walk.active) {
      const w = this.walk;
      w.step(dt, { forward: this.path ? 0 : f, right: this.path ? 0 : right, turn, look, run }, reduced, small);
      if (this.d.voyage.performance && !this.path && !w.returning && f > .25 &&
          w.distance < .55 && Math.sin(w.yaw - this.d.bus.yaw) > .68 && w.canBoard) {
        this.board(input);
        return;
      }
      if (this.returnToStep) {
        if (Math.hypot(f, right) > .08) this.returnToStep = false;
        else if (this.walk.canBoard) this.board(input);
        else if (!this.walk.returning) this.returnToStep = false;
      }
      return;
    }
    if (turn || look) {
      this.intent = undefined;
      this.freeLook();
    }
    if (this.intent) {
      const aim = this.intent;
      aim.time += dt;
      const t = reduced ? 1 : smooth(0, aim.duration, aim.time);
      this.angle = wrapAngle(aim.yaw + aim.span * t);
      this.tilt = lerp(aim.from, aim.tilt, t);
      if (t >= 1) this.intent = undefined;
    }
    this.angle = wrapAngle(this.angle - (turn % (2 * Math.PI)));
    this.tilt = clamp(this.tilt + look, -1.21, 1.26);
    const sin = Math.sin(this.angle),
      cos = Math.cos(this.angle);
    const moving = Math.hypot(f, right) > 0.14;
    if (this.seated?.taken) {
      this.seated = undefined;
      this.d.notice('You make room for a passenger', 1.86);
    }
    if (moving) this.seated = undefined;
    const guide = this.viewing ?? this.returning;
    if (guide) {
      guide.step(dt, reduced);
      this.follow(guide, dt);
      return;
    }
    if (this.lens) {
      const lens = this.lens;
      const wide = aisleLens(innerWidth / innerHeight);
      const duration = Math.max(.56, Math.abs(wide - lens.from) / 58);
      lens.progress = reduced ? 1 : lens.progress + dt / duration;
      if (lens.tilt !== undefined) this.tilt = lerp(lens.tilt, -.08, smooth(0, 1, lens.progress));
      if (lens.progress >= 1) this.lens = undefined;
    }
    if (this.landing && dt > 0) {
      // Resume the spring at its running displacement. Starting its
      // target at eye position would brake the passenger for one step.
      const lead = reduced ? 0 : dt / Math.expm1(15 * dt);
      this.standing += this.landing.along * lead;
      this.lane -= this.landing.across * lead;
      this.landing = undefined;
    }
    const prior = this.standing;
    if (!this.seated && !this.path) {
      const stride = dt * aislePace(run, f, right);
      if (r.exitRequested) {
        this.standing = approach(this.standing, bay, dt * 2.3);
        this.lane = approach(this.lane, 0.131, dt * 0.73);
      } else {
        // Leave room for the follow spring beyond the 4.416 m handover.
        // A running eye trails its target by up to 17 cm here.
        const stop = this.d.voyage.performance ? 4.67 : 4.53;
        this.standing = clamp(this.standing + stride * (-f * cos - right * sin), -3.88, stop);
        const entry = 1 - smooth(-3.83, -3.365, this.standing);
        const centre = 0.065 + 0.105 * (smooth(2.12, 2.59, this.standing) - smooth(3.45, 3.96, this.standing));
        const rear = this.d.voyage.performance ? smooth(3.68, 4.23, this.standing) : 0;
        this.lane = clamp(this.lane + stride * (right * cos - f * sin),
          lerp(centre - .128,-.26,rear), lerp(centre + .113 + .31 * entry,.26,rear));
      }
    }
    const distance = Math.abs(this.standing - prior);
    this.speed = damp(this.speed, distance / Math.max(dt, 0.0001), 12, dt);
    this.stride += distance;
    this.amount += distance;
    if (this.amount > 0.61) {
      this.amount -= 0.61;
      this.audio.fx('step', 0.94);
    }
    const target = this.seated;
    let x = target?.x ?? this.lane;
    let z = target ? target.z - .108 : this.standing;
    let lift = target ? 1 : 0;
    if (reduced) this.sidestep = undefined;
    if (this.sidestep) {
      // Rise in the footwell before moving across an occupied cushion.
      // The aisle destination continues to track even a brief walking input.
      const step = this.sidestep;
      step.age += dt;
      const up = smooth(0, .3, step.age);
      lift = step.lift * (1 - up);
      x = lerp(step.x, x, smooth(.17, .78, step.age));
      z = lerp(lerp(step.z, step.forward, up), z, smooth(.6, .9, step.age));
      if (step.age >= .9) this.sidestep = undefined;
    }
    let k = reduced ? 1 : 1 - Math.exp(-dt * 15);
    if (this.aisleView && !reduced && !target) {
      // Taking over the walk can happen while still halfway across a row.
      const gap = Math.hypot(x - this.x, z - this.z, deck - .39 * lift - this.height);
      if (gap > 0) k = Math.min(k, dt * (run ? 2.65 : 2.42) / gap);
    }
    this.lift += (lift - this.lift) * k;
    const lastX = this.x, lastZ = this.z;
    this.x += (x - this.x) * k;
    this.z += (z - this.z) * k;
    this.height = deck - .39 * this.lift + (reduced ? 0 : bob(this.stride, this.speed));
    if (this.aisleView && !this.seated && !reduced && !this.path && !r.exitRequested && this.lift < .05) {
      // A neighbour can pass us while we're standing up. Move into the
      // lean at the same rate as during the guided walk, including the
      // first tick after the handover. Never apply it as a camera cut.
      const shifted = this.aisleView.shift(this.x, this.z, dt);
      this.x = approach(lastX, shifted, dt * 2.3);
    }
    this.along = dt ? (this.z - lastZ) / dt : 0;
    this.across = dt ? (lastX - this.x) / dt : 0;
    if (this.d.voyage.performance && !this.path && !r.exitRequested && !this.seated && this.standing < -3.63 &&
        this.lane > .32 && f > .25 && sin < -.62 && r.atDoor(this.d) && this.d.voyage.canLeave) {
      this.request(input);
      return;
    }
    this.leave(input);
  }

  camera(cam: PerspectiveCamera) {
    const matrix = this.d.model.body.matrixWorld;
    const { eye, target } = this;
    if (this.walk.active && this.path === 0) {
      this.walk.camera(cam);
      return;
    }
    const cos = Math.cos(this.tilt);
    eye.set(this.x, this.height, this.z).applyMatrix4(matrix);
    target
      .set(this.x - Math.sin(this.angle) * cos, this.height + Math.sin(this.tilt), this.z - Math.cos(this.angle) * cos)
      .applyMatrix4(matrix);
    let fov = this.passengerFov(aisleLens(cam.aspect));
    if (this.path) {
      const leaving = this.path > 0;
      const t = leaving ? 1 - this.path : -this.path;
      const door = this.steps.points;
      // Ease into one continuous stride, without halting at each tread.
      const u = (t < .13 ? t*t/.26 : t > .87 ? .87 - (1-t)*(1-t)/.26 : t - .065) / .87;
      door[1].set(Math.max(.32,this.x), deck - .016, stepWell + .12).applyMatrix4(matrix);
      door[2].set(1.23, deck - .13, stepWell).applyMatrix4(matrix);
      if (leaving) {
        this.outside.set(this.walk.x, this.walk.y + 1.636, this.walk.z);
        this.pavementYaw = this.walk.yaw;
        this.pavementPitch = this.walk.pitch;
      }
      this.steps.getPoint(u, this.landingEye);
      this.landingEye.y += .012 * Math.sin(u * 5 * Math.PI);
      // Start in the rider's real gaze. Turn along the shortest arc so
      // looking behind when touching the step never flips the horizon.
      target.sub(eye).normalize();
      const heading = Math.atan2(-target.x, -target.z);
      const k = leaving ? smooth(.02,.88,t) : smooth(.04,.96,t);
      const yaw = heading + wrapAngle(this.pavementYaw - heading) * k;
      const pitch = lerp(Math.asin(clamp(target.y,-1,1)),this.pavementPitch,k) - .102*Math.sin(t*Math.PI);
      const c = Math.cos(pitch);
      eye.copy(this.landingEye);
      target.set(-Math.sin(yaw)*c, Math.sin(pitch), -Math.cos(yaw)*c).add(eye);
      fov = lerp(fov, cam.aspect < .89 ? 86 : 73, smooth(0,1,t));
    }
    cam.position.copy(eye);
    // Ease the last row into the frame of the curved coach. The arcade's
    // verticals share its suspension, even over a bump in the road.
    const level=this.d.voyage.performance?smooth(3.00,4.19,this.z):0;
    if(level>0) {
      const axis=matrix.elements;
      cam.up.set(axis[4]*level,1+(axis[5]-1)*level,axis[6]*level).normalize();
    }
    cam.lookAt(target);
    if(level>0)cam.up.set(0,1,0);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }
  dispose() {
    this.aisleView?.end();
    this.seated = undefined;
    this.walk.dispose();
  }
}
