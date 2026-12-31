import { approach, clamp, smooth } from '../core/math.ts';
import { sweep } from './course.ts';
import { span, type Stroll } from './itinerary.ts';

// A bench belongs to an absolute bay. The bay meshes themselves are
// recycled, so no position may depend on a scene node from a past frame.
export const benchZ = span / 4;
export const benchX = 2.37;
export const hasSeat = (variant: number, side: number) =>
  side < 0 ? variant % 3 === 1 : variant % 2 === 0 || variant === 3;

export class Rest {
  readonly at: number;
  leaving = false;
  private progress = 0;
  private arrived = false;

  readonly side: number;
  readonly seatX:number;
  constructor(bay: number, side: number, pad = 0) {
    this.side = side;
    // A bench is a straight chord. Reconstruct each eye on its tangent
    // using the curve's actual radius, even on the inside of a turn.
    const k=sweep(bay), x=side*(benchX-.045), z=.63*pad;
    const radius=1-k*x;
    this.seatX=k?(1-Math.hypot(radius,k*z))/k:x;
    this.at=bay*span-benchZ-(k?Math.atan2(k*z,radius)/k:z);
  }
  get seated() { return this.progress >= 1 && !this.leaving; }
  get clear() { return this.leaving && this.progress <= 0; }
  get across() { return smooth(.025,.77,this.progress); }
  get settle() { return smooth(.68,1,this.progress); }
  get handover() { return smooth(.1,.91,this.progress); }
  get bearing() { return this.side > 0 ? .81 : -1.15; }

  /** Approach along the open floor. Only cross to the cushion beside
   * the armrest once the runner has carried us to the right row. */
  step(trail: Stroll, dt: number, reduced: boolean) {
    const distance = this.at - trail.metres;
    if (Math.abs(distance) < .079 && Math.abs(trail.speed) < .39) this.arrived = true;
    if (this.leaving || this.arrived) {
      // Finish the last few centimetres during the turn, before sitting.
      if(this.arrived&&!this.leaving)trail.offset+=distance*(reduced?1:1-Math.exp(-dt*12));
      this.progress = approach(this.progress, this.leaving ? 0 : 1, reduced ? 1 : dt/(this.leaving?1.06:1.31));
      return 0;
    }
    return clamp(distance * .83,-.54,.54);
  }
}
