import type { BusPhysics, Controls } from '../bus/physics'
import {clamp} from '../core/math'
import {steeringLock} from './column'
import {brakingPoint} from './driveline'
import type {Route} from '../world/route'
import {lamp,nextLight,phase,preview,steer,type Signal} from './schedule'

// The optional road instructor only touches the pedals. 60 Hz, m/s.
// Always use the tyre and air brake model, including downhill in the rain.
export function academy(r:Route,lights:Signal[],s:number,b:BusPhysics,target:number,t:number){
 const {signal,distance}=nextLight(lights,r,s)
 const color=lamp(signal,t), go=phase(signal,t)
 const speed=preview(r,s)
 const v=Math.max(0,b.v)
 const remaining=r.delta(s,target)
 // Measure to the intended halt, not to the far end of our 2.71 m
 // pedestrian buffer. A last-second brake inside that space throws
 // standing riders forwards. Only continue if already committed and
 // the front will be through with time to spare at the present speed.
 const stopping=Math.max(brakingPoint(v,b.wetness),v*v/4.8+.24*v+2.71)
 const clears=distance+.42<v*(signal.green+3-go-.33)
 const red=color==='red'||color==='amber'&&(distance>stopping||!clears)
 const wait=red&&remaining>distance-1.1
 // Leave room between a routine stop and the independent last-resort
 // crosswalk intervention. A wet, occupied coach needs the extra roll.
 const near=wait?distance-2.71:remaining
 const free=b.wetness>.5?Math.min(9.75,speed):speed
 const safe=Math.min(free,Math.sqrt(Math.max(0,(near-.49)*(b.wetness>.5?2.93:3.26))),Math.max(0,(near-.39)*1.58))
 return {signal,color,distance,speed,remaining,near,wait,safe}
}

export function drive(b:BusPhysics,r:Route,s:number,target:number,human:Controls,adv:ReturnType<typeof academy>,steering:boolean,training:boolean,carryBrake=false):Controls{
 // Selecting Drive is not a request to turn the wheel. Hold the last
 // angle while secured, including a deliberate pre-steer at the curb.
 // Let the driver finish with the controls before winding on lock.
 // Follow the route as soon as power is applied or the coach rolls.
 const assisted=human.wheel===undefined&&steering&&Math.abs(human.steer)<.05&&!human.reverse
 const still=assisted&&Math.abs(b.v)<.14&&(b.locked||human.throttle<=.04)
 const turn=assisted&&!still?steer(b,r,s,target):human.steer
 const wheel=still?b.steer/steeringLock:human.wheel
 // Full brake is a separate emergency override. The down pedal is a
 // retarder in motion. Reverse requires a fresh press at rest.
 const max=b.transit?1:.565
 let gas=human.throttle*max
 let brake=human.reverse?human.brake*.373:human.brake
 // Releasing W during an assisted stop should not release the air brakes.
 // The throttle is still capped by the driver's actual pedal pressure,
 // even after the crossing clears. Reverse and manual braking take priority.
 if(training&&(human.throttle>0||carryBrake)&&!human.reverse&&!human.brake&&b.v>=-.04){
   const e=adv.safe-b.v
   gas=Math.min(gas,clamp((b.transit?.16:.076)+e*.59,0,max))
   brake=clamp(-e*.34,0,.58)
   if(adv.safe<.135){gas=0; brake=Math.max(.25,brake)}
 }
 return {steer:turn,wheel,throttle:gas,brake,reverse:human.reverse}
}
