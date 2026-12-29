import * as T from 'three'
import {Builder} from '../core/builder'
import {reflect} from './film'
import {rod,wire,type V} from './props'
import {skerries,lakeLevel,shelf} from './skerries'
import type {Site} from './site'

const ink=0x233039,rail=0x454039,merlot=0x902a20,teal=0x356364,slate=0x655c52
const brass=0xe4b26c,snow=0xf3f6ff,ivory=0xf1e5c8,wood=0x88543a,bulb=0xffbb63

/** A service walk drops from the bedrock to a timber supply pier.
 * The last step and the mooring piles are fixed to lake level. */
function landing(b:Builder,l:Builder,isle:typeof skerries[number]){
  const {rx:r,height:h}=isle
  const run=r*.89
  const top=r*.21,bottom=top+run,y=1.13-h
  b.box(2.06,.271,2.164,slate,[3.201,.127,0])
  b.box(2.083,.054,2.199,snow,[3.201,.29,0])
  const steps=Math.ceil(run/.386)
  const atHeight=(u:number)=>{
    const step=top+run*u
    const surface=Math.max(...[-1,0,1].map(z=>shelf(isle,step/r,z/isle.rz)-lakeLevel-h))
    return Math.max(surface,y*(1-Math.cos(u*Math.PI))*.5)+.093
  }
  for(let i=0;i<steps;i++){
    const u=i/steps,x=top+run*u
    const level=atHeight(u)
    b.box(.478,.268,2.14,wood,[x,level,0])
    b.box(.47,.093,2.196,snow,[x,level+.18,0])
    if(!(i%3)){
      for(const z of [-.973,.973])b.cyl(.076,.117,3.85,rail,[x,level-.796,z],undefined,6)
    }
  }
  for(const side of [-1,1]){
    const at=(u:number):V=>[top+run*u,atHeight(u)+1.09,side*.973]
    for(let j=0;j<8;j++)rod(b,at(j/8),at((j+1)/8),.069,ink,5)
  }
  const end=bottom+5.47
  b.box(5.8,.32,2.47,rail,[bottom+2.66,y,0])
  b.box(5.81,.111,2.48,snow,[bottom+2.66,y+.196,0])
  b.box(2.58,.379,10.56,wood,[end,y,0])
  b.box(2.6,.081,10.592,snow,[end,y+.226,0])
  for(const sign of [-1,1]){
    for(const z of [-4.98,-1.75,1.75,4.98]){
      const x=end+1.104*sign
      b.cyl(.167,.191,4.19,ink,[x,y-1.16,z],undefined,7)
      b.cyl(.19,.19,.174,merlot,[x,y+.729,z],undefined,7)
      b.cyl(.201,.209,.087,snow,[x,y+.953,z],undefined,7)
    }
    const x=end-1.09,z=sign*4.28
    b.cyl(.089,.114,3.04,ink,[x,y+1.39,z],undefined,6)
    b.cone(.517,.36,teal,[x,y+3.23,z],undefined,6)
    l.cyl(.204,.229,.521,bulb,[x,y+2.827,z],undefined,6,2.47)
    wire(b,[x,y+2.92,z],[bottom,y+1.035,sign*.97],.034,rail,.36,8)
  }
}

function station(b:Builder,l:Builder,office:boolean){
  const c=office?teal:merlot
  b.box(6.24,.89,7.58,slate,[0,.312,0])
  b.box(5.754,3.96,7.17,office?0xc79a61:ivory,[0,2.432,0])
  const angle=office?.44:.246
  for(const sign of [-1,1]){
    const turn:V=[0,0,-sign*angle]
    b.box(3.68,.328,8.16,c,[sign*1.55,4.23,0],turn)
    b.box(3.78,.216,8.28,snow,[sign*1.55,4.48,0],turn)
    for(const z of [-2.26,0,2.26]){
      if(sign>0&&!z){
        b.box(.249,2.968,1.714,wood,[2.894,1.75,0])
        b.box(.261,2.826,1.519,teal,[2.912,1.736,0])
        l.box(.263,1.27,1.052,bulb,[2.971,2.15,0],undefined,.73)
        b.box(.289,1.314,.088,ink,[2.981,2.15,0])
        b.box(.649,.224,2.062,ink,[3.1,3.373,0])
        b.box(.728,.101,2.14,snow,[3.193,3.52,0])
        continue
      }
      b.box(.193,1.98,1.266,ink,[2.883*sign,2.619,z])
      l.box(.226,1.768,1.063,bulb,[2.887*sign,2.621,z],undefined,.87)
      b.box(.265,1.804,.093,wood,[2.893*sign,2.622,z])
      b.box(.265,.083,1.187,wood,[2.897*sign,2.897,z])
      b.box(.445,.155,1.43,wood,[2.906*sign,1.607,z])
    }
    for(const x of [-1.633,1.633]){
      b.box(1.143,1.887,.121,ink,[x,2.559,sign*3.59])
      l.box(.964,1.644,.174,bulb,[x,2.559,sign*3.596],undefined,1.25)
    }
  }
  b.box(.781,2.416,.814,slate,[-1.586,4.69,-2.33])
  b.box(.913,.188,1.,ink,[-1.586,5.897,-2.33])
  if(!office)return
  for(const y of [4.72,6.48,8.85]){
    b.box(3.471,.163,3.471,wood,[0,y,0])
  }
  b.box(2.926,2.471,2.926,ink,[0,5.378,0])
  b.box(2.43,2.29,2.43,teal,[0,7.602,0])
  for(const sign of [-1,1]){
    l.box(2.555,1.71,.77,bulb,[0,7.633,.572*sign],undefined,.75)
    l.box(.77,1.71,2.555,bulb,[sign*.572,7.633,0],undefined,.75)
  }
}

