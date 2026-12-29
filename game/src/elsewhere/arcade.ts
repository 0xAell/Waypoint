import {Rng} from '../core/math'
import {elevation} from '../manhattan/line'
import {atBerth} from './interchange'
import {facing,frontage,type Tower} from './canopy'

export const brands=[
  'ORBITAL TEA','MINT GARDEN','PAPER LANE','LILY WORKS',
  'CRESCENT','DAYMARK','PORCELAIN','GALLERY EAST',
  'NIGHT READING','CIRRUS CYCLES','PEBBLE','PETAL PRESS',
  'THE ORRERY','MOSS & MINT','QUILL HOUSE','LITTLE SOL',
  'FAR HARBOR','ORCHARD SIX','PORTE 5','WATER ATLAS',
  'FIRST LIGHT','AVENUE AIR','MICA','STUDIO SPRING',
]
export interface Suite {
  tower:Tower
  x:number
  y:number
  z:number
  yaw:number
  w:number
  id:number
  portal:number
}

/** Keep the flat fronts of the curved foundations for storefronts.
 * On the west side of Madison the centre is a structural bay. */
export function concourse(towers:Tower[]){
  const result:Suite[]=[]
  for(const tower of towers){
    const t=tower
    if(t.side>3)continue
    const rng=new Rng(2+t.seed*173)
    const sign=facing(t.side)
    const x=frontage(t.side)-sign*1.07
    const yaw=sign*Math.PI*.5
    const id=(t.block*13+t.side*3)%brands.length
    const add=(x:number,z:number,yaw:number,w:number,id:number)=>{
      const portal=rng.int(0,2)
      result.push({tower,x,y:elevation(z)+.17,z,yaw,w,id,portal})
    }
    const end=(t.rz-1.07)*.712
    const station=atBerth(t.side,t.block)
    const gap=station?4.86:t.side===2?2.23:rng.range(.21,2.89)
    const w=Math.min(end-gap,15.79)
    if(!station&&t.side!==2&&t.height>122&&rng.chance(.61)){
      add(x,t.z+rng.range(-3.31,3.31),yaw,rng.range(11.2,15.87),id)
    }else{
      add(x,t.z-gap-w*.5,yaw,w,id)
      add(x,t.z+gap+w*.5,yaw,w,(id+7+t.side)%brands.length)
    }
    for(const s of [-1,1]){
      if(![96,79,78,58,59].includes(t.block)&&rng.chance(.47))continue
      add(t.x+rng.range(-2.12,2.13),t.z+s*(t.rz-1.07),s===1?0:Math.PI,rng.range(8.48,14.71),
        (id+16+s)%brands.length)
    }
  }
  return result
}
