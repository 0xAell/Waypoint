import * as T from 'three'
import {smooth} from '../../core/math'
import {rod,stem,surface,triangle,twig} from './forms'
import {tau,type Motion,type Pin,type World} from './world'

export const wolfSize=4.731
export const sleepersX=15.91
export const sleepersZ=9.79
const major=sleepersX/wolfSize,minor=sleepersZ/wolfSize
const subdivisions=512
const arc=new Float64Array(subdivisions+1)
for(let i=1;i<=subdivisions;i++){
  const a=(i-.5)*tau/subdivisions
  arc[i]=arc[i-1]+Math.hypot(major*Math.cos(a),minor*Math.sin(a))*tau/subdivisions
}
const orbit=arc[subdivisions],stride=orbit/14
const axisY=new T.Vector3(0,1,0),axisZ=new T.Vector3(0,0,1),down=new T.Vector3(0,-1,0)

class Joint {
  readonly point=new T.Vector3()
  readonly q=new T.Quaternion()
  readonly scale=new T.Vector3(1,1,1)
  private readonly delta=new T.Vector3()
  along(distance:number,x=0,z=0){
    // Invert arc length. A plain angular clock would slide the paws as
    // they cross the short ends of the track.
    const d=distance-orbit*Math.floor(distance/orbit)
    let lo=0,hi=subdivisions
    while(hi>lo+1){
      const mid=(lo+hi)>>1
      if(arc[mid]<=d)lo=mid
      else hi=mid
    }
    const a=(lo+(d-arc[lo])/(arc[hi]-arc[lo]))*tau/subdivisions
    const sn=Math.sin(a),cs=Math.cos(a)
    const yaw=Math.atan2(minor*sn,major*cs)
    this.point.set(x,0,z).applyQuaternion(this.q.setFromAxisAngle(axisY,yaw))
    this.point.x+=major*sn
    this.point.z+=minor*cs
  }
  relative(parent:Joint,x:number,y:number,z:number){
    this.point.set(x,y,z).applyQuaternion(parent.q).add(parent.point)
    this.q.copy(parent.q)
  }
  between(root:T.Vector3,tip:T.Vector3){
    this.point.copy(root)
    this.delta.subVectors(tip,root)
    this.scale.y=this.delta.length()
    this.q.setFromUnitVectors(down,this.delta.normalize())
  }
  apply(o:T.Object3D){
    o.position.copy(this.point)
    o.quaternion.copy(this.q)
    o.scale.copy(this.scale)
  }
}

class Leg {
  readonly hip=new T.Vector3()
  readonly knee=new T.Vector3()
  readonly ankle=new T.Vector3()
  readonly paw=new Joint()
  readonly upper=new Joint()
  readonly lower=new Joint()
  readonly heel=new Joint()
  readonly long:number
  readonly short:number
  private readonly u=new T.Vector3()
  private readonly v=new T.Vector3()
  planted=false
  constructor(readonly front:boolean,readonly side:number){
    this.long=front?.381:.391
    this.short=front?.453:.439
  }
  step(ballast:Joint,distance:number,lift:number){
    const front=this.front
    const x=front?.517:-.517
    const side=this.side*.163
    const phase=distance/stride+(front===(this.side>0)?.167:.667)
    const f=phase-Math.floor(phase)
    const swing=smooth(.5,1,f)
    const offset=(.25-f+swing)*stride
    this.paw.along(distance+offset,x+(front?.091:.031),side)
    this.paw.point.y=.217*lift*Math.sin(swing*Math.PI)
    this.planted=f<.5
    this.hip.set(x,front?.917:.873,side)
    this.hip.applyQuaternion(ballast.q).add(ballast.point)
    this.ankle.set(front?-.043:-.147,front?.191:.247,0).applyQuaternion(this.paw.q).add(this.paw.point)
    // Two-link inverse kinematics inside the plane containing the limb
    // and body axis. Fore elbows face back and hind knees face forward.
    const u=this.u.subVectors(this.ankle,this.hip),d=u.length()
    u.multiplyScalar(1/d)
    const v=this.v.set(front?-1:1,0,0).applyQuaternion(ballast.q)
    v.addScaledVector(u,-v.dot(u)).normalize()
    const e=(this.long*this.long-this.short*this.short+d*d)/(2*d)
    this.knee.copy(this.hip).addScaledVector(u,e).addScaledVector(v,Math.sqrt(Math.max(0,this.long*this.long-e*e)))
    this.upper.between(this.hip,this.knee)
    this.lower.between(this.knee,this.ankle)
    this.v.copy(this.paw.point)
    this.v.y+=.061
    this.heel.between(this.ankle,this.v)
  }
}

