import { Matrix4, Vector3, type PerspectiveCamera } from 'three';
import { roofEye } from '../../bus/cockpit';
import type { Seat } from '../../bus/model';
import { aisleLens } from '../../core/stride.ts';
import { saloonLine } from '../../bus/runner';
import { approach, clamp, lerp, smooth, wrapAngle } from '../../core/math';
import type { Duty } from '../../manhattan/duty';
import type { SeatGuide } from '../../manhattan/foot';
import type { Guest } from '../travelers';
import type { AlbumFrame } from '../types';
import { Landmark } from './landmarks';
import type { Aisle } from './aisle';
import { width } from './cabinet';
import { screenFor } from './screens';

export type Look = 'screen' | 'window' | 'auto' | 'free' | 'guest' | 'detail' | 'guide';
type Pose = { yaw: number; tilt: number; fov: number };

const standing = 2.047;
const sitting = 1.747;
const aspect = () => innerWidth / Math.max(1, innerHeight);
const wideLens = () => aisleLens(aspect());
const turn = (from: number, to: number, t: number) => wrapAngle(from + t * wrapAngle(to - from));

// A constant walking speed in the long part of the aisle, with a half step
// easing into each end. Time is independent of render cadence.
function along(time: number, span: number, initial: number) {
  const ramp = Math.min(.27, span / 2);
  // Integral of speed with a constant middle section and a soft stop.
  // Keep a stride already underway when coming in from the arcade.
  const lead = ramp * .5 * (1 - initial), distance = span - lead - .5 * ramp;
  if (time < ramp) return time * (initial + (1-initial) * time / (2*ramp)) / distance;
  if (time > span - ramp) return 1 - (span - time) ** 2 / (2 * ramp * distance);
  return (time - lead) / distance;
}

export class SeatRide implements SeatGuide {
  readonly eye = new Vector3();
  private readonly start: Vector3;
  private readonly end: Vector3;
  private readonly cab: boolean;
  private readonly entry: number;
  private readonly initial: number;
  private readonly from: number;
  private readonly cut: number;
  private readonly length: number;
  private readonly target: Pose = { yaw: 0, tilt: 0, fov: 73 };
  private readonly source: Pose;
  readonly screen;
  private age = 0;
  private change = 0;
  private span = 0;
  private adjust = false;
  private settled = false;
  private mode: Look = 'auto';
  private panorama = 0;
  private readonly scene: Landmark;
  private visitor?: Guest;
  private greeting = false;
  private viaFront = false;
  private readonly face = new Vector3();
  private readonly prop = new Vector3();
  private readonly subject = new Vector3();
  private framed = false;
  private lean = 0;
  private recording = '';
  private lastTime = 0;
  private until = -1;
  private longBreak = false;
  yaw: number;
  tilt: number;
  fov: number;

  constructor(private readonly duty: Duty, readonly seat: Seat, private readonly aisle: Aisle,
      camera?: PerspectiveCamera, previous?: SeatRide) {
    const { foot, relief, model } = duty;
    this.screen = screenFor(seat);
    // Under the front edge of a set, rest against the back and lean
    // slightly inboard. This keeps the lettering upright in the near row.
    const near = seat.z - this.screen.z < .55 && Math.abs(seat.x) > .7;
    this.end = new Vector3(near ? this.screen.x * 1.048 : seat.x, sitting, seat.z - (near ? .027 : .108));
    this.scene = new Landmark(this.end);
    // A request for the other side can arrive before the driver has
    // cleared the wheel. Continue that same first step and March's fade.
    const leaving = previous?.cab && previous.age < previous.entry ? previous : undefined;
    this.cab = !relief.operating || !!leaving;
    this.yaw = relief.operating ? foot.yaw : 0;
    this.tilt = relief.operating ? foot.pitch : -.162;
    this.fov = foot.passengerFov(wideLens());
    if (!relief.operating) {
      this.eye.set(roofEye.x, roofEye.y, roofEye.z);
      if (camera) {
        const inverse = new Matrix4().copy(model.body.matrixWorld).invert();
        const p = camera.position.clone().applyMatrix4(inverse);
        // A chase shot or an unpositioned camera isn't a starting point
        // for a walk. Only inherit the real driver's fitted eye and glance.
        if (p.distanceTo(this.eye) < .31) {
          this.eye.copy(p);
          const look = camera.getWorldDirection(new Vector3()).transformDirection(inverse);
          this.yaw = Math.atan2(-look.x, -look.z);
          this.tilt = Math.asin(clamp(look.y, -1, 1));
          this.fov = camera.fov;
        }
      }
    } else this.eye.set(foot.x, foot.y, foot.z);
    this.source = leaving?.aiming ? { ...leaving.source } : { yaw: this.yaw, tilt: this.tilt, fov: this.fov };
    this.start = leaving?.start ?? this.eye.clone();
    this.age = leaving?.age ?? 0;
    const fromRow = Math.abs(this.start.x) > .42 || this.start.y < 1.94;
    this.from = this.cab ? -3.61 : this.start.z - (fromRow && this.start.y < 1.94 ? .139 : 0);
    const sharing = (chair: Seat) => model.seats.some(s =>
      s.taken && s !== chair && s.x * chair.x > 0 && s.z === chair.z);
    this.cut = seat.z - (sharing(seat) ? .373 : .247);
    const distance = Math.abs(this.from - this.cut);
    this.initial = !this.cab && !fromRow && distance > .65 && foot.arriving ?
      clamp(Math.sign(this.cut - this.from) * foot.arriving.along / 2.12, 0, 1) : 0;
    this.entry = this.initial ? 0 : this.cab ? .94 : fromRow ? .9 : .28;
    this.length = this.entry + distance / 2.12 + .27 * (1 - this.initial * .5) + 1.08;
    if (!this.cab && foot.passengerSeat === seat && this.eye.distanceTo(this.end) < .28) {
      this.settled = this.adjust = true;
      this.age = this.length;
      this.look('auto');
    }
  }

