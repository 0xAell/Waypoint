import type { Controls } from '../bus/physics';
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
  exitRequested = false;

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
    d.notice('Mr. March has the wheel', 2.4);
    return true;
  }

  take(d: Duty) {
    if (this.position !== 'aisle') return false;
    this.position = 'wheel';
    this.exitRequested = false;
    this.clearFor = this.stalled = 0;
    d.queued = false;
    d.notice(!d.circulate && d.index === d.stages && d.parked ? 'Last stop · close the doors to sign off' : 'You have the wheel', 2.4);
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

  step(d: Duty, dt: number): Controls {
    if (this.position === 'street') {
      d.queued = false;
      return stop;
    }
    this.seconds += dt;
    if (d.status === 'parked') {
      d.doors();
      return stop;
    }
    if (d.status === 'curb') {
      this.clearFor = this.atDoor(d) && !d.foot.crossingStep ? this.clearFor + dt : 0;
      if (!d.model.stepwells.frontTarget && this.exitRequested) {
        d.doors('front');
      } else if (this.clearFor > 4 && !this.exitRequested && d.model.stepwells.frontTarget) {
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
      d.queued = !this.exitRequested && (d.index !== d.stages || d.circulate || d.rollingOn) && this.clearFor >= (d.index===d.stages?3.8:1.15) && !d.holdUntil;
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
