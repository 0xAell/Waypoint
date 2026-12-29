import { approach, clamp, damp, lerp } from '../core/math';
import { contact, type Box, type Colliders, type Contact } from '../world/colliders';
import type { AirRide } from './airRide';
import { ContactPatch } from './contactPatch';
import { fareKg, Payload } from './payload';
import { guardRail } from '../world/rail';
import { resolve, type Body, type Impact } from '../world/impact';
import type { Route } from '../world/route';
import type { Keel } from '../voyage/keel';
import type { Terrain } from '../world/terrain';

export interface Controls {
  throttle: number;
  brake: number;
  /** Held together with the brake to back up from a standstill. */
  reverse?: number;
  /** -1 right, +1 left. */
  steer: number;
  /** Optional calibrated wheel with physical stops, normalized to ±1. */
  wheel?: number;
}

/** Mechanical loads supplied by the city coach. The unmodified touring
 * coach retains its original transmission, courses and replay timings. */
export interface Traction {
  range:'auto'|'D'|'N'|'R'
  spring:boolean
  rack(current:number, input:Controls, speed:number,dt:number):number
  resetRack():void
  effort(dt:number,v:number,mass:number,wet:number,power:number,pedal:number,reverse:boolean):
    {drive:number;braking:number;forwardBalance:number}
}

export const BUS = { length: 11.28, width: 2.52, front: -3, rear: 2.95, mass: 10900, track: 2.12 };
const WHEELBASE = BUS.rear - BUS.front;
export const KMH = 3.6;
const G = 9.81;
const RADIUS2 = (BUS.length ** 2 + BUS.width ** 2) / 12;
const LIMITS = [BUS.front, BUS.rear] as const;

/** Two axle tyre model in the bus frame. +v is forward, +side is right,
 * +spin is a left turn. Ground is sampled under each wheel. */
export class BusPhysics implements Box {
  readonly hx = BUS.width / 2;
  readonly hz = BUS.length / 2;
  x = 0;
  y = 0;
  z = 0;
  yaw = 0;
  pitch = 0;
  roll = 0;
  v = 0;
  side = 0;
  spin = 0;
  steer = 0;
  throttle = 0;
  brake = 0;
  gLong = 0;
  gLat = 0;
  lean = 0;
  dive = 0;
  heave = 0;
  offroad = false;
  slip = 0;
  skid = 0;
  impact = 0;
  passengers = 0;
  readonly payload = new Payload();
  transit?: Traction;
  airRide?: AirRide;
  ballast = 0;
  keel?: Keel;
  kneel = 0;
  headlamps = 0;
  wetness = .47;
  ice = 0;
  readonly rubber = Array.from({length:4},()=>new ContactPatch());
  private verge=0;
  get abs(){return this.rubber.some(w=>w.released)}
  locked = false;
  readonly hits: Impact[] = [];
  readonly travel = new Float64Array(4);
  private readonly heights = new Float64Array(4);
  private readonly gravel = new Float64Array(2);
  private leanV = 0;
  private diveV = 0;
  private heaveV = 0;
  private vibration = 0;
  private canReverse = false;
  private reverseEngaged = false;

  constructor(private route: Route, private terrain: Pick<Terrain, 'ground'>, private col: Colliders) {}

  get kmh() { return Math.abs(this.v) * KMH; }
  /** S may command either service braking or reverse thrust. Report
   * the actual choice made by the tyre model to the cab and lamps. */
  get backing() { return this.reverseEngaged && !this.locked; }
  get canBackUp() { return this.canReverse && !this.locked && this.v <= .15; }
  get mass() { return BUS.mass + this.passengers * fareKg + this.ballast; }
  // Static axle reaction in kilograms. The shallow water in the rear
  // aisle bears on the chassis until the waterplane carries the load.
  get aftMoment() { return this.payload.aft + 2.4 * this.ballast; }
  get frontKg() { return (BUS.rear * this.mass - this.aftMoment) / WHEELBASE; }
  get fx() { return -Math.sin(this.yaw); }
  get fz() { return -Math.cos(this.yaw); }

  toWorld(lx: number, ly: number, lz: number) {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    return { x: this.x + lx * c + lz * s, y: this.y + ly, z: this.z - lx * s + lz * c };
  }

