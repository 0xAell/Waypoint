import {smooth} from '../core/math'
import {elevation} from '../manhattan/line'
import type {oreFields} from './outpost'

export const port={floor:.281,door:8.742,threshold:7.647,rail:10.243}

export function airlocks(lots:ReturnType<typeof oreFields>){
  return lots.filter(q=>q.kind==='habitat').map((q,id)=>{
    const y=elevation(q.z)+(q.x<0?-.41:.17)
    const period=24.687+(id%6)*.691
    const offset=(q.z< -2951&&q.x<60?period-23.64:(1+Math.sin(1.753*id))*period*.5)
    return {...q,id,y,period,offset}
  })
}
export type Bay=ReturnType<typeof airlocks>[number]

/** The outer doors cycle around the observer. Two fixed-size links let
 * the right glove raise its instrument from belt to visor. */
export function sortie(q:Bay,time:number){
  const cycle=time+q.offset
  const t=cycle-Math.floor(cycle/q.period)*q.period
  const door=smooth(1.296,2.579,t)*smooth(8.131,6.884,t)+smooth(16.117,17.41,t)*smooth(23.247,22.083,t)
  const walk=4.179
  const d=(port.rail-port.threshold)*q.size
  const out=smooth(2.671,2.671+walk,t),back=smooth(17.593,17.593+walk,t)
  const z=port.threshold*q.size+d*(out-back)
  const step=t>17.593?(t-17.593)/walk:(t-2.671)/walk
  const speed=step<=0||step>=1?0:6*d*step*(1-step)/walk
  const distance=d*(out+back)
  const focus=smooth(7.244,8.64,t)*smooth(15.187,13.923,t)
  const scan=1.14*(smooth(8.537,13.773,t)-.5)
  const yaw=scan*focus+Math.PI*(smooth(15.218,16.994,t)+smooth(23.301,24.573,t))
  const y=-.471+.688*focus
  const front=.257+.122*focus+.098*Math.sin(focus*Math.PI)
  const bend=Math.acos(Math.hypot(front,y)/.614)
  const angle=Math.atan2(front,-y)
  return {door,z,yaw,speed,distance,focus,a:angle-bend,b:angle+bend}
}
