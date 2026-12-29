import * as T from 'three'
import {Builder} from '../core/builder'
import {elevation,latitude} from '../manhattan/line'
import {brass,charcoal,floor,porcelain,silver} from './atrium'
import {pin,scatter,type Pin} from './props'
import {guide,posts,ringLength} from './guideway'
import {railwayStations} from './platform'
import {suspendedCars} from './shuttle'
import type {Site} from './site'

const aqua=0x6feaff

function* beam(site:Site){
  const spans:Pin[]=[]
  const n=Math.ceil(ringLength/4.27)
  let first=guide(0)
  const rot=new T.Euler(),scale=new T.Vector3()
  for(let i=1;i<=n;i++){
    const second=guide(i*ringLength/n)
    const a=first,b=second
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
    const pitch=-Math.atan2(dy,Math.hypot(dx,dz))
    const turn=Math.atan2(dx,dz)
    const matrix=new T.Matrix4().makeRotationFromEuler(rot.set(pitch,turn,0,'YXZ'))
    matrix.scale(scale.set(1,1,Math.hypot(dx,dy,dz)+.079))
    matrix.setPosition((a.x+b.x)*.5,(a.y+b.y)*.5,(a.z+b.z)*.5)
    spans.push({matrix})
    first=b
    if(i%Math.ceil(n/3)===0)yield
  }
  const spine=new Builder('indexed'),lamps=new Builder('indexed')
  spine.box(1.35,.551,1,porcelain,[0,.479,0])
  spine.box(1.13,.22,1,charcoal,[0,.139,0])
  for(const sign of [-1,1]){
    spine.box(.23,.27,1,silver,[sign*.614,.119,0])
    lamps.box(.059,.116,1,aqua,[sign*.684,.394,0],undefined,1.29+site.light.dark*1.37)
  }
  scatter(site,'Skyway',spine,site.paint,spans,{far:525,cast:true,mirror:true})
  scatter(site,'Induction strips',lamps,site.lit,spans,{far:327,mirror:true})
}

function brackets(site:Site){
  const columns:Pin[]=[],arches:Pin[]=[],shoes:Pin[]=[],ankles:Pin[]=[]
  const base=(x:number,z:number,s:number,turn=false)=>{
    const at=guide(s)
    const y=turn?0:elevation(z)-.23
    const height=at.y-y-7.15
    const span=at.x-x
    const pitch=at.yaw
    columns.push(pin(x,y,z,0,[1,height,1]))
    arches.push(pin(x,at.y,z,0,[span,1,1]))
    shoes.push(pin(at.x,at.y,at.z,pitch))
    if(!turn)ankles.push(pin(x,y,z))
  }
  for(const {x,z,distance} of posts())base(x,z,distance)
  // Stanchions on the two terminal aprons sit outside the live turns.
  const run=latitude(57)-latitude(97)+42
  for(const south of [0,1]){
    for(let i=0;i<=5;i++){
      const s=run+south*ringLength*.5+(ringLength*.5-run)*i/5
      const at=guide(s)
      base(at.x-8.83,at.z,s,true)
    }
  }
  const column=new Builder('indexed')
  column.cyl(.494,.716,1,porcelain,[0,.5,0],undefined,10)
  for(const sign of [-1,1]){
    column.cyl(.099,.136,1,charcoal,[sign*.47,.5,0],undefined,6)
  }
  const foot=new Builder('indexed')
  foot.cyl(.719,.889,1.141,floor,[0,.588,0],undefined,12)
  foot.cyl(.792,.889,.087,brass,[0,1.13,0],undefined,12)
  for(const side of [-1,1])foot.box(.371,2.13,.097,silver,[0,1.291,side*.71])
  const bracket=new Builder('indexed')
  const profile=new T.Shape()
  profile.moveTo(-.043,-7.76)
  profile.bezierCurveTo(.023,1.27,.091,1.998,.831,1.727)
  profile.lineTo(1.04,1.39)
  profile.lineTo(1.036,.75)
  profile.lineTo(.893,.75)
  profile.bezierCurveTo(.25,1.229,.13,-1.06,.046,-7.76)
  profile.closePath()
  bracket.extrude(profile,1.148,porcelain,[0,0,-.574],undefined,0,8)
  const shoe=new Builder('indexed')
  shoe.box(1.662,.416,1.8,charcoal,[0,.829,0])
  shoe.box(1.73,.113,1.23,brass,[0,1.051,0])
  for(const sign of [-1,1]){
    shoe.box(.153,.498,1.18,silver,[sign*.762,.556,0])
    shoe.box(.143,.34,.136,brass,[sign*.843,.549,.341])
  }
  scatter(site,'Skyway columns',column,site.paint,columns,{far:493,cast:true,mirror:true})
  scatter(site,'Ring brackets',bracket,site.paint,arches,{far:516,cast:true,mirror:true})
  scatter(site,'Skyway anchors',foot,site.paint,ankles,{far:174})
  scatter(site,'Induction points',shoe,site.paint,shoes,{far:239})
}

export function* skyway(site:Site){
  yield* beam(site)
  brackets(site)
  yield
  yield* railwayStations(site)
  yield
  suspendedCars(site)
}
