import * as T from 'three'
import {atBerth} from './interchange'
import {Builder} from '../core/builder'
import {Rng} from '../core/math'
import {facing,forms,frontage,shell,type Tower} from './canopy'
import {brass,floor,porcelain,silver} from './atrium'
import {pin,scatter,type Pin,type V} from './props'
import {trailing} from './ivy'
import type {Site} from './site'

const stairs=[
  [.128,.31,.492,.674,.856], [.18,.57,.83], [.23,.51,.74],
  [.13,.39,.68,.94], [.21,.48,.77], [.18,.43,.84],
]
const railings=[2,5,2,4,1,3]
const segments=30
const angle=Math.PI*2
const colors=[0x5e9145,0x6a995f,0x60903c,0x397156,0x496c33,0x94b960,0x226a4f]

function rise(key:number,base:number,u:number){
  switch(key){
    case 0:return base+(u-.5)*.182
    case 2:return base+.079*Math.cos(angle*u)
    case 4:return base+.039*Math.cos(angle*u*2)
    default:return base
  }
}

function reach(key:number,h:number,u:number,d:number,y=0):V{
  const [x,z]=shell(key,h,u*angle)
  const k=1+d/Math.max(.13,Math.hypot(x,z))
  return [x*k,h+y,z*k]
}

/** Three straight and three climbing garden sections. Changes of level
 * follow the same curve used by the paving, planting and parapets. */
export function gallery(key:number){
  const points:number[]=[],colors:number[]=[],indices:number[]=[]
  const material=key===1||key===4?brass:porcelain
  for(const base of stairs[key]){
    const rim=[
      [-.109,-.013,silver],[.081,-.0064,material],[.117,-.002,material],
      [.117,.003,0x44674a],[.082,.005,0x476543],[-.086,.002,0x4b694a],
    ]
    for(let k=0;k<rim.length-1;k++){
      const color=new T.Color(rim[k][2])
      for(let j=0;j<=segments;j++){
        const u=j/segments,h=rise(key,base,u)
        const i=points.length/3
        for(const [d,y] of [rim[k],rim[k+1]]){
          points.push(...reach(key,h,u,d,y))
          colors.push(color.r,color.g,color.b)
        }
        if(j<segments)indices.push(i,i+2,i+1,i+1,i+2,i+3)
      }
    }
  }
  // Horizontal sections keep the ribs narrow even when this template
  // is stretched over a 300 metre spire.
  const rods=railings[key]
  const frame=new T.Color(material)
  for(let i=0;i<rods;i++){
    const u=(i+.15)/rods
    for(let j=0;j<=16;j++){
      const h=j/16
      const [x,,z]=reach(key,h,u,.012)
      const offset=points.length/3
      for(let k=0;k<5;k++){
        const a=k*angle/5
        points.push(x+.027*Math.sin(a),h,z+.027*Math.cos(a))
        colors.push(frame.r,frame.g,frame.b)
        if(j===16)continue
        const first=offset+k,next=offset+(k+1)%5
        indices.push(first,next,first+5,first+5,next,next+5)
      }
    }
  }
  const gallery=new T.BufferGeometry()
  gallery.setAttribute('position',new T.Float32BufferAttribute(points,3))
  gallery.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  gallery.setIndex(indices)
  gallery.computeVertexNormals()
  return gallery
}

export function* terraces(site:Site,towers:Tower[]){
  const near=towers.filter(t=>t.side<=3)
  const vines:Pin[]=[],planters:Pin[]=[],plants:Pin[]=[]
  for(const [key,label] of forms.entries()){
    const banks:Pin[]=[]
    for(const t of near){
      if(t.form!==key)continue
      const {x,y,z,rx,rz,height,deck}=t
      const rng=new Rng(t.seed*119)
      banks.push(pin(x,y+deck,z,0,[rx*.93,height,rz*.93]))
      const tint=()=>new T.Color(rng.pick(colors))
      for(const base of stairs[key]){
        for(let j=0;j<19;j++){
          const u=j/19
          const h=rise(key,base,u)
          if(h*height>132)continue
          const [a,,b]=reach(key,h,u,.067)
          if(a*facing(t.side)<-.21)continue
          const ground=y+deck+height*(h+.003)
          if(rng.chance(.79)){
            const size=rng.range(.36,.769)
            plants.push(pin(x+a*rx*.93,ground,z+b*rz*.93,rng.range(0,angle),size,tint()))
          }
          if(h*height>72||rng.chance(.45))continue
          const [c,,d]=reach(key,h,u,.121)
          const yaw=Math.atan2(c,d)
          const w=rng.range(2.57,6.06)
          vines.push(pin(x+c*rx*.93,ground,z+d*rz*.93,yaw,[w,rng.range(2.33,4.69),1],tint()))
        }
      }
      const sign=facing(t.side),edge=frontage(t.side)
      const run=rz*1.29
      const n=Math.round(run/4.3)
      for(let j=0;j<n;j++){
        const w=run/n
        const at=z-run*.5+(j+.5)*w
        if(t.side===2&&Math.abs(at-z)<2)continue
        if(atBerth(t.side,t.block)&&Math.abs(at-z)<5.6+w*.5)continue
        if(t.form!==1&&j===n-1&&rng.chance(.64))continue
        const yaw=sign*Math.PI*.5
        planters.push(pin(edge-sign*.403,y+deck+.17,at,yaw,[w-.11,1,1]))
        plants.push(pin(edge-sign*.54,y+deck+.49,at,rng.range(0,angle),rng.range(.43,.809),tint()))
        if(rng.chance(.86)){
          vines.push(pin(edge+sign*.169,y+deck+.48,at,yaw,[w+.27,rng.range(1.97,4.18),1],tint()))
        }
      }
    }
    scatter(site,'Sky gardens • '+label,gallery(key),site.paint,banks,{far:462,mirror:true})
    yield
  }
  const bed=new Builder('indexed')
  bed.box(1,.501,1.06,floor,[0,.17,0])
  bed.box(1.014,.083,1.12,brass,[0,.41,0])
  bed.box(.958,.129,.976,0x4d783d,[0,.487,0])
  scatter(site,'Parapet planters',bed,site.paint,planters,{far:241})
  trailing(site,vines)
  return plants
}
