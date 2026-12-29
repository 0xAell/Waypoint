import * as T from 'three'
import {clamp01,smooth} from '../../core/math'
import {rod,stem,surface,twig} from './forms'
import {pigment} from './pigment'
import {tau,type Pin,type World} from './world'

/** A bounded field run, two half turns in the air and a return to the
 * same doorstep. Durations include only the part off the ground. */
export const bounds=[
  [44.61,.93,3.29,0],[47.43,.967,3.29,0],[50.61,.919,3.29,0],[53.19,.919,3.29,0],
  [68.39,.731,0,-Math.PI],[70.11,.917,-3.29,0],[72.77,.917,-3.29,0],[74.73,.931,-3.29,0],
  [76.91,.889,-3.29,0],[79.11,.71,0,Math.PI],[100.61,.919,3.29,0],[103.39,.91,3.29,0],
  [106.41,.939,3.29,0],[109.11,.879,3.29,0],
] as const
const up=new T.Vector3(0,1,0),face=new T.Vector3(0,0,1),down=new T.Vector3(0,-1,0)
const grey=0x897063,soft=0xc0a485,winter=0xf4ead9,rust=0xc16e56,black=0x251a30,gold=0xffb842

class Frame {
  readonly point=new T.Vector3()
  readonly q=new T.Quaternion()
  readonly scale=new T.Vector3(1,1,1)
  apply(o:T.Object3D){
    o.position.copy(this.point)
    o.quaternion.copy(this.q)
    o.scale.copy(this.scale)
  }
  link(a:T.Vector3,b:T.Vector3,delta:T.Vector3){
    this.point.copy(a)
    const len=delta.subVectors(b,a).length()
    this.scale.y=len
    this.q.setFromUnitVectors(down,delta.multiplyScalar(1/len))
  }
}
class Hock {
  readonly ankle=new T.Vector3()
  readonly knee=new T.Vector3()
  readonly hip=new T.Vector3()
  readonly upper=new Frame()
  readonly lower=new Frame()
  readonly foot=new Frame()
  readonly a:number
  readonly b:number
  private readonly v=new T.Vector3()
  private readonly u=new T.Vector3()
  constructor(readonly front:boolean,readonly side:number){
    this.a=front?.849:.971
    this.b=front?.863:.991
  }
  set(p:Hare){
    const fore=this.front,s=this.side,z=s*(fore?.469:.571)
    const tuck=p.spring,lead=Math.cos(Math.PI*p.phase)
    this.hip.set(fore?.919:-.837,fore?.057:0,z).applyQuaternion(p.body.q).add(p.body.point)
    this.foot.q.copy(p.base.q)
    this.foot.point.set((fore?.949:-.91)+(fore?-.417*lead:-.679)*tuck,
      .173+(fore?.431:.11)*tuck,z).applyQuaternion(p.base.q).add(p.base.point)
    this.ankle.set(fore?-.079:-.217,.177,0).applyQuaternion(this.foot.q).add(this.foot.point)
    const d=this.v.subVectors(this.ankle,this.hip).length()
    const x=(this.a*this.a-this.b*this.b+d*d)/(2*d)
    const y=Math.sqrt(Math.max(0,this.a*this.a-x*x))
    this.v.multiplyScalar(1/d)
    this.u.set(0,0,1).applyQuaternion(p.base.q).cross(this.v).normalize()
    this.knee.copy(this.hip).addScaledVector(this.v,x).addScaledVector(this.u,fore?-y:y)
    this.upper.link(this.hip,this.knee,this.v)
    this.lower.link(this.knee,this.ankle,this.v)
  }
}

export class Hare {
  readonly base=new Frame()
  readonly body=new Frame()
  readonly head=new Frame()
  readonly ears=[new Frame(),new Frame()]
  readonly legs=[new Hock(false,-1),new Hock(false,1),new Hock(true,-1),new Hock(true,1)]
  private readonly roll=new T.Quaternion()
  private readonly turn=new T.Euler()
  phase=0
  spring=0
  planted=true
  update(seconds:number,clock:number){
    let x=-9.37,yaw=0,lift=0,crouch=0
    this.spring=this.phase=0
    this.planted=true
    for(const [t,d,run,rotation] of bounds){
      const elapsed=seconds-t
      crouch+=smooth(-.37,-.061,elapsed)*(1-smooth(-.061,.13,elapsed))
      crouch+=smooth(d-.137,d+.057,elapsed)*(1-smooth(d+.057,d+.491,elapsed))
      const u=clamp01(elapsed/d)
      x+=u*run
      yaw+=rotation*smooth(0,1,u)
      if(u>0&&u<1){
        this.planted=false
        lift=.5*9.81*elapsed*(d-elapsed)
        this.phase=u
        this.spring=Math.sin(Math.PI*u)
      }
    }
    this.base.point.set(x,lift,0)
    this.base.q.setFromAxisAngle(up,yaw)
    const posture=.089*Math.cos(.717*clock)
    const body=this.body
    body.point.copy(this.base.point)
    body.point.y+=1.417-.211*crouch+.031*Math.sin(clock*2.31)
    body.q.copy(this.base.q).multiply(this.roll.setFromAxisAngle(face,posture+.197*Math.sin(tau*this.phase)))
    this.head.point.set(1.217,.79,0).applyQuaternion(body.q).add(body.point)
    this.head.q.copy(body.q).multiply(this.roll.setFromEuler(this.turn.set(0,.137*Math.sin(.771*clock),
      .13+.11*Math.cos(1.317*clock)-.21*this.spring)))
    for(let i=0;i<2;i++){
      const ear=this.ears[i],s=i?1:-1
      ear.point.set(-.21,.617,s*.271).applyQuaternion(this.head.q).add(this.head.point)
      const fold=.317+.831*this.spring+.129*Math.sin(clock*1.11+s)
      ear.q.copy(this.head.q).multiply(this.roll.setFromEuler(this.turn.set(s*.231,-s*.229,fold)))
    }
    for(const leg of this.legs)leg.set(this)
  }
}

