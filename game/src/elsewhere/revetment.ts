import {lerp} from '../core/math'
import {elevation} from '../manhattan/line'
import {blocks,channels,shore,slip} from './surface'
import {seaLevel} from './water'

export type Wall={
  i:number;ax:number;az:number;bx:number;bz:number
  yaw:number;length:number;bays:number;inset:number;cross:boolean
}

/** Each run follows its grade, local +Z along the rail and +X inland.
 * A corner standard belongs to the next run. Rescue stations are set a
 * fraction past the fourth bay on each longitudinal wall. */
export const refuge=4.257

export function walls(){
  const all:Wall[]=[]
  function run(i:number,ax:number,az:number,bx:number,bz:number,inset=.22){
    const length=Math.hypot(bx-ax,bz-az)
    const yaw=Math.atan2(bx-ax,bz-az)
    all.push({i,ax,az,bx,bz,yaw,length,bays:Math.round(length/4.84),inset,cross:ax!==bx})
  }
  const {left,right}=shore('tide')
  for(const {i,s,n,a,b} of blocks()){
    run(i,left+.24,n,left+.24,s,.24)
    run(i,right-.24,s,right-.24,n,.24)
    for(const [l,r] of channels){
      const x=l-.22,y=r+.22,u=a+slip-.22,v=b-slip+.22
      run(i,x,v,x,u)
      run(i,x,u,y,u)
      run(i,y,u,y,v)
      run(i,y,v,x,v)
    }
  }
  return all
}

export function seat(q:Wall,bay:number){
  const t=bay/q.bays
  const x=lerp(q.ax,q.bx,t),z=lerp(q.az,q.bz,t)
  return {x,z,y:elevation(z)+.17}
}

/** Keep the first rung submerged at the bottom of the swell and the
 * final rung close to the deck. One mesh per count spans all grades. */
const lengths=[8,11,15,21,28,37,49,66]
export function ladder(y:number){
  const bottom=seaLevel-.941
  const ideal=(y-bottom)/.313
  let count=lengths[0]
  for(const n of lengths)if(Math.abs(n-ideal)<Math.abs(count-ideal))count=n
  return {bottom,count,spacing:(y-bottom)/count}
}
