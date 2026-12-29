import {tau,type V} from './world'

/** The rear axle follows a crossing at two different levels. H crosses
 * the grade smoothly under the flyover. A point away from the centre
 * line is projected to its own lane before sampling the suspension. */
const a=22.171,c=7.493,h=3.719,y=8.817
export const axle=1.613,track=.913,radius=.381,roadHalf=2.939
export const top=(q:number)=>y+h*Math.cos(q)

export function deck(q:number,r=0,above=0):V{
  const dx=a*Math.cos(q),dz=2*c*Math.cos(q*2),d=Math.hypot(dx,dz)
  return [a*Math.sin(q)-r*dz/d,top(q)+above,c*Math.sin(2*q)+r*dx/d]
}

const station=(q:number,guess:number,x:number,z:number)=>{
  let t=q+guess
  for(let step=0;step<6;step++){
    const X=a*Math.sin(t),Z=c*Math.sin(2*t),dx=a*Math.cos(t),dz=2*c*Math.cos(2*t)
    const numerator=(X-x)*dx+(Z-z)*dz
    const denominator=dx*dx+dz*dz-(X-x)*X-4*(Z-z)*Z
    t-=Math.max(-.29,Math.min(.29,numerator/Math.max(1,denominator)))
  }
  return t
}
const samples=1024
const table=Array.from({length:4},()=>new Float64Array(samples+1))

export class Hub {
  x=0;y=0;z=0
  steer=0
  roll=0
  station=0
  constructor(readonly index:number){}
  update(q:number,x:number,z:number,v:number,turn:number,dx:number,dz:number){
    const along=this.index>=2?2*axle:0,side=this.index%2?track:-track
    this.x=x+along*dx-side*dz
    this.z=z+along*dz+side*dx
    this.station=station(q,along/v,this.x,this.z)
    this.y=top(this.station)+radius
    const forward=v-turn*side,across=turn*along
    this.steer=-Math.atan2(dz*forward+dx*across,dx*forward-dz*across)
    // Roll around the common axle. Each wheel owns a different length
    // table because the inside and outside tyres take different paths.
    const times=q/tau,lap=Math.floor(times)
    const offset=(times-lap)*samples,i=Math.min(samples-1,Math.floor(offset))
    const path=table[this.index]
    const arc=path[samples],d=path[i],e=path[i+1],s=offset-i
    const prior=i===0?path[samples-1]-arc:path[i-1]
    const after=i===samples-1?path[1]+arc:path[i+2]
    const cubic=d+(e-d)*s*s*(3-2*s)+.5*s*(1-s)*((e-prior)*(1-s)-(after-d)*s)
    this.roll=-(lap*arc+cubic)/radius
  }
}

export class SaloonPose {
  x=0;y=0;z=0
  yaw=0;pitch=0
  readonly hubs=[new Hub(0),new Hub(1),new Hub(2),new Hub(3)]
  update(q:number){
    if(!ready){
      ready=true
      lengths()
    }
    const x=a*Math.sin(q),z=c*Math.sin(2*q)
    const dx=a*Math.cos(q),dz=2*c*Math.cos(2*q),v=Math.hypot(dx,dz)
    const turn=(x*dz-4*z*dx)/(v*v)
    for(const hub of this.hubs)hub.update(q,x,z,v,turn,dx/v,dz/v)
    const rear=top(q),front=(this.hubs[2].y+this.hubs[3].y)*.5-radius
    this.x=x+dx/v*axle
    this.z=z+dz/v*axle
    this.y=(rear+front)*.5+.017
    this.yaw=-Math.atan2(dz,dx)
    this.pitch=Math.atan2(front-rear,2*axle)
  }
}

function lengths(){
  let one=new SaloonPose(),two=new SaloonPose()
  one.update(0)
  for(let i=1;i<=samples;i++){
    two.update(i*tau/samples)
    for(let k=0;k<4;k++){
      const p=one.hubs[k],q=two.hubs[k]
      const length=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)
      table[k][i]=table[k][i-1]+length
    }
    const next=one
    one=two
    two=next
  }
}
let ready=false
