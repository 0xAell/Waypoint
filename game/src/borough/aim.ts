import {clamp} from '../core/math'
import {at,local,type Point} from './addresses'
import {elevationOf} from './awning'
import type {Room,Fixture} from './rooms'
import {bent,canopy} from './journal'

export type Contact=Point&{y:number;face?:{nx:number;nz:number;span:number}}
export interface View {eye:Point;level:number;s:number;c:number;slope:number}
export interface Aim {contact:Contact;trim?:number;miss?:boolean}

// The sign over the door may project over a metre. Trace to its underside
// before checking the plane of the glazing. Aiming past its outer edge at
// the sky should never silently destroy the pane underneath it.
export function entrance(r:Room,v:View,inside:boolean,bits:number){
  const e=r.entry,{s,c,eye,slope}=v
  const {u,d}=local(e,eye),into=e.nx*s+e.nz*c
  if(inside?into>-.22:into<.22)return
  if(Math.abs(d)>2||Math.abs(u)>e.width*.5+.5||(!inside&&d>.01))return
  const across=c*e.nx-s*e.nz
  const {y,caption,overhang}=elevationOf(e)
  const height=v.level+1.636-e.y
  let t=-d/into,h=height+t*slope
  let trim:number|undefined,miss=h<-.07||h>y+.018
  if(!inside&&h>=y-.029&&slope>.03){
    const lip=clamp((caption-height)/slope,0,t)
    const z=d+lip*into
    if(z>=-overhang-.073){
      trim=canopy
      t=lip
      h=caption
      miss=false
    }
  }
  const x=u+t*across
  const panel=r.leaves.find(q=>Math.abs(x-q.u)<=q.w*.5+.06)
  if(!panel)return
  if(!trim&&Math.abs(Math.abs(x)-r.leaves[0].w*.5)<.066)trim=bent
  const contact={...at(e,x,d+t*into),y:e.y+h}
  return {room:r,panel,broken:!!(bits&(trim??panel.bit)),aim:{contact,trim,miss}}
}

// Accessible selection tolerates a slight miss on a small object. Put the
// impact on the closest surface of its oriented box in that case.
export function fixtureContact(p:Fixture,floor:number,v:View){
  const s=Math.sin(p.yaw),c=Math.cos(p.yaw)
  const dx=v.eye.x-p.x,dz=v.eye.z-p.z
  const x=dx*c-dz*s,z=dx*s+dz*c
  const u=-v.s*c+v.c*s,d=-v.s*s-v.c*c
  const slab=(h:number,x:number,u:number,side:number)=>Math.abs(u)<.00001?
    (Math.abs(x)<=h?side:-side)*Infinity:(side*Math.sign(u)*h-x)/u
  const near=Math.max(0,slab(p.hx,x,u,-1),slab(p.hz,z,d,-1))
  const far=Math.min(slab(p.hx,x,u,1),slab(p.hz,z,d,1))
  const depth=near<=far?near:Math.max(0,-x*u-z*d)
  const px=clamp(x+u*depth,-p.hx,p.hx),pz=clamp(z+d*depth,-p.hz,p.hz)
  // Keep the plane of the surface we actually reached. A shelf end
  // is often perpendicular to both the window and the long edge.
  const side=p.hx-Math.abs(px)<p.hz-Math.abs(pz)
  const dir=Math.sign(side?px:pz)||1
  const face=side?{nx:c*dir,nz:-s*dir,span:p.hz}:{nx:s*dir,nz:c*dir,span:p.hx}
  return {x:p.x+px*c+pz*s,z:p.z-px*s+pz*c,face,
    y:clamp(v.level+1.636+depth*v.slope,floor+.084,floor+p.h*.966)}
}
