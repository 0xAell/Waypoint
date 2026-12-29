import type {Vector3} from 'three'
import {smooth} from '../core/math'
import {elevation} from '../manhattan/line'
import type {oreFields} from './outpost'

export const hub=3.226

export function collectors(lots:ReturnType<typeof oreFields>,sun:Vector3){
  const yaw=Math.atan2(sun.x,sun.z)
  const pitch=Math.acos(sun.y)
  return lots.filter(q=>q.kind==='array').flatMap((q,id)=>{
    const y=elevation(q.z)+(q.x<0?-.41:.17)
    const period=38.773+id%9
    return [-3.1,3.1].map(axis=>{
      const offset=(id*13.281+(axis>0?13.11:0))%period
      const rise=axis<0?5.42:0
      return {...q,y,yaw,pitch,axis,period,offset,rise}
    })
  })
}
export type Collector=ReturnType<typeof collectors>[number]

/** A pair of rams swing the collector about the horizontal bearing. The two
 * banks take turns parking so one can continue to track the sun. */
export function trackSun(q:Collector,time:number){
  const t=(time+q.offset)%q.period
  const park=smooth(4.781,8.569,t)*smooth(14.292,10.464,t)
  const angle=q.pitch+(.376-q.pitch)*park
  const y=hub+1.783*Math.sin(angle)-.053*Math.cos(angle)
  const z=-1.783*Math.cos(angle)-.053*Math.sin(angle)
  return {angle,y,z}
}