  get inPlace() { return this.settled && !this.adjust; }
  get aiming() { return this.mode !== 'free'; }
  get looking() { return this.mode; }
  get outside() {
    // The chair is reserved before the walk starts. Keep the running
    // caption up until the passenger actually faces the television.
    if (this.greeting || !this.inPlace || this.age < this.change + this.span) return true;
    return this.mode === 'auto' ? this.panorama > .12 : this.mode !== 'screen';
  }
  get neighbor(){ return this.visitor; }
  private get facingGuest() { return this.greeting || this.mode === 'guest' || this.mode === 'detail'; }
  // Only a named invitation cues the turn. Keep the selected view and
  // let Auto meet the first nod without spending the player's reply.
  join(guest: Guest, selection: Look = 'auto') {
    if (selection !== 'auto') return this.look(selection);
    this.visit(guest);
    this.greeting = !!this.visitor;
  }
  visit(guest?: Guest) {
    const here = guest && guest.seat.z===this.seat.z && guest.seat.x*this.seat.x>0 &&
      Math.abs(guest.seat.x)<Math.abs(this.seat.x) ? guest : undefined;
    if (here===this.visitor) return;
    this.visitor=here;
    this.framed=false;
    if (this.facingGuest) this.look('auto');
  }

  look(mode: Look) {
    // A passing landmark can move more than half a turn from a face.
    // Stay on the forward arc instead of reversing over the seat back.
    this.viaFront = this.facingGuest;
    this.greeting = false;
    const foot = this.duty.foot;
    const walking = this.aiming && this.age <= this.length - 1.52 && !this.change;
    this.mode = mode;
    this.framed=false;
    if (walking && this.aiming) return;
    this.change = this.age;
    this.source.yaw = foot.yaw;
    this.source.tilt = foot.pitch;
    this.source.fov = this.fov;
    this.compose();
    const arc = this.target.yaw - this.source.yaw;
    this.span = mode === 'guide' ? 1.16 : mode === 'free' ? .48 : .8 + .56 * Math.abs(this.viaFront ? arc : wrapAngle(arc));
  }

  release() {
    if (this.aiming) this.look('free');
  }

