import * as T from 'three'
import {Builder} from '../core/builder'
import {collectors,hub,trackSun} from './collector'
import {enamel} from './enamel'
import {glazing} from './glasshouse'
import {publish,transitBatch} from './lifts'
import type {oreFields} from './outpost'
import {pin,rod,scatter,type Pin,type V} from './props'
import type {Site} from './site'

const white=0xd9d5c6,steel=0x505e69,grey=0x94b2b5,seal=0x1d2631,trim=0xb94319,brass=0xd98d31
const across:V=[0,0,Math.PI*.5]

function gantry(){
  const b=new Builder('indexed')
  for(const x of [-4.39,4.39]){
    for(const z of [-1.126,1.126]){
      b.cyl(.191,.221,6.223,steel,[x,1.997,z],undefined,8)
      b.cyl(.39,.51,1.144,white,[x,.083,z],undefined,9)
      b.cyl(.206,.206,.436,brass,[x,.946,z],undefined,8)
      rod(b,[x,.212,z],[x*.723,5.083,z],.118,white)
      b.box(.816,.206,.887,seal,[x,5.071,z])
    }
    rod(b,[x,.379,-1.126],[x,5.116,1.126],.079,grey)
    rod(b,[x,.379,1.126],[x,5.116,-1.126],.079,grey)
  }
  b.box(9.953,.312,2.948,steel,[0,5.193,0])
  b.box(10.124,.093,2.991,white,[0,5.374,0])
  for(let i=0;i<14;i++)b.box(.929,.073,.072,brass,[-4.406,.649+i*.359,-1.353])
  for(const x of [-4.825,-3.971])rod(b,[x,.119,-1.353],[x,6.371,-1.353],.041,steel,6)
  return b
}

function cradle(){
  const b=new Builder('indexed')
  b.cyl(.161,.161,10.781,steel,[0,hub,0],across,10)
  b.box(8.724,.263,.221,steel,[0,1.004,-.979])
  for(const x of [-4.392,4.392]){
    b.cyl(.176,.231,4.181,white,[x,1.201,0],undefined,8)
    b.cyl(.237,.237,.722,trim,[x,1.233,0],undefined,8)
    b.cyl(.43,.48,1.204,steel,[x,.014,0])
    b.box(.586,.126,.587,brass,[x,.63,0])
    b.cyl(.305,.305,.463,seal,[x,hub,0],across,9)
    b.cyl(.218,.218,.627,white,[x,hub,0],across,9)
    b.cyl(.156,.156,.731,brass,[x,hub,0],across,9)
    rod(b,[x,.62,0],[x,1.004,-.979],.141,steel,7)
    rod(b,[x,1.004,-.979],[x,2.876,0],.094,grey)
    rod(b,[x,.631,0],[0,hub,0],.113,white,8)
  }
  b.box(1.26,.727,.516,steel,[0,1.431,-.979])
  b.box(1.08,.661,.554,trim,[0,1.421,-.976])
  return b
}

function yoke(){
  const b=new Builder('indexed')
  b.box(12.461,.17,5.652,grey,[0,.306,0])
  b.box(12.533,.081,5.699,white,[0,.237,0])
  for(const x of [-5.891,-3.974,-2,0,2,3.974,5.891]){
    b.box(.149,.154,5.599,steel,[x,.143,0])
    if(Math.abs(x)!==3.974)continue
    b.box(.17,.297,.306,white,[x,.067,-1.783])
    b.cyl(.171,.171,.341,seal,[x,-.053,-1.783],across,10)
    b.cyl(.106,.106,.437,brass,[x,-.053,-1.783],across,10)
  }
  for(const z of [-2.554,0,2.554])b.box(12.322,.134,.188,seal,[0,.149,z])
  for(let i=0;i<8;i++)b.box(.757,.089,.427,i%2?white:trim,[i*1.281-4.397,.141,1.619])
  return b
}

function ram(head:boolean){
  const b=new Builder('indexed')
  if(head){
    b.cyl(.098,.098,2.119,grey,[0,-1.06,0],undefined,8)
    b.cyl(.131,.131,.217,seal,[0,-.191,0],undefined,9)
  }else{
    b.cyl(.149,.149,2.156,brass,[0,1.078,0],undefined,8)
    for(const y of [.23,.481,2.016])b.cyl(.167,.167,.119,steel,[0,y,0],undefined,8)
    b.cyl(.183,.183,.412,trim,undefined,across,9)
  }
  return b
}

export function* sunfield(site:Site,lots:ReturnType<typeof oreFields>){
  const plans=collectors(lots,site.light.direction)
  const tall:Pin[]=[],bases:Pin[]=[]
  for(const q of plans){
    const p=pin(q.x,q.y,q.z,q.yaw,q.size)
    if(q.rise>0)tall.push({matrix:p.matrix.clone().multiply(new T.Matrix4().makeTranslation(0,0,q.axis))})
    p.matrix.multiply(new T.Matrix4().makeTranslation(0,q.rise,q.axis))
    bases.push(p)
  }
  const mat=enamel(site,1.26)
  scatter(site,'High solar banks',gantry(),mat,tall,{far:203,cast:true})
  scatter(site,'Array cradles',cradle(),mat,bases,{far:203,cast:true})
  yield
  const n=plans.length
  const sheets=transitBatch(site,'Panel yokes',yoke(),mat,n)
  const shells=transitBatch(site,'Piston sleeves',ram(false),mat,2*n)
  const rods=transitBatch(site,'Piston rods',ram(true),mat,2*n)
  const shape=new T.PlaneGeometry(12.346,5.557).rotateX(-Math.PI*.5).translate(0,.393,0)
  const plate=new T.InstancedMesh(shape,glazing(site,'cells'),n)
  plate.name='Photovoltaic cells'
  plate.instanceMatrix=sheets.instanceMatrix
  plate.frustumCulled=false
  sheets.castShadow=shells.castShadow=true
  site.root.add(plate)
  const a=new T.Matrix4(),b=new T.Matrix4()
  site.move.push(()=>{
    let count=0,arms=0
    const reach=site.small?124:203
    for(let i=0;i<n;i++){
      const q=plans[i]
      if((q.x-site.focus.x)**2+(q.z-site.focus.z)**2>reach*reach)continue
      const p=trackSun(q,site.time)
      const base=bases[i].matrix
      a.makeRotationX(p.angle).setPosition(0,hub,0)
      sheets.setMatrixAt(count++,b.multiplyMatrices(base,a))
      a.makeRotationX(Math.atan2(p.z+.979,p.y-1.004))
      for(const x of [-3.974,3.974]){
        a.setPosition(x,1.004,-.979)
        shells.setMatrixAt(arms,b.multiplyMatrices(base,a))
        a.setPosition(x,p.y,p.z)
        rods.setMatrixAt(arms++,b.multiplyMatrices(base,a))
      }
    }
    publish(sheets,count)
    plate.count=count
    plate.visible=count>0
    plate.boundingSphere=null
    publish(shells,arms)
    publish(rods,arms)
  })
}