  place(s: number, lat: number) {
    const q = this.route.offset(s, lat);
    this.x = q.x;
    this.z = q.z;
    this.yaw = q.yaw;
    this.v = this.side = this.spin = this.steer = this.throttle = this.brake = 0;
    this.gLat = this.gLong = this.impact = this.slip = this.skid = 0;
    this.leanV = this.diveV = this.lean = this.dive = this.vibration = 0;
    this.heave = this.heaveV = 0;
    this.hits.length = 0;
    this.canReverse = this.reverseEngaged = false;
    this.transit?.resetRack();
    this.airRide?.reset();
    for(const hub of this.rubber)hub.reset();
    this.settle(1, true);
  }

  update(dt: number, input: Controls) {
    this.impact = 0;
    this.hits.length = 0;
    const speed = Math.abs(this.v);
    const hold = this.locked;
    this.throttle = approach(this.throttle, hold ? 0 : input.throttle, dt * 2.6);
    const filling = input.brake > this.brake || hold;
    // City service brakes have an additional pneumatic delay at each axle.
    const pedalRate = this.transit ? (filling ? 4.47 : 6.83) : (filling ? 3 : 5);
    this.brake = approach(this.brake, hold ? 1 : input.brake, dt * pedalRate);
    if (this.transit) this.steer = this.transit.rack(this.steer, input, speed, dt);
    else {
      const maxSteer = lerp(.66, .057, clamp(speed / 25, 0, 1) ** .55);
      const rate = lerp(1.5, .38, clamp(speed / 22, 0, 1));
      this.steer = approach(this.steer, input.steer * maxSteer, rate * dt * (input.steer === 0 ? 1.4 : 1));
    }
    if (this.v > .6 || hold) this.canReverse = false;
    else if (input.brake === 0 && speed < .3) this.canReverse = true;
    const backing = this.transit && this.transit.range !== 'auto' ? this.transit.range === 'R' : this.canReverse && !!input.reverse;
    this.reverseEngaged = false;
    const before = this.v, lateral = this.side;
    if (hold) {
      this.v = this.side = this.spin = this.skid = this.slip = 0;
      if(this.transit)for(const hub of this.rubber)hub.reset();
    }
    else {
      // Substep by maximum distance swept at the corners, including rotation.
      const count = Math.max(1, Math.ceil(dt * (speed + Math.abs(this.side) + Math.abs(this.spin) * 6) / .23));
      for (let i = 0; i < count; i++) {
        this.tyres(dt / count, backing);
        this.collide();
      }
    }
    if (dt <= 0) return;
    const along = (this.v - before) / dt + this.spin * this.side;
    const across = this.v * this.spin - (this.side - lateral) / dt;
    this.gLong = damp(this.gLong, clamp(along, -16, 16), 7, dt);
    this.gLat = damp(this.gLat, clamp(across, -14, 14), 7, dt);
    this.settle(dt);
    const sprung = BUS.mass / this.mass;
    this.leanV += ((this.gLat * .0125 - this.lean) * 48 - this.leanV * 8.5) * sprung * dt;
    this.diveV += ((this.gLong * .0085 - this.dive) * 53 - this.diveV * 8.4) * sprung * dt;
    this.lean = clamp(this.lean + this.leanV * dt, -.15, .15);
    this.dive = clamp(this.dive + this.diveV * dt, -.07, .07);
  }

