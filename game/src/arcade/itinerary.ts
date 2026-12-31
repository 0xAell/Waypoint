import { Rng, approach, clamp, damp, smooth } from '../core/math.ts';
import { laneWidth, tangent } from './entrance.ts';
import { along, span } from './course.ts';

import { clearance, stopAtJamb, hasTerrace } from './floorplan.ts';

export { span };
export const wrap = (n:number,size:number) => ((n % size) + size) % size;

/** Every stretch has a full set of sleeves. Anchor the first song
 * at each join so a shuffle can never repeat the last one.
 * A visit to a distant bay does not require replaying the walk. */
export class ArcadeLine {
  private cache = new Map<number,number[]>();
  private readonly list:number[];
  constructor(order:readonly number[], current:number) {
    if(!order.length) throw new Error('The arcade needs at least one departure.');
    const offset=Math.max(0,order.indexOf(current));
    this.list=order.slice(offset).concat(order.slice(0,offset));
  }
  at(bay:number) {
    const index=wrap(bay,this.list.length), loop=Math.floor(bay/this.list.length);
    if(!loop || this.list.length<4) return this.list[index];
    let order=this.cache.get(loop);
    if(!order) {
      order=[this.list[0],...new Rng(loop*16411+43180).shuffle(this.list.slice(1))];
      this.cache.set(loop,order);
      if(this.cache.size>3)this.cache.delete(this.cache.keys().next().value!);
    }
    return order[index];
  }
  get size(){return this.list.length;}
  get cached(){return this.cache.size;}
}

export class Stroll {
  bay=0;
  offset=-2.8;
  side=.14;
  speed=0;
  lateral=0;
  auto=true;
  target?:number;
  get metres(){return this.bay*span+this.offset;}
  stop(){
    this.auto=false;
    this.target=undefined;
  }
  to(index:number) {
    this.stop();
    this.target=index;
  }
  advance(dt:number, forward:number, across:number, coach=false, returning=false, line?:ArcadeLine) {
    if(Math.abs(forward)+Math.abs(across)>.09)this.stop();
    let goal=this.auto?1.28:3.95*forward;
    if(this.target!==undefined){
      const distance=(this.target-this.bay)*span-this.offset;
      goal=clamp(distance*2.4,-4.9,4.9);
      if(Math.abs(distance)<.06) {
        this.target=undefined;
        goal=0;
      }
    }
    const before=this.side;
    const centre=coach&&(returning||this.auto||this.target!==undefined);
    // Walk clear of the side wall before committing to an automatic
    // return. Pulling a rider straight to the centre would cut the corner.
    if(centre&&line)goal*=smooth(2.037,1.334,Math.abs(before));
    this.speed=approach(this.speed,goal,(Math.abs(goal)<Math.abs(this.speed)?10:6.8)*dt);
    this.lateral=damp(this.lateral,across*2.6,11,dt);
    // The side coordinate follows the runner. Convert the measured stride
    // to a longitudinal step at its midpoint, including when backing up.
    const step=this.speed*dt;
    let moved = !coach ? step : this.metres >= 0 ? along(this.metres, before, step)
      : step * Math.cos(tangent(-this.metres-step*.5));
    const requested=moved;
    if(line&&hasTerrace(this.bay)){
      const progress=stopAtJamb(this.offset,before,moved);
      if(Math.abs(progress-moved)>1e-8)this.speed=0;
      moved=progress;
    }
    const side=before+this.lateral*dt;
    const next=centre?approach(before,damp(side,0,2.5,dt),1.79*dt):side;
    if(line){
      const sign=Math.sign(next);
      const max=clearance(this.metres+moved,sign,line);
      this.side=clamp(next,-max,max);
      // If a curved rail displaces a shoulder more than the requested
      // sidestep, spend part of the stride on that deflection. Otherwise
      // a 45-degree bevel accelerates the walker by a factor of sqrt(2).
      const room=Math.hypot(step,next-before);
      if(requested&&Math.hypot(step*moved/requested,this.side-before)>room+1e-7){
        let low=0,high=1;
        for(let i=0;i<10;i++){
          const f=(low+high)*.5;
          const cut=clearance(this.metres+moved*f,sign,line);
          const x=clamp(before+(next-before)*f,-cut,cut);
          if(Math.hypot(step*moved/requested*f,x-before)<=room){
            low=f;this.side=x;
          }else high=f;
        }
        if(!low)this.side=before;
        moved*=low;
      }
    }else{
      const limit=coach?laneWidth(-this.metres-moved):1.53;
      this.side=clamp(next,Math.max(-1.5,-limit),limit);
    }
    if(dt>0&&Math.abs(this.side-before)<.00001)this.lateral=0;
    this.offset+=moved;
    const crossed=coach&&this.bay===0&&this.offset<0?0:Math.floor((this.offset+span*.5)/span);
    this.offset-=crossed*span;
    this.bay+=crossed;
    return {moved,crossed,stride:requested?step*moved/requested:0};
  }
}
