import * as T from 'three'
import {Builder} from '../core/builder'
import {glazing} from './glasshouse'
import {port,sortie,type Bay} from './airlock'
import {publish,transitBatch} from './lifts'
import {rod,type V} from './props'
import type {Site} from './site'
import {gait} from './transfer'

const chalk=0xf1f0e1,trim=0xe36123,visor=0x254667,blue=0x467781,
  seal=0x182031,joint=0x354458,cap=0x8b999d,glass=0x3c9abc
const zAxis:V=[Math.PI*.5,0,0],xAxis:V=[0,0,Math.PI*.5]

function suit(){
  const b=new Builder('indexed')
  b.ball(.207,joint,[0,.014,0],[1.06,.733,.721],8)
  const torso=new T.CylinderGeometry(.204,.179,.419,10)
  torso.scale(1.127,1,.839)
  b.add(torso,chalk,[0,.244,0])
  b.ball(.211,chalk,[0,.411,-.004],[1.192,.487,.766],9)
  b.cyl(.189,.17,.069,seal,[0,.498,.004],undefined,11)
  b.cyl(.199,.191,.034,cap,[0,.532,.004],undefined,11)
  b.box(.356,.531,.217,blue,[0,.287,-.199])
  b.box(.317,.357,.122,chalk,[0,.309,-.27])
  b.box(.351,.135,.163,seal,[0,.559,-.203])
  b.box(.322,.081,.131,trim,[0,.073,-.258])
  for(const side of [-1,1]){
    b.cyl(.056,.056,.388,trim,[side*.188,.313,-.204],undefined,7)
    b.ball(.056,chalk,[side*.188,.506,-.204],1,6)
    b.ball(.056,joint,[side*.188,.124,-.204],1,6)
    b.box(.061,.32,.041,blue,[side*.153,.284,.127],[0,0,side*.065])
    rod(b,[side*.146,.396,-.18],[side*.155,.494,.144],.031,joint,6)
  }
  b.box(.368,.151,.097,seal,[0,.306,.153])
  b.box(.336,.118,.068,trim,[0,.307,.178])
  b.box(.154,.066,.014,visor,[-.061,.311,.211])
  for(let k=0;k<3;k++)b.box(.024,.025,.018,k===0?0xf3cf4b:0x48b9df,[.054+k*.039,.319,.211])
  b.box(.396,.072,.303,joint,[0,.111,.004])
  b.box(.117,.063,.05,cap,[0,.116,.154])
  return b
}

function helmet(){
  const b=new Builder('indexed')
  b.ball(.21,chalk,[0,.678,.012],[1.016,1.097,1.04],20)
  b.ball(.205,seal,[0,.673,.094],[.967,.873,.864],24)
  b.box(.219,.049,.102,chalk,[.003,.857,.124],[.157,0,0])
  b.box(.193,.032,.033,joint,[.003,.851,.173],[.157,0,0])
  for(const sign of [-1,1]){
    b.cyl(.084,.084,.061,joint,[sign*.196,.664,.04],xAxis,9)
    b.cyl(.064,.064,.063,trim,[sign*.201,.665,.04],xAxis,9)
    b.cyl(.041,.041,.071,cap,[sign*.204,.665,.04],xAxis,9)
    b.box(.058,.027,.027,0xe9feff,[sign*.053,.852,.193])
  }
  return b
}

function limbs(){
  const thigh=new Builder('indexed'),shin=new Builder('indexed'),boot=new Builder('indexed')
  thigh.cyl(.119,.091,.428,chalk,[0,-.216,0],undefined,9)
  thigh.cyl(.119,.118,.073,blue,[0,-.139,0],undefined,9)
  thigh.box(.114,.111,.049,cap,[0,-.238,.096])
  thigh.ball(.108,joint,[0,-.424,.009],1,8)
  thigh.box(.138,.146,.039,trim,[0,-.417,.099])
  shin.cyl(.102,.091,.37,chalk,[0,-.22,0],undefined,9)
  for(let k=0;k<3;k++)shin.cyl(.107,.107,.04,joint,[0,-.284-.051*k,0],undefined,9)
  shin.cyl(.104,.103,.061,trim,[0,-.161,0],undefined,9)
  boot.ball(.086,seal,[0,-.007,.051],[1.06,.809,1.916],8)
  boot.box(.17,.038,.284,cap,[0,-.066,.055])
  boot.cyl(.098,.097,.103,joint,[0,.054,0],undefined,9)
  const arm=new Builder('indexed'),sleeve=new Builder('indexed')
  arm.ball(.113,chalk,[0,-.012,0],1,8)
  arm.cyl(.102,.089,.213,chalk,[0,-.147,0],undefined,8)
  arm.cyl(.104,.104,.053,trim,[0,-.129,0],undefined,8)
  arm.cyl(.096,.096,.049,blue,[0,-.224,0],undefined,8)
  arm.ball(.091,joint,[0,-.303,0],1,7)
  sleeve.cyl(.09,.074,.226,chalk,[0,-.135,0],undefined,9)
  sleeve.cyl(.082,.082,.046,blue,[0,-.231,0],undefined,8)
  sleeve.ball(.084,joint,[0,-.301,0],[.821,1.221,.951],8)
  sleeve.ball(.041,seal,[0,-.302,.058],[.896,1.22,1.16],6)
  return {thigh,shin,boot,arm,sleeve}
}