  private tyres(dt: number, backing: boolean) {
    const speed = Math.abs(this.v);
    const gross = this.mass;
    const powered = this.throttle * (1 - this.brake);
    const manual = !!this.transit && this.transit.range !== 'auto';
    const reverse = backing && this.v <= .15;
    const effort = this.transit?.effort(dt, this.v, gross, this.wetness, this.throttle, this.brake, reverse);
    this.reverseEngaged = reverse;
    const drive = effort ? effort.drive : reverse ? (this.v > -2.8 ? -1.55 * this.brake : 0) :
      Math.min(34500, 445000 / Math.max(1, speed)) * Math.max(0, 1 - (speed / 31) ** 2 * .63) * powered / gross;
    const frontBrake = effort?.forwardBalance ?? .58;
    const braking = effort ? effort.braking : reverse ? 0 : -Math.sign(this.v) * this.brake * (7.35 - 1.46 * this.wetness);
    const rough = (this.gravel[0] + this.gravel[1]) * .5;
    let drag = .19 + .00047 * speed * speed + rough * (.62 + .045 * speed);
    const slope = manual || speed > .4 ? Math.sin(this.pitch) * G : 0;
    const cx = this.payload.across / gross, cz = this.aftMoment / gross;
    const forward = clamp((BUS.rear - cz - this.gLong * 1.14 / G) / WHEELBASE, .25, .75);
    const sin = Math.sin(this.steer), cos = Math.cos(this.steer);
    const turn = sin/cos, share = this.keel?.share ?? 0;
    const transfer = clamp((cx + this.gLat * 1.14 / G) / BUS.track,-.32,.32);
    let longitudinal = -slope, right = 0, angular = 0, slip = 0;
    // Front/rear forces share each axle's friction budget. A heavily braking
    // wheel has less lateral force left to turn; shoulder grip is much lower.
    for (let i = 0; i < 2; i++) {
      const weight = i ? 1 - forward : forward;
      const grip = lerp(.94 - .285 * this.wetness, .45 - .16 * this.wetness, this.gravel[i]);
      const limit = weight * grip * G;
      const z = LIMITS[i] - cz;
      const u = this.side + this.spin * z;
      if (this.transit) {
        // Split each station's contact velocity, load and turning moment.
        // Inside and outside paths meet at the same instantaneous centre.
        for (let j=0;j<2;j++) {
          const k=2*i+j, side=j?1:-1, arm=side*BUS.track*.5, x=arm-cx;
          const patch=this.rubber[k];
          const normal=weight*(.5+transfer*side);
          const shoulder=!!(this.verge&(1<<k));
          const mu=(shoulder ? .45-.16*this.wetness : .94-.285*this.wetness)*(1-.526*this.ice);
          const angle=i ? 0 : Math.atan(turn/(1+arm*turn/WHEELBASE));
          const demand=i?drive+braking*(1-frontBrake):braking*frontBrake;
          patch.resolve(dt,angle,normal,mu,this.v+x*this.spin,u,i?128:119,demand*.5,
            !this.transit.spring && share<.58 && Math.abs(braking)>.2);
          const ca=Math.cos(angle), sa=Math.sin(angle);
          const along=patch.force*ca+patch.lateral*sa;
          const across=patch.lateral*ca-patch.force*sa;
          right+=across;
          angular+=z*across+x*along;
          longitudinal+=along;
          slip=Math.max(slip,patch.squeal);
        }
        continue;
      }
      const cross = i ? u : u * cos + this.v * sin;
      const longitudinalDemand = i ? drive + braking * (1 - frontBrake) : braking * frontBrake;
      const thrust = clamp(longitudinalDemand, -limit, limit);
      const available = Math.sqrt(Math.max(0, limit * limit - thrust * thrust));
      const sideDemand = -weight * (i ? 128 : 119) * Math.atan2(cross, Math.max(3.7, speed));
      const lateral = clamp(sideDemand, -available, available);
      const fy = i ? lateral : lateral * cos - thrust * sin;
      right += fy;
      angular += z * fy;
      longitudinal += i ? thrust : thrust * cos + lateral * sin;
      slip = Math.max(slip, Math.abs(cross) - .055 * speed, Math.abs(longitudinalDemand - thrust));
    }
    if (this.keel && share) {
      const hull = this.keel.force(this, dt, drive, braking);
      drag = lerp(drag, hull.drag, share);
      right = lerp(right, hull.sway, share);
      angular = lerp(angular, hull.yaw * RADIUS2, share);
      longitudinal = lerp(longitudinal, hull.surge, share);
      slip *= 1 - share;
    }
    this.slip = damp(this.slip, Math.max(0, slip), 10, dt);
    this.skid = (1 - share) * clamp(Math.max(this.slip * .48, this.transit ? (this.abs ? .39 : 0) : (this.brake - .72) * 3.2) * Math.min(1, speed / 5), 0, 1);
    const was = this.v;
    this.v += (longitudinal - this.side * this.spin) * dt;
    this.v = approach(this.v, 0, drag * dt);
    if (this.transit?.spring && Math.abs(this.v)<.12) this.v=0;
    else if (manual) {
      // An applied treadle opposes rollback as well as forward travel.
      // Rolling resistance supports very small grades without oscillation.
      if (this.brake > .05 && (this.v * was < 0 || Math.abs(this.v) < .16 && Math.abs(slope) < this.brake * 4.8 + drag)) this.v = 0;
      if (powered < .02 && Math.abs(this.v) < .04 && Math.abs(slope - drive) <= drag) this.v = 0;
    } else {
      if (this.v * was < 0 && !reverse && powered < .02) this.v = 0;
      if (this.brake > .05 && !reverse && Math.abs(this.v) < .16) this.v = 0;
      if (powered < .02 && !reverse && Math.abs(this.v) < .12) this.v = 0;
    }
    this.side += (right + this.v * this.spin) * dt;
    // Parallel axis theorem for the supported passenger load. Preserve
    // uniform loading when a sandbox supplies only an occupant count.
    const moment = (gross - this.payload.total*fareKg - this.ballast)*RADIUS2
      + this.payload.inertia + this.ballast*7.2 - gross*(cx*cx+cz*cz);
    this.spin += angular * gross / Math.max(gross, moment) * dt;
    if (Math.abs(this.v) < .12) {
      this.spin *= Math.exp(-9 * dt);
      this.side *= Math.exp(-5 * dt);
    }
    const angle = this.yaw + this.spin * dt / 2;
    const lateral=this.side-this.spin*cz, ahead=this.v-this.spin*cx;
    this.x += (Math.cos(angle) * lateral - Math.sin(angle) * ahead) * dt;
    this.z -= (Math.sin(angle) * lateral + Math.cos(angle) * ahead) * dt;
    this.yaw += this.spin * dt;
  }

