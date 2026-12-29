import {Euler,Quaternion,Vector3,type Bone} from 'three'
import {damp,smooth} from '../core/math'
import type {Figure} from '../passengers/figure'

const up=new Vector3(0,1,0),normal=new Vector3(),rim=new Vector3(),lip=new Vector3()
const orientation=new Quaternion(),angle=new Euler()

// The rider levels the cup against the roll of the coach. A sip is
// a second motion over this carrying pose. Only the little aperture
// near the edge of the lid comes to the mouth.
export class Coffee {
  private rest=new Vector3()
  private saved=false
  private ready=false
  private lift=0
  private taste=0

  prepare(cup:Bone,dt:number,lift:number,taste:number){
    if(this.saved)cup.position.copy(this.rest)
    this.lift=damp(this.lift,lift,8,dt)
    this.taste=taste
    this.ready=true
  }

  // Called as the first arm is posed. The head is in place by now,
  // and both arms will use the same targets for their grips.
  pose(f:Figure,cup:Bone,side:number,phase:number){
    if(!this.ready)return
    this.ready=false
    this.saved=true
    this.rest.copy(cup.position)
    const yaw=side*.053+.066*Math.sin(.714*phase)
    orientation.copy(f.hips.quaternion).multiply(f.torso.quaternion).invert()
    normal.set(.24*f.swayZ,1,-.31*f.swayX).normalize().applyQuaternion(orientation)
    cup.quaternion.setFromUnitVectors(up,normal).multiply(orientation.setFromAxisAngle(up,yaw))
    const progress=smooth(.001,.986,this.lift)
    if(progress<=0)return
    orientation.setFromEuler(angle.set(.263+.167*this.taste,0,-.016*side)).premultiply(f.head.quaternion)
    lip.set(0,-.085,-.186).multiply(f.head.scale).applyQuaternion(f.head.quaternion).add(f.head.position)
    rim.set(0,.083,.035).applyQuaternion(orientation)
    cup.position.lerp(lip.sub(rim),progress)
    cup.position.z-=.033*Math.sin(Math.PI*progress)
    cup.quaternion.slerp(orientation,progress)
  }
}
