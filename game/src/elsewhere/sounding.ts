import * as T from 'three'
import {Rng,clamp01,lerp,smooth} from '../core/math'
import {gravity} from './breach'
import {seaState} from './water'
import {channels,shore} from './surface'

type Mill={x:number;z:number;r:number}
export interface Transect {
  mill:Mill
  cx:number;rx:number;rz:number;side:number
  dwell:number;leg:number;phase:number
}

/** Every tide engine has two sampling stations. One is beside its
 * intake, the other near the wall. The launch slows for the short turn
 * at each end of the inlet, and stops completely to lower the cage. */
export function transects(mills:Mill[]):Transect[]{
  const rng=new Rng(382915)
  return mills.map(mill=>{
    const side=Math.sign(mill.x)
    const outer=mill.x+mill.r+2.77
    const inner=side>0?channels[1][1]-4.72:shore('tide').left-4.72
    const cx=.5*(outer+inner),rx=Math.abs(outer-inner)*.5
    const leg=rng.range(16.7,19.41),dwell=rng.range(9.71,11.96)
    return {mill,cx,rx,rz:rng.range(17.11,20.37),side,leg,dwell,phase:rng.range(0,leg+dwell)}
  })
}

export function course(q:Transect,seconds:number){
  const {cx,rx,rz,leg,dwell,phase,side}=q
  const n=Math.floor((seconds+phase)/(leg+dwell))
  const t=seconds+phase-n*(leg+dwell)
  const u=clamp01((t-dwell)/leg)
  const a=Math.PI*((n%2)+smooth(0,1,u))
  const s=Math.sin(a),c=Math.cos(a)
  const x=cx-side*rx*c,z=q.mill.z+rz*s
  const dx=side*rx*s,dz=rz*c
  const yaw=Math.atan2(dx,dz)
  const path=Math.hypot(dx,dz)
  const speed=6*u*(1-u)*Math.PI*path/leg
  const curvature=rx*rz/(path**3)
  const cast=smooth(.81,.331*dwell,t)*(1-smooth(.617*dwell,dwell-.79,t))
  return {x,z,yaw,speed,curvature,cast}
}

export const blockY=2.91,blockZ=-3.94

/** Four buoyancy samples tilt the boat with the actual waves. The wire
 * hangs vertically from the moving sheave and is paid out to depth at
 * the local waterline, including the motion of the tip over the swell. */
export function sounding(q:Transect,seconds:number){
  const plan=course(q,seconds)
  const {x,z,yaw,speed,curvature,cast}=plan
  const dx=Math.sin(yaw),dz=Math.cos(yaw)
  const sample=(w:number,f:number)=>seaState(x+dz*w+dx*f,z-dx*w+dz*f,seconds).height
  const a=sample(.967,2.19),b=sample(-.967,2.19),c=sample(.967,-2.19),d=sample(-.967,-2.19)
  const pitch=-Math.atan2(a+b-c-d,8.76)-.012*speed
  const bank=Math.atan2(curvature*speed*speed,gravity)
  const roll=Math.atan2(a+c-b-d,3.868)+q.side*bank*.246
  const y=(a+b+c+d)*.25
  const tilt=new T.Euler(pitch,yaw,roll,'YXZ')
  const head=new T.Vector3(0,blockY,blockZ).applyEuler(tilt).add(new T.Vector3(x,y,z))
  const surface=seaState(head.x,head.z,seconds).height
  const rope=lerp(.713,head.y-surface+.671,cast)
  return {...plan,y,pitch,roll,tilt,head,rope,wet:head.y-rope-surface}
}