const runs=[[48.31,68.41],[115.61,135.39],[173.17,193.13],[202.31,220.81],[231.79,254.71]] as const
export function wolfRuns(seconds:number){
  let turns=0
  for(const [begin,end] of runs)turns+=smooth(begin,end,seconds)
  return turns
}
export function callAt(t:number){
  return smooth(36.61,43.17,t)*(1-smooth(46.93,49.13,t))+smooth(150.61,155.83,t)*(1-smooth(161.47,166.71,t))
}

/** One absolute-time rig is shared by the appearances of the same wolf.
 * Poses are solved once, then reused by the eyes, jaw, legs and shadows. */
export class WolfRig {
  readonly body=new Joint()
  readonly neck=new Joint()
  readonly head=new Joint()
  readonly jaw=new Joint()
  readonly tail=new Joint()
  readonly legs=[new Leg(true,1),new Leg(true,-1),new Leg(false,1),new Leg(false,-1)]
  private readonly rotation=new T.Quaternion()
  update(t:number){
    const distance=wolfRuns(t)*orbit
    let moving=0
    for(const [begin,end] of runs)if(t>=begin&&t<end){
      const f=(t-begin)/(end-begin)
      moving=Math.min(1,27*f*(1-f))
    }
    const foot=tau*distance/stride
    const howl=callAt(t)
    const sniff=.017*Math.cos(t*1.17)
    this.body.along(distance)
    this.body.point.y=.053*(1-moving)+.039*moving*Math.cos(foot*2)+.009*Math.sin(t*2.19)
    this.body.q.multiply(this.rotation.setFromAxisAngle(axisZ,.017*moving*Math.sin(foot*2)))
    this.neck.relative(this.body,.371,.931,0)
    this.neck.q.multiply(this.rotation.setFromAxisAngle(axisZ,.777*howl+.061*moving*Math.sin(foot)+sniff))
    this.head.relative(this.neck,.523,.231,0)
    this.head.q.multiply(this.rotation.setFromAxisAngle(axisY,-.113+.13*Math.sin(t*.49)))
    this.head.q.multiply(this.rotation.setFromAxisAngle(axisZ,.211*howl-.08*(1-howl)))
    this.jaw.relative(this.head,.041,-.086,0)
    this.jaw.q.multiply(this.rotation.setFromAxisAngle(axisZ,-.391*howl-.043*moving))
    this.tail.relative(this.body,-.647,1.041,0)
    const wag=smooth(105.91,110.371,t)*(1-smooth(113.53,116.11,t))
    this.tail.q.multiply(this.rotation.setFromAxisAngle(axisY,.147*Math.sin(t*1.44)+.71*wag*Math.sin(t*3.79)))
    this.tail.q.multiply(this.rotation.setFromAxisAngle(axisZ,.619-.491*moving+.119*Math.cos(.73*t)))
    for(const limb of this.legs)limb.step(this.body,distance,moving)
  }
}

const dark=0x232432,middle=0x675d5d,guard=0x4a4a55,pale=0xd8c8b0,ice=0xe5e1d3,nose=0x16151c
const move=(j:Joint):Motion=>(_w,o)=>j.apply(o)

