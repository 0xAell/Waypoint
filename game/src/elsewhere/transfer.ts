import {clamp,clamp01,smooth} from '../core/math'
import {fleet,railSchedule} from './guideway'
import {elevator,stationTime,type Station} from './interchange'

const {headway}=railSchedule
const quarter=Math.PI*.5
const axis=3.632,bay=1.99
const step=.602

/** Solve a ramp onto a constant walking pace, then decelerate with
 * the same profile. Distance is measured along the X axis of the span. */
function cross(seconds:number,length:number,pace:number){
  const ease=.371
  const end=length/pace+ease
  const t=clamp(seconds,0,end)
  const ramp=Math.min(t,end-t)
  const takeoff=.5*ramp*ramp*pace/ease
  const speed=pace*Math.min(1,ramp/ease)
  const d=t<ease?takeoff:t>end-ease?length-takeoff:(t-.5*ease)*pace
  return {d,speed}
}

// Travel between the nearer tram doors and the twin lifts. Arrivals
// use the northern half of the span, departures the southern half.
function alignment(x:number,start:number){
  const length=4.983
  const u=clamp01((x-start)/length)
  const bend=smooth(0,1,u)
  const slope=6*u*(1-u)*(axis-bay)/length
  return {off:axis+(bay-axis)*bend,yaw:Math.atan(slope),rise:Math.hypot(1,slope)}
}

interface Walker {
  x:number
  y:number
  z:number
  yaw:number
  speed:number
  distance:number
  id:number
  style:number
}

function movement(q:Station,id:number,x:number,y:number,dz:number,yaw:number,speed:number,distance:number):Walker{
  return {x,y,z:q.z+dz,yaw,speed,distance,id,style:(id+q.visit.index)%3}
}

/** A commuter carries one identity from the street lift to the tram.
 * Someone leaving the train needs longer than one lift dwell to cross
 * a long span, so that rider takes the following car down. */
export function changingTrains(q:Station,seconds:number){
  const {age,set}=stationTime(q,seconds)
  const walkers:Walker[]=[]
  const car=q.x+1.039,stand=q.x+3.31,lobby=q.shaft-1.746
  if(age<5.317){
    const ride=cross(age-1.24,stand-car,1.127)
    const turn=Math.PI*smooth(3.976,5.107,age)
    walkers.push(movement(q,set,stand-ride.d,q.walk,axis,-quarter+turn,ride.speed,q.shaft-stand+ride.d))
  }else if(age>5.823){
    const id=(set+fleet-1)%fleet
    const cabin=elevator(q,1,seconds)
    const route=cross(age-headway*.5-1.086,q.shaft-stand,1.557)
    const x=q.shaft-route.d
    const {off,yaw,rise}=alignment(x,stand)
    walkers.push(movement(q,id,x,route.d>0?q.walk:cabin.y,off,-quarter+yaw,route.speed*rise,route.d))
  }
  const leave=cross(age-1.216,lobby-car,1.378)
  const x=car+leave.d
  const {off,yaw,rise}=alignment(x,q.x+1.995)
  walkers.push(movement(q,set+fleet,x,q.walk,-off,quarter-yaw,leave.speed*rise,leave.d))
  if(age<headway*.5+5.822){
    const id=(set+1)%fleet+fleet
    const cabin=elevator(q,-1,seconds)
    const enter=cross(age-1.186,q.shaft-lobby,1.073)
    const turn=Math.PI*smooth(3.592,5.438,age)
    walkers.push(movement(q,id,lobby+enter.d,cabin.y,-bay,quarter+turn,enter.speed,lobby-car+enter.d))
  }
  return walkers
}

/** During stance a foot travels backwards by the distance the hip has
 * moved. The free foot arcs clear of the deck. Both leg segments have
 * the same length, so the knee bisects the angle at the ankle target. */
export function gait(p:Pick<Walker,'speed'|'distance'>,side:number){
  const run=smooth(.0,.847,p.speed)
  const phase=(p.distance/(step*2)+(side>0?.5:0))%1
  const swing=phase>.5
  const offset=step*(swing?smooth(.5,1,phase)-.5:.5-2*phase)
  const forward=offset*run
  const heel=.085+(swing?.132*Math.sin(Math.PI*2*(phase-.5))*run:0)
  const hip=.97-run*(.054+.012*Math.cos(phase*4*Math.PI))
  const reach=Math.hypot(hip-heel,forward)
  const fold=Math.acos(Math.min(1,reach/.89))
  const axis=Math.atan2(forward,hip-heel)
  return {hip,heel,forward,upper:axis+fold,lower:axis-fold,arm:-.421*run*Math.cos(Math.PI*2*phase)}
}
