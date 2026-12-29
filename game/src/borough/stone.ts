import {clamp} from '../core/math'
import {lots,type Point} from './addresses'

export interface Scar {edge:number;cm:number;tier:number;height:number}
export interface Spot extends Point, Scar {id:number;nx:number;nz:number}

// A mark lives in centimetres along and above a surveyed face. It follows the
// original wall even when both its parent chunk and the room unload.
export function wall(id:number,edge:number){
  const {outline,entry}=lots[id]
  const a=outline[edge],b=outline[(edge+1)%outline.length]
  if(!a||!b||entry.landmark)return
  const length=Math.hypot(b.x-a.x,b.z-a.z)
  if(length<.56)return
  const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length
  const offset=(p:Point)=>(p.x-a.x)*dx+(p.z-a.z)*dz
  const point=(s:number)=>({x:a.x+dx*s,z:a.z+dz*s,nx:dz,nz:-dx})
  function limit(metres:number){
    let left=0,right=length
    if(edge===entry.edge){
      const door=offset(entry)
      if(metres<door)right=door-entry.width*.5
      else left=door+entry.width*.5
    }
    if(right-left<.56||metres<left-.04||metres>right+.04)return
    return Math.round(100*clamp(metres,left+.24,right-.24))
  }
  return {offset,point,limit}
}

export function readScar(id:number,row:unknown):Scar|undefined{
  if(!Array.isArray(row)||(row.length!==3&&row.length!==4)||!row.every(Number.isInteger))return
  const [edge,cm,tier,height=121]=row
  if(height<17||height>263||tier<1||tier>3||wall(id,edge)?.limit(cm*.01)!==cm)return
  return {edge,cm,tier,height}
}

export function chip(id:number,edge:number,p:Point,marks:readonly Scar[],rise=1.21):Spot|undefined{
  const w=wall(id,edge)
  if(!w)return
  const cm=w.limit(w.offset(p))
  if(cm===undefined)return
  const prior=marks.find(q=>q.edge===edge&&Math.abs(q.cm-cm)<89)
  const mark=prior??{edge,cm,tier:0,height:Math.round(clamp(rise*100,17,263))}
  return {...w.point(mark.cm*.01),id,...mark}
}
