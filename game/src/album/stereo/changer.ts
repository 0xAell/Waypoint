import { approach, clamp, clamp01, lerp, smooth } from '../../core/math.ts';
import type { AlbumFrame } from '../types.ts';

// Metres relative to the spindle. In the vertical pressing cabinet the
// pickup swings in the XY plane and the screw withdraws along Z.
export const arm = { x:.174, y:.045, length:.124 } as const;
export const leadIn = .141, runOut = .066;
const distance = Math.hypot(arm.x,arm.y);
const inward = Math.atan2(-arm.y,-arm.x);
const park = -1.39;
const groove = (progress:number) => {
  const r = lerp(leadIn, runOut, progress);
  const cosine = (arm.length**2 + distance**2 - r**2) / (2*distance*arm.length);
  return inward + Math.acos(clamp(cosine,-1,1));
};

type Side = Pick<AlbumFrame,'number'|'time'|'duration'>;
const rev = Math.PI*1.5;

/** One cam runs in reverse to stow a side, then forward to mount the next.
 * The label and stylus read the actual audio cursor. The cam owns only
 * the transfer and can change direction without teleporting a record. */
export class Changer {
  number = -1;
  private cam = 0;
  private progress = 0;
  private cueLift = 0;
  spin = 0;
  get carriage(){ return smooth(.07,.52,this.cam); }
  get pin(){ return smooth(.53,.628,this.cam); }
  get angle(){ return lerp(park,groove(this.progress),smooth(.645,.91,this.cam)); }
  get lift(){ return Math.max(this.cueLift,1-smooth(.913,.998,this.cam)); }
  get docked(){ return this.number>0 && this.cam===1; }

  step(dt:number, frame:Side|null, requested:number, reduced:boolean, cue?:number) {
    const target=requested || frame?.number || 0;
    const landed=target!==0 && frame?.number===target && !requested;
    const to=target===0 ? 0 : landed ? 1 : .64;
    let travel=Math.max(0,dt)/.75;
    // Open on the side already heard in the coach. No invented lead-in.
    if (this.number<0 || reduced) {
      this.number=target;
      this.cam=to;
      this.spin=this.progress=this.cueLift=0;
    }
    if(this.number!==target){
      const retreat=Math.min(travel,this.cam);
      this.cam-=retreat;
      travel-=retreat;
      if(this.cam===0){
        this.number=target;
        this.progress=this.spin=this.cueLift=0;
      }
    }
    if(this.number===target)this.cam=approach(this.cam,to,travel);
    if(landed && this.number===target && (!reduced || cue!==undefined)){
      const time=cue??frame.time;
      this.spin=-time*rev;
      this.progress=clamp01(time/Math.max(.001,frame.duration));
    }
    this.cueLift=cue!==undefined ? 1 : approach(this.cueLift,0,dt*8);
  }
}
