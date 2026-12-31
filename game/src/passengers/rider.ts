import * as THREE from 'three';
import { clamp, damp, smooth, wrapAngle, type Rng } from '../core/math';
import { FRONT_DOOR, MID_DOOR, type BusModel, type Seat } from '../bus/model';
import type { BusPhysics } from '../bus/physics';
import { exitTurn, pavement, plateEnd, tripToSeat, usesFront, type FrontExit } from './boarding';
import { bench } from '../bus/saloon';
import { Footsteps } from '../bus/stepwell';
import { SeatPose } from '../bus/seatPose';
import { settle } from '../bus/cloth';
import type { Route } from '../world/route';
import { commuter } from './commuter';
import type { Figure } from './figure';
import type { Rule, SpecialDef } from './rules';

export type RiderState = 'waiting' | 'boarding' | 'seated' | 'leaving' | 'walking' | 'gone';

/** One person, from the pavement to a seat and back out again. */
export class Rider {
  readonly fig: Figure;
  readonly role: string;
  state: RiderState = 'waiting';
  rule: Rule | null = null;
  seat: Seat | null = null;
  /** Leg of the trip at which they get off. */
  to: number;
  private path: THREE.Vector3[] = [];
  readonly speed: number;
  readonly access: boolean;
  private readonly city: boolean;
  private velocity = 0;
  private queueSpeed = 0;
  private queueDelay = 0;
  // A card check holds the person just inside the open entrance. No
  // second walking path is scheduled until the same pass is accepted.
  checkingFare=false;
  private ahead?: Rider;
  private then: (() => void) | null = null;
  private faceYaw: number | null = null;
  private approach: number | null = null;
  private footsteps: Footsteps;
  private street?: Route;
  private coach?: BusModel;
  /** On city duties the reserved seat is the only clue until the doors close. */
  reservedFor?: SpecialDef;

  constructor(readonly def: SpecialDef | null, to: number, private rng: Rng, passenger?: {fig:Figure;role:string;cane?:boolean}) {
    this.to = to;
    this.city = !!passenger;
    this.access = !!passenger?.cane;
    passenger ??= def ? { fig: def.figure(), role: def.name } : commuter(rng);
    this.fig = passenger.fig;
    this.footsteps = new Footsteps(this.fig);
    this.role = passenger.role;
    this.speed = this.access ? rng.range(1.191, 1.335) : def?.id === 'yaga' || def?.id === 'hermit' ? 1.7 : rng.range(1.9, 2.4);
  }

  /** Put them on the pavement, facing the road. */
  standAt(scene: THREE.Object3D, x: number, y: number, z: number, yaw: number, route?: Route) {
    scene.add(this.fig.root);
    this.fig.root.position.set(x, y, z);
    this.fig.root.rotation.set(0, yaw, 0);
    this.street = route;
    this.footsteps.outside(scene, y, route);
  }

  walkAway(bus: BusPhysics, front = true, route?: THREE.Vector3[]) {
    this.state = 'walking';
    const start = this.fig.root.position;
    const walk = route ?? (this.street ? pavement(this.street, start, front) : [
      start.clone().addScaledVector(
        new THREE.Vector3(-Math.sin(bus.yaw), 0, -Math.cos(bus.yaw)), front ? 13 : -13),
    ]);
    this.go(walk, () => (this.state = 'gone'));
  }

  private go(path: THREE.Vector3[], then: () => void) {
    this.path = path;
    this.then = then;
    this.faceYaw = null;
    this.approach = null;
  }

  /** Change from pavement to floor or back again. Looking across the
   * coach on a slope can put the new Euler angles at gimbal lock. Keep
   * the heading on the new surface and let the legs take up the grade. */
  private transfer(parent: THREE.Object3D) {
    const root = this.fig.root;
    parent.attach(root);
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(root.quaternion);
    root.rotation.set(0, Math.atan2(-forward.x, -forward.z), 0);
  }

  /** Keep the space between two people as they move with the line. */
  lineUp(at: THREE.Vector3, seconds: number, facing: number, delay = 0) {
    const p = this.fig.root.position;
    const length = Math.hypot(at.x - p.x, at.z - p.z);
    if (length < .041) return;
    this.queueSpeed = length / seconds;
    this.queueDelay = delay;
    this.go([at], () => {
      this.queueSpeed = 0;
      this.faceYaw = facing;
    });
    this.approach = facing;
  }

  /** Walk up to the open front door. */
  approachDoor(bus: BusPhysics, y: number, then: () => void, model?: BusModel, route?: THREE.Vector3[]) {
    this.queueSpeed = this.queueDelay = 0;
    const p = bus.toWorld(plateEnd(model) ?? FRONT_DOOR.x + 0.85, 0, FRONT_DOOR.z);
    this.go(route ?? [new THREE.Vector3(p.x, y, p.z)], () => {
      this.faceYaw = bus.yaw + Math.PI / 2;
      this.approach = null;
      then();
    });
    this.approach = bus.yaw + Math.PI / 2;
  }

