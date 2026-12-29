import * as T from 'three'

// The aperture is shared by the distant canvas, the recessed sash at
// street level and the fracture underneath a hit. UVs repeat every three
// storeys, including the half-storey that sits below grade.
export const head=31
export const units=(tile:number)=>tile>11?4:3
export const breadth=(tile:number)=>tile>11?.85:tile%3===0?.75:.52
export const drop=(tile:number)=>97+tile%3*8
export const brickwork=(tile:number)=>tile===1||tile===3||tile===5||tile===8||tile===10||tile===15
export const storeys=(h:number,tile:number)=>Math.max(1,Math.round(h/(tile>11?3:3.35)))
export function cornice(h:number,floors:number){
  const rise=h/floors
  return {lower:rise+.133,upper:h-rise}
}
const fract=(n:number)=>n-Math.floor(n)

export function sash(tile:number,u:number,v:number){
  if(tile>=16)return false
  const y=fract((1-v)*3)*512/3
  return Math.abs(fract(u*units(tile))-.5)<breadth(tile)*.5&&y>=head&&y<head+drop(tile)
}

// A run of sash windows is one four-cornered surface in both the survey
// and the horizon. Carry metres per repeat and the direction of increasing
// U. Computing them per fragment from world positions loses precision on
// the northern blocks, three kilometres from the origin.
export function measureFaces(g:T.BufferGeometry,lots?:number[]){
  const {position:p,uv,tile}=g.attributes
  const q=new T.Int16BufferAttribute(new Int16Array(p.count*4),4,true)
  for(let i=0;i<p.count;i++){
    if(tile.getX(i)>=16)continue
    const dx=p.getX(i+1)-p.getX(i),dz=p.getZ(i+1)-p.getZ(i)
    const w=Math.hypot(dx,dz),h=p.getY(i+2)-p.getY(i)
    const sx=w/(uv.getX(i+1)-uv.getX(i))/16
    const sy=h/(uv.getY(i+2)-uv.getY(i))/16
    for(let k=i;k<=i+3;k++)q.setXYZW(k,sx,sy,dx/w,dz/w)
    i+=3
  }
  g.setAttribute('course',q)
  g.setAttribute('house',new T.Uint16BufferAttribute(lots??new Uint16Array(p.count),1))
}
