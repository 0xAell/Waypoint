import {clamp01,lerp,smooth} from '../core/math'
import {elevation,latitude} from '../manhattan/line'
import {airTaxi,skylanes} from './airway'
import type {Tower} from './canopy'
import {nearBank,reservoirs} from './watershed'

const sites=new Map([
  [58,'Parade'],[64,'Library'],[69,'The Court'],[76,'South Lake'],
  [82,'Orchard'],[87,'Iris Pier'],[93,'Kite Garden'],
])

const ramp=13,dwell=6.64
const turn=15.6
const flare=(u:number)=>u**3*(10-15*u+6*u*u)
export const deckHeight=1.249
export const rotorSpeed=181.92
const arrival=1.18,release=1.69,gangway=5.83
export const corridors=Array.from(sites.keys(),block=>(latitude(block)+latitude(block+1))*.5+gangway)
export const onRamp=(z:number,padding=0)=>corridors.some(q=>Math.abs(z-q)<1.624+padding)

export function passage(dock:Dock){
  const from=dock.x+4.39,to=-17.216,z=dock.z+gangway
  const y=elevation(z)+.29
  const height=y-dock.y
  const length=Math.hypot(to-from,height),pitch=Math.atan2(height,to-from)
  return {from,to,z,y,length,pitch}
}

/** Selected circuits have one berth at the midpoint of their western
 * leg. Longer stops leave fewer vehicles on the corresponding line. */
export function skyports(towers:Tower[]){
  return skylanes(towers).map(path=>{
    const name=sites.get(path.block)
    const z=(path.north+path.south)*.5
    const bank=nearBank(z)
    const level=reservoirs.find(q=>q.lo<z&&q.hi>z)!.level
    const port=name?{name,z,bank,x:bank-9.37,y:elevation(z)+.74,level}:undefined
    const period=port?path.period+ramp+dwell:path.period
    const count=port?Math.min(path.count,Math.floor(period/18.21)):path.count
    const offset=path.phase*period
    const phase=1-(.5*path.vertical+turn*Math.PI*.5)/path.length
    const speed=path.length/path.period
    const orbit=port?{...path,phase}:path
    return {path,orbit,port,period,count,offset,speed}
  })
}

export type AirLine=ReturnType<typeof skyports>[number]
export type Dock=NonNullable<AirLine['port']>

/** Smooth horizontal acceleration with a short vertical flare. The
 * last run over the water slips sideways clear of the planted bank.
 * Rotor speed falls as the weight transfers onto the landing skids. */
export function pilot(line:AirLine,id:number,time:number){
  const {path,orbit,port,period,count,offset,speed}=line
  if(!port){
    const aircraft=airTaxi(path,id,time)
    return {...aircraft,speed,rest:false,thrust:1,phase:time,extension:0,rotation:time*rotorSpeed,open:0}
  }
  const elapsed=time+id*period/count+offset
  const cycle=Math.floor(elapsed/period)
  const age=elapsed-cycle*period
  const rest=age<dwell
  const start=Math.max(0,age-dwell),end=period-age
  const t=Math.min(start,end)
  const u=Math.min(1,t/ramp)
  const ease=u*u*(3-2*u)
  const forward=start<end
  const run=u<1?(forward?1:-1)*ramp*u**3*(1-u*.5):start-ramp*.5
  const p=airTaxi(orbit,0,run)
  const slip=1-flare(clamp01((u-.26)/.632))
  const pitch=p.pitch*ease+(forward?.063:-.063)*Math.sin(u*Math.PI)
  const roll=p.roll*ease*ease+.047*Math.sin(2*Math.PI*u)*(1-u)
  const y=lerp(port.y+deckHeight,p.y,flare(u))
  const thrust=1-.69*smooth(0,arrival,age)*smooth(dwell,dwell-release,age)
  // Integrate the slow period. Using angular speed times time would
  // reverse a fan during spool-down and reset it on each departure.
  const easeIntegral=(u:number)=>u**3*(1-u*.5)
  const loss=dwell-.5*(arrival+release)
  const spent=age<arrival?arrival*easeIntegral(age/arrival):
    age<dwell-release?age-arrival*.5:
      rest?loss-release*easeIntegral((dwell-age)/release):loss
  const rotation=(elapsed-.69*(cycle*loss+spent))*rotorSpeed
  const open=smooth(.617,1.433,age)*smooth(dwell-.802,dwell-1.639,age)
  const extension=1-smooth(.23,.69,u)
  return {x:p.x+slip*(port.x-path.west),y,z:p.z,yaw:p.yaw,pitch,roll,speed:speed*ease,rest,thrust,phase:age,extension,rotation,open}
}

export const armLength=.522
/** A reversible service trolley travels out from the equipment bay
 * between successive landings. The links cross in pairs and retain
 * a fixed length as the charging head reaches the open socket. */
export function tender(line:AirLine,time:number){
  const headway=line.period/line.count
  const s=time+line.offset
  const age=s-headway*Math.floor(s/headway)
  const wait=.616,release=5.839
  const reach=Math.min(age-release,headway-age-wait)
  const travel=.5*(headway-release-wait)-.34
  const ramp=.619
  const x0=3.609,z0=4.034,r=1.436
  const bend=r*Math.PI*.5
  const run=z0+bend+x0-r+.866
  const velocity=run/(travel-ramp)
  const rampD=(v:number)=>v*v*velocity/(2*ramp)
  const t=Math.max(0,Math.min(travel,reach))
  const d=t<=ramp?rampD(t):t>=travel-ramp?run-rampD(travel-t):velocity*(t-.5*ramp)
  let x=x0,z=d,yaw=0
  if(d>z0+bend){
    x=x0-r-(d-z0-bend)
    z=z0+r
    yaw=-Math.PI*.5
  }else if(d>z0){
    const a=(d-z0)/r
    x=x0-r+r*Math.cos(a)
    z=z0+r*Math.sin(a)
    yaw=-a
  }
  const link=smooth(1.201,2.276,age)*smooth(5.387,4.251,age)
  const depth=.282+2.17*link
  const side=depth/5
  const rise=Math.sqrt(armLength*armLength-side*side)
  return {x,z,yaw,angle:d/.141,link,depth,side,rise}
}
