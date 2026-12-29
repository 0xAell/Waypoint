import * as T from 'three'
import {smooth} from '../../core/math'
import {rampDistance,tau} from './world'

export const mountScale=3.317
export const ringX=16.137,ringZ=11.317
const xRadius=ringX/mountScale,zRadius=ringZ/mountScale
const around=new T.Vector3(0,1,0),forward=new T.Vector3(1,0,0)
const down=new T.Vector3(0,-1,0),across=new T.Vector3(0,0,1)
const spans=1024,arc=new Float64Array(spans+1)
for(let i=1;i<=spans;i++){
  const a=(i-.5)*tau/spans
  arc[i]=arc[i-1]+Math.hypot(xRadius*Math.cos(a),zRadius*Math.sin(a))*tau/spans
}
export const circumference=arc[spans]
export const stride=circumference/8

/** Integrate the speed ramps. A seek lands at the correct stride and
 * no hoof changes position when the pack enters a faster run. */
const runs=[[30.91,52.67],[79.39,99.17],[124.17,145.37],[157.31,181.91]]
export function pursuit(t:number){
  let distance=t*2.19
  for(const [a,b] of runs)distance+=2.713*(rampDistance(t-a)-rampDistance(t-b))
  return distance
}
export function effort(t:number){
  let speed=0
  for(const [a,b] of runs)speed+=smooth(a,a+4,t)-smooth(b,b+4,t)
  return speed
}

export class Bone {
  readonly p=new T.Vector3()
  readonly q=new T.Quaternion()
  readonly size=new T.Vector3(1,1,1)
  private readonly v=new T.Vector3()
  private readonly a=new T.Quaternion()
  at(distance:number,x=0,z=0){
    const d=distance-circumference*Math.floor(distance/circumference)
    let lo=0,hi=spans
    while(hi>lo+1){
      const mid=(hi+lo)>>1
      if(arc[mid]<=d)lo=mid
      else hi=mid
    }
    const a=(lo+(d-arc[lo])/(arc[hi]-arc[lo]))*tau/spans
    const s=Math.sin(a),c=Math.cos(a)
    this.q.setFromAxisAngle(around,Math.atan2(zRadius*s,xRadius*c))
    this.p.set(x,0,z).applyQuaternion(this.q)
    this.p.x+=xRadius*s
    this.p.z+=zRadius*c
    return this
  }
  child(j:Bone,x:number,y:number,z:number){
    this.p.set(x,y,z).applyQuaternion(j.q).add(j.p)
    this.q.copy(j.q)
    return this
  }
  pitch(angle:number){this.q.multiply(this.a.setFromAxisAngle(across,angle));return this}
  yaw(angle:number){this.q.multiply(this.a.setFromAxisAngle(around,angle));return this}
  roll(angle:number){this.q.multiply(this.a.setFromAxisAngle(forward,angle));return this}
  between(a:T.Vector3,b:T.Vector3){
    this.p.copy(a)
    this.v.subVectors(b,a)
    this.size.y=this.v.length()
    this.q.setFromUnitVectors(down,this.v.normalize())
  }
  apply(o:T.Object3D){
    o.position.copy(this.p)
    o.quaternion.copy(this.q)
    o.scale.copy(this.size)
  }
}

