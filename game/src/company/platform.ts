import {Vector3} from 'three'
import {FRONT_DOOR,type BusModel} from '../bus/model'
import type {BusPhysics} from '../bus/physics'
import {clamp} from '../core/math'
import {plateEnd,type FrontExit} from '../passengers/boarding'
import type {Rider} from '../passengers/rider'
import type {Route} from '../world/route'

// The stop sign is 7.26 m beyond the painted mark, 59 cm in from
// the curb. Keep one walking lane behind it and outside the shelter.
const sign=7.26,inset=.59,lane=1.151,clear=.579

/** Plan from the actual door, including a coach short of the mark.
 * A queue can stretch or bunch slightly, but the person who was
 * first in line must never have to walk through the next person. */
export class Platform {
  private readonly site
  private readonly z:number
  private readonly entry:number
  private readonly gate:Vector3
  private readonly exit:number
  private readonly mast:Vector3
  private readonly goal:Vector3
  private ranks:Vector3[]=[]
  readonly clearance:number

  constructor(private route:Route,private stop:number,private bus:BusPhysics,model:BusModel){
    this.site=route.at(stop)
    const pole=this.mast=this.walk(sign,inset)
    const dx=pole.x-bus.x,dz=pole.z-bus.z,s=Math.sin(bus.yaw),c=Math.cos(bus.yaw)
    const side=dx*s+dz*c-FRONT_DOOR.z
    const plate=plateEnd(model)
    const around=plate?0:clamp(.713-Math.abs(side),0,.507)*(side<0?1:-1)
    this.z=FRONT_DOOR.z+around
    const a=this.site,width=-c*a.tz-s*a.tx
    const offset=(x:number)=>{
      const p=this.street(x,this.z)
      return -(p.x-a.x)*a.tz+(p.z-a.z)*a.tx-a.hw
    }
    // Pass the stop box at an angle. On a close parallel stop start
    // turning at the toe of the bridge, before the shoulder meets
    // the nearest shelter post.
    if(plate){
      this.entry=this.exit=clamp(plate+(1.24-offset(plate))/width,2.463,plate)
    }else{
      this.entry=FRONT_DOOR.x+.85
      this.exit=around?this.entry:1.9
    }
    this.clearance=(Math.abs(side)<1.42?.55:.078)+Math.max(0,.34-offset(this.exit))*.875
    this.gate=this.street(this.entry+(lane-offset(this.entry))/width,this.z)
    this.goal=this.street(this.entry,this.z)
  }

  private street(x:number,z:number){
    const p=this.bus.toWorld(x,0,z)
    return new Vector3(p.x,this.site.y+.17,p.z)
  }
  private walk(forward:number,offset:number){
    const p=this.route.offset(this.stop+forward,this.site.hw+offset)
    return new Vector3(p.x,p.y+.17,p.z)
  }
  private forward(p:Vector3){
    const s=this.site
    return (p.x-s.x)*s.tx+(p.z-s.z)*s.tz
  }

  form(queue:Rider[]){
    if(!queue.length)return 0
    const count=queue.length-1
    const rear=this.forward(this.street(this.entry,0))
    const first=Math.min(this.forward(this.goal),this.forward(this.street(this.entry,FRONT_DOOR.z)))
    // Up to five people can be waiting at an intermediate call.
    // The longer line at dispatch can extend past the unused rear door.
    const head=Math.max(first-1.01,rear+.605+Math.min(4,count)*.657)
    const interval=count>4?.86:clamp((head-rear-.605)/Math.max(1,count),.657,.94)
    this.ranks=queue.map((_,i)=>this.walk(head-interval*i,lane-.014*Math.cos(1.98*i)))
    return this.move(queue,0)
  }

  // Once a passenger reaches the step the gap travels back down
  // the line. Let the next person follow before the tail settles.
  advance(queue:Rider[]){
    return this.move(queue,.097)
  }
  private move(queue:Rider[],lag:number){
    let seconds=0
    for(const [i,r] of queue.entries()){
      const length=this.ranks[i].distanceTo(r.fig.root.position)
      seconds=Math.max(seconds,length/(r.access?1.16:1.812))
    }
    if(seconds<.143)return 0
    for(const [i,r] of queue.entries())r.lineUp(this.ranks[i],seconds,this.bus.yaw+Math.PI/2,lag*i)
    return seconds+.213
  }

  approach(from:Vector3){
    const aim=this.goal.clone().sub(from)
    const post=this.mast.clone().sub(from)
    const u=clamp(post.dot(aim)/Math.max(.0001,aim.lengthSq()),0,1)
    if(post.addScaledVector(aim,-u).length()<.55&&this.gate.distanceTo(this.goal)>.122)
      return [this.gate,this.goal]
    return [this.goal]
  }

  departure():FrontExit{
    const start=this.forward(this.street(this.exit,this.z))
    const first=start<sign?Math.min(sign-clear,start+.585):start+.585
    return {
      x:this.exit,z:this.z,
      path:[this.walk(first,lane),this.walk(start+3.8,lane),this.walk(start+8,1.218),this.walk(start+13,1.532)],
    }
  }
}
