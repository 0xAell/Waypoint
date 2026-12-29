import * as T from 'three'
import {Builder} from '../core/builder'
import {publish,transitBatch} from './lifts'
import {rod,type V} from './props'
import {axleGap,calibrate,patrol,surveys,wheelRadius,type Circuit} from './rover'
import type {Site} from './site'
import type {Plateau} from './wastes'
import {contacts,ruts} from './tiremarks'
import {boring} from './auger'
import {enamel} from './enamel'
import {throwDust} from './dust'

const ivory=0xede4c9,silver=0xa7b2b4,oxide=0xd24424,ochre=0xf5a029,
  dark=0x30353f,battery=0x476879,seal=0x1b262e,tire=0x362e29
const amber=0xff8d29,ice=0x9ce9ff,red=0xff301f
const transverse:V=[0,0,Math.PI*.5],forward:V=[Math.PI*.5,0,0]

function wheel(){
  const b=new Builder('indexed')
  const profile:[number,number][]=[
    [0,-.18],[.28,-.18],[.416,-.169],[.45,-.131],
    [.458,.131],[.416,.169],[.271,.181],[0,.18],
  ]
  b.lathe(profile,tire,undefined,transverse,16)
  b.cyl(.285,.285,.387,dark,undefined,transverse,14)
  b.cyl(.218,.218,.411,ochre,undefined,transverse,12)
  b.cyl(.179,.179,.417,silver,undefined,transverse,10)
  b.cyl(.111,.111,.438,seal,undefined,transverse,8)
  for(let i=0;i<18;i++){
    const angle=i*Math.PI/9
    const a=wheelRadius-.023
    const s=Math.sin(angle),c=Math.cos(angle)
    b.box(.294,.046,.08,i%2?0x453c33:0x514032,[0,c*a,s*a],[angle,i%2?.16:-.16,0])
    if(i%3===0)b.cyl(.021,.021,.441,dark,[0,.14*c,.14*s],transverse,5)
  }
  for(const sign of [-1,1])b.box(.024,.116,.054,ivory,[sign*.197,.232,0])
  return b
}

function suspension(){
  const b=new Builder('indexed')
  b.cyl(.079,.093,.82,silver,[0,.426,0],undefined,7)
  b.cyl(.123,.129,.541,ochre,[0,.731,0],undefined,8)
  b.cyl(.14,.14,.084,seal,[0,.479,0],undefined,8)
  for(const y of [.59,.675,.76,.845])b.cyl(.129,.129,.033,oxide,[0,y,0],undefined,8)
  b.cyl(.154,.148,.189,dark,[0,.069,0],undefined,8)
  return b
}

