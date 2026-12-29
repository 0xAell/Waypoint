import {smooth} from '../core/math'
import type {Fare} from '../manhattan/schedule'
import type {CompanyContext,Passenger,Response} from './company'

type Kind='photo'|'clock'|'toast'|'view'

export interface Moment {
  kind:Kind
  lead:boolean
  other:number
  time:number
  x:number
  y:number
  z:number
}

const span=6.68
const note=(kind:Kind,lead:boolean,{id,x,y,z}:Response):Moment=>({kind,lead,other:id,x,y,z,time:0})
function subject(a:Passenger,b:Passenger):Kind{
  const first=a.part.activity,second=b.part.activity
  if(first==='cup'&&second==='cup')return 'toast'
  if(first==='photo'&&second!=='photo')return 'photo'
  if(first==='watch'&&second!=='watch')return 'clock'
  return 'view'
}

const free=(q:Response,c:CompanyContext)=>!q.door&&!q.overheard&&(q.event==='idle'||q.time>6)&&
  (c.position!=='aisle'||Math.abs((c.z??-4.45)-q.z)>1.38)

// A silent exchange across a clear bench needs no voice, camera cut or
// special seat assignment. Each neighbour gets at most one per shift.
export class Moments {
  private pair?:[Response,Response]
  private tempo=1
  private next=14
  private readonly seen=new Set<number>()
  private readonly played=new Map<Kind,{at:number;count:number}>()

  clear(){
    this.stop()
    this.seen.clear()
    this.played.clear()
    this.next=14
  }

  stop(q?:Response){
    if(!this.pair||q&&!this.pair.includes(q))return
    for(const p of this.pair)p.moment=undefined
    this.pair=undefined
  }

  step(stage:ReadonlyMap<Fare,Passenger>,now:number,dt:number,c:CompanyContext,speed:number,busy:boolean){
    if(busy||c.quiet||c.reduced||c.position==='street')return this.stop()
    if(this.pair){
      const [a,b]=this.pair
      const time=a.moment!.time+this.tempo*dt
      if(time>=span||!free(a,c)||!free(b,c))return this.stop()
      a.moment!.time=b.moment!.time=time
      return
    }
    if(now<this.next||c.blocked||!(speed>2.5)||stage.size<2)return
    this.next=now+2.47
    const nearby=[...stage.values()].filter(p=>!p.leaving&&!p.part.voice&&!p.part.cane&&
      !p.member.ticket.guest&&p.part.activity!=='nap'&&!this.seen.has(p.part.id)&&
      p.member.rider.fig.sit>.96&&free(p.response,c))
    let best=0,choice:[Response,Response,Kind]|undefined
    for(const a of nearby)for(const b of nearby){
      const p=a.response,q=b.response
      if(p===q||p.z!==q.z)continue
      const kind=subject(a,b)
      const previous=this.played.get(kind)
      if(previous&&(previous.count>=3||now-previous.at<184))continue
      const score=(kind==='toast'?5:kind==='photo'?4:kind==='clock'?b.part.activity==='transfer'?3:2:1)-(previous?.62:0)
      if(score<=best)continue
      let clear=true
      for(const {response:r} of stage.values()){
        if(r.z===p.z&&(r.x-p.x)*(r.x-q.x)<0){clear=false;break}
      }
      if(!clear)continue
      choice=[p,q,kind]
      best=score
      this.tempo=.5*(a.part.tempo+b.part.tempo)
    }
    if(!choice)return
    const [a,b,kind]=choice
    this.next=now+59+((a.id*7+b.id*11)%14)
    this.played.set(kind,{at:now,count:(this.played.get(kind)?.count??0)+1})
    this.seen.add(a.id)
    this.seen.add(b.id)
    this.pair=[a,b]
    a.moment=note(kind,true,b)
    b.moment=note(kind,false,a)
  }
}

type Gaze=(x:number,y:number,z:number,weight:number)=>void

export function exchange(q:Response,m:Moment,aim:Gaze){
  const {time:t,lead,x,y,z}=m
  const beat=(first:number,last:number,rise=.4,fall=.57)=>smooth(first,first+rise,t)*smooth(last,last-fall,t)
  const w=beat(lead?0:.51,lead?6.48:6.66,.53,.92)
  const side=Math.sign(q.x-x)
  let check=0,show=0,toast=0,smile=0,lift=0,raise=0,lean=0,tilt=0
  aim(x,y,z,w)
  switch(m.kind){
    case 'photo':{
      // Find a face to show it to. After a smile comes back the owner
      // turns the print around to look at the same two faces again.
      if(lead){
        show=beat(1.08,4.93,.81,.93)
        smile=.48*beat(2.59,6.53,.94,.77)
        raise=.31*beat(.48,1.88)
        aim(q.x,1.36,q.z-.32,beat(4.57,6.54))
      }else{
        aim(x,1.583,z-.347,beat(1.51,4.16,.46,.54))
        lean=-.109*beat(1.64,4.37,.61,.7)
        tilt=.093*side*beat(2.37,4.27)
        smile=.63*beat(2.58,5.83,.37,1.1)
        lift=-.148*beat(4.04,4.79,.31,.37)
      }
      break
    }
    case 'clock':{
      // One wrist answers the question. Both glance up the aisle to
      // see how far they have got before trading a rueful nod.
      check=lead?beat(1.06,3.63,.54,.6):0
      if(!lead)aim(x,1.54,z-.34,beat(1.33,3.13))
      const wait=lead?.28:0
      aim(0,2.08,-5.91,beat(2.83+wait,4.74+wait,.55,.54))
      raise=.39*beat(lead?.31:.94,1.71)
      smile=.38*beat(4.18+wait,6.36)
      lift=-.159*beat(4.87+wait,5.69+wait,.35,.37)
      break
    }
    case 'toast':{
      const wait=lead?0:.82
      toast=beat(1.12+wait,3.79+wait,.79,.91)
      raise=.42*beat(.85+wait,2.56+wait)
      smile=.593*beat(1.45+wait,5.58+wait,.67,1.17)
      lift=.082*toast-.176*beat(2.17+wait,3.1+wait,.42,.44)
      tilt=.075*toast*side
      break
    }
    case 'view':{
      // A tilt of the chin picks out a roofline. Follow it along the
      // window, the second rider a little behind the first.
      const pane=Math.sign(lead?q.x:x)||side,wait=lead?0:.65
      const track=beat(1.42+wait,5.57+wait,.79,.95)
      aim(2.61*pane,2.71,q.z-2.53+2.31*smooth(1.65,5.71,t),track)
      raise=.56*beat(.59+wait,3.37+wait,.45,.92)
      lift=.137*beat(1.2+wait,2.41+wait,.57,.59)
      smile=.512*beat(2.38+wait,5.96+wait,1.04,.71)
      tilt=-.101*pane*track
    }
  }
  return {weight:w,check,show,toast,side,smile,lift,raise,lean,tilt}
}