  /** End the glance just before a line begins. Longer instrumentals have
   * several opportunities, always in the same places on the recording.
   * A brief punctuation gap never schedules a truncated turn. */
  listen(frame: AlbumFrame | null, dt: number, reduced: boolean, outlook?:number) {
    if (this.greeting && this.visitor?.number !== frame?.number) this.look('auto');
    if (outlook!==undefined) {
      if (reduced) this.panorama=0;
      else if (!frame?.paused) this.panorama=approach(this.panorama,outlook,dt*.65);
      this.scene.update(frame?.number??0, this.duty.bus, this.panorama, dt);
      return;
    }
    if (reduced || !frame) {
      this.panorama = reduced ? 0 : approach(this.panorama, 0, dt * .68);
      this.until = -1;
      return;
    }
    if (frame.paused) return;
    const { id, number, time, duration, cue, next } = frame;
    if (id !== this.recording || time < this.lastTime || time > this.lastTime + .8) this.until = -1;
    this.recording = id;
    this.lastTime = time;
    let glance = 0;
    const period = 32 + number % 9;
    if (cue && time >= cue.start && time < cue.end) this.until = -1;
    else if (next || frame.timing === 'timed' || frame.timing === 'approximate' || frame.timing === 'letters') {
      const end = next?.start ?? duration;
      if (end !== this.until) {
        this.until = end;
        this.longBreak = end - time >= 10.4;
      }
      const remaining = (end - time - .86) % period;
      if (this.longBreak) glance = smooth(0, 2.38, remaining) * smooth(9.5, 7.12, remaining);
    } else {
      const phase = (time - 5 - number % 5) % period;
      glance = smooth(0, 2.38, phase) * smooth(10.5, 8.12, phase) * smooth(.5, 3, duration - time);
    }
    this.panorama = approach(this.panorama, glance * smooth(3, 5.5, time), dt * .68);
  }

  private walk(dt: number) {
    const { start, eye, age, entry, from, end, cut, length } = this;
    const previousX = eye.x;
    if (age < entry) {
      const move = smooth(this.cab ? 0 : .19, .92, age / entry);
      eye.x = lerp(start.x, saloonLine(from), move);
      eye.y = lerp(start.y, standing, smooth(0, .56, age / entry));
      eye.z = lerp(start.z, from, smooth(this.cab ? .27 : 0, this.cab ? 1 : .47, age / entry));
    } else if (age < length - 1.08) {
      const z = lerp(from, cut, along(age - entry, length - entry - 1.08, this.initial));
      const carry = this.initial ? 1 - smooth(0, .27, age) : 0;
      eye.set(lerp(saloonLine(z), start.x, carry), lerp(standing, start.y, carry), z);
    } else {
      const t = age - (length - 1.08);
      eye.set(
        lerp(saloonLine(cut), end.x, smooth(0, .91, t)),
        lerp(standing, end.y, smooth(.48, 1.08, t)),
        lerp(cut, end.z, smooth(.59, 1.08, t)),
      );
    }
    if (age < length && dt > 0) {
      const through = this.aisle.shift(eye.x, eye.z, dt);
      eye.x = approach(previousX, through, dt * 2.35);
    }
    this.settled = age >= length;
  }

  /** Frame a real neighbour from the reserved place, keeping the seat as
   * the camera origin. Follow the hands gently instead of inheriting all
   * the movement of a prop or the engine's vibration. */
  private portrait(dt:number) {
    const guest=this.visitor;
    if(!guest)return;
    const detail=this.mode==='detail',body=this.duty.model.body;
    body.worldToLocal(guest.face.getWorldPosition(this.face));
    body.worldToLocal(guest.item.getWorldPosition(this.prop));
    const crown = detail ? 0 : guest.closeup?.crown ?? 0;
    this.face.y+=.068 + crown;
    if(!detail)this.prop.lerp(this.face,.76);
    else {
      const lift=guest.closeup?.lift ?? .009;
      this.prop.y+=typeof lift==='number' ? lift : lift(guest.gestureTime, Math.sign(this.end.x));
    }
    if (!this.framed) this.subject.copy(this.prop);
    else this.subject.lerp(this.prop,1-Math.exp(-dt*3.6));
    this.framed=true;
    const x=this.end.x-this.subject.x;
    const z=this.end.z-this.lean-this.subject.z;
    this.target.yaw=Math.atan2(x,z);
    this.target.tilt=Math.atan2(this.subject.y-this.end.y,Math.hypot(x,z));
    this.target.fov=detail ? (aspect()<.9?61:37) + this.lean*34 : (aspect()<.9?95:83) + crown * 111;
  }

