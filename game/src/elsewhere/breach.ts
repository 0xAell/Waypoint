import {clamp01,lerp,Rng} from '../core/math'
import {elevation} from '../manhattan/line'
import {blocks,channels,shore,slip} from './surface'
import {seaLevel,seaState} from './water'

export type Leap={
  x0:number;z0:number;x1:number;z1:number
  flight:number;start:number;period:number
  size:number;ink:number;turn:number
}
type Footprint={x:number;z:number;r:number}
export const gravity=6.83

/** A whole flight and its two crowns of spray must clear the causeway
 * and every basalt shelf. Check the nearest point along the swept arc. */
export function grounds(reefs:Footprint[]){
  const rng=new Rng(37195)
  const out:Leap[]=[]
  for(const side of [-1,1]){
    let after=side<0?58:57
    const east=side>0
    const bank=east?channels[1][0]:shore('tide').left
    for(const {i,z,a,b} of blocks()){
      if(i<after)continue
      const nearby=reefs.filter(p=>Math.abs(p.z-z)<p.r+41&&Math.abs(p.x-bank)<p.r+59)
      const half=Math.min(22.7,(b-a)*.5-slip-7.83)
      const dir=side*(rng.chance(.76)?-1:1)
      const z0=z-dir*half,z1=z+dir*half
      const dz=z1-z0
      for(let attempt=0;attempt<18;attempt++){
        const margin=attempt>12&&east?rng.range(19,36):rng.range(8.68,13.68)
        const s=bank+side*margin
        const far=s+side*(attempt<8?rng.range(5.61,12.19):rng.range(1.41,5.41))
        const [x0,x1]=rng.chance(.67)?[far,s]:[s,far]
        const dx=x1-x0
        if(nearby.some(p=>{
          const k=clamp01((dx*(p.x-x0)+dz*(p.z-z0))/(dx*dx+dz*dz))
          return (p.x-x0-k*dx)**2+(p.z-z0-k*dz)**2<(p.r+8.96)**2
        }))continue
        const height=Math.max(rng.range(14.76,17.11),elevation(z)-seaLevel+rng.range(5.31,8.14))
        const flight=Math.sqrt(height*8/gravity)
        const period=rng.range(18.74,28.81)
        const start=rng.range(0,period)
        const ink=rng.next(),turn=rng.pick([-1,1])
        out.push({x0,z0,x1,z1,flight,start,period,ink,turn,size:1})
        if(rng.chance(.76)){
          const offset=side*rng.range(.69,1.41)
          out.push({x0:x0+offset,z0,x1:x1+offset,z1,flight:flight*.939,period,
            start:start+rng.range(1.51,1.92),ink:ink*.81,turn:-turn,size:rng.range(.58,.74)})
        }
        after=i+rng.int(2,3)
        break
      }
    }
  }
  return out
}

/** Sample the surface at the moments of actual takeoff and return.
 * Horizontal momentum is conserved in air. The launch speed adapts to
 * the difference between the two wave heights. +Z is nose forward. */
export function breach(q:Leap,seconds:number){
  const {x0,x1,z0,z1,period,start,flight}=q
  const t0=start+Math.floor((seconds-start+.73)/period)*period
  const age=seconds-t0
  if(age>flight+4.51)return null
  const head=seaState(x0,z0,t0).height,tail=seaState(x1,z1,t0+flight).height
  const x=lerp(x0,x1,age/flight),z=lerp(z0,z1,age/flight)
  const y=lerp(head,tail,age/flight)+.5*gravity*age*(flight-age)
  const rise=(tail-head)/flight+gravity*(flight*.5-age)
  const yaw=Math.atan2(x1-x0,z1-z0)
  const pitch=-Math.atan2(rise,Math.hypot(x1-x0,z1-z0)/flight)
  const bank=q.turn*(.17+.69*Math.cos(2.46*age/flight))+.071*Math.sin(6.71*age)
  return {x,y,z,yaw,pitch,bank,age,head,tail}
}
