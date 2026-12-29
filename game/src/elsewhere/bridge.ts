import {lerp,smooth} from '../core/math'
import {elevation} from '../manhattan/line'
import type {oreFields} from './outpost'

export const stock=5.504
export const berths=[{x:0,z:0},{x:-2.93,z:.82},{x:3.41,z:-1.4}]

export function cranes(lots:ReturnType<typeof oreFields>){
  return lots.filter(q=>q.kind==='freight').map((q,id)=>{
    const y=elevation(q.z)+(q.x<0?-.41:.17)
    const period=25.634+(id%5)*.531
    const offset=(id*9.643)%(6*period)
    return {...q,id,y,period,offset}
  })
}

type Crane=ReturnType<typeof cranes>[number]

/** Two containers and one empty berth. Unlock only when the case has
 * settled, clear the stack, then run back empty above the next pick.
 * The identities as well as the positions repeat every six lifts. */
export function hoist(q:Crane,time:number){
  const count=Math.floor((time+q.offset)/q.period)
  const t=time+q.offset-count*q.period
  const i=(count%3+3)%3
  const src=berths[i],to=berths[(i+2)%3],next=berths[(i+1)%3]
  const travel=smooth(5.176,10.006,t)
  const lift=smooth(1.086,4.913,t)*smooth(14.257,10.378,t)
  const loose=smooth(15.392,17.779,t)*smooth(25.184,22.974,t)
  const home=smooth(17.944,22.884,t)
  const lock=smooth(.19,.914,t)*smooth(15.113,14.346,t)
  const carrying={x:lerp(src.x,to.x,travel),y:stock+3.447*lift,z:lerp(src.z,to.z,travel)}
  const idle={...next,y:stock}
  const cargo=count%2?[idle,carrying]:[carrying,idle]
  const x=lerp(carrying.x,next.x,home)
  const z=lerp(carrying.z,next.z,home)
  const y=carrying.y+1.794*loose
  return {x,y,z,lock,cargo,rope:10.847-y}
}