function lighthouse(b:Builder,l:Builder){
  b.cyl(3.23,3.557,1.24,slate,[0,.472,0],undefined,12)
  b.lathe([[2.842,1.027],[2.72,2.39],[2.443,4.724]],ivory,undefined,undefined,16)
  b.lathe([[2.443,4.724],[2.16,7.104]],merlot,undefined,undefined,16)
  b.lathe([[2.16,7.104],[2.088,7.711],[1.864,11.371],[2.36,11.75]],ivory,undefined,undefined,16)
  b.cyl(2.534,2.134,.517,ink,[0,11.484,0],undefined,16)
  b.box(.268,2.569,1.37,ink,[2.737,2.348,0])
  b.box(.317,2.344,1.144,wood,[2.743,2.329,0])
  for(const [x,y] of [[2.477,3.91],[2.177,6.54],[1.983,9.31]]){
    b.box(.283,1.283,.872,ink,[x,y,0])
    l.box(.322,1.042,.655,bulb,[x,y,0],undefined,.864)
  }
}

function lantern(b:Builder,l:Builder,y:number,r:number,cap:number){
  b.cyl(r*1.46,r*1.32,.294,rail,[0,y,0],undefined,14)
  b.cyl(r*1.45,r*1.45,.115,snow,[0,y+.135,0],undefined,14)
  b.torus(r*1.362,.049,ink,[0,y+1.193,0],[Math.PI/2,0,0])
  b.cyl(r*.88,r,.731,ink,[0,y+.471,0],undefined,12)
  const orbit=new Builder('indexed')
  const height=1.19*r
  const mid=y+.79+height*.5
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,x=Math.cos(a)*r,z=Math.sin(a)*r
    b.cyl(.044,.046,1.08,ink,[x*1.36,y+.68,z*1.36],undefined,5)
    b.cyl(.053,.052,height,brass,[x*.907,mid,z*.907],undefined,5)
  }
  const roof=mid+height*.5
  b.cyl(r*1.15,r*1.03,.212,ink,[0,roof,0],undefined,12)
  b.cone(r*1.212,1.238,cap,[0,roof+.669,0],undefined,12)
  b.cyl(.045,.062,1.74,rail,[0,roof+1.731,0],undefined,7)
  b.ball(.15,brass,[0,roof+2.692,0],1,7)
  l.cyl(r*.24,r*.27,height*.87,bulb,[0,mid,0],undefined,7,1.24)
  for(const s of [-1,1]){
    orbit.box(r*.237,height*.76,r*.88,0xffd690,[s*r*.493,0,0])
    for(let j=0;j<6;j++){
      const rise=height*(j-2.5)/8
      orbit.box(.109,.062,r*.943,0xffffde,[s*r*.639,rise,0])
    }
  }
  const optic=orbit.mesh(new T.MeshBasicMaterial({vertexColors:true}),false)
  optic.position.y=mid
  return optic
}

export function* navigationLights(site:Site){
  for(const [i,isle] of skerries.entries()){
    const {x,z,height}=isle
    const b=new Builder('indexed'),l=new Builder('indexed')
    landing(b,l,isle)
    if(!i)lighthouse(b,l)
    else station(b,l,i===1)
    const y=i===0?11.773:i===1?8.87:5.312
    const r=i===0?1.56:i===1?1.12:1.28
    const optic=lantern(b,l,y,r,i===0?teal:merlot)
    const group=new T.Group()
    group.name=['North Light','Vesper watch office','South Light'][i]
    optic.name='Rotating beacon '+z
    group.add(b.mesh(site.paint,false),l.mesh(site.lit,false),optic)
    group.position.set(x,lakeLevel+height,z)
    site.root.add(reflect(group))
    const material=optic.material as T.MeshBasicMaterial
    site.move.push(()=>{
      group.visible=Math.abs(z-site.focus.z)<(site.small?384:635)
      const turn=site.time*(.352+.064*i)+i*2.35
      optic.rotation.y=turn
      const bearing=Math.atan2(z-site.focus.z,site.focus.x-x)
      const face=Math.cos(bearing-turn)
      material.color.setScalar(.39+2.769*face**6)
    })
    yield
  }
}
