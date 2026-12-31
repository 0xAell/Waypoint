import type { Controls } from '../bus/physics';
import { nextCurb } from './layby';
import type { Duty } from './duty';

export type Position = 'wheel' | 'aisle' | 'street';

const traction: Controls = { throttle: 1, brake: 0, steer: 0 };
const stop: Controls = { throttle: 0, brake: 0.43, steer: 0 };

/**
 * A second operator, never a second vehicle. Silas reads the actual berth,
 * interlocks, signal plan and running time. All motions pass through the
 * same fixed-step brake, steering, traffic and passenger work as the player.
 */
export class ReliefDriver {
  position: Position = 'wheel';
  metres = 0;
  seconds = 0;
  waiting = 0;
  private clearFor = 0;
  private stalled = 0;
  private lastService = -1;
  private asked = false;
  // Pulling the window cord requests a pause. No automatic walk. Start
  // counting the dwell only when the step is safe to use.
  private dwell = 0;
  get called(){return this.dwell>0}
  get needsStop(){return this.asked||this.called}
  pull(d:Duty){
    if(this.position!=='aisle'||!d.active||this.asked||d.foot.crossingStep)return;
    this.checkedAt=this.pullIn=undefined;
    if(this.called){
      this.dwell=0;
      return;
    }
    if(d.status==='closing')d.doors('front');
    d.askForStop();
    this.dwell=10;
    d.queued=false;
  }
  private checkedAt?: number;
  private pullIn?: number;
  get exitRequested() { return this.asked; }
  set exitRequested(value: boolean) {
    // An exit request takes over a pending pull-in, preserving a point
    // already chosen by the driver. Retaking the wheel clears both.
    if (this.needsStop !== value) {
      this.checkedAt = undefined;
      this.pullIn = undefined;
    }
    this.asked = value;
    this.dwell=0;
  }
  get landing() { return this.operating && this.needsStop ? this.pullIn : undefined; }

  get operating() {
    return this.position !== 'wheel';
  }

  stand(d: Duty) {
    if (this.operating || !d.active) return false;
    this.position = 'aisle';
    this.clearFor = this.stalled = 0;
    d.queued = false;
    // The destination is already served. Reopen the leaves without a
    // second alighting or charging for the same riders twice.
    if (d.status === 'closing' && d.index === d.stages) {
      d.status = 'loading';
      d.model.doorTarget = 1;
      d.gear.door();
    }
    d.notice('Mr. March has the wheel', 2.4,'courtesy');
    return true;
  }

  take(d: Duty) {
    if (this.position !== 'aisle') return false;
    this.position = 'wheel';
    this.exitRequested = false;
    this.clearFor = this.stalled = 0;
    d.queued = false;
    d.notice(!d.circulate && d.index === d.stages && d.parked ? 'Last stop · close the doors to sign off' : 'You have the wheel', 2.4,d.circulate?'courtesy':undefined);
    return true;
  }

  /** Returns true only at a secured, empty stepwell. */
  atDoor(d: Duty) {
    return (d.status === 'loading' || d.status === 'curb') && d.parked && d.model.stepwells.front >= 0.99 && d.bus.locked;
  }
  wait(d: Duty) {
    if (this.position !== 'aisle' || !this.atDoor(d) || !d.voyage.canLeave) return false;
    this.position = 'street';
    this.exitRequested = false;
    d.queued = false;
    return true;
  }
  board() {
    if (this.position !== 'street') return false;
    this.position = 'aisle';
    this.clearFor = 0;
    return true;
  }
  layover(d: Duty) {
    return this.position === 'street' || (this.operating && d.index === d.stages && this.atDoor(d));
  }

