import * as T from 'three'
import {Builder} from '../core/builder'
import {brass,charcoal,floor,porcelain,silver} from './atrium'
import {reflect} from './film'
import {elevator,stations} from './interchange'
import {pin,scatter,type Pin} from './props'
import type {Site} from './site'

const teal=0x177d83,tint=0x6edce9,panel=0x1b3647
const bay=1.99

function shafts(site:Site,glass:T.Material){
  const frame=new Builder('indexed'),lights=new Builder('indexed'),windows=new Builder('indexed')
  const towers:Pin[]=[]
  for(const q of stations)towers.push(pin(q.shaft,q.ground-.21,q.z,0,[1,q.walk-q.ground+3.911,1]))
  frame.box(.111,1,8.038,panel,[.594,.5,0])
  for(const sign of [-1,1]){
    const end=sign*3.964
    windows.box(1.146,1,.065,tint,[0,.5,end])
    for(const x of [-.512,.506]){
      frame.box(.209,1,.238,porcelain,[x,.5,end])
      frame.box(.081,.999,.131,brass,[x-.103,.5,end])
    }
    for(const z of [sign*.129,sign*3.779]){
      frame.box(.793,1,.196,charcoal,[.037,.5,z])
      frame.box(.148,1,.13,silver,[-.393,.5,z])
      lights.box(.058,.98,.061,0x73faff,[-.489,.507,z],undefined,1.28)
    }
    for(const side of [-1,1]){
      const z=sign*bay+side*1.32
      windows.box(.047,1,.869,tint,[-.515,.5,z])
      frame.box(.099,1,.109,teal,[-.574,.5,z-side*.421])
      frame.box(.23,1,.157,silver,[.433,.5,z])
      frame.box(.136,1,.16,charcoal,[.378,.5,z+side*.229])
    }
    for(let i=1;i<7;i++){
      frame.box(1.191,.006,.16,silver,[0,.13*i+.1,end])
      frame.box(.219,.003,.113,brass,[-.43,.13*i+.096,end])
    }
  }
  scatter(site,'Station towers',frame,site.paint,towers,{far:278,mirror:true,cast:true})
  scatter(site,'Station glass',windows,glass,towers,{far:172})
  scatter(site,'Station rails',lights,site.lit,towers,{far:228,mirror:true})
}

function gates(site:Site,glass:T.Material){
  const base=new Builder('indexed'),lamp=new Builder('indexed')
  base.box(1.241,.199,8.106,porcelain,[0,-.113,0])
  base.box(.761,.261,8.053,charcoal,[0,2.764,0])
  base.box(.616,.093,8.163,brass,[-.155,2.779,0])
  base.box(.147,.812,1.368,teal,[-.561,1.45,0])
  for(const sign of [-1,1]){
    const z=sign*bay
    base.box(.111,.511,2.437,charcoal,[-.578,2.441,z])
    for(const k of [-1,1]){
      const post=z+k*.893
      base.box(.204,2.3,.193,porcelain,[-.527,1.129,post])
      base.box(.068,2.209,.066,brass,[-.627,1.129,post+k*.044])
      base.box(.149,.241,.094,charcoal,[-.603,.991,post])
      lamp.box(.034,.052,.051,0xb9ffea,[-.671,1.061,post],undefined,1.25)
      base.box(.203,.163,.846,teal,[-.552,.064,z+k*1.391])
    }
    base.box(.164,.041,1.68,brass,[-.565,.011,z])
    lamp.box(.184,.072,1.671,0xffedc6,[-.602,2.229,z],undefined,1.39)
    lamp.box(.125,.046,1.043,0x73faff,[-.609,2.526,z],undefined,1.36)
  }
  const casework=new Builder('indexed')
  casework.box(1.312,.384,8.105,charcoal,[0,-.316,0])
  casework.box(1.327,.072,8.113,brass,[0,-.151,0])
  casework.box(.113,1.893,1.472,charcoal,[-.554,1.21,0])
  casework.box(.176,.935,1.129,silver,[-.562,1.453,0])
  casework.box(.268,.142,.746,floor,[-.552,.979,0])
  casework.box(.161,2.592,7.842,panel,[-.598,4.077,0])
  casework.box(1.327,.194,8.213,porcelain,[0,5.429,0])
  casework.box(1.351,.075,8.26,brass,[0,5.314,0])
  casework.box(.183,.077,7.893,teal,[-.596,3.635,0])
  for(const side of [-1,1]){
    casework.box(.203,1.676,.121,brass,[-.543,4.474,side*3.462])
  }
  const doors:Pin[]=[],street:Pin[]=[]
  for(const q of stations){
    const here=pin(q.shaft,q.ground,q.z)
    street.push(here)
    doors.push(here,pin(q.shaft,q.walk,q.z))
  }
  scatter(site,'Lift terminals',base,site.paint,doors,{far:147,mirror:true})
  scatter(site,'Lift runners',lamp,site.lit,doors,{far:151,mirror:true})
  scatter(site,'Lift marquee',casework,site.paint,street,{far:202,mirror:true})
  const leaf=new Builder('indexed'),pane=new Builder('indexed')
  leaf.box(.081,.196,.797,teal,[0,.11,0])
  leaf.box(.06,.048,.827,brass,[-.018,.243,0])
  leaf.box(.072,.173,.808,silver,[0,2.079,0])
  leaf.box(.078,.078,.809,brass,[0,.991,0])
  for(const k of [-1,1])leaf.box(.073,2.166,.052,charcoal,[0,1.083,.376*k])
  pane.box(.032,1.953,.751,tint,[0,1.09,0])
  return [
    transitBatch(site,'Lift gates',leaf,site.paint,stations.length*8),
    transitBatch(site,'Lift gate glass',pane,glass,stations.length*8),
  ]
}

