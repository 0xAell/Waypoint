import {clamp,lerp} from '../core/math'
import {latitude,width} from '../manhattan/line'
import {parkRoads} from './surface'

interface Round {
  north:number
  south:number
  start:number
  end:number
}

function course(south:number,north:number):Round{
  return {
    north:latitude(north),south:latitude(south),
    start:latitude(north)+width(north)+22.4,
    end:latitude(south)-width(south)-22.4,
  }
}

export const routesThroughPark=parkRoads.slice(1).map((i,j)=>course(parkRoads[j],i))
const extension=course(57,59)

/** Two sides of a bridle path and a pair of half circles. Ease the lateral
 * derivative into the turn so the horse can enter it without a jerk. */
export function margins(z:number){
  const {start,end}=routesThroughPark.find(s=>z>=s.north&&z<=s.south)??extension
  const center=clamp(z,start,end)
  const t=Math.min(1,Math.min(center-start,end-center)/6)
  const u=center+(center>(start+end)*.5?1:-1)*6*t*(1-t)**2
  const outer=-51+1.34*Math.sin(.027*u)
  const inner=-23.3-4.89*Math.cos(.023*u)
  return {center,outer,inner}
}

export function trackDistance(x:number,z:number,profile=margins(z)){
  const {center,outer,inner}=profile
  return Math.abs(Math.hypot(x-.5*(outer+inner),z-center)-.5*(inner-outer))
}

/** The wheel angle and hoof phase advance by distance travelled, including
 * around the return bends. Keep one metre-spaced table per carriage road. */
export function carriageTrack({start,end}:Round){
  type Point={x:number;z:number;t:number}
  const points:Point[]=[]
  let length=0
  const plot=(x:number,z:number)=>{
    const p=points[points.length-1]
    if(p)length+=Math.hypot(p.x-x,p.z-z)
    points.push({x,z,t:length})
  }
  const steps=Math.ceil(end-start)
  for(const southbound of [true,false]){
    const a=southbound?start:end,b=southbound?end:start
    for(let i=0;i<steps;i++){
      const z=lerp(a,b,i/steps)
      const {inner,outer}=margins(z)
      plot(southbound?inner:outer,z)
    }
    const {inner,outer}=margins(b)
    const radius=(southbound?.5:-.5)*(inner-outer)
    const x=.5*(inner+outer)
    for(let i=0;i<48;i++){
      const angle=Math.PI*i/48
      plot(x+radius*Math.cos(angle),b+radius*Math.sin(angle))
    }
  }
  const last=points.length
  plot(points[0].x,points[0].z)
  const directions=points.map((_,i)=>{
    const a=points[(i+last-1)%last],b=points[(i+1)%last]
    const dx=b.x-a.x,dz=b.z-a.z
    const inv=1/Math.hypot(dx,dz)
    return {dx:dx*inv,dz:dz*inv}
  })
  const at=(distance:number)=>{
    const t=((distance%length)+length)%length
    let i=0,j=last
    while(j-i>1){
      const k=(i+j)>>1
      if(t>=points[k].t)i=k
      else j=k
    }
    const a=points[i],b=points[j],f=(t-a.t)/(b.t-a.t)
    const dx=lerp(directions[i].dx,directions[j].dx,f)
    const dz=lerp(directions[i].dz,directions[j].dz,f)
    const inv=1/Math.hypot(dx,dz)
    return {x:lerp(a.x,b.x,f),z:lerp(a.z,b.z,f),dx:dx*inv,dz:dz*inv}
  }
  return {length,at}
}
