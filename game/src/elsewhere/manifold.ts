import * as T from 'three'
import {elevation} from '../manhattan/line'
import {pin,type Pin} from './props'
import {blocks} from './surface'

export const throwLength=.241,link=.701
const x=-11.83

interface Pump {
  block:number
  x:number
  y:number
  z:number
  rpm:number
  offset:number
  id:number
}

/** Fit each sleeve exactly between two rings on the surveyed grade.
 * The flanges and the posts stay vertical even where the grade changes. */
function span(a:number,b:number,nominal:number){
  const y=elevation(a)
  const q=pin(x,y,a)
  q.matrix.elements[9]=(elevation(b)-y)/nominal
  q.matrix.elements[10]=(b-a)/nominal
  return q
}

export function supply(){
  const line:Pin[]=[],cables:Pin[]=[],motors:Pump[]=[]
  for(const {i,n,s} of blocks()){
    const step=(s-n)*.125
    for(let k=0;k<8;k++){
      const a=n+k*step
      const q=span(a,a+step,10)
      q.tint=new T.Color((i+1)%7<3?0xef9b47:0xf1e9cf)
      line.push(q)
      if(k%4===0)cables.push(span(a,a+4*step,40))
    }
    if(![58,60,61,64,66,69,71,72,74,76,79,81,83,84,87,89,91,94,95].includes(i))continue
    const z=n+step*(1.51+((i*7)%6))
    motors.push({block:i,id:motors.length+1,x,y:elevation(z),z,rpm:18+i%9,offset:i*2.7648})
  }
  return {line,cables,motors}
}

/** One slider crank drives the pressure piston. The Bourdon dial has a
 * small delayed oscillation on top of the shared supply pressure. */
export function stroke(q:Pump,time:number){
  const angle=q.offset+q.rpm*time*Math.PI/30
  const x=throwLength*Math.cos(angle)
  const y=throwLength*Math.sin(angle)
  const piston=x+Math.sqrt(link*link-y*y)
  const dial=.521+.197*Math.cos(angle-.459)+.117*Math.sin(time*.71+.007*q.z)
  return {x,y,piston,angle,dial}
}
