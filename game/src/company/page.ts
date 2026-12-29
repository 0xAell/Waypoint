import {Vector3} from 'three'
import {damp,smooth} from '../core/math'
import type {Figure} from '../passengers/figure'
import type {Identity} from './casting'

const {floor,sin,PI}=Math

// A reader brings the loose edge around before letting it settle on
// the other stack. Between turns the moving sheet is inside the book.
export class PageTurn {
  private age=-1
  private next=0
  private keep=0
  private rate:number
  private start:number
  progress=0
  touch=0

  constructor(private reader:Identity){
    this.start=.804+(reader.look%13)*.067
    this.rate=.957+((reader.look>>>7)%11)*.017
  }
  step(f:Figure,phase:number,dt:number,reading:boolean,mark:number){
    const {leaf,corner}=f.extras
    const cycle=floor(phase/12)
    const at=phase%12-this.start
    const ready=reading&&!f.reduced&&!this.reader.cane
    if(this.age<0&&ready&&cycle>=this.next&&at>=0&&at<.57){
      this.next=cycle+((this.reader.look+cycle)%3===0?1:2)
      this.age=0
    }
    if(this.age>=0){
      this.age+=this.rate*dt*(reading?1:1.884)
      if(this.age>=2.19)this.age=-1
    }
    const t=this.age
    this.keep=damp(this.keep,t<0&&!this.reader.cane?mark:0,9,dt)
    const p=this.progress=smooth(.426,1.684,t)
    const sheet=smooth(.143,.418,t)*smooth(2.076,1.7,t)
    // Release a little before the sheet settles, so the thumb and
    // fingertips come clear of the stack under it.
    this.touch=Math.max(this.keep,smooth(0,.421,t)*smooth(2.106,1.436,t))
    leaf.position.z=.003+.009*Math.max(sheet,this.keep)
    leaf.rotation.y=-.171-2.8*p-.337*this.keep
    corner.rotation.y=-.342*sin(2*PI*p)-.063*this.keep
    corner.rotation.x=-.107*sin(PI*p)
  }

  edge(f:Figure,point:Vector3){
    const {leaf,corner}=f.extras
    // Aim at the part of the sheet carried entirely by the outer joint.
    // Its row of printed lines and the fingertip bend together.
    return point.set(.087+.002*this.progress,.022-.071*this.keep,-.005)
      .applyQuaternion(corner.quaternion).add(corner.position)
      .applyQuaternion(leaf.quaternion).add(leaf.position)
  }
}
