import * as T from 'three'
import {Builder} from '../core/builder'
import {brass,charcoal,floor,porcelain} from './atrium'
import {changingTrains,gait} from './transfer'
import {stations} from './interchange'
import {publish,transitBatch} from './lifts'
import {rod} from './props'
import type {Site} from './site'

const skin=[0x915532,0xf4c699,0xc37c4c]
const jackets=[0xd77932,0x863f58,0x285687]
const hair=[0x202024,0x783521,0x312223]
const accent=[0xffce7e,0x7fe7de,0xe5ccbd]

function commuter(i:number){
  const b=new Builder('indexed')
  const coat=jackets[i],face=skin[i],trim=accent[i],black=hair[i]
  b.ball(.159,0x263346,[0,-.002,-.004],[1.171,.826,.852],7)
  const core=new T.CylinderGeometry(.168,.159,.481,8)
  core.scale(1.146,1,.824)
  b.add(core,coat,[0,.223,0])
  b.ball(.178,coat,[0,.428,0],[1.27,.481,.726],7)
  b.cyl(.081,.081,.142,face,[0,.532,0],undefined,7)
  b.cyl(.104,.119,.061,trim,[0,.491,0],undefined,8)
  b.box(.016,.412,.016,trim,[0,.217,.132])
  b.box(.08,.026,.017,trim,[-.078,.351,.124])
  b.ball(.113,face,[0,.663,.024],[.926,1.21,1.01],9)
  b.ball(.12,black,[0,.708,-.013],[1.012,.834,.982],8)
  b.ball(.087,black,[0,.664,-.049],[1.182,.872,.962],8)
  b.ball(.017,face,[0,.639,.134],[.71,1,1.041],5)
  b.box(.031,.006,.011,0x733e33,[0,.612,.124])
  for(const s of [-1,1]){
    b.ball(.021,face,[s*.101,.651,.016],[.761,1.35,1],5)
    b.ball(.011,black,[s*.041,.669,.13],[.891,.69,.76],5)
    b.box(.026,.009,.013,black,[s*.04,.684,.129])
    b.box(.046,.379,.036,charcoal,[s*.126,.33,.104],[0,0,-.088*s])
  }
  if(i===0){
    // Orchard staff carry a rack of seedlings in a narrow pack.
    b.ball(.127,0x375e51,[0,.749,.004],[1.03,.593,1.077],8)
    b.ball(.099,0x376457,[0,.732,.121],[1.12,.146,.761],7)
    b.box(.313,.319,.132,0x805038,[0,.227,-.16])
    b.box(.333,.073,.153,brass,[0,.349,-.173])
    for(let k=0;k<4;k++){
      const x=-.103+k*.069
      const l=.107+.062*(k%2)
      b.cyl(.008,.008,l,0x41724c,[x,.373+l*.5,-.196],undefined,4)
      for(const s of [-1,1])b.ball(.048,0x7db754,[x+.026*s,.368+l+.026*s,-.196],[.75,.341,1],5)
    }
  }else if(i===1){
    b.ball(.074,black,[0,.784,-.089],[1.066,.855,1.14],7)
    b.ball(.048,black,[.041,.624,-.103],[1.221,1.701,.849],6)
    for(const side of [-1,1]){
      b.ball(.051,charcoal,[side*.109,.663,.006],[.631,1.24,1],6)
      b.ball(.038,trim,[side*.129,.667,.011],[.558,1.22,1],6)
      rod(b,[side*.114,.672,.006],[side*.098,.764,.009],.018,charcoal,4)
    }
    b.box(.28,.337,.146,floor,[0,.249,-.167])
    b.box(.278,.033,.164,trim,[0,.364,-.169])
    b.box(.254,.163,.109,coat,[0,.187,-.231])
  }else{
    for(const s of [-1,1]){
      b.ball(.042,0x395669,[s*.049,.667,.127],[1.082,.671,.427],6)
      b.box(.009,.014,.109,charcoal,[s*.094,.672,.073])
    }
    b.box(.021,.009,.017,0x25354b,[0,.667,.138])
    b.box(.326,.237,.134,0x8a4236,[0,.18,-.167])
    for(const s of [-1,1]){
      b.cyl(.037,.037,.462,porcelain,[s*.064,.334,-.179],[.073,0,.121],7)
      b.cyl(.038,.038,.045,brass,[s*.064-.011,.426,-.178],[.073,0,.121],7)
    }
  }
  return b
}

