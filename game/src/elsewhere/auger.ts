import * as T from 'three'
import {Builder} from '../core/builder'
import {publish,transitBatch} from './lifts'
import {linkRadius,sampleAt} from './borer'
import type {Circuit,patrol} from './rover'
import type {V} from './props'
import type {Site} from './site'

const navy=0x283443,brass=0xffaa32,oxide=0xc44621,white=0xeee7d7,silver=0x9bafba
const pin:V=[Math.PI*.5,0,0]

function linkage(){
  const b=new Builder('indexed')
  const h=linkRadius
  b.box(.157,h,.213,white,[0,h*.5,0])
  b.box(.192,h*.321,.227,oxide,[0,h*.471,0])
  b.box(.12,.237,.236,navy,[0,h*.276,0])
  b.cyl(.154,.154,.278,navy,undefined,pin,12)
  b.cyl(.131,.131,.308,brass,undefined,pin,11)
  b.cyl(.08,.08,.336,silver,undefined,pin,9)
  for(const sign of [-1,1]){
    b.cyl(.028,.031,h*.76,silver,[.081*sign,h*.5,.087*sign],undefined,5)
    b.cyl(.046,.048,h*.371,navy,[.081*sign,h*.647,.087*sign],undefined,6)
    b.cyl(.049,.049,h*.063,brass,[.081*sign,h*.539,.087*sign],undefined,6)
    b.box(.081,.049,.016,brass,[0,.343,.121*sign])
    for(let j=0;j<3;j++)b.box(.121,.029,.025,silver,[0,.51+j*.06,.111*sign])
  }
  return b
}

function holder(){
  const b=new Builder('indexed')
  b.cyl(.104,.104,.141,navy,[0,-.291,0])
  b.cyl(.183,.108,.147,oxide,[0,-.178,0])
  b.cyl(.194,.194,.454,white,[0,.116,0])
  b.cyl(.206,.203,.087,navy,[0,.37,0])
  b.cyl(.17,.194,.093,silver,[0,.449,0])
  b.cyl(.149,.149,.471,navy,undefined,pin,10)
  b.cyl(.107,.107,.494,oxide,undefined,pin,9)
  for(let j=0;j<10;j++){
    const a=j*Math.PI*.2
    b.box(.049,.169,.033,navy,[.186*Math.sin(a),.211,.186*Math.cos(a)],[0,a,0])
  }
  return b
}

function flutes(){
  const b=new Builder('indexed')
  const h=.472,r=.087
  b.cyl(.041,.04,1.184,silver,[0,.622,0],undefined,9)
  b.cyl(.069,.006,.091,navy,[0,.044,0],undefined,10)
  const points:number[]=[],index:number[]=[]
  for(let j=0;j<=50;j++){
    const a=j/50*Math.PI*7.5
    for(const k of [1,-1]){
      const radius=k===1?r:.034
      const y=.076+h*j/50+k*.009
      points.push(radius*Math.sin(a),y,radius*Math.cos(a))
    }
    if(j===50)continue
    const n=j*2
    index.push(n,n+1,n+2,n+2,n+1,n+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setIndex(index)
  g.computeVertexNormals()
  b.add(g,brass)
  b.cyl(.067,.069,.091,navy,[0,.59,0],undefined,9)
  return b
}

export function boring(site:Site,n:number,finish:T.Material){
  const arms=transitBatch(site,'Sampling arms',linkage(),finish,2*n)
  const heads=transitBatch(site,'Core heads',holder(),finish,n)
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const drills=transitBatch(site,'Spiral augers',flutes(),mat,n)
  const band=new Builder('indexed').cyl(.161,.163,.049,0x9cf8ff,[0,-.207,0],undefined,11,2.164)
  const lamps=transitBatch(site,'Sampler lamp',band,site.lit,n)
  heads.castShadow=arms.castShadow=true
  const u=new T.Vector3(),v=new T.Vector3(),w=new T.Vector3()
  const part=new T.Matrix4(),turn=new T.Matrix4()
  let i=0
  const align=(up:T.Vector3,side:T.Vector3,at:T.Vector3)=>{
    u.crossVectors(up,side).normalize()
    w.crossVectors(u,up).normalize()
    return part.makeBasis(u,up,w).setPosition(at)
  }
  return {
    place(vehicle:ReturnType<typeof patrol>,plan:Circuit,chassis:T.Matrix4){
      const p=sampleAt(plan,vehicle,chassis)
      const {shoulder,elbow,head,side,tip,turns,shaft}=p
      arms.setMatrixAt(i*2,align(v.subVectors(elbow,shoulder).normalize(),side,shoulder))
      arms.setMatrixAt(i*2+1,align(v.subVectors(head,elbow).normalize(),side,elbow))
      align(shaft,side,head)
      heads.setMatrixAt(i,part)
      lamps.setMatrixAt(i,part)
      part.setPosition(tip).multiply(turn.makeRotationY(turns*Math.PI*2))
      drills.setMatrixAt(i++,part)
    },
    finish(){
      publish(arms,i*2)
      for(const mesh of [heads,lamps,drills])publish(mesh,i)
      i=0
    },
  }
}