  /** Restore only at a completed boarding. The normal departure path
   * needs the seat registry, surface, and pairwise yielding constraints. */
  resumeSeat(model: BusModel, seat: Seat, route: Route) {
    this.street = route;
    this.coach = model;
    this.state = 'seated';
    this.seat = seat;
    seat.taken = true;
    occupants.set(seat, this);
    this.fig.seatPose = new SeatPose();
    this.fig.seatSide = Math.sign(seat.x);
    this.fig.sitTarget = this.fig.sit = 1;
    this.fig.onboard = true;
    model.cabin.add(this.fig.root);
    this.fig.root.position.copy(tripToSeat(seat).at(-1)!);
    this.fig.root.rotation.set(0,0,0);
    this.faceYaw = 0;
    this.footsteps.cross(model.cabin, FRONT_DOOR.z, true);
  }

  /** Seat a rider already on the coach when the first shot begins. */
  startAboard(model: BusModel, route: Route, prefer?: (s: Seat) => number, last?: Seat) {
    this.resumeSeat(model, pickSeat(model, this, this.rng, prefer, last), route);
  }

  board(model: BusModel, then: () => void, inside: () => void, prefer?: (s: Seat) => number, last?: Seat) {
    this.state = 'boarding';
    this.coach = model;
    this.fig.seatPose = new SeatPose();
    this.seat = pickSeat(model, this, this.rng, prefer, last);
    const s = this.seat;
    this.transfer(model.cabin);
    this.footsteps.cross(model.cabin, FRONT_DOOR.z, true);
    this.fig.seatSide = Math.sign(s.x);
    this.go(tripToSeat(s),
      () => {
        this.state = 'seated';
        this.faceYaw = 0;
        this.fig.sitTarget = 1;
        then();
      },
    );
    this.onStep = () => {
      this.onStep = null;
      inside();
    };
  }
  private onStep: (() => void) | null = null;

  leave(model: BusModel, scene: THREE.Object3D, bus: BusPhysics, pavementY: number, out: () => void, ahead?: Rider, exit?: FrontExit) {
    this.state = 'leaving';
    this.coach = undefined;
    this.fig.sitTarget = 0;
    const s = this.seat!;
    const door = usesFront(s, this.access) ? FRONT_DOOR : MID_DOOR;
    this.footsteps.cross(model.cabin, door.z, false, pavementY);
    const route = tripToSeat(s,door===FRONT_DOOR).reverse();
    route.shift();
    const landing = door === FRONT_DOOR ? plateEnd(model) ?? 1.9 : 1.9;
    route.push(new THREE.Vector3(exit?.x ?? landing, pavementY - bus.y, exit?.z ?? door.z));
    this.go(route, () => {
      s.taken = false;
      settle(s);
      occupants.delete(s);
      this.seat = null;
      this.fig.seatPose = undefined;
      this.transfer(scene);
      this.footsteps.outside(scene, pavementY);
      this.walkAway(bus, door === FRONT_DOOR, exit?.path);
      this.ahead = ahead;
      out();
    });
  }

  /** Room in the front bays is tight for a brim or broom. Watch
   * the aisle for approaching shoulders, then ease back as they pass.
   * An occupied window seat always takes precedence. */
  private makeRoom() {
    const seat = this.seat;
    if (this.state !== 'seated' || !seat || !(seat.vip || seat.narrow) ||
        Math.abs(seat.x) > .6 || !this.coach?.doors) return 0;
    let distance = 2;
    for (const place of this.coach.seats) {
      if (!place.taken || place === seat) continue;
      if (place.z === seat.z && place.x * seat.x > 0) return 0;
      const other = occupants.get(place);
      if (!other || other.state === 'seated') continue;
      const { x, z } = other.fig.root.position;
      distance = Math.min(distance, Math.hypot(1.7 * x, z - seat.z + .15));
    }
    return smooth(2, .83, distance);
  }

  // The alighters from one door share a strip of pavement. A quick
  // walker can catch the back of the line several metres past the stop.
  private walkingSpeed() {
    const desired = this.access ? this.speed : 1.74 + .027 * (this.speed - 1.7);
    if (this.ahead?.state !== 'walking') {
      this.ahead = undefined;
      return desired;
    }
    const gap = this.fig.root.position.distanceTo(this.ahead.fig.root.position);
    return clamp(this.ahead.velocity + 2.63 * (gap - .837), 0, desired);
  }