function shell(){
  const b=new Builder('indexed'),l=new Builder('indexed')
  b.box(1.204,.29,3.364,dark,[0,-.091,0])
  b.box(1.447,.176,3.488,seal,[0,.104,0])
  b.box(1.617,.368,3.581,ivory,[0,.31,0])
  b.box(1.7,.17,3.66,oxide,[0,.468,0])
  b.box(1.721,.121,3.674,ivory,[0,.577,0])
  b.box(1.104,.14,3.433,dark,[0,.634,0])
  for(const side of [-1,1]){
    const a=side*.716
    b.box(.114,.186,2.87,dark,[a,.634,-.174])
    b.box(.11,.06,2.78,silver,[a,.732,-.174])
    for(const axle of [-1,0,1]){
      const z=axle*axleGap
      b.box(.275,.29,.541,dark,[a,.079,z])
      b.box(.095,.242,.404,silver,[a*1.176,.106,z])
      b.box(.111,.087,.364,ochre,[a*1.174,.21,z])
      b.box(.157,.076,.883,ivory,[a*1.238,.543,z])
    }
    b.box(.46,.137,.122,dark,[side*.543,.287,1.81])
    b.box(.464,.13,.124,dark,[side*.543,.289,-1.812])
    for(let i=0;i<3;i++){
      l.box(.109,.093,.044,ice,[side*(.407+.133*i),.287,1.871],undefined,2.47)
      l.box(.107,.084,.044,red,[side*(.407+.133*i),.289,-1.873],undefined,1.885)
    }
    b.box(.414,.22,.187,silver,[side*.59,-.058,1.791])
    for(const end of [-1,1]){
      b.box(.087,.59,.124,dark,[side*.54,.288,1.697*end],[end*.08,0,0])
      rod(b,[a,.632,1.624*end],[a,.861,1.511*end],.048,ochre)
      rod(b,[a,.861,1.511*end],[a,.861,1.302*end],.048,ochre)
      rod(b,[a,.861,1.302*end],[a,.639,1.217*end],.048,ochre)
    }
  }
  for(const end of [-1,1]){
    b.box(.601,.2,.103,battery,[0,.314,1.819*end])
    for(let j=0;j<5;j++)b.box(.061,.151,.134,seal,[(j-2)*.104,.309,1.821*end])
    b.box(1.126,.094,.141,seal,[0,.039,1.829*end])
  }
  b.cyl(.179,.213,.201,dark,[.462,.699,.169],undefined,10)
  // Receiver mast above a small, sealed instrument bay.
  b.box(1.15,.171,.684,ochre,[0,.742,1.251])
  b.box(1.157,.073,.691,dark,[0,.861,1.251])
  b.cyl(.211,.281,.336,silver,[0,.986,1.28])
  b.cyl(.151,.151,.669,ivory,[0,1.438,1.28])
  for(let j=0;j<3;j++)b.cyl(.173,.173,.089,j===1?oxide:seal,[0,1.303+.189*j,1.28],undefined,10)
  b.cyl(.214,.197,.163,seal,[0,1.738,1.28])
  b.cyl(.043,.065,.85,dark,[-.64,1.166,-1.24],undefined,6)
  b.cyl(.013,.019,.983,silver,[-.64,2.047,-1.24],undefined,5)
  l.cyl(.039,.044,.078,amber,[-.64,2.54,-1.24],undefined,7,2.861)
  b.box(.613,.413,.958,battery,[-.332,.827,.186])
  for(let j=0;j<8;j++)b.box(.654,.062,.067,silver,[-.331,1.046,.609-j*.117])
  b.box(.173,.294,.917,seal,[-.632,.882,.185])
  l.box(.023,.088,.41,amber,[-.722,.939,.202],undefined,1.74)
  return {body:b,lights:l}
}

function instruments(){
  const b=new Builder('indexed')
  b.box(.816,.342,.391,ivory,[0,.144,0])
  b.box(.73,.306,.13,seal,[0,.14,.166])
  b.box(.863,.082,.537,oxide,[0,.332,.046])
  for(const side of [-1,1]){
    b.cyl(.117,.117,.172,dark,[side*.215,.154,.236],forward,12)
    b.cyl(.103,.103,.049,0x3a83a7,[side*.215,.154,.323],forward,10)
    b.cyl(.066,.066,.039,0x224960,[side*.215,.154,.341],forward,10)
    b.ball(.019,0xd7f2e7,[side*.215-.029,.176,.355],1,5)
    b.cyl(.098,.098,.127,silver,[side*.402,.127,-.011],transverse,8)
    b.box(.094,.063,.084,seal,[side*.21,.132,-.196])
  }
  b.box(.048,.224,.29,dark,[0,.174,-.103])
  return b
}

function rack(k:number){
  const b=new Builder('indexed')
  b.box(1.24,.086,.928,silver,[0,.741,0])
  if(k===0){
    for(const x of [-.348,.348]){
      b.box(.533,.568,.826,battery,[x,1.066,0])
      b.box(.593,.058,.86,dark,[x,1.326,0])
      for(const sign of [-1,1]){
        b.box(.049,.61,.747,ivory,[x+sign*.213,1.081,0])
        b.box(.328,.143,.081,ochre,[x,1.094,sign*.401])
      }
    }
  }else if(k===1){
    b.box(.888,.11,.681,dark,[0,.84,0])
    for(const x of [-.381,0,.381]){
      b.cyl(.184,.186,.913,oxide,[x,1.274,0])
      b.cyl(.192,.193,.286,ivory,[x,1.416,0])
      b.ball(.181,ivory,[x,1.716,0],[1,.56,1],9)
      b.cyl(.069,.094,.114,dark,[x,1.831,0],undefined,7)
    }
    b.box(1.2,.083,.409,silver,[0,1.139,0])
  }else{
    b.cyl(.094,.179,.517,seal,[0,1.021,0])
    b.box(1.867,.084,.956,dark,[0,1.394,0],[.296,0,0])
    for(let i=-3;i<=3;i++)for(let j=-1;j<=1;j++)
      b.box(.239,.046,.297,i%2?0x46669a:0x324d7b,[i*.262,1.46-.092*j,.299*j+.02],[.296,0,0])
  }
  return b
}

