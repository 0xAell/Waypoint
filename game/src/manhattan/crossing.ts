import {clamp,Rng,smooth} from '../core/math'
import {half} from './line'
import {phase,type Signal} from './schedule'

export interface Pace {lag:number;seconds:number;dir:number;row:number}
export function people(l:Signal,seed:number,late:boolean):Pace[]{
 if(l.turn||!l.axis)return []
 const rng=new Rng((seed+Math.floor(l.x*311)+l.street*17401)>>>0)
 const side=rng.pick([-1,1]),flow=rng.pick([-1,1])
 const count=late?(rng.next()<.52?0:1):rng.int(1,4)
 return Array.from({length:count},(_,i)=>({
    lag:rng.range(.1,1.75),seconds:rng.range(11.7,13.84),
    dir:i%2?flow:-flow,row:side*(i<2?1:-1)*(l.width+1.53+(i%2)*.94+rng.range(-.15,.15))
 }))
}
const crossingStart=4.36
/** One cycle for the sidewalk displays, people, and vehicles. The first
 * movers have a short head start before side traffic, then a clearance
 * interval to finish crossing. The two perpendicular faces never say walk
 * at the same time. */
export function pedFace(l:Signal,time:number,along=false){
 const h=phase(l,time)
 const left=along?l.green+1-h:l.period-1-h
 const since=along?h:h-l.green-crossingStart
 if(since<0||left<=0)return {action:'wait',seconds:0} as const
 if(since<7||left>Math.min(20,1.7*(along?l.width:half(l.x))+1.6))return {action:'walk',seconds:0} as const
 return {action:'count',seconds:Math.ceil(left)} as const
}
// Alternate ends on successive cycles. During a held signal a walker
// remains at the curb. Leave a clearance interval on both sides of red.
export function walk(l:Signal,t:number,p:Pace) {
 const h=phase(l,t)
 const turn=Math.floor((t+l.offset)/l.period)
 const dir=(turn%2?-1:1)*p.dir
 const progress=clamp((h-l.green-crossingStart-p.lag)/p.seconds,0,1)
 const u=(2*progress-1)*(half(l.x)+1.24)
 return {x:l.x+u*dir,z:l.z+p.row,dir,progress,curb:smooth(-.28,.81,Math.abs(u)-half(l.x))}
}
export function inCrosswalk(l:Signal,t:number,paths:Pace[]){
 return paths.some(p=>{
   const {x}=walk(l,t,p)
   return Math.abs(x-l.x)<half(l.x)+.65
 })
}
