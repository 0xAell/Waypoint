import type { Object3D } from 'three';
import type { Seat } from '../../bus/model';
import { bench } from '../../bus/saloon';
import type { Entrance } from '../../bus/stepwells';
import { Platform } from '../../company/platform';
import { Rng } from '../../core/math';
import { Rider } from '../../passengers/rider';
import type { Duty } from '../../manhattan/duty';
import type { AlbumFrame, AlbumTrack } from '../types';
import { cast, traveler } from './cast';
import type { Closeup } from './part';

// The four longer views of the television. The inside place gives a
// passenger an unobstructed window and keeps the guest's way out clear.
const rows = [bench[4], bench[2], bench[6], bench[9]] as number[];
function place(seats: Seat[], departing?: Seat | null) {
  let best: Seat | undefined, score = Infinity;
  for (const seat of seats) {
    const row = rows.indexOf(seat.z);
    if (row < 0 || Math.abs(seat.x) > .7 || (seat.taken && seat !== departing) || seat.visitor || seat.stowed) continue;
    const window = seats.find(s => s !== seat && s.z === seat.z && s.x * seat.x > 0);
    if (!window || window.taken || window.stowed) continue;
    const rank = row + (seat.x > 0 ? .3 : 0) - (window.visitor ? 5 : 0);
    if (rank < score) {
      best = seat;
      score = rank;
    }
  }
  return best;
}

interface Passenger {
  number: number;
  rider: Rider;
  passenger: ReturnType<typeof traveler>;
}

interface Visit extends Passenger {
  step?: Entrance;
  origin: Duty['stop'];
  id: string;
  age: number;
  guest?: Guest;
}

export interface Guest {
  readonly number: number;
  readonly seat: Seat;
  readonly name: string;
  readonly face: Object3D;
  readonly item: Object3D;
  readonly closeup?: Closeup;
  readonly gestureTime: number;
  readonly acknowledge: () => void;
}

export class AlbumTravelers {
  private prepared?: Passenger;
  private visit?: Visit;
  private waiting?: Visit;
  private readonly walkers: Visit[] = [];
  private last = '';
  private served = false;
  private disposed = false;

  constructor(private readonly duty: Duty) {}

  get companion(): Seat | undefined {
    const r = this.visit?.rider;
    if (r?.state === 'boarding' || r?.state === 'seated') return r.seat ?? undefined;
  }

  /** Only frame a guest once they have settled, up to the first step away. */
  get guest(): Guest | undefined {
    const v = this.visit;
    if (v?.rider.state !== 'seated' || !v.rider.seat) return;
    const { seat, fig } = v.rider;
    // A passenger can remain seated between records. The lens follows
    // the last gesture the actor played until their own record resumes.
    return v.guest ??= Object.freeze({ number: v.number, seat, name: v.passenger.role, face: fig.head, item: fig.extras.item,
      get gestureTime() { return v.passenger.acting.moment.time; },
      acknowledge: () => v.passenger.acting.acknowledge(), closeup: cast.get(v.number)?.closeup });
  }

  /** Optionally fit the first coat during dispatch. No street, coach,
   * seat or door changes until the record actually brings a rider. */
  prepare(number: number) {
    if (this.disposed || this.prepared?.number === number) return;
    if (this.prepared) release(this.prepared);
    this.prepared = undefined;
    const part = cast.get(number);
    if (!part || this.visit?.number === number || this.waiting?.number === number ||
        this.walkers.some(w => w.number === number)) return;
    const passenger = traveler(part);
    const rider = new Rider(null, Infinity, new Rng(part.seed), passenger);
    this.prepared = { number, passenger, rider };
  }

  /** The first song begins just as we leave the curb. Seat the artist
   * in the same place they would claim through the front door. */
  startAboard(call: AlbumTrack) {
    const d=this.duty, prepared=this.prepared, seat=place(d.model.seats);
    if (!seat || !prepared || prepared.number!==call.number || this.visit ||
        d.index!==0 || d.status!=='loading' || d.coach.extra) return;
    prepared.rider.resumeSeat(d.model,seat,d.route);
    this.visit={ ...prepared, id:call.id, origin:d.stop, age:0 };
    d.coach.extra=this.visit;
    this.prepared=undefined;
    this.last=call.id;
    this.served=true;
    d.coach.weigh(d.bus);
  }

  private wait(call: AlbumTrack) {
    const d = this.duty;
    const aboard = this.visit;
    if (!d.active || d.status === 'closing' || d.index === d.stages || d.stop.clear) return;
    if (d.coach.extra !== aboard || aboard?.id === call.id || aboard?.origin === d.stop) return;
    if (aboard && aboard.rider.state !== 'seated' && aboard.rider.state !== 'leaving') return;
    // A skip in the middle of a queue must never replicate a figure
    // that is still on the sidewalk. Keep at most one new arrival.
    if (this.walkers.length) return;
    if (d.status === 'approach' && d.route.delta(d.s, d.stop.s) > 105) return;
    if (!cast.has(call.number) || !place(d.model.seats, aboard?.rider.seat)) return;
    this.prepare(call.number);
    if (!this.prepared) return;
    const at = d.route.at(d.stop.s);
    // The strip of pavement ahead of the shelter. Keep another lane
    // free, parallel to the curb, for people alighting through the front.
    const p = d.route.offset(d.stop.s + 5.37, at.hw + (d.coach.gettingOff ? 1.97 : 1.24));
    this.prepared.rider.standAt(d.district.scene, p.x, p.y + .17, p.z, p.yaw + Math.PI * .5, d.route);
    this.waiting = { ...this.prepared, origin: d.stop, id: call.id, age: 0 };
    this.prepared = undefined;
  }