function legs(){
  const thigh=new Builder('indexed'),shin=new Builder('indexed'),shoe=new Builder('indexed')
  thigh.cyl(.088,.067,.436,0x263346,[0,-.213,0],undefined,7)
  thigh.ball(.071,0x293747,[0,-.43,0],[1,1.119,.998],6)
  shin.cyl(.064,.046,.451,0x283743,[0,-.224,0],undefined,7)
  shin.cyl(.05,.047,.073,0x1d2934,[0,-.398,0],undefined,7)
  shoe.ball(.063,0x172033,[0,-.027,.057],[.988,.716,2.01],7)
  shoe.box(.119,.026,.218,0x988e80,[0,-.071,.057])
  return {thigh,shin,shoe}
}

function arm(){
  const b=new Builder('indexed')
  b.cyl(.067,.051,.296,0x25364b,[0,-.147,.003],undefined,6)
  b.ball(.067,0x26374a,[0,.011,0],1,6)
  b.ball(.053,0x25364b,[0,-.279,.004],1,6)
  b.cyl(.054,.039,.249,0x304259,[0,-.398,.041],[-.299,0,0],6)
  b.cyl(.044,.044,.058,0xa68961,[0,-.49,.071],[-.299,0,0],6)
  b.ball(.054,0x202837,[0,-.542,.089],[.791,1.341,1],6)
  return b
}

export function waiting(site:Site){
  const capacity=stations.length*5
  const bank=(name:string,b:Builder)=>transitBatch(site,'Transferring '+name,b,site.paint,capacity*2)
  const kind=[0,1,2].map(i=>bank('commuter '+i,commuter(i)))
  const lower=legs()
  const thigh=bank('knees',lower.thigh),shin=bank('shins',lower.shin),shoe=bank('feet',lower.shoe)
  const sleeve=bank('sleeves',arm())
  const base=new T.Matrix4(),local=new T.Matrix4(),world=new T.Matrix4()
  const counts=[0,0,0]
  let n=0
  const put=(mesh:T.InstancedMesh,i:number,x:number,y:number,z:number,angle=0)=>{
    local.makeRotationX(-angle)
    local.setPosition(x,y,z)
    mesh.setMatrixAt(i,world.multiplyMatrices(base,local))
  }
  function dress(p:ReturnType<typeof changingTrains>[number],seated=false){
    base.makeRotationY(p.yaw)
    base.setPosition(p.x,p.y,p.z)
    const left=gait(p,-1)
    const hip=seated?.659:left.hip
    const breath=Math.sin(site.time*1.47+p.id*1.79)
    put(kind[p.style],counts[p.style]++,0,hip+.003*breath,0,-.019*p.speed+.01*breath)
    for(const side of [-1,1]){
      const step=side<0?left:gait(p,side)
      const high=seated?1.285:step.upper,low=seated?-.071:step.lower
      const z=.445*Math.sin(high),y=hip-.445*Math.cos(high)
      const x=.091*side
      put(thigh,n,x,hip,0,high)
      put(shin,n,x,y,z,low)
      put(shoe,n,x,seated?.085:step.heel,seated?z+.445*Math.sin(low):step.forward)
      put(sleeve,n,.206*side,hip+.385,0,seated?.847:step.arm+.023*breath)
      n++
    }
  }
  site.move.push(()=>{
    const reach=site.small?79:147
    counts.fill(0)
    n=0
    for(const q of stations){
      if((q.x-site.focus.x)**2+(q.z-site.focus.z)**2>reach*reach)continue
      for(const rider of changingTrains(q,site.time))dress(rider)
      for(const side of [-1,1]){
        const id=q.visit.index*3+side
        const style=(q.visit.index+1+side)%3
        const dz=(8.287+.873*((q.visit.index+side+1)%3))*side
        dress({x:q.x+5.536,z:q.z+dz,y:q.walk,distance:0,speed:0,yaw:-Math.PI*.5,id,style},true)
      }
    }
    for(const [i,b] of kind.entries())publish(b,counts[i])
    for(const m of [thigh,shin,shoe,sleeve])publish(m,n)
  })
}