  update(dt: number, t: number, gLong: number, gLat: number) {
    const root = this.fig.root;
    if (this.queueDelay) this.queueDelay = Math.max(0, this.queueDelay - dt);
    if(this.checkingFare){
      this.velocity=0
      this.fig.pace=damp(this.fig.pace,0,14,dt)
    }
    const target = this.queueDelay||this.checkingFare ? undefined : this.path[0];
    if (target) {
      const dx = target.x - root.position.x;
      const dz = target.z - root.position.z;
      const d = Math.hypot(dx, dz);
      // Turn before entering the row and back into the seat. On departure
      // wait for the knees to straighten before advancing along the aisle.
      const entering = this.state === 'boarding';
      // The middle of the rear bench needs no lateral step.
      const rowSteps = this.seat?.x === 0 ? 1 : 2;
      const inRow = entering && this.path.length <= rowSteps;
      const final = this.path.length === 1;
      if (entering && final) this.fig.sitTarget = smooth(.314, .075, d);
      const ready = entering || this.fig.sit < .73;
      // Slow before the pivot, then side step only once the knees
      // face along the footwell. Reversing out takes the same care.
      const approach = entering && this.path.length === rowSteps + 1 && !this.onStep && this.seat && this.seat.z >= bench[1];
      const bearing = Math.abs(wrapAngle(root.rotation.y));
      const turnIn = inRow && !final ? .061 + .729 * smooth(.979, .117, bearing) : 1;
      const turnOut = !entering && this.seat && target.z === exitTurn && Math.abs(root.position.x) < .02
        ? .12 + .88 * smooth(.83, 2.81, bearing) : 1;
      // Settle into a common pace on the pavement and through the aisle.
      // A quick walker boarding just behind a slower passenger must give
      // them time to turn into a rear row before overtaking.
      const speed = this.state === 'walking' ? this.walkingSpeed()
        : entering && !this.onStep ? Math.min(this.speed, 2.04) : this.speed;
      const pace = approach ? 1 - .809 * smooth(.293, .076, d) : final ? .31 + .69 * smooth(0, .38, d) : 1;
      // Members of a moving queue share a braking time even when they
      // each cover a different distance to reach the door.
      const desired = this.queueSpeed
        ? this.queueSpeed * (.19 + .81 * smooth(0, .325, d / this.queueSpeed))
        : ready ? speed * turnIn * turnOut * pace : 0;
      this.velocity = damp(this.velocity, desired, 14, dt);
      const step = Math.min(d, this.velocity * dt);
      const sideways = this.state === 'leaving' && this.seat &&
        Math.abs(this.seat.z - target.z) < .38 && Math.abs(this.seat.x) > .13;
      let yaw = (inRow || sideways) ? 0 : Math.atan2(-dx, -dz);
      const next = this.path[1];
      if (approach && this.seat?.z === bench[10] && next && d < .678) {
        // A fifth seat spans the aisle on the back bench. Start the
        // turn one step sooner, before a foot can hit its front edge.
        const face = next.x < target.x ? Math.PI : -Math.PI;
        yaw = (face + wrapAngle(yaw - face)) * (1 - smooth(.678, .269, d));
      } else if (next && !inRow && !sideways && d < .53) {
        const towards = Math.atan2(target.x - next.x, target.z - next.z);
        yaw += wrapAngle(towards - yaw) * .83 * smooth(.53, 0, d);
      }
      if (this.approach !== null)
        yaw += wrapAngle(this.approach - yaw) * smooth(.73, .12, d);
      const turn = wrapAngle(yaw - root.rotation.y);
      const fromQueue = this.city && this.state === 'waiting';
      if (ready) {
        const pivot = turn * (1-Math.exp(-dt*(inRow?14:11)));
        const limit = (this.access ? 3.67 : 4.64) * dt;
        root.rotation.y += fromQueue ? clamp(pivot, -limit, limit) : pivot;
      }
      this.fig.turn = damp(this.fig.turn, clamp(turn, -1, 1), 12, dt);
      this.fig.pace = dt > 0 ? step / dt : 0;
      if (d > .01) {
        const c = Math.cos(root.rotation.y), s = Math.sin(root.rotation.y);
        this.fig.forward = -(dx * s + dz * c) / d;
        this.fig.across = (dx * c - dz * s) / d;
      }
      if (ready && d <= step + .014) {
        root.position.copy(target);
        this.path.shift();
        this.onStep?.();
        if (!this.path.length) {
          if (!fromQueue) this.velocity = this.fig.pace = 0;
          const f = this.then;
          this.then = null;
          f?.();
          // A city fare proceeds straight through the open front
          // door. Keep the last stride when the next path is ready.
          if (fromQueue && !this.path.length) this.velocity = this.fig.pace = 0;
        }
      } else if (d > 0) {
        root.position.x += (dx / d) * step;
        root.position.z += (dz / d) * step;
      }
    } else {
      this.fig.turn = damp(this.fig.turn, 0, 8, dt);
      if (this.faceYaw !== null)
        root.rotation.y += wrapAngle(this.faceYaw - root.rotation.y) * (1 - Math.exp(-dt * 10));
    }

    const inBus = this.state === 'seated' || this.state === 'boarding' || this.state === 'leaving';
    this.fig.onboard = inBus;
    const atDoor=root.position.x>.49 && Math.abs(root.position.z - FRONT_DOOR.z) < .7 ||
      this.state==='leaving' && root.position.x>.02 && Math.abs(root.position.z - MID_DOOR.z) < .68;
    const duckForRails = this.seat && Math.abs(root.position.z-this.seat.z) < .69 && this.fig.sit < .89;
    this.fig.doorway=inBus && this.state!=='seated' && (atDoor || !!duckForRails);
    this.fig.focus = (this.state === 'waiting' && (this.faceYaw !== null || !!this.fig.acting)) ||
      (this.state === 'seated' && !!this.fig.acting);
    this.fig.swayX = damp(this.fig.swayX, inBus ? clamp(gLong * .031,-.185,.098) : 0, 9, dt);
    this.fig.swayZ = damp(this.fig.swayZ, inBus ? clamp(-gLat * .029,-.115,.115) : 0, 9, dt);
    this.footsteps.plant();
    this.fig.seatPose?.follow(this.fig, inBus ? this.seat : null, dt, this.makeRoom());
    this.fig.update(dt, t);
    this.footsteps.shade();
  }

