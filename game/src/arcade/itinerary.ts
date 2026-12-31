import { Rng, approach, clamp, damp } from '../core/math.ts';
import { laneWidth, tangent } from './entrance.ts';
import { along, span } from './course.ts';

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
  advance(dt:number, forward:number, across:number, coach=false, returning=false) {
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
    this.speed=approach(this.speed,goal,(Math.abs(goal)<Math.abs(this.speed)?10:6.8)*dt);
    this.lateral=damp(this.lateral,across*2.6,11,dt);
    // The side coordinate follows the runner. Convert the measured stride
    // to a longitudinal step at its midpoint, including when backing up.
    const step=this.speed*dt;
    const moved = !coach ? step : this.metres >= 0 ? along(this.metres, before, step)
      : step * Math.cos(tangent(-this.metres-step*.5));
    const limit=coach?laneWidth(-this.metres-moved):1.53;
    const side=this.side+this.lateral*dt;
    const centre=coach&&(returning||this.auto||this.target!==undefined);
    this.side=clamp(centre?damp(side,0,2.5,dt):side,Math.max(-1.5,-limit),limit);
    if(dt>0&&Math.abs(this.side-before)<.00001)this.lateral=0;
    this.offset+=moved;
    const crossed=coach&&this.bay===0&&this.offset<0?0:Math.floor((this.offset+span*.5)/span);
    this.offset-=crossed*span;
    this.bay+=crossed;
    return {moved,crossed};
  }
}