function team(site:Site,jobs:Circuit[]){
  const n=jobs.length
  const {body,lights}=shell()
  const sand=contacts(site,n)
  const coat=enamel(site,.643)
  const drill=boring(site,n,coat)
  const base=transitBatch(site,'Field rovers',body,coat,n)
  const lamps=transitBatch(site,'Rover running lamps',lights,site.lit,n)
  const eyes=transitBatch(site,'Survey optics',instruments(),site.paint,n)
  const wheels=transitBatch(site,'Rover tires',wheel(),enamel(site,.437,false),n*6)
  const arms=transitBatch(site,'Survey struts',suspension(),coat,n*6)
  const crates=[0,1,2].map(k=>transitBatch(site,'Rover equipment '+k,rack(k),coat,n))
  for(const mesh of [base,eyes,wheels,...crates])mesh.castShadow=true
  const pivot=new T.Matrix4(),local=new T.Matrix4(),world=new T.Matrix4()
  const rotation=new T.Euler()
  const up=new T.Vector3(0,1,0),mount=new T.Vector3(),hub=new T.Vector3()
  const scaled=new T.Vector3(),align=new T.Quaternion()
  site.move.push(()=>{
    let i=0,j=0
    const counts=[0,0,0]
    for(const plan of jobs){
      const q=plan.q
      const range=site.small?91:148
      if(Math.hypot(site.focus.x-q.x,site.focus.z-q.z)>range+q.rz)continue
      const p=patrol(plan,site.time)
      sand.roll(p,plan)
      pivot.makeRotationFromEuler(rotation.set(p.pitch,p.yaw,p.roll,'YXZ'))
      pivot.setPosition(p.x,p.y,p.z)
      drill.place(p,plan,pivot)
      base.setMatrixAt(i,pivot)
      lamps.setMatrixAt(i,pivot)
      const k=q.block%3
      local.makeTranslation(0,0,-.886)
      crates[k].setMatrixAt(counts[k]++,world.multiplyMatrices(pivot,local))
      const t=site.time+q.block
      const slew=Math.sin(.734*t)*1.353+Math.sin(t*1.67)*.212
      local.makeRotationFromEuler(rotation.set(.13*Math.sin(.92*t),slew,0,'YXZ'))
      local.setPosition(0,1.814,1.28)
      eyes.setMatrixAt(i++,world.multiplyMatrices(pivot,local))
      for(const w of p.wheels){
        world.makeRotationFromEuler(rotation.set(w.angle,w.yaw,0,'YXZ'))
        world.setPosition(w.x,w.y,w.z)
        wheels.setMatrixAt(j,world)
        hub.set(-w.side*.158,0,0).applyMatrix4(world)
        mount.set(w.side*.674,.061,w.axle*axleGap).applyMatrix4(pivot).sub(hub)
        const length=mount.length()
        align.setFromUnitVectors(up,mount.normalize())
        world.compose(hub,align,scaled.set(1,length,1))
        arms.setMatrixAt(j++,world)
      }
    }
    sand.finish()
    drill.finish()
    for(const mesh of [base,lamps,eyes])publish(mesh,i)
    for(const mesh of [wheels,arms])publish(mesh,j)
    for(const [k,b] of crates.entries())publish(b,counts[k])
  })
}

export function* workers(site:Site,ground:Plateau){
  const jobs:Circuit[]=[]
  for(const q of surveys()){
    jobs.push(calibrate(q,ground))
    if(jobs.length%4===0)yield
  }
  yield* ruts(site,jobs)
  team(site,jobs)
  throwDust(site,jobs)
}