export function transitBatch(site:Site,name:string,b:Builder,m:T.Material,n:number){
  const mesh=new T.InstancedMesh(b.geometry(),m,n)
  mesh.name=name
  mesh.frustumCulled=false
  mesh.receiveShadow=true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  site.root.add(m.transparent?mesh:reflect(mesh))
  return mesh
}

export function publish(mesh:T.InstancedMesh,count:number){
  mesh.count=count
  mesh.visible=count>0
  mesh.boundingSphere=null
  if(count>0)mesh.instanceMatrix.needsUpdate=true
}

function cabin(site:Site){
  const car=new Builder('indexed'),roof=new Builder('indexed')
  car.box(1.043,.16,3.349,porcelain,[0,-.08,0])
  car.box(.981,.12,3.184,charcoal,[0,-.212,0])
  car.box(.914,.093,3.073,silver,[0,-.284,0])
  car.box(.096,2.271,3.276,0x4a676f,[.439,1.127,0])
  car.box(.991,.197,3.349,porcelain,[0,2.301,0])
  car.box(.892,.141,3.154,teal,[0,2.466,0])
  for(const sign of [-1,1]){
    car.box(.988,.872,.133,teal,[0,.441,sign*1.579])
    car.box(.135,2.23,.124,brass,[-.397,1.133,sign*1.572])
    car.box(.082,2.352,.114,charcoal,[.326,1.174,sign*1.083])
    car.box(.092,.067,1.31,brass,[.282,.942,sign*.834])
    roof.box(.744,.048,1.039,0xffdda4,[0,2.186,sign*.697],undefined,1.419)
    roof.box(.08,.063,2.941,0xadfbfe,[-.465,sign>0?2.241:-.069,0],undefined,1.73)
  }
  return [
    transitBatch(site,'Lift cabins',car,site.paint,stations.length*2),
    transitBatch(site,'Lift cabin lights',roof,site.lit,stations.length*2),
  ]
}

/** The shaft, each leaf of the paired doors, the running cabin and
 * its pit share a deck datum. The control gear has an interlock so
 * the gates on the other level stay closed through a terminal dwell. */
export function lifts(site:Site,glass:T.Material){
  shafts(site,glass)
  const leaves=gates(site,glass)
  const cars=cabin(site)
  const matrix=new T.Matrix4()
  site.move.push(()=>{
    let a=0,b=0
    const distance=site.small?128:221
    for(const stop of stations){
      const {z,shaft,ground,walk}=stop
      if((z-site.focus.z)**2+(shaft-site.focus.x)**2>distance*distance)continue
      for(const sign of [-1,1]){
        const ride=elevator(stop,sign,site.time)
        const center=z+bay*sign
        matrix.setPosition(shaft,ride.y,center)
        for(const mesh of cars)mesh.setMatrixAt(a,matrix)
        a++
        for(const level of [ground,walk]){
          const open=ride.y===level?ride.open:0
          for(const side of [-1,1]){
            matrix.setPosition(shaft-.562,level,center+side*(.398+.791*open))
            for(const mesh of leaves)mesh.setMatrixAt(b,matrix)
            b++
          }
        }
      }
    }
    for(const mesh of cars)publish(mesh,a)
    for(const mesh of leaves)publish(mesh,b)
  })
}
