import {clamp,wrapAngle} from '../core/math'
import type {Box} from '../world/colliders'
import type {Point} from './addresses'
import type {Endgame} from './endgame'

interface Bench {
  yaw:number
  height:number
  half:number
  depth:number
  stop:boolean
  pads?:number
  table?:{angle:number;board:Endgame}
}
const seats=new WeakMap<Box,Bench>()

// The same box keeps a walking person out of a bench and gives the use
// action the actual front edge, span and seat height.
export function remember(box:Box,yaw:number,height:number,half:number,depth:number,stop=false,table?:Bench['table']){
  seats.set(box,{yaw,height,half,depth,stop,table})
}

export const cushions=(width:number)=>Math.max(1,Math.round(width/.719))
export const cushionSpan=(width:number)=>(width-.189)/cushions(width)
export function rememberChair(box:Box,side:number,stool:boolean){
  seats.set(box,{yaw:box.yaw-Math.PI*.5*Math.sign(side),height:stool?.5:.448,half:box.hz,depth:box.hx,
    stop:false,pads:stool?1:cushions(box.hz*2)})
}

export interface Rest {
  foot:Point
  eye:Point
  yaw:number
  height:number
  stop:boolean
  indoor?:string
  chess?:Endgame
  settled:boolean
}

export function seat(box:Box,here:Point,heading:number):Rest|undefined{
  const data=seats.get(box)
  if(!data)return
  const {height,half,depth,stop,table}=data
  const chess=table!==undefined
  // Approach the stool from either side. The table itself is too close
  // to the stool to stand between them.
  const yaw=chess&&Math.cos(heading-data.yaw)<0?data.yaw+Math.PI:data.yaw
  const c=Math.cos(yaw),s=Math.sin(yaw),facing=Math.cos(heading-yaw)
  if(facing<.416)return
  const x=here.x-box.x,z=here.z-box.z
  const u=x*c-z*s,d=x*s+z*c
  if(d<depth+.245||d>depth+1.53||Math.abs(u)>half+.39)return
  const line=u-(d-.09)*Math.sin(heading-yaw)/facing
  if(Math.abs(line)>half+.146)return
  let place=clamp(line,-half+.236,half-.236)
  if(data.pads){
    const span=cushionSpan(2*half)
    const centre=(data.pads-1)*.5
    const index=clamp(Math.round(place/span+centre+1e-6),0,data.pads-1)
    place=(index-centre)*span
  }
  if(Math.hypot(place-u,d-depth)>1.732)return
  const at=(v:number)=>({x:box.x+c*place+s*v,z:box.z-s*place+c*v})
  return {foot:at(depth+.339),eye:at(chess?.009:.096),yaw:wrapAngle((table?.angle??yaw)+Math.PI),
    height:height+.73,stop,chess:table?.board,settled:false}
}