  private compose(dt=0) {
    if (this.visitor && this.facingGuest) {
      this.portrait(dt);
      return;
    }
    const { target, seat, screen } = this;
    const sign = Math.sign(seat.x);
    const ratio = aspect();
    if(this.mode==='guide'){
      target.yaw=sign*.074;
      target.tilt=-.31;
      // The folded guide is 27.4 cm wide, held naturally just ahead
      // of the lap. Keep its edges clear of the frame as the phone turns.
      target.fov=Math.atan(Math.max(.131,.158/ratio)/.307)*360/Math.PI;
      return;
    }
    // A single place at the wheel arch looks ahead over the driver's
    // shoulder. Keep the aisle clear in the inner seats. Only focus a
    // hanging screen on request from here, never turn to its back.
    if((this.mode!=='window' && seat.z<=screen.z) ||
       (this.mode==='auto' && Math.abs(seat.x)<.7)){
      target.yaw=sign*(seat.narrow?.14:.144);
      target.tilt=seat.narrow?-.084:.034;
      target.fov=wideLens();
      return;
    }
    const dx = this.end.x - screen.x;
    const dz = this.end.z - screen.z;
    const dy = screen.y - this.end.y;
    const span = width / (2 * Math.hypot(dx, dy, dz));
    const portrait = dz < .55 ? .755 : .83;
    const view = Math.min(1.19, ratio * lerp(portrait, .65, smooth(.95, 1.22, ratio)));
    const yaw = Math.atan2(dx, dz);
    const tilt = Math.atan2(dy, Math.hypot(dx, dz));
    const wide = this.mode === 'auto' && dz > .72 && dz < 1.32 && Math.abs(seat.x) > .7 ?
      smooth(1.14, 1.59, ratio) * smooth(770, 1110, innerWidth) : 0;
    const window = this.mode === 'window' ? 1 : this.mode === 'auto' ? this.panorama : 0;
    const directed=this.mode==='auto';
    target.yaw = turn(lerp(yaw, -sign * .204, wide), -sign * (directed ? this.scene.azimuth : 1.31), window);
    target.tilt = lerp(lerp(tilt, tilt - .14, wide), directed ? this.scene.elevation : .068, window);
    const read = Math.atan(span / view) * 360 / Math.PI;
    const relaxed = Math.atan(Math.max(.51, span * 3.48 / ratio)) * 360 / Math.PI;
    target.fov = this.aiming ? lerp(lerp(read, relaxed, wide), wideLens(), window) : wideLens();
  }

  step(dt: number, reduced: boolean) {
    if (reduced) this.greeting = false;
    const row = this.length - 1.08;
    const wait = !reduced && this.age <= row && this.age + dt >= row && this.aisle.blocked;
    this.age = reduced ? Math.max(this.length + 1, this.change + this.span) : wait ? row : this.age + dt;
    // Installing a replacement guide samples the current pose at dt = 0.
    // Keep the shoulder offset of a pass already in progress.
    if (!this.settled && (dt > 0 || reduced)) this.walk(dt);
    if (this.adjust) {
      this.eye.lerpVectors(this.start, this.end, smooth(this.length, this.length + .86, this.age));
      if (this.age >= this.length + .86) this.adjust = false;
    }
    if(this.inPlace){
      // The first nod begins just before settling. Ease back to the
      // current TV or window composition while the guest looks away.
      if (this.greeting && this.age >= this.length + 1.12) this.look('auto');
      // Lean forward just enough to look beyond a raised wrist, then settle
      // back even if the visitor has left or the player chose another view.
      const guest=this.mode==='detail' ? this.visitor : undefined;
      const next=reduced || !guest ? 0 :
        clamp(guest.closeup?.lean?.(guest.gestureTime, Math.sign(this.end.x)) ?? 0, 0, .175);
      if (next || this.lean) {
        this.lean=reduced?0:approach(this.lean,next,dt*.16);
        this.eye.z=this.end.z-this.lean;
      }
    }
    this.compose(dt);
    const { target, source, length, age } = this;
    if (!this.aiming) {
      this.fov = lerp(source.fov, wideLens(), smooth(0, this.span, age - this.change));
      return;
    }
    // Take in March at the wheel, then let the eyes lead the sidestep.
    if (!this.settled && this.change === 0) {
      const leave = smooth(0, 1.48, age);
      const settle = smooth(length - 1.52, length, age);
      this.yaw = turn(turn(source.yaw, .41, leave), target.yaw, settle);
      this.tilt = lerp(lerp(source.tilt, -.135, leave), target.tilt, settle);
      this.fov = lerp(lerp(source.fov, wideLens(), leave), target.fov, settle);
    } else {
      const t = this.span ? smooth(this.mode==='guide'?.46:0, this.span, age - this.change) : 1;
      this.yaw = this.viaFront ? lerp(source.yaw, target.yaw, t) : turn(source.yaw, target.yaw, t);
      this.tilt = lerp(source.tilt, target.tilt, t);
      this.fov = lerp(source.fov, target.fov, t);
    }
  }
}
