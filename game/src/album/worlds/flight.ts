import {Rng} from '../../core/math'
import {surface,triangle,twig} from './forms'
import {tau,type Motion,type Pin,type World} from './world'

export interface Flock {
  body:number
  wing:number
  tip:number
  size?:number
  count?:number
  speed?:number
  rise?:(w:World)=>number
  show?:(w:World)=>number
  beat?:number
  broad?:number
  forked?:boolean
}

/** Position and tangent of a banked ellipse, recomputed for both wings
 * and the body. The roots rotate around the breast, not the tips. */
export function flock(w:World,nests:Pin[],o:Flock){
  const r=new Rng(33881)
  const pins:Pin[]=[]
  const angle:number[]=[],width:number[]=[],depth:number[]=[],shift:number[]=[]
  const count=o.count??5
  for(let n=0;n<nests.length;n++){
    const start=r.range(0,tau)
    const wide=r.range(13.64,22.71),deep=r.range(6.11,9.31)
    for(let i=0;i<count;i++){
      const dir=(i%2?1:-1)
      const scale=(o.size??1)*r.range(.87,1.141)
      pins.push(w.offset([nests[n]],-i*.297,r.range(-.44,.44)+i*.61,i*dir*.724,scale)[0])
      angle.push(start-.22*i+r.range(-.08,.09))
      width.push(wide+r.range(-1.51,1.77))
      depth.push(deep+r.range(-.71,.92))
      shift.push(r.next()*tau)
    }
  }
  const motion=(wing:number):Motion=>(w,pose,f,i)=>{
    const a=angle[i]+w.t*(o.speed??.286)
    const x=width[i]*Math.sin(a),z=depth[i]*Math.cos(a)
    const yaw=Math.atan2(depth[i]*Math.sin(a),width[i]*Math.cos(a))
    const flap=w.reduced?0:.53*Math.sin((o.beat??5.67)*w.t+shift[i])*(.67+.33*Math.cos(.83*w.t+f))
    const height=(o.rise?.(w)??0)+.57*Math.sin(2*a)+.61*Math.cos(1.14*a+f)
    pose.position.set(x,height,z)
    if(o.show)pose.scale.setScalar(o.show(w))
    pose.rotation.set(.23*Math.cos(a)-wing*flap,yaw,.038*Math.cos(a*2.06),'YZX')
  }
  w.piece('A flock · breasts',pins,b=>{
    b.ball(.123,o.body,[0,0,0],[2.67,.83,.936],8)
    b.ball(.096,o.body,[.244,.043,0],1,7)
    twig(b,0xcf8e49,[.293,.043,0],[.426,.023,0],.048,.018,5)
    if(o.forked)for(const s of [-1,1]){
      triangle(b,o.tip,[-.153,0,.073*s],[-.623,.071,.219*s],[-.319,0,0])
      triangle(b,o.wing,[-.153,0,.073*s],[-.319,0,0],[-.123,0,0])
    }else triangle(b,o.tip,[-.176,0,0],[-.436,.044,.136],[-.436,.044,-.136])
  },{motion:motion(0),margin:43,far:131,cast:false})
  for(const sign of [-1,1]){
    w.piece('A flock · '+(sign>0?'right wing':'left wing'),pins,b=>{
      surface(b,o.wing,5,3,(u,v)=>{
        const span=Math.sin((v+.143)*Math.PI*.861)
        const z=sign*v*(o.broad??.96)
        return [-.146*v+.17*Math.sin(3.36*v)+(u-.57)*.442*span,.212*Math.sin(v*3.32)+.038*Math.sin(u*Math.PI),z]
      })
      for(let j=0;j<4;j++){
        const front=(j-2)*.056
        const d=o.broad??.96
        triangle(b,o.tip,[front-.216,.107,d*.737*sign],[front-.073,.113,d*.731*sign],
          [-.191+front,-.103+.013*j,d*(1.01-.023*j)*sign])
      }
    },{motion:motion(sign),margin:43,far:131,cast:false})
  }
}

/** Paper moths open at a crease down their backs. The nest can dissolve
 * into them, so the cloak follows both slow changes and the actual beat. */
export function moths(w:World,nests:Pin[],wing:number,edge:number,level:(w:World)=>number,count=9){
  const pins=nests.flatMap(p=>Array.from({length:count},()=>p))
  for(const s of [-1,1])w.piece('Folded moths '+s,pins,(b,l)=>{
    triangle(b,wing,[0,.171,0],[s*.77,.57,-.13],[s*.59,-.21,-.029])
    triangle(b,edge,[0,.171,0],[s*.589,-.21,-.029],[0,-.039,0])
    triangle(b,wing,[0,0,0],[s*.51,-.119,-.03],[s*.391,-.539,-.089])
    triangle(b,edge,[0,0,0],[s*.391,-.539,-.089],[0,-.17,0])
    l.ball(.101,edge,[s*.491,.23,-.061],[1,1,.51],6,1.47)
    twig(b,0x544679,[0,.131,0],[s*.139,.387,.141],.013,.006,4)
  },{far:153,margin:17,cast:false,motion:(w,o,f,i)=>{
    const n=i%count,k=level(w),a=2.39991*n+.34*w.t+f
    const r=(1.391+8.47*k)*(.61+.61*n/count)
    o.position.set(Math.sin(a)*r,9.11*k+2.73*Math.sin(a*.71+f)+.641*n,Math.cos(a)*r*.637)
    o.rotation.set(-.21+.619*Math.sin(a+f),.441*Math.cos(a)+s*(.631+.61*Math.cos(4.691*w.t+n)),.281*Math.sin(a*1.371))
    o.scale.setScalar(.491+1.17*k)
  }})
}
