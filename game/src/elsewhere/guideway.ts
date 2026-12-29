import {timetable,fleet} from './timetable'
import {lerp,smooth} from '../core/math'
import {elevation,FIFTH,latitude,MADISON} from '../manhattan/line'
import {blocks} from './surface'

const north=latitude(97)-21
const south=latitude(57)+21
const west=FIFTH-5.17
const east=MADISON-2.82
const center=(west+east)*.5
const radius=(east-west)*.5
const length=south-north,arc=Math.PI*radius
export const ringLength=2*(length+arc)

/** Both directions share a continuous beam. The two return curves are
 * outside the live junctions and the expansion joints clear the signal
 * heads even when a car is banking outward. */
function route(s:number){
  const direction=s<length+arc?1:-1
  const d=s%(length+arc)
  const turn=Math.max(0,d-length)/radius
  const z=direction*(Math.min(length,d)-length*.5+radius*Math.sin(turn))+(north+south)*.5
  const transition=smooth(0,103,Math.min(d,length-d))
  const wave=transition*Math.sin(d*.0217+direction*.41)
  const shift=(direction===1?6.53:5.34)*wave
  const x=center-direction*radius*Math.cos(turn)+shift
  const grade=(elevation(z-22)+elevation(z)*2+elevation(z+22))*.25
  const y=grade+20.73+1.53*transition*Math.sin(d*.0167)
  return {x,y,z}
}

// Keep the beam straight and level through a stop. Ease the original
// undulations back in well before the next station or terminal curve.
function sample(s:number){
  s=(s%ringLength+ringLength)%ringLength
  const p=route(s)
  for(const platform of platforms){
    const d=Math.abs(platform.visit.distance-s)
    if(d>118)continue
    const w=smooth(21.66,118,d)
    p.x=lerp(platform.x,p.x,w)
    p.y=lerp(platform.y,p.y,w)
    break
  }
  return p
}

export function guide(s:number){
  const {x,y,z}=sample(s)
  const p=sample(s-1.1),q=sample(s+1.1)
  const dx=q.x-p.x,dz=q.z-p.z
  const yaw=Math.atan2(dx,dz)
  const pitch=-Math.atan2(q.y-p.y,Math.hypot(dx,dz))
  const bend=(q.x-2*x+p.x)*Math.cos(yaw)-(q.z-2*z+p.z)*Math.sin(yaw)
  const roll=-.142*Math.tanh(bend*85)
  return {x,y,z,yaw,pitch,roll}
}

export function posts(){
  const result:{x:number,z:number,distance:number}[]=[]
  for(const {z} of blocks()){
    result.push({x:-16.4,z,distance:z-north})
    result.push({x:141.84,z,distance:length+arc+south-z})
  }
  return result
}

export {fleet,cruise as speed} from './timetable'
export const railSchedule=timetable(ringLength,posts())
export const platforms=railSchedule.visits.map(visit=>({visit,...route(visit.distance)}))

export function car(set:number,body:number,seconds:number){
  const trip=railSchedule.at(set%fleet,seconds)
  return guide(trip.distance+body*9.98)
}