  private settle(dt: number, snap = false) {
    let rough = 0;
    this.gravel.fill(0);
    this.verge=0;
    this.vibration += Math.abs(this.v) * dt;
    for (let i = 0; i < 4; i++) {
      const p = this.toWorld((i % 2 ? 1 : -1) * BUS.track / 2, 0, LIMITS[i >> 1]);
      const pr = this.route.project(p.x, p.z, 40);
      const q = this.route.at(pr.s);
      const over = Math.max(-pr.lat - q.hw, pr.lat - q.hw - q.bay);
      const off = over > .08 || pr.dist > 30;
      if (off) {
        rough++;
        this.verge|=1<<i;
        this.gravel[i >> 1] += .5;
      }
      this.heights[i] = off ? this.terrain.ground(p.x, p.z) + .024 * Math.sin(this.vibration * 2.3 + i * 4.6) : q.y + .02;
    }
    const [fl, fr, rl, rr] = this.heights;
    const y = (fl + fr + rl + rr) / 4;
    const old = this.y;
    this.y = y;
    this.pitch = Math.atan2(fl + fr - rl - rr, 2 * WHEELBASE);
    this.roll = clamp(Math.atan2(fr + rr - fl - rl, 2 * BUS.track), -.45, .45);
    this.offroad = rough >= 2;
    for (let i = 0; i < 4; i++) {
      const base = y - LIMITS[i >> 1] * Math.sin(this.pitch) + (i % 2 ? 1 : -1) * BUS.track * .5 * Math.sin(this.roll);
      this.travel[i] = clamp(this.heights[i] - base, -.16, .16);
    }
    if (this.keel?.share) {
      const hull = this.keel;
      this.y += hull.rise;
      this.pitch += hull.trim;
      this.roll += hull.heel;
      for (let i = 0; i < 4; i++) this.travel[i] = lerp(this.travel[i], -.081, hull.share);
    }
    if (snap) return;
    this.heave = clamp(this.heave + old - this.y, -.13, .13);
    this.heaveV += (-this.heave * 100 - this.heaveV * 14) * dt;
    this.heave += this.heaveV * dt;
  }

  strike(hit: Contact, other?: Body) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    const mass = this.locked ? Infinity : this.mass;
    const body: Body = {
      x: this.x, z: this.z, yaw: this.yaw, hx: this.hx, hz: this.hz,
      vx: this.side * c - this.v * s, vz: -this.side * s - this.v * c,
      spin: this.spin, mass, inertia: mass * RADIUS2,
    };
    const event = resolve(body, hit, other);
    this.x = body.x;
    this.z = body.z;
    this.side = body.vx * c - body.vz * s;
    this.v = -body.vx * s - body.vz * c;
    this.spin = body.spin;
    if (!event) return;
    this.hits.push(event);
    this.impact = Math.max(this.impact, event.severity);
    this.diveV -= Math.sign(-event.lz) * Math.min(.22, event.severity * .021);
    this.leanV += Math.sign(event.lx) * Math.min(.24, event.severity * .022);
    return event;
  }

  private collide() {
    for (const candidate of this.col.contacts(this)) {
      const hit = contact(this, candidate.other);
      if (hit) this.strike(hit);
    }
    guardRail(this, this.route, hit => this.strike(hit));
  }
}