function pelt(w:World,site:Pin[],rig:WolfRig){
  w.piece('Wolf · winter pelt',site,b=>{
    // Sacrum, flank, withers and deep chest in elliptical sections.
    const rings=[[-.817,.913,.029,.049],[-.731,.913,.191,.167],[-.59,.877,.271,.239],[-.379,.873,.243,.201],
      [-.19,.861,.227,.183],[.091,.839,.303,.217],[.317,.851,.371,.263],[.517,.891,.361,.274],
      [.671,.867,.277,.17],[.773,.941,.087,.093]]
    const shape=(u:number,v:number)=>{
      const [x,y,h,d]=rings[Math.round(v*(rings.length-1))]
      return [x,y+h*Math.cos(u*tau),d*Math.sin(u*tau)] as [number,number,number]
    }
    for(let i=0;i<16;i++)surface(b,[dark,guard,middle,middle,guard,pale,pale,pale,pale,pale,pale,guard,middle,middle,guard,dark][i],
      1,rings.length-1,(u,v)=>shape((i+u)/16,v))
    for(const s of [-1,1])for(let j=0;j<19;j++){
      const x=-.541+.059*j,h=.963+.061*Math.sin(x*8.71),z=s*(.217+.031*Math.cos(x*10.41))
      triangle(b,j%3?guard:dark,[x,h,z],[x-.093,h+.091,z*.927],[x-.14,h-.133+.063*Math.cos(j*4.33),z*1.17])
      for(let k=0;k<4;k++){
        const a=x+.011*Math.sin(k*4.63),u=h-.061*k
        triangle(b,k>2?pale:k>0?middle:guard,[a,u,z],[a+.069,u,z*.911],
          [a-.141+.041*Math.cos(k*7+j),u-.107,z*1.13])
      }
    }
  },{far:177,margin:24,motion:move(rig.body)})
  w.piece('Wolf · ruff',site,b=>{
    twig(b,guard,[-.037,.017,0],[.54,.241,0],.326,.227,11)
    b.ball(.297,middle,[.127,.026,.011],[1.213,1.171,.939],11)
    twig(b,pale,[.107,-.151,0],[.473,.129,0],.211,.123,10)
    for(const s of [-1,1])for(let j=0;j<7;j++){
      const x=.071*j,y=.413*x,z=s*(.299-.117*x)
      triangle(b,j%2?pale:middle,[x,y,z],[x+.111,y+.047,z*.841],[x-.057,y-.241,z*.873])
      triangle(b,guard,[x,y+.189,z*.817],[x+.111,y+.267,z*.661],[x-.113,y+.177,z*1.041])
      triangle(b,j%3?guard:middle,[x,y,z],[x+.137,y+.113,z*.77],[x-.213,y-.087,z*1.113])
      triangle(b,j%2?pale:middle,[x,y-.241,z*.63],[x-.093,y-.187,z*.413],[x-.119,y-.379,z*.733])
      triangle(b,guard,[x,y-.097,z],[x+.063,y-.147,z*.931],[x-.247,y-.141,z*1.161])
      triangle(b,j%2?middle:pale,[x,y-.191,z*.897],[x-.131,y-.071,z*.963],[x-.237,y-.273,z*.931])
    }
  },{far:167,margin:24,motion:move(rig.neck)})
  w.piece('Wolf · brush',site,b=>{
    stem(b,guard,t=>[-.93*t,.061*Math.sin(t*6.831),.03*Math.sin(t*4.11)],t=>.041+.139*Math.sin(t*2.917),13,9)
    twig(b,dark,[-.681,-.071,.031],[-1.047,.131,0],.151,.013,7)
    for(let j=0;j<8;j++)twig(b,j%2?middle:guard,[-.317-.062*j,.047,.043],[-.617-.041*j,-.117,.107],.047,.007,5)
  },{far:167,margin:24,motion:move(rig.tail)})
}