  // If the rider asks to leave between stops, aim for an earlier opening.
  // The final check goes through the same door valve as a manual pull-in.
  // A blocked sill or abandoned approach leaves the next service call intact.
  private roadside(d: Duty) {
    if (!this.needsStop || !d.canPullIn) {
      this.pullIn = undefined;
      return false;
    }
    const still = Math.abs(d.bus.v) < .046;
    // A cross-town turn or roadworks can put the next straight curb
    // beyond the search range. Check again as the bus leaves the block.
    if (this.pullIn === undefined && (this.checkedAt === undefined || d.route.delta(this.checkedAt,d.s) > 19)) {
      const atRest = still && this.checkedAt === undefined;
      this.checkedAt = d.s;
      this.pullIn = atRest ? d.s : nextCurb(d);
    }
    if (this.pullIn === undefined) return false;
    const left = d.route.delta(d.s, this.pullIn);
    if (left < -1.25 || left > 110 || left >= d.route.delta(d.s,d.stop.s)) {
      this.pullIn = undefined;
    } else if (still && left < 1) {
      this.pullIn = undefined;
      this.checkedAt = d.s;
      d.doors('front');
      if (d.status !== 'approach') {
        this.stalled = 0;
        return true;
      }
      if (left === 0) this.pullIn = nextCurb(d);
    }
    return false;
  }

  step(d: Duty, dt: number): Controls {
    // The rider changes role at the beginning of the crossing. Keep the
    // front leaves open until the last stride is inside, even at a stop
    // with a shorter scheduled dwell than the walk from the pavement.
    if (this.position === 'street' || d.foot.crossingStep) {
      this.clearFor = 0;
      d.queued = false;
      return stop;
    }
    this.seconds += dt;
    if(this.called&&this.atDoor(d))this.dwell=Math.max(0,this.dwell-dt);
    if (d.status === 'parked') {
      d.doors();
      return stop;
    }
    if (d.status === 'curb') {
      this.clearFor = this.atDoor(d) ? this.clearFor + dt : 0;
      if (!d.model.stepwells.frontTarget && this.needsStop) {
        d.doors('front');
      } else if (this.clearFor > 4 && !this.needsStop && d.model.stepwells.frontTarget) {
        d.doors('front');
      }
      return stop;
    }
    if (d.status === 'loading') {
      // Finish a partial door selection before taking over the dwell.
      // The operator always needs an open front step to step outside.
      if (!d.model.stepwells.frontTarget) d.doors('front');
      else if (d.lockedStep === 'rear') d.doors('rear');
      this.clearFor = this.atDoor(d) ? this.clearFor + dt : 0;
      // Let the last person sit before closing. A request to go for a
      // walk wins even on the last frame of an ordinary dwell.
      d.queued = !this.needsStop && (d.index !== d.stages || d.circulate || d.rollingOn) && this.clearFor >= (d.index===d.stages?3.8:1.15) && !d.holdUntil;
      return stop;
    }
    this.clearFor = 0;
    if (d.status !== 'approach') return stop;
    d.setBrake = false;
    const b = d.bus;
    if (this.lastService !== d.index) {
      this.lastService = d.index;
      this.stalled = 0;
    }
    // Do not give a reversing bus forward torque.
    if (b.v < -0.04) return stop;
    if (this.roadside(d)) return stop;
    const adv = d.guidance;
    if (adv.remaining < 5) {
      const gap = d.gap;
      if (gap.can && Math.abs(b.v) < 0.05 && (gap.exact || adv.remaining < 0.9)) {
        d.doors();
        this.stalled = 0;
        return stop;
      }
    }
    // If a driver leaves the vehicle wedged against a solid wall, the
    // same logged recovery as the cab's R action is available. Waiting
    // behind a signal or for air pressure does not count as stuck.
    // A red lamp a block away must not reset the roadside recovery clock.
    // When both are close, let the signal clear before calling for a tow.
    const blocked = adv.distance > 12 && d.fleet.incident.clearance(b, b.hx, b.hz) < 7;
    const stuck = ((!adv.wait && !adv.taxi) || blocked) && !d.gear.spring && (Math.abs(b.v) < 0.19 || adv.remaining < -0.65);
    this.stalled = stuck ? this.stalled + dt : 0;
    if (this.stalled > 10) {
      d.recover();
      this.stalled = 0;
      return stop;
    }
    return traction;
  }
}
