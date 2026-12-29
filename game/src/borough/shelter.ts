import {Colliders,type Box} from '../world/colliders'
import type {Route} from '../world/route'
import {remember} from './rest'

// The mast marks the same berth on every run. A shallow roof leaves room
// to pass behind the seat and open a shop door on a narrow Madison block.
export const shelter={mast:7.26,offset:.59,centre:7.14,radius:2.79,front:1.06,back:2.11,seat:1.79}
export const casePlate={z:shelter.centre-1.337,y:1.727,w:1.846,h:1.154}
interface Panel {
  index:number;x:number;z:number;yaw:number;w:number;h:number;level:number
}
const panels=new WeakMap<Box,Panel>()

// Match the mast's two reading faces and the glass case. This also
// supplies an accessible text equivalent for the fine print on phones.
export function timetableAt(col:Colliders,x:number,z:number,yaw:number,pitch:number){
  for(const box of col.near(x,z,2.36)){
    const panel=panels.get(box)
    if(!panel)continue
    const face=yaw-panel.yaw,facing=Math.cos(face)
    if(Math.abs(facing)<.49)continue
    const dx=x-panel.x,dz=z-panel.z,s=Math.sin(panel.yaw),c=Math.cos(panel.yaw)
    const reach=(dx*s+dz*c)/facing
    if(reach<.23||reach>2.31)continue
    if(Math.abs(dx*c-dz*s-reach*Math.sin(face))>panel.w*.5+.122)continue
    if(Math.abs(1.636+reach*Math.tan(pitch)-panel.level)>panel.h*.5+.111)continue
    return panel.index
  }
}

export function platforms(route:Route){
  const col=new Colliders(),a=shelter
  for(const [index,s] of route.stops.entries()){
    const p=route.at(s),q=route.offset(s+a.mast,p.hw+a.offset)
    const angle=Math.atan2(-p.tx,-p.tz),c=Math.cos(angle),r=Math.sin(angle)
    const bar=(u:number,z:number,hx:number,hz:number)=>{
      const b:Box={x:q.x+u*c+z*r,z:q.z-u*r+z*c,hx,hz,yaw:angle}
      col.add(b)
      return b
    }
    const pole=bar(0,0,.16,.1)
    panels.set(pole,{index,x:q.x,z:q.z,yaw:angle,w:.28,h:.739,level:1.46})
    const rear=bar(a.back,a.centre,.08,a.radius),z=casePlate.z-a.centre
    panels.set(rear,{index,x:rear.x+r*z,z:rear.z+c*z,yaw:angle+Math.PI*.5,w:casePlate.w,h:casePlate.h,level:casePlate.y})
    remember(bar(a.seat,a.centre,.26,2.4),angle-Math.PI*.5,.553,2.4,.26,true)
    for(const d of [-1,1])bar(a.front,a.centre+d*a.radius,.05,.05)
  }
  return col
}
