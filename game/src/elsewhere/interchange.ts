import {smooth} from '../core/math'
import {elevation} from '../manhattan/line'
import {frontage} from './canopy'
import {boarding} from './timetable'
import {fleet,platforms,railSchedule} from './guideway'

const names=['Kite Garden','Iris Lake','Orchard View','South Arbour','Glasshouse',
  'High Library','Halcyon Gate','Plaza 59','East Harbor','Orbit Hall','Pilot House',
  'Sun Vault','East Exchange','Lily Junction']

const driver=[-3.6175,1.9775]
const centre=[-3.632,3.632]
export const doorOffsets=(power:boolean)=>power?driver:centre

/** All platforms are on the east side of their beam. The cabs point
 * outwards on both ends so the six thresholds line up both ways. */
export const stations=platforms.map(({x,y,z,visit})=>{
  const entry=[...centre]
  for(const sign of [-1,1])for(const door of driver)entry.push(sign*(9.98+door))
  entry.sort((a,b)=>a-b)
  const west=x+1.761,east=west+4.36
  const walk=y-3.473
  const shaft=frontage(visit.side)-.87
  const ground=elevation(z)+.17
  const name=names[visit.index]
  return {x,y,z,visit,west,east,walk,shaft,ground,entry,name}
})
export type Station=typeof stations[number]
export const atBerth=(side:number,block:number)=>stations.some(s=>s.visit.block===block&&s.visit.side===side)

const {headway,dwell}=railSchedule
export function stationTime(station:Station,time:number){
  const elapsed=time-station.visit.arrival
  const slot=Math.floor(elapsed/headway)
  const set=(fleet-slot%fleet)%fleet
  const age=elapsed-headway*slot
  const open=boarding(age)
  return {age,set,open,until:age<dwell?0:Math.ceil(headway-age)}
}

// Each glazed lift travels in eight seconds. One reaches the boarding
// deck a moment before the car. Its twin takes the opposite stroke.
export function elevator(station:Station,sign:number,time:number){
  const {age}=stationTime(station,time)
  const travel=8,hold=.5*headway-travel
  const phase=(age+(hold-dwell)*.5+(sign>0?.5*headway:0))%headway
  const stop=phase%(.5*headway)
  const top=phase<headway*.5
  const high=station.walk,low=station.ground
  const open=smooth(.21,.95,stop)*smooth(hold-.21,hold-.96,stop)
  const t=Math.max(0,stop-hold)/travel
  const displacement=(high-low)*.5*(1-Math.cos(t*Math.PI))
  return {y:top?high-displacement:low+displacement,top,open}
}