class Leg {
  readonly root=new T.Vector3()
  readonly bend=new T.Vector3()
  readonly joint=new T.Vector3()
  readonly fetlock=new T.Vector3()
  readonly hoof=new Bone()
  readonly print=new Bone()
  age=0
  readonly upper=new Bone()
  readonly forearm=new Bone()
  readonly cannon=new Bone()
  readonly pastern=new Bone()
  readonly top:number
  readonly arm:number
  readonly shin:number
  readonly contact:number
  private readonly u=new T.Vector3()
  private readonly v=new T.Vector3()
  planted=false
  constructor(readonly front:boolean,readonly side:number){
    this.top=front?.439:.551
    this.arm=front?.553:.593
    this.shin=front?.473:.511
    // Four distinct beats. An unsupported interval follows the
    // leading foreleg, with both hocks already folded for landing.
    this.contact=front?(side>0?.571:.381):(side>0?.169:0)
  }
  step(body:Bone,distance:number){
    const front=this.front
    const phase=distance/stride-this.contact
    const t=phase-Math.floor(phase)
    const stance=front?.241:.231
    const swing=smooth(stance,1,t)
    const d=(stance*.5-t+swing)*stride
    const z=this.side*(front?.177:.201)
    const h=front?.713:-.713
    const lift=Math.sin(Math.PI*swing)
    this.planted=t<=stance
    this.print.at(distance+(stance*.5-t)*stride,h,z)
    this.age=t
    this.hoof.at(distance+d,h,z)
    this.hoof.p.y=lift*(front?.397:.319)
    this.hoof.pitch(-lift*(front?.79:.57))
    this.fetlock.set(-.071,.159,0).applyQuaternion(this.hoof.q).add(this.hoof.p)
    // The shoulder blade slides forward with the stride. The elbow
    // bends back, while a hind stifle points towards the chest.
    this.root.set(h+(front?.31:.139)*d,front?1.351:1.339,z)
      .applyQuaternion(body.q).add(body.p)
    const angle=front?.39-.51*d:.511+.531*d
    this.bend.set((front?-1:1)*this.top*Math.sin(angle),-this.top*Math.cos(angle),0)
      .applyQuaternion(body.q).add(this.root)
    const u=this.u.subVectors(this.fetlock,this.bend),length=u.length()
    u.multiplyScalar(1/length)
    // Solve the carpus or hock in the plane of the horse, preserving
    // the lengths of both lower bones through full extension.
    const v=this.v.set(front?1:-1,0,0).applyQuaternion(body.q)
    v.addScaledVector(u,-v.dot(u)).normalize()
    const along=(this.arm**2-this.shin**2+length**2)/(2*length)
    const offset=Math.sqrt(Math.max(0,this.arm**2-along**2))
    this.joint.copy(this.bend).addScaledVector(u,along).addScaledVector(v,offset)
    this.upper.between(this.root,this.bend)
    this.forearm.between(this.bend,this.joint)
    this.cannon.between(this.joint,this.fetlock)
    this.v.set(0,.073,0).applyQuaternion(this.hoof.q).add(this.hoof.p)
    this.pastern.between(this.fetlock,this.v)
  }
}

/** A full ride is solved once for each mount and then shared across
 * its appearances in the avenue, including its shadow and reflection. */
export class Horse {
  readonly body=new Bone()
  readonly neck=new Bone()
  readonly face=new Bone()
  readonly tail=new Bone()
  readonly tack=new Bone()
  readonly rider=new Bone()
  readonly cloak=new Bone()
  readonly leftRein=new Bone()
  readonly rightRein=new Bone()
  readonly legs=[new Leg(false,-1),new Leg(false,1),new Leg(true,-1),new Leg(true,1)]
  private readonly bit=new T.Vector3()
  private readonly wrist=new T.Vector3()
  constructor(readonly offset=0){}
  update(t:number){
    const d=pursuit(t)+this.offset
    const a=d*tau/stride,fast=effort(t)
    this.body.at(d)
    this.body.p.y=.059*Math.cos(a+.317)+.009*Math.sin(a*2)
    this.body.pitch(.043*Math.sin(a-.17)).roll(-.031-.039*fast)
    this.neck.child(this.body,.631,1.401,0).pitch(.073*Math.sin(a+.71)-.139*fast)
    this.face.child(this.neck,.687,.617,0).pitch(.079*Math.sin(a+.37)-.117*fast)
      .yaw(.107+.071*Math.sin(t*.79))
    this.tail.child(this.body,-.911,1.531,0).pitch(.791-.457*fast+.083*Math.sin(a))
      .yaw(-.17+.11*Math.sin(t*2.47))
    this.tack.child(this.body,-.093,1.597,0).size.setScalar(.683)
    this.rider.child(this.body,-.093,1.771+.043*Math.cos(a-.317),0)
      .pitch(-.149-.163*fast+.039*Math.sin(a))
    this.cloak.child(this.rider,-.163,.551,0).pitch(.431-.393*fast+.077*Math.cos(a+.73))
    for(const leg of this.legs)leg.step(this.body,d)
    this.rein(this.leftRein,-1)
    this.rein(this.rightRein,1)
  }
  private rein(rein:Bone,s:number){
    this.bit.set(.447,-.313,s*.181).applyQuaternion(this.face.q).add(this.face.p)
    this.wrist.set(.413,.239,s*.181).applyQuaternion(this.rider.q).add(this.rider.p)
    rein.between(this.wrist,this.bit)
  }
}
