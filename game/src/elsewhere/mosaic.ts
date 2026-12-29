import * as T from 'three'
import {Builder} from '../core/builder'
import {elevation,FIFTH,half,MADISON} from '../manhattan/line'
import {brass,charcoal,silver} from './atrium'
import {stations} from './interchange'
import {pin,scatter,type Pin} from './props'
import type {Site} from './site'

function onGrade(x:number,z:number,yaw:number,y:number,r=1){
  const pad=pin(x,y,z)
  const slope=Math.atan2(elevation(z-.91)-elevation(z+.91),1.82)
  pad.matrix.makeRotationFromEuler(new T.Euler(slope,yaw,0,'XYZ'))
  pad.matrix.scale(new T.Vector3(r,1,r))
  pad.matrix.setPosition(x,y,z)
  return pad
}

export function grilles(timber:Pin[]){
  return timber.map(({matrix,box})=>{
    const m=matrix.elements
    const x=m[12],z=m[14]
    const avenue=x<80?FIFTH:MADISON
    const width=Math.abs(x-avenue)-half(avenue)
    const r=Math.min(.841,Math.max(.022,width-.187))
    const ring=onGrade(x,z,0,elevation(z)+.183,r)
    ring.box=box
    return ring
  })
}

export function chevrons(){
  return stations.map(q=>{
    const signs=[]
    const x=q.shaft-(q.visit.side===1?1.08:1.02)
    for(const sign of [-1,1])for(const distance of [6.9,8.7,13.2,15,19.9,21.3]){
      const z=q.z+sign*distance
      const yaw=sign<0?0:Math.PI
      signs.push({x,y:elevation(z)+.176,z,yaw})
    }
    return signs
  })
}

function guard(){
  const b=new Builder('indexed')
  b.cyl(.991,1,.027,charcoal,[0,-.011,0],undefined,30)
  b.cyl(.481,.489,.008,0x4b3624,[0,.004,0],undefined,20)
  for(const [radius,ink] of [[1,silver],[.943,brass],[.721,silver],[.489,brass]]){
    b.lathe([[radius-.027,.005],[radius-.027,.021],[radius,.021],[radius,.003]],ink,undefined,undefined,30)
  }
  for(let i=0;i<30;i++){
    const angle=i*Math.PI/15
    const x=Math.sin(angle),z=Math.cos(angle)
    b.box(.036,.015,.446,silver,[x*.708,.009,z*.708],[0,angle+.133,0])
    if(i%5===1)b.cyl(.024,.024,.017,brass,[x*.84,.013,z*.84],undefined,6)
  }
  return b
}

function arrow(){
  const b=new Builder('indexed')
  for(const side of [-1,1])for(const at of [-.123,.088]){
    b.box(.263,.009,.069,0x89efec,[side*.104,.008,at],[0,side*.582,0],1.28)
  }
  return b
}

export function mosaic(site:Site,timber:Pin[]){
  scatter(site,'Irrigation grilles',guard(),site.paint,grilles(timber),{far:75})
  const trail=new Builder('indexed')
  trail.box(.508,.017,.612,charcoal,[0,-.009,0])
  for(const side of [-1,1]){
    trail.box(.022,.012,.596,brass,[side*.241,.005,0])
  }
  const pieces=chevrons().flat().map(({x,y,z,yaw})=>onGrade(x,z,yaw,y))
  scatter(site,'Cast direction plates',trail,site.paint,pieces,{far:93})
  scatter(site,'Directions to lifts',arrow(),site.lit,pieces,{far:96})
}
