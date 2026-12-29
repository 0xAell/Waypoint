import * as T from 'three'
import {smooth} from '../core/math'
import {Builder} from '../core/builder'
import {brass,charcoal,porcelain,silver} from './atrium'
import {commute} from './commute'
import {cabinet,coachFace,pair} from './courier'
import {doorOffsets,stations,stationTime} from './interchange'
import {car,fleet,railSchedule} from './guideway'
import {publish,transitBatch} from './lifts'
import type {Site} from './site'

function gate(){
  const b=new Builder('indexed')
  b.box(.023,.184,.376,porcelain,[0,.129,0])
  b.box(.024,.077,.377,brass,[0,1.24,0])
  b.box(.028,.202,.376,0x1a726f,[0,2.117,0])
  b.box(.027,.039,.377,silver,[0,.218,0])
  for(const sign of [-1,1])b.box(.027,2.1,.032,charcoal,[0,1.098,.17*sign])
  return b
}

function door(){
  const b=new Builder('indexed')
  b.box(.031,2.081,.376,porcelain,[0,1.049,0])
  b.box(.037,1.21,.354,0x2f5271,[0,1.287,0])
  b.box(.042,.051,.354,silver,[0,1.904,0])
  b.box(.043,.143,.376,0x177c94,[0,.333,0])
  b.box(.042,.044,.346,brass,[0,.608,0])
  for(const s of [-1,1])b.box(.041,2.081,.026,charcoal,[0,1.049,s*.169])
  return b
}

/** One control signal from the timetable drives the glass barriers
 * at each stop and the corresponding threshold on the moving train. */
function barriers(site:Site){
  const leaves=transitBatch(site,'Boarding gates',gate(),site.paint,stations.length*24)
  const sill=new Builder('indexed')
  sill.box(.297,.036,1.478,silver,[0,0,0])
  for(const side of [-1,1])sill.box(.302,.013,.073,brass,[0,.013,side*.669])
  for(const a of [-1,0,1])sill.box(.018,.013,1.173,charcoal,[a*.079,.013,0])
  const plates=transitBatch(site,'Bridging plates',sill,site.paint,stations.length*6)
  const at=new T.Matrix4()
  site.move.push(()=>{
    const far=site.small?86:179
    let count=0,n=0
    for(const stop of stations){
      if((stop.x-site.focus.x)**2+(stop.z-site.focus.z)**2>far*far)continue
      const {open,age}=stationTime(stop,site.time)
      const half=pair(open)
      const {dwell}=railSchedule
      // The plate reaches under the doorway before a passenger can
      // reach it and is fully retracted before the car departs.
      const deck=smooth(.068,.524,age)*smooth(dwell-.063,dwell-.628,age)
      for(const dz of stop.entry){
        at.setPosition(stop.x+2.017-.337*deck,stop.walk-.032+.026*deck,stop.z+dz)
        plates.setMatrixAt(n++,at)
      }
      for(const dz of stop.entry)for(const side of [-1,1])for(let i=0;i<2;i++){
        at.setPosition(stop.x+1.713+i*.042,stop.walk,stop.z+dz+side*half[i])
        leaves.setMatrixAt(count++,at)
      }
    }
    publish(leaves,count)
    publish(plates,n)
  })
}

export function suspendedCars(site:Site){
  barriers(site)
  const panes=commute(site)
  const max=fleet*3
  const lead=cabinet(true),center=cabinet(false)
  const ends=transitBatch(site,'Suspended power cars',lead.body,panes.smooth,fleet*2)
  const cars=transitBatch(site,'Articulated gallery',center.body,panes.smooth,fleet)
  const spots=transitBatch(site,'Tram running lights',lead.lights,site.lit,fleet*2)
  const lines=transitBatch(site,'Carriage lighting',center.lights,site.lit,fleet)
  const lamps=transitBatch(site,'Tram head and tail lamps',lead.ends,site.lit,fleet*2)
  const doors=transitBatch(site,'Sliding train doors',door(),panes.smooth,max*16)
  ends.castShadow=cars.castShadow=true
  const head=new T.Color(0xdeffff).multiplyScalar(3.76)
  const tail=new T.Color(0xff3017).multiplyScalar(2.36)
  lamps.setColorAt(0,head)
  lamps.instanceColor!.setUsage(T.DynamicDrawUsage)
  const matrix=new T.Matrix4(),offset=new T.Matrix4(),at=new T.Matrix4()
  const rotation=new T.Euler()
  const closed=pair(0)
  site.move.push(()=>{
    const range=site.small?213:401
    let a=0,b=0,c=0
    for(let j=0;j<fleet;j++){
      const {open}=railSchedule.at(j,site.time)
      for(let body=-1;body<=1;body++){
        const {x,y,z,yaw,pitch,roll}=car(j,body,site.time)
        if((x-site.focus.x)**2+(z-site.focus.z)**2>range*range)continue
        const back=body<0,motor=body!==0
        rotation.set(back?-pitch:pitch,yaw+(back?Math.PI:0),back?-roll:roll,'YXZ')
        matrix.makeRotationFromEuler(rotation)
        matrix.setPosition(x,y,z)
        panes.pass(matrix,j,body)
        if(motor){
          ends.setMatrixAt(a,matrix)
          spots.setMatrixAt(a,matrix)
          lamps.setColorAt(a,back?tail:head)
          lamps.setMatrixAt(a++,matrix)
        }else{
          cars.setMatrixAt(b,matrix)
          lines.setMatrixAt(b++,matrix)
        }
        for(const sign of [-1,1]){
          const opening=open&&coachFace(body,yaw)===sign?pair(open):closed
          for(const dz of doorOffsets(motor))for(const half of [-1,1])for(let i=0;i<2;i++){
            offset.setPosition(sign*(1.593+i*.047),-3.473,dz+half*opening[i])
            doors.setMatrixAt(c++,at.multiplyMatrices(matrix,offset))
          }
        }
      }
    }
    for(const mesh of [ends,spots,lamps])publish(mesh,a)
    lamps.instanceColor!.needsUpdate=true
    publish(cars,b)
    publish(lines,b)
    publish(doors,c)
    panes.finish()
  })
}
