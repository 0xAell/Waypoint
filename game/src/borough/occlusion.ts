import * as T from 'three'
import type {Entry} from './addresses'
import type {Fixture} from './rooms'
import {smooth} from '../core/math'

const afternoon=new T.Vector3(-88,83,-60)
/** Metres of throw per metre of height. Local +Z faces the street and
 * the texture's second axis points into the room. */
export function daylight(e:Entry,solar?:T.Vector3,out=new T.Vector3()){
  const s=solar&&solar.y>0?solar:afternoon
  return out.set((s.x*e.nz-s.z*e.nx)/s.y,1,(s.x*e.nx+s.z*e.nz)/s.y)
}

export interface Block {
  u:number; d:number; hx:number; hz:number; h:number
}

/** Small floor plan per active room. Red stores proximity occlusion, green
 * sunlight, blue lamp transmission and alpha local occluder height. The
 * swept silhouette is the Minkowski sum of a box and its cast shadow. */
export function occlusion(e:Entry,pieces:Fixture[],damage:number,host:{u:number;d:number},
  lamps:T.Vector3[],sun:T.Vector3,small:boolean,target?:T.DataTexture,piles?:readonly Block[],mode:'room'|'sun'='room'){
  const pixels=small?11:19
  const extent=(m:number)=>Math.max(48,Math.min(small?112:192,Math.ceil(m*pixels/8)*8))
  const w=extent(e.width),h=extent(e.depth)
  const tx=e.width/w,tz=e.depth/h
  const map=target?target.image.data as Uint8Array:new Uint8Array(w*h*4)
  const sunOnly=target&&mode==='sun'
  if(sunOnly){
    for(let k=1;k<map.length;k+=4)map[k]=255
  }else for(let k=0;k<map.length;k+=4){
    map[k]=255;map[k+1]=255;map[k+2]=255;map[k+3]=0
  }
  function cast(b:Block,sx:number,sz:number,channel:number,strength:number,blur:number){
    const length=Math.hypot(sx,sz)
    const nx=length?sz/length:0,nz=length?-sx/length:0
    const px=b.u+sx*.5+e.width*.5,pz=b.d+sz*.5
    const rx=b.hx+Math.abs(sx)*.5,rz=b.hz+Math.abs(sz)*.5
    const radius=Math.abs(nx)*b.hx+Math.abs(nz)*b.hz
    const x0=Math.max(0,Math.floor((px-rx-blur)/tx)),x1=Math.min(w,Math.ceil((px+rx+blur)/tx))
    const z0=Math.max(0,Math.floor((pz-rz-blur)/tz)),z1=Math.min(h,Math.ceil((pz+rz+blur)/tz))
    const level=Math.min(255,Math.round(b.h*96))
    for(let j=z0;j<z1;j++){
      const z=(j+.5)*tz-pz,az=Math.abs(z)-rz
      let k=(j*w+x0)*4
      for(let i=x0;i<x1;i++,k+=4){
        const x=(i+.5)*tx-px
        const ax=Math.abs(x)-rx
        const dist=length?Math.max(ax,az,Math.abs(x*nx+z*nz)-radius):
          ax>0&&az>0?Math.sqrt(ax*ax+az*az):Math.max(ax,az)
        if(dist>=blur)continue
        if(channel===0){
          const ambient=.47*smooth(-.082,.139,dist)+.53*smooth(-.09,blur,dist)
          map[k]=Math.min(map[k],255*(1-strength*(1-ambient)))
          if(dist<.04)map[k+3]=Math.max(map[k+3],level*(1-smooth(-.028,.04,dist)))
        }else{
          const fall=smooth(-blur,blur,dist)
          map[k+channel]*=1-strength*(1-fall)
        }
      }
    }
  }

  function block(b:Block,weight:number){
    if(sun.z>.05)cast(b,-sun.x*b.h,sun.z*b.h,1,.94,.035+.038*b.h)
    if(sunOnly)return
    cast(b,0,0,0,weight,.293+b.h*.12)
    // Two closest fittings provide a short, overlapping penumbra. More
    // distant lamps still contribute through the shader's ambient term.
    let a:T.Vector3|undefined,c:T.Vector3|undefined
    let dist=Infinity,second=Infinity
    for(const p of lamps){
      const dx=p.x-b.u,dz=p.z+b.d
      const q=dx*dx+dz*dz
      if(q<dist){c=a;second=dist;a=p;dist=q}
      else if(q<second){c=p;second=q}
    }
    const project=(p:T.Vector3,dist:number,light:number)=>{
      const k=Math.min(b.h/(p.y-b.h*.39),1.64/Math.max(.001,Math.sqrt(dist)))
      cast(b,(b.u-p.x)*k,(b.d+p.z)*k,2,light,.127+.123*b.h)
    }
    if(a)project(a,dist,.412*weight)
    if(c)project(c,second,.241*weight)
  }
  for(const p of pieces){
    if(damage&p.bit)continue
    const legged=p.part==='table'||p.part==='seat'||p.part==='cart'||p.part==='stand'
    block(p,legged?.469:.743)
  }
  // The broken stock has small, separate contact patches on the floor.
  // None of these low fragments casts the tall cabinet's sun shadow.
  if(piles&&!sunOnly)for(const p of piles){
    cast(p,0,0,0,Math.min(.598,.311+p.h),.087)
    cast(p,0,0,2,.081,.056)
  }
  block({u:host.u,d:host.d,hx:.174,hz:.106,h:1.72},.661)
  const texture=target??new T.DataTexture(map,w,h,T.RGBAFormat)
  texture.generateMipmaps=true
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}
