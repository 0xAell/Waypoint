import * as T from 'three'
import {drop} from './ground'
import type {Lot,Paint,Pin,World} from './world'

/** One small scene per intervening block. In a two-block gap, address
 * both slots by the northern one and alternate banks. A single-block
 * gap then automatically gets just one bank. Keep the approach to the
 * first stop open on the same side in every place. */
export function interludes(w:World,location:(lot:Lot)=>[depth:number,along:number,yaw:number]){
  const soil=w.setting.ground[0]
  const pins=w.row(p=>{
    if(p.feature())return
    const north=p.feature(3,-1),pair=p.i+(north?0:1)
    // Offset later gaps by the song without touching its random stream.
    const reverse=pair<94&&(pair*5+w.place.number)%13<6
    if(p.outer!==(north?reverse:!reverse))return
    const [depth,along,yaw]=location(p)
    return p.at(depth,along,1,-drop(soil),yaw)
  })
  // Keep a boat's rotation and mooring rigid. Bases with several feet
  // on land need the surveyed slope beneath the entire assembly.
  return w.assembly(soil==='sea'?pins:w.grade(pins),118)
}

interface Weave {
  length:number
  stripes:number[]
  pigment:T.Material
  band:Paint
  fringe:Paint
  angle:(w:World,phase:number,joint:number,item:number)=>number
}

/** Each row bends around its horizontal seam. Advancing by the rotated
 * length keeps adjacent rows joined and the free end on the last row,
 * even when the player jumps straight into the middle of a gust. */
export function drape(w:World,name:string,anchors:Pin[],weave:Weave){
  const {length,stripes,pigment,band,fringe,angle}=weave
  const n=stripes.length,tints=stripes.map(c=>new T.Color(c))
  const rows=anchors.flatMap(p=>tints.map(tint=>({...p,tint})))
  function bend(w:World,o:T.Object3D,f:number,j:number,item:number){
    let y=0,z=0
    for(let k=0;k<j;k++){
      const a=angle(w,f,k,item)
      y-=length*Math.cos(a)
      z+=length*Math.sin(a)
    }
    o.position.set(0,y,z)
    o.rotation.x=-angle(w,f,j,item)
  }
  w.piece(name,rows,band,{cast:false,pigment,motion:(w,o,f,i)=>bend(w,o,f,i%n,Math.floor(i/n))})
  w.piece(name+' · fringe',anchors,fringe,{cast:false,pigment,motion:(w,o,f,i)=>bend(w,o,f,n,i)})
}
