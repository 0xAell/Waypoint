import {clamp,lerp,Rng} from '../core/math'
import {elevation,latitude} from '../manhattan/line'
import type {Plateau} from './wastes'

export const wheelRadius=.473,trackWidth=1.158,axleGap=1.371,sampleSeconds=7.63
const ramp=3.689,turn=2*Math.PI,steps=192
const fields=[
  {home:-17.619,side:1,blocks:[95,92,90,86,82,77,75,73,69,67,62,58]},
  {home:139.21,side:1,blocks:[91,88,78,70,64]},
  {home:172.473,side:-1,blocks:[95,79,61]},
]

/** Survey loops occupy empty blocks, clear of vertical equipment,
 * cross-street queues and the bases of the natural arches. */
export function surveys(){
  const rng=new Rng(114726)
  return fields.flatMap(({home,side,blocks})=>blocks.map(block=>{
    const rx=home<0?rng.range(12.73,16.91):home>155?rng.range(9.6,12.47):rng.range(9.7,10.84)
    const rz=rx*rng.range(1.21,1.43)
    const x=home-side*rx,z=(latitude(block)+latitude(block+1))*.5
    const rate=rng.range(4.13,5.38)/rz
    const duration=turn/rate+ramp+sampleSeconds
    const offset=block===95&&side>0?duration-29.54:rng.next()*duration
    return {x,z,home,side,block,rx,rz,rate,offset,duration}
  }))
}

export type Survey=ReturnType<typeof surveys>[number]
type Ground=Plateau['height']
export function roadHeight(height:Ground,x:number,z:number){
  const y=height(x,z)
  return x<0?y:Math.max(elevation(z)+.17,y)
}

export function clearTrack(q:Survey,x:number,z:number,r:number){
  if(Math.abs(z-q.z)>q.rz+3+r)return true
  if(Math.abs(x-q.home)<5.54+r&&Math.abs(z-q.z)<4.18+r)return false
  const s=(x-q.x)/q.rx,t=(z-q.z)/q.rz
  return Math.abs(Math.sqrt(s*s+t*t)-1)*q.rx>2.26+r
}

export function trace(q:Survey,u:number){
  const {rx,rz,side}=q
  const c=Math.cos(u),s=Math.sin(u)
  const x=q.x+side*rx*c,z=q.z+side*rz*s
  const dx=-side*rx*s,dz=side*rz*c
  const v=Math.sqrt(dx*dx+dz*dz)
  const yaw=Math.atan2(dx,dz)
  const bend=-rx*rz/(v*v*v)
  return {x,z,yaw,v,c:dz/v,s:dx/v,bend}
}

type Axle={side:number;axle:number}
const hubs:Axle[]=[]
for(const side of [-1,1])for(const axle of [-1,0,1])hubs.push({side,axle})

function hub(p:ReturnType<typeof trace>,q:Axle){
  const u=q.side*trackWidth,d=q.axle*axleGap
  const x=p.x+p.c*u+p.s*d
  const z=p.z-p.s*u+p.c*d
  const yaw=p.yaw+Math.atan2(p.bend*d,1-p.bend*u)
  return {x,z,yaw}
}

/** Allow each tire to roll its own distance on a curve. A cumulative
 * table for each track also carries the angle through the dwell without
 * snapping the hub markings back to their starting positions. */
export function calibrate(q:Survey,ground:Plateau){
  const height=ground.height
  const paths=hubs.map(w=>{
    const path=new Float64Array(steps+1)
    let dx=0,dy=0,dz=0
    for(let i=0;i<=steps;i++){
      const {x,z}=hub(trace(q,turn*i/steps),w)
      const y=roadHeight(height,x,z)
      if(i)path[i]=path[i-1]+Math.hypot(x-dx,y-dy,z-dz)
      dx=x;dy=y;dz=z
    }
    return path
  })
  return {q,height,paths}
}

export type Circuit=ReturnType<typeof calibrate>

function contact(height:Ground,x:number,z:number,yaw:number){
  const dx=Math.sin(yaw),dz=Math.cos(yaw)
  let best=-Infinity
  for(let i=-5;i<=5;i++){
    const d=i*.2*wheelRadius
    const y=roadHeight(height,x+dx*d,z+dz*d)
    best=Math.max(best,y+Math.sqrt(Math.max(0,wheelRadius*wheelRadius-d*d)))
  }
  return best
}

export function bearing(q:Survey,time:number){
  const laps=Math.floor((time+q.offset)/q.duration)
  const age=time+q.offset-laps*q.duration
  const start=Math.max(0,age-sampleSeconds),end=q.duration-age
  const f=clamp(Math.min(start,end)/ramp,0,1)
  const throttle=f*f*(3-2*f)
  const count=ramp*f**3*(1-f*.5)
  const phase=f===1?(start-ramp*.5)*q.rate:start<end?count*q.rate:turn-count*q.rate
  const p=trace(q,phase)
  return {p,phase,laps,age,speed:throttle*q.rate*p.v}
}

export function patrol(plan:Circuit,time:number){
  const {height,paths}=plan
  const {p,phase,laps,age,speed}=bearing(plan.q,time)
  const j=phase*steps/turn
  const k=Math.min(steps-1,Math.floor(j))
  let y=0,du=0,dv=0
  const wheels=hubs.map(({side,axle},i)=>{
    const path=paths[i]
    const angle=(path[steps]*laps+lerp(path[k],path[k+1],j-k))/wheelRadius
    const w=hub(p,{side,axle})
    const floor=contact(height,w.x,w.z,w.yaw)
    y+=floor;du+=side*floor;dv+=axle*floor
    return {side,axle,...w,y:floor,angle}
  })
  // Least squares through all six contacts, with reserve spring travel
  // where a single contact climbs a rock higher than the fitted plane.
  const pitch=-Math.atan(dv/(4*axleGap))
  const roll=Math.atan(du/(6*trackWidth)*Math.cos(pitch))
  const sinZ=Math.sin(pitch),sinX=Math.sin(roll)*Math.cos(pitch)
  y=y/6+.51
  for(const w of wheels){
    const h=w.y+sinZ*w.axle*axleGap-sinX*w.side*trackWidth
    y=Math.max(y,h+.21)
  }
  return {x:p.x,y,z:p.z,yaw:p.yaw,pitch,roll,wheels,speed,age}
}
