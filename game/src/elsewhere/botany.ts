import {noise2,Rng} from '../core/math'
import {elevation} from '../manhattan/line'
import {onRamp} from './skyports'
import {nearBank,reservoirs} from './watershed'

interface Bed {
  x:number
  y:number
  z:number
  w:number
  d:number
  h:number
  tile:number
}

/** Each patch is cut to the narrowest part of a curved swath. Leave
 * two clear approaches at either end for people crossing the lock. */
export function beds(){
  const rows:Bed[]=[]
  const rng=new Rng(89320)
  for(const {lo,hi} of reservoirs){
    const length=hi-lo-5.11
    const count=Math.ceil(length/2.734)
    const d=length/count
    for(let j=0;j<count;j++){
      const z=lo+2.555+(j+.5)*d
      if(onRamp(z,d*.5))continue
      const left=Math.max(nearBank(z),nearBank(z-.5*d),nearBank(z+.5*d))+.973
      const right=-17.492
      const n=Math.max(1,Math.ceil((right-left)/2.469))
      const w=(right-left)/n
      for(let k=0;k<n;k++){
        const x=left+(k+.5)*w
        const water=noise2(x*.31,z*.157)
        const bloom=noise2(x*.419,z*.262-71.21)
        const height=.401+.71*water+.27*bloom
        const group=water<.32?0:bloom<.37?1:bloom<.64?2:3
        const tile=group*4+rng.int(0,3)
        rows.push({x,y:elevation(z)+.286,z,w,d,h:height,tile})
      }
    }
  }
  return rows
}

const colors=[0xffb65f,0xff6971,0xfef7c9,0xc09bf4,0xf9b8cf,0xf05186,0xdde9f8,0xff9037]

export function sprigs(rows:Bed[]){
  const blooms=[]
  const rng=new Rng(231688)
  for(const q of rows){
    const n=rng.next()
    const species=Math.floor(q.tile*.25)
    const total=n<.43?0:n<.723?1:n<.93?2:3
    for(let k=0;k<total;k++){
      const x=q.x+q.w*rng.range(-.41,.41)
      const z=q.z+q.d*rng.range(-.38,.38)
      const hue=colors[species*2+rng.int(0,1)]
      const yaw=rng.range(0,Math.PI*2)
      const h=q.h*rng.range(.57,1.147)
      blooms.push({x,y:elevation(z)+.277,z,yaw,h,hue})
    }
  }
  return blooms
}