function profile(w:World,site:Pin[],rig:WolfRig){
  w.piece('Wolf · amber gaze',site,(b,l)=>{
    b.ball(.266,guard,[0,0,0],[1.21,1.071,.957],14)
    b.ball(.164,pale,[.101,-.081,0],[1.089,.91,1.21],10)
    twig(b,middle,[.091,.027,0],[.477,-.017,0],.157,.079,11)
    twig(b,pale,[.171,-.041,0],[.451,-.041,0],.129,.069,11)
    b.ball(.079,nose,[.459,.017,0],[1.13,.829,1.31],10)
    for(const s of [-1,1]){
      const z=.161*s
      twig(b,guard,[-.074,.143,z*.81],[-.123,.469,z*1.34],.119,.013,6)
      triangle(b,0xa27471,[.029,.173,z*.49],[.019,.191,z*1.47],[-.071,.41,z*1.317])
      twig(b,pale,[.151,-.079,z],[-.161,-.216,z*1.47],.074,.013,5)
      twig(b,guard,[.094,.071,z],[-.174,-.129,z*1.69],.081,.017,5)
      b.ball(.063,nose,[.177,.066,z],[1.173,.713,.861],8)
      l.ball(.043,0xffad24,[.199,.071,z*1.137],[1,.719,.861],8,1.471)
      b.ball(.019,nose,[.211,.074,z*1.301],1,6)
      twig(b,middle,[.229,.097,z*.931],[-.047,.17,z*1.241],.027,.061,7)
      b.ball(.064,pale,[.141,.139,z*1.113],[1.13,.34,.661],8)
      for(let j=0;j<7;j++)triangle(b,j%3?pale:middle,[.163,.033-.019*j,z],[.08,.021-.023*j,z*1.241],[-.091-.013*j,-.069-.026*j,z*1.413])
      twig(b,ice,[.391,-.073,z*.43],[.386,-.14,z*.417],.021,.004,5)
      for(let i=0;i<3;i++)rod(b,[.339+i*.041,-.031,z*.613],[.247+i*.041,-.097+i*.017,z*1.339],.0047,pale,3)
    }
  },{far:167,margin:24,motion:move(rig.head)})
  w.piece('Wolf · jaw',site,b=>{
    b.ball(.111,pale,[.186,-.041,0],[2.141,.81,.941],11)
    b.ball(.094,nose,[.221,.011,0],[1.91,.41,1],10)
    b.ball(.048,0x9b5c59,[.241,.039,0],[2.463,.417,1.241],10)
    b.ball(.061,middle,[.371,-.037,0],[.731,.711,1.231],8)
    for(const s of [-1,1])twig(b,ice,[.347,.047,s*.039],[.357,.117,s*.031],.019,.004,5)
  },{far:167,margin:24,motion:move(rig.jaw)})
}

function limbs(w:World,site:Pin[],rig:WolfRig){
  const all=site.flatMap(p=>[p,p,p,p])
  const part=(j:'upper'|'lower'|'paw'|'heel'):Motion=>(_w,o,_f,i)=>rig.legs[i%4][j].apply(o)
  for(const j of [0,2])w.piece(j?'Hind thighs':'Front shoulders',site.flatMap(p=>[p,p]),b=>{
    const r=j?.191:.131
    twig(b,guard,[0,0,0],[0,-.94,0],r,.067,9)
    b.ball(r,middle,[0,-.217,0],[.971,2.69,.89],11)
    b.ball(.083,guard,[0,-1,0],[1,1.711,1],9)
  },{far:169,margin:24,motion:(_w,o,_f,i)=>rig.legs[j+i%2].upper.apply(o)})
  w.piece('Wolf · shins',all,b=>{
    twig(b,middle,[0,0,0],[0,-.93,0],.071,.041,8)
    twig(b,pale,[0,-.413,0],[0,-1,0],.063,.039,8)
    b.ball(.047,pale,[0,-1,0],[1,1.49,1],8)
  },{far:169,margin:24,motion:part('lower')})
  w.piece('Wolf · heels',all,b=>{
    twig(b,pale,[0,0,0],[0,-1,0],.041,.047,8)
  },{far:169,margin:24,motion:part('heel')})
  w.piece('Wolf · paws',all,b=>{
    b.ball(.081,pale,[.023,.061,0],[1.391,.733,.957],8)
    for(const s of [-1,0,1])b.ball(.037,ice,[.097,.039,s*.043],[1.41,.941,.739],6)
  },{far:169,margin:24,motion:part('paw')})
}

export function wolf(w:World,site:Pin[]){
  w.assembly(site,173)
  const rig=new WolfRig()
  w.play(w=>rig.update(w.t))
  pelt(w,site,rig)
  profile(w,site,rig)
  limbs(w,site,rig)
}
