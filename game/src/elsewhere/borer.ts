import * as T from 'three'
import {smooth} from '../core/math'
import {roadHeight,type Circuit,type Survey,type patrol} from './rover'

export const linkRadius=1.183
const vertical=new T.Vector3(0,1,0)
export const lowering=(t:number)=>smooth(1.91,3.71,t)*smooth(5.76,4.63,t)
export const socket=(q:Survey)=>({x:q.home+q.side*2.572,z:q.z+q.side*.169})

/** Two equal rigid links take a core sampler off its transport cradle.
 * The auger travels along the final axis, which comes plumb before
 * contact even if the parked vehicle is leaning on one side. */
export function sampleAt(plan:Circuit,vehicle:ReturnType<typeof patrol>,body:T.Matrix4){
  const {q}=plan
  const t=vehicle.age
  const reach=smooth(.31,1.83,t)*smooth(7.286,5.83,t)
  const drive=lowering(t)
  const turns=13*smooth(1.82,5.79,t)
  const shoulder=new T.Vector3(.462,.816,.169).applyMatrix4(body)
  const head=new T.Vector3(1.416,1.613,.169).applyMatrix4(body)
  const shaft=new T.Vector3().setFromMatrixColumn(body,1).lerp(vertical,reach).normalize()
  if(reach>0){
    const {x,z}=socket(q)
    const y=roadHeight(plan.height,x,z)
    head.lerp(new T.Vector3(x,y+1.311,z),reach)
  }
  const side=new T.Vector3().setFromMatrixColumn(body,2)
  const chord=new T.Vector3().subVectors(head,shoulder)
  const rise=Math.sqrt(Math.max(0,linkRadius*linkRadius-.25*chord.lengthSq()))
  const up=new T.Vector3().crossVectors(side,chord).normalize()
  const elbow=shoulder.clone().addScaledVector(chord,.5).addScaledVector(up,rise)
  const tip=head.clone().addScaledVector(shaft,-.761-.743*drive)
  return {shoulder,elbow,head,tip,shaft,side,turns,reach,drive}
}