function camera(){
  const b=new Builder('indexed')
  b.box(.126,.173,.082,seal,[0,.011,0])
  b.box(.329,.161,.151,trim,[-.108,.087,.043])
  b.box(.361,.056,.171,seal,[-.099,.152,.052])
  b.box(.081,.058,.113,cap,[-.243,.129,.058])
  b.cyl(.094,.095,.223,joint,[-.148,.078,.054],zAxis,11)
  b.cyl(.091,.091,.083,seal,[-.148,.078,.186],zAxis,11)
  b.cyl(.078,.078,.049,glass,[-.148,.078,.219],zAxis,11)
  b.cyl(.046,.046,.031,visor,[-.148,.078,.234],zAxis,9)
  b.ball(.016,0xe7f9ff,[-.173,.096,.249],1,5)
  return b
}

export function observers(site:Site,bays:Bay[],finish:T.Material){
  const n=bays.length
  const torso=transitBatch(site,'Survey suits',suit(),finish,n)
  const visorGlass=site.material(new T.MeshStandardMaterial({vertexColors:true,metalness:.213,roughness:.227}))
  const hat=transitBatch(site,'Observer helmets',helmet(),visorGlass,n)
  const glassShell=new Builder('indexed').ball(.199,visor,[0,.673,.124],[.921,.807,.818],24)
  const mask=transitBatch(site,'Visor reflections',glassShell,glazing(site,'visor'),n)
  mask.instanceMatrix=hat.instanceMatrix
  const lens=transitBatch(site,'Rangefinders',camera(),finish,n)
  const pieces=limbs()
  const part=(name:string,b:Builder)=>transitBatch(site,name,b,finish,n*2)
  const high=part('Observer legs',pieces.thigh),low=part('Observer knees',pieces.shin)
  const shoes=part('Survey boots',pieces.boot)
  const sleeves=part('Survey gloves',pieces.sleeve),arms=part('Survey sleeves',pieces.arm)
  for(const bank of [torso,hat,high,low,shoes,sleeves,arms])bank.castShadow=true
  const root=new T.Matrix4(),local=new T.Matrix4(),origin=new T.Matrix4()
  const angles=new T.Euler()
  const put=(mesh:T.InstancedMesh,i:number,x:number,y:number,z:number,angle=0,yaw=0)=>{
    local.makeRotationFromEuler(angles.set(-angle,yaw,0,'YXZ'))
    local.setPosition(x,y,z)
    mesh.setMatrixAt(i,origin.multiplyMatrices(root,local))
  }
  site.move.push(()=>{
    let i=0,j=0
    for(const q of bays){
      if((site.focus.x-q.x)**2+(site.focus.z-q.z)**2>(site.small?56:99)**2)continue
      const p=sortie(q,site.time)
      if(p.z<port.door*q.size&&p.door<.012)continue
      root.makeRotationY(q.yaw+p.yaw)
      root.setPosition(q.x+p.z*Math.sin(q.yaw),q.y+q.size*port.floor,q.z+p.z*Math.cos(q.yaw))
      const left=gait(p,-1)
      const breath=.004*Math.sin(site.time*1.897+q.id)
      const hip=left.hip
      put(torso,i,0,hip+breath,0,-p.speed*.036)
      put(hat,i,0,hip+breath,0,.03*Math.sin(site.time*.841+q.id),.136*Math.sin(site.time+q.id)*(1-p.focus))
      for(const sign of [-1,1]){
        const v=sign<0?left:gait(p,sign)
        const x=.107*sign
        put(high,j,x,hip,0,v.upper)
        put(low,j,x,hip-.445*Math.cos(v.upper),.445*Math.sin(v.upper),v.lower)
        put(shoes,j,x,v.heel,v.forward)
        const a=sign>0?p.a:v.arm-.119
        const b=sign>0?p.b:v.arm+.411
        const shoulder=hip+.405+breath,u=.269*sign
        const y=shoulder-.307*Math.cos(a),z=.307*Math.sin(a)
        put(arms,j,u,shoulder,0,a)
        put(sleeves,j++,u,y,z,b)
        if(sign>0)put(lens,i,u,y-.307*Math.cos(b),z+.307*Math.sin(b),.429*(p.focus-1))
      }
      i++
    }
    for(const mesh of [torso,lens,hat])publish(mesh,i)
    mask.count=i
    mask.visible=i>0
    mask.boundingSphere=null
    for(const mesh of [high,low,shoes,arms,sleeves])publish(mesh,j)
  })
}