export function hare(w:World,pins:Pin[]){
  const rig=new Hare()
  w.play(w=>rig.update(w.seconds,w.t))
  const fur=pigment(w,'cloth')
  const mot={far:159,pigment:fur}
  w.piece('Hare coat',pins,b=>{
    b.ball(1.1,grey,[-.51,.037,0],[1.193,1.037,.931],17)
    b.ball(.939,soft,[.639,.11,0],[1.113,1.073,.913],15)
    b.ball(.797,winter,[.49,-.39,0],[1.413,.791,.797],13)
    b.ball(.479,winter,[-1.737,.279,0],[.97,1.137,.91],11)
    b.ball(.79,grey,[1.13,.531,0],[.771,1,.91],11)
  },{...mot,motion:(_w,o)=>rig.body.apply(o)})
  w.piece('Hare whiskers',pins,(b,l)=>{
    b.ball(.817,soft,[0,0,0],[1.17,1.13,.971],17)
    b.ball(.613,winter,[.627,-.19,0],[.97,.717,.839],13)
    b.ball(.137,rust,[1.197,-.11,0],[.93,.631,1.31],9)
    for(const s of [-1,1]){
      b.ball(.219,black,[.419,.117,s*.659],[1,.97,.731],11)
      l.ball(.061,gold,[.51,.179,s*.807],1,7,2.19)
      for(let j=0;j<5;j++)rod(b,[.831,-.181,s*.319],[1.313,-.61+.21*j,s*1.491],.014,winter,4)
      b.ball(.271,winter,[.85,-.29,s*.219],[1.17,.719,1],11)
    }
  },{...mot,motion:(_w,o)=>rig.head.apply(o)})
  w.piece('Wind-bent ears',pins.flatMap(p=>[p,p]),b=>{
    surface(b,grey,13,19,(u,t)=>{
      const r=.397*Math.sin(Math.PI*t)**.63+.069*(1-t)
      return [.17*Math.sin(6*t)+r*Math.cos(tau*u),2.671*t,r*.539*Math.sin(tau*u)]
    })
    for(const s of [-1,1])stem(b,rust,t=>{
      const v=.091+.83*t
      return [.17*Math.sin(6*v),2.671*v,s*.19*Math.sin(v*Math.PI)**.63]
    },t=>.063+.119*Math.sin(Math.PI*t),19,7)
  },{...mot,motion:(_w,o,_f,i)=>rig.ears[i%2].apply(o)})
  const legs=pins.flatMap(p=>rig.legs.map(()=>p))
  w.piece('Upper limbs',legs,b=>{
    twig(b,grey,[0,0,0],[0,-1,0],.479,.281,9)
    b.ball(.347,grey,[0,-.91,0],1,9)
  },{...mot,motion:(_w,o,_f,i)=>{
    const leg=rig.legs[i%4]
    leg.upper.apply(o)
    o.scale.x=o.scale.z=leg.front?.741:1.191
  }})
  w.piece('Lower limbs',legs,b=>{
    twig(b,soft,[0,0,0],[0,-1,0],.251,.179,9)
    b.ball(.177,winter,[0,-1,0],1,7)
  },{...mot,motion:(_w,o,_f,i)=>rig.legs[i%4].lower.apply(o)})
  w.piece('Rabbit paws',legs,b=>{
    b.ball(.173,winter,[0,0,0],[2.41,1,1.31],11)
    for(const s of [-1,1])b.ball(.137,winter,[.21,0,s*.131],[1.81,.97,.871],7)
  },{...mot,motion:(_w,o,_f,i)=>{
    const t=rig.legs[i%4]
    t.foot.apply(o)
    o.scale.x=t.front?.91:1.319
  }})
}