  dispose() {
    this.coach = this.ahead = undefined;
    if (this.seat) {
      this.seat.taken = false;
      settle(this.seat);
      occupants.delete(this.seat);
    }
    this.footsteps.dispose();
    this.fig.dispose();
  }
}

// Look up the actual rider at each booking. A missed stop may have
// changed where they need to get off since the last door opening.
const occupants = new WeakMap<Seat, Rider>();

const pickSeat = (model: BusModel, rider: Rider, rng: Rng, prefer?: (s: Seat) => number, last?: Seat) => {
  const def = rider.def ?? rider.reservedFor;
  const empty = model.seats.filter((s) => !s.taken);
  // Only the wheel bay has enough space to turn with the walking stick
  // upright. Give the driver a place to swing his arm toward the aisle.
  const cane = empty.find((s) => s.z === bench[1] && s.x < 0 && s.x > -.6);
  const available = cane && def?.id!=='hermit' && empty.length>1 ? empty.filter((s)=>s!==cane) : empty;
  const free = last && available.length>1 ? available.filter(s=>s!==last) : available;
  // Fill empty pairs from the window. Share a row if the aisle rider
  // will get off first. Avoid climbing past someone in either direction.
  const neighbor = (s: Seat) => {
    let cost = 0;
    for (const t of model.seats) {
      if (t.z !== s.z || t.x * s.x < 0) continue;
      if((t.visitor || t.stowed) && t!==s) cost = Math.max(cost, 6)
      if(!t.taken) continue;
      if (Math.abs(t.x) < Math.abs(s.x)) return 20;
      cost = Math.max(cost, (occupants.get(t)?.to ?? 0) < rider.to ? 16 : 2);
    }
    return cost;
  };
  const rank = (s: Seat) => {
    // A familiar face can outweigh an empty row, never a blocked exit.
    const bay = prefer ? clamp(prefer(s), 0, 11) : s.x === 0 ? 8 : s.vip ? 5 : s.z < -2.9 ? 3 : 0;
    return bay + neighbor(s) + (Math.abs(s.x) < .7 ? .46 : 0) + rng.next() * .45;
  };
  const order = def
    ? free.filter((s) => s.vip && Math.abs(s.x) < .6).sort((a, b) => neighbor(a) - neighbor(b) || a.z - b.z)
    : free.map(s => ({ s, k: rank(s) })).sort((a, b) => a.k - b.k).map(q => q.s);
  // The parcel line must pay out on the open side of a seat. Two
  // priority seats sit immediately against a vertical grab pole.
  const open = def?.id==='horseman' ? order.find(s=>Math.abs(s.x)<.55 &&
    (s.z < -1.7 || (s.x<0 && Math.abs(s.z+.262)>.64))) : undefined;
  // Keep the original draw count. Taking a window seat must not re-roll
  // the manifest. A walking stick or the very last seat takes precedence.
  const ready=(s:Seat)=>!s.visitor&&!s.stowed;
  const choices = order.find(ready) ?? free.find(ready) ?? available.find(ready);
  // Overflow unfolds the nearest spare place. Never seat a second
  // passenger in the player's chair just to preserve an empty pair.
  const seat = (def?.id==='hermit' ? cane : undefined) ?? (open&&ready(open)?open:undefined) ??
    choices ?? empty.find(s=>s.stowed&&!s.visitor) ?? order[0] ?? free[0] ?? model.seats[0];
  seat.taken = true;
  occupants.set(seat, rider);
  return seat;
};
