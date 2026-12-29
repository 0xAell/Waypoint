import {smooth} from '../core/math'
import {blocks} from './surface'

interface Pillar {
  x:number
  z:number
  distance:number
}
export interface Visit {
  index:number
  block:number
  side:1|3
  z:number
  distance:number
  arrival:number
  duration:number
  run:number
}
export interface Train {
  distance:number
  speed:number
  open:number
  station:Visit|null
}

export const fleet=25
export const cruise=19.8
const dwell=5.62,ramp=19.5
export const boarding=(age:number)=>smooth(.412,1.19,age)*smooth(dwell-.466,dwell-1.34,age)
const travel=(t:number)=>{
  const u=t/ramp
  return cruise*ramp*u*u*u*(1-u*.5)
}
const pace=(t:number)=>{
  const u=t/ramp
  return cruise*u*u*(3-2*u)
}

/** Integrate a smooth acceleration and its mirrored braking curve.
 * All sets follow the same schedule with departures separated in time.
 * Each run starts with a dwell and finishes at the next platform. */
export function timetable(circuit:number,pillars:Pillar[]){
  const stops=new Set([58,64,70,76,82,88,93])
  const table=new Map(Array.from(blocks()).filter(q=>stops.has(q.i)).map(q=>[q.z,q.i]))
  const berths=pillars.filter(p=>table.has(p.z)).sort((a,b)=>a.distance-b.distance)
  let period=0
  const visits:Visit[]=berths.map(({x,z,distance},index)=>{
    const next=berths[(index+1)%berths.length].distance
    const run=next-distance+(next<distance?circuit:0)
    const duration=run/cruise+ramp+dwell
    const arrival=period
    period+=duration
    return {index,block:table.get(z)!,side:x<0?1:3,z,distance,arrival,duration,run}
  })
  const headway=period/fleet
  function at(set:number,seconds:number):Train{
    const absolute=seconds+set*headway
    const phase=absolute-period*Math.floor(absolute/period)
    let k=visits.length-1
    while(k>0&&visits[k].arrival>phase)k--
    const station=visits[k]
    const age=phase-station.arrival
    if(age<=dwell){
      return {distance:station.distance,speed:0,open:boarding(age),station}
    }
    const forward=age-dwell,back=station.duration-age
    let progress:number,speed:number
    if(forward<ramp){
      progress=travel(forward)
      speed=pace(forward)
    }else if(back<ramp){
      progress=station.run-travel(back)
      speed=pace(back)
    }else{
      progress=cruise*(forward-ramp*.5)
      speed=cruise
    }
    return {distance:(station.distance+progress)%circuit,speed,open:0,station:null}
  }
  return {at,period,dwell,visits,headway,cruise,ramp}
}