  private board(v: Visit) {
    const d = this.duty, w = d.model.stepwells, r = v.rider;
    if (v.step || v.age < .32 || d.status !== 'loading' || !d.bus.locked || !d.operation.ready ||
        !w.frontTarget || w.front < .99 || d.coach.waiting || d.coach.gettingOff) return;
    if (d.coach.people.some(p => p.rider.state === 'boarding' && p.rider.fig.root.position.z < -3.67)) return;
    if (!place(d.model.seats)) return;
    const platform = new Platform(d.route, d.stop.s, d.bus, d.model);
    v.step = 'front';
    r.approachDoor(d.bus, d.route.at(d.stop.s).y + .17, () => {
      // A player can take a window during the approach. Select again
      // at the foot of the step, on the tick the real booking is made.
      const seat = place(d.model.seats);
      if (!seat || d.status !== 'loading' || w.front < .99 || !w.frontTarget) {
        v.step = undefined;
        r.walkAway(d.bus);
        return;
      }
      this.served = this.last === v.id;
      r.board(d.model, () => { v.step = undefined; }, () => {}, s => s === seat ? 0 : 11);
    }, d.model, platform.approach(r.fig.root.position));
  }

  private leave(v: Visit) {
    const d = this.duty, w = d.model.stepwells;
    if (d.stop === v.origin || d.status !== 'loading' || !d.bus.locked || !d.operation.ready) return;
    if (!v.step && !d.coach.stepsEmpty) return;
    // All selected rows use the centre exit. A front-only service
    // signals a rear door request exactly like an ordinary alighter.
    v.step = 'rear';
    if (w.rear < .99 || !w.rearTarget) return;
    v.rider.leave(d.model, d.district.scene, d.bus, d.route.at(d.stop.s).y + .17,
      () => { v.step = undefined; });
  }

  private move(v: Visit, frame: AlbumFrame | null, dt: number, reduced: boolean) {
    const d = this.duty;
    v.age += dt;
    const r = v.rider;
    v.passenger.acting.prepare(d, r, frame?.time, frame?.energy ?? 0, dt, reduced);
    r.fig.reduced = reduced;
    r.update(dt, d.roadTime, d.bus.gLong, d.bus.gLat);
    v.passenger.acting.onStep(r.fig, d.model.cabin.userData.ramp === 1);
    v.passenger.light.step(v.passenger.acting.moment);
  }

  update(frame: AlbumFrame | null, dt: number, reduced: boolean, platform?: AlbumTrack) {
    if (this.disposed) return;
    const d = this.duty;
    d.coach.reservedStep = undefined;
    // City stops keep the normal door and seat rules. Only the live frame
    // can advance a passenger's gestures or light their keepsake.
    const call = frame ?? platform;
    const id = call?.id ?? '';
    if (this.last !== id) {
      this.last = id;
      // Leaving riders keep the chair until the last step clears.
      // Only a boarding or seated companion counts for a replay.
      this.served = this.visit?.id === id && !!this.companion;
    }

    // The released step can be used again long before the first
    // passenger has walked all thirteen metres down the pavement.
    for (let i = this.walkers.length - 1; i >= 0; i--) {
      const off = this.walkers[i];
      this.move(off, null, dt, reduced);
      if (off.rider.state === 'gone') {
        release(off);
        this.walkers.splice(i, 1);
      }
    }
    const missed = (v: Visit) => d.status === 'closing' || d.stop !== v.origin || (v.id !== id && !v.step);
    if (this.waiting && missed(this.waiting)) {
      this.waiting.rider.walkAway(d.bus);
      this.walkers.push(this.waiting);
      this.waiting = undefined;
    }
    if (!this.waiting && !this.served && call && (!frame || frame.duration - frame.time >= 10)) this.wait(call);
    if (this.waiting) {
      if (this.visit) this.move(this.waiting, frame, dt, reduced);
      else {
        d.coach.extra = this.visit = this.waiting;
        this.waiting = undefined;
      }
    }
    const v = this.visit;
    if (!v) return;
    const r = v.rider;
    if (r.state === 'waiting') {
      if (missed(v)) {
        v.step = undefined;
        r.walkAway(d.bus);
      } else this.board(v);
    } else if (r.state === 'seated') {
      if (v.id !== id) this.leave(v);
      else if (v.step === 'rear') v.step = undefined;
    }
    this.move(v, v.id === id ? frame : null, dt, reduced);
    if (r.state === 'walking' || r.state === 'gone') {
      if (d.coach.extra === v) d.coach.extra = undefined;
      this.visit = undefined;
      if (r.state === 'walking') this.walkers.push(v);
      else release(v);
    }
    // The incoming rider cannot take the previous rider's chair until
    // it is released. Reserve the step across this turnover, even if the
    // last heel and first foot happen to be a single tick apart. A seat
    // taken by the player, a skip or a cancelled visit releases the hold.
    if (d.status === 'loading' && !this.visit?.step) {
      const guest = this.visit ?? this.waiting;
      if (guest?.rider.state === 'seated' && guest.id !== id && guest.origin !== d.stop)
        d.coach.reservedStep = 'rear';
      else if (guest?.rider.state === 'waiting' && place(d.model.seats))
        d.coach.reservedStep = 'front';
    }
  }

  dispose() {
    this.disposed = true;
    this.duty.coach.reservedStep = undefined;
    if (this.duty.coach.extra === this.visit) this.duty.coach.extra = undefined;
    if (this.prepared) release(this.prepared);
    if (this.visit) release(this.visit);
    if (this.waiting) release(this.waiting);
    this.prepared = this.visit = this.waiting = undefined;
    this.walkers.forEach(release);
    this.walkers.length = 0;
  }
}

function release(v: Passenger) {
  v.passenger.light.dispose();
  v.rider.dispose();
}
