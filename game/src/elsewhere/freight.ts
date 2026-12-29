import * as T from 'three'
import {Builder} from '../core/builder'
import {berths,cranes,hoist} from './bridge'
import {enamel} from './enamel'
import {panels,plaque,type,type Pen} from './lettering'
import {publish,transitBatch} from './lifts'
import type {oreFields} from './outpost'
import {pin,rod,scatter,type Pin,type V} from './props'
import type {Site} from './site'

const seal=0x223043,steel=0x515d66,chrome=0xabb8bc,amber=0xf7aa31,
  trim=0xd9441f,white=0xe8e3d2,blue=0x337d92
const brass=0xe2a346
const axle:V=[0,0,Math.PI*.5],beam:V=[Math.PI*.5,0,0]
const cab=5.912,track=5.297

function bridge(){
  const b=new Builder('indexed'),l=new Builder('indexed')
  for(const side of [-1,1]){
    const x=side*track,z=side*cab
    for(const y of [.41,7.116,13.361])b.box(.471,.496,11.84,seal,[x,y,0])
    for(const sign of [-1,1]){
      const v=sign*cab
      b.box(.621,14.764,.546,steel,[x,7.227,v])
      b.box(.477,14.732,.607,amber,[x,7.219,v])
      b.box(.841,1.296,.77,seal,[x,.693,v])
      b.box(.778,.151,.716,white,[x,1.378,v])
      for(const y of [2.381,2.949,11.432,12.103])
        b.box(.702,.247,.699,trim,[x,y,v])
      b.box(.77,.476,.683,seal,[x,14.791,v])
      l.cyl(.173,.173,.353,0xff6927,[x,15.144,v],undefined,8,3.1)
      b.cyl(.189,.184,.099,seal,[x,15.361,v],undefined,8)
      rod(b,[x,7.081,v],[x,13.371,0],.106,chrome,7)
      rod(b,[x,.472,v],[x,7.081,0],.119,steel,7)
    }
    b.box(11.247,.804,.507,amber,[0,14.061,z])
    for(const y of [13.637,14.489])b.box(11.081,.093,.638,steel,[0,y,z])
    b.box(11.096,.104,.184,chrome,[0,14.585,z])
    for(let j=0;j<5;j++)b.box(.167,.543,.544,seal,[side*(3.028+.377*j),14.064,z],[0,0,.612])
    b.box(1.527,.297,.991,steel,[side*3.379,13.44,z])
    l.box(1.203,.117,.589,0xbeefff,[side*3.379,13.266,z],undefined,2.12)
  }
  for(const z of [4.126,4.973])rod(b,[-5.519,.17,z],[-5.519,14.311,z],.061,steel,6)
  for(let k=0;k<34;k++)b.box(.119,.069,.891,chrome,[-5.519,.443+.399*k,4.55])
  b.box(5.584,1.099,.257,seal,[0,14.063,6.269])
  return {b,l}
}

function crosshead(){
  const b=new Builder('indexed')
  for(const side of [-1,1]){
    const z=side*cab,x=side*.791
    b.box(.458,.402,12.279,blue,[x,15.024,0])
    for(const y of [14.812,15.217])b.box(.614,.101,12.389,steel,[x,y,0])
    b.box(2.184,.512,.928,trim,[0,15.141,z])
    for(const end of [-1,1]){
      b.cyl(.276,.276,.456,seal,[end*.682,14.881,z],beam,10)
      b.cyl(.171,.171,.502,amber,[end*.682,14.881,z],beam,10)
    }
  }
  return b
}

function winch(){
  const b=new Builder('indexed')
  b.box(.453,.352,7.417,steel,[0,14.702,0])
  for(const s of [-1,1]){
    const z=s*3.601
    b.box(2.103,.336,.982,amber,[0,15.492,z])
    b.box(.391,.941,.814,white,[0,14.947,z])
    b.cyl(.293,.294,2.154,seal,[0,14.269,z],axle,11)
    for(const side of [-1,1]){
      const x=side*.893
      b.cyl(.366,.366,.134,trim,[side*1.07,14.269,z],axle,11)
      b.cyl(.345,.345,.193,chrome,[x,14.269,z],axle,11)
    }
    b.box(.391,.441,6.452,blue,[s*.714,15.55,0])
  }
  return b
}

function grip(){
  const b=new Builder('indexed'),c=new Builder('indexed'),line=new Builder('indexed')
  b.box(.871,.367,8.178,steel,[0,3.054,0])
  for(const sign of [-1,1]){
    b.box(.231,.235,8.461,amber,[sign*.989,3.023,0])
    b.box(2.627,.337,.453,seal,[0,3.008,sign*4.278])
    b.box(2.559,.243,.479,brass,[0,3.067,sign*4.281])
    for(const side of [-1,1]){
      const x=side*.893,z=3.601*sign
      b.box(.471,.484,.414,steel,[x,3.19,z])
      b.cyl(.223,.223,.557,chrome,[x,3.319,z],axle,9)
      for(const run of [-.214,.214])line.cyl(.034,.034,1,seal,[x,.5,z+run],undefined,6)
    }
    for(let i=0;i<4;i++)b.box(.459,.179,.079,trim,[i*.659-.99,3.024,sign*4.533])
    c.box(.169,.429,.362,trim,[0,2.888,sign*4.28])
    c.box(.177,.131,.379,white,[0,2.727,sign*4.28])
  }
  return {b,c,line}
}

function load(water:boolean){
  const b=new Builder('indexed')
  for(const sign of [-1,1]){
    const x=sign*1.226,z=sign*4.454
    for(const h of [.12,2.72]){
      b.box(.167,.154,9.174,steel,[x,h,0])
      b.box(2.448,.154,.162,chrome,[0,h,z])
    }
    for(const end of [-1,1]){
      b.box(.169,2.596,.176,seal,[x,1.421,4.457*end])
      b.box(.181,.192,.196,amber,[x,2.683,4.457*end])
    }
    if(water){
      for(const side of [-1,1])rod(b,[x,.17,side*4.21],[x,2.687,side*1.135],.069,white,6)
    }else{
      for(let i=0;i<8;i++)b.box(.132,2.517,.262,trim,[sign*1.281,1.412,i*1.114-3.904])
      b.box(1.912,1.599,.137,seal,[0,1.546,z])
      b.box(1.712,1.458,.147,white,[0,1.527,z*1.008])
      for(let i=0;i<4;i++)b.box(.186,.966,.172,i===1?amber:trim,[i*.311-.497,1.527,z*1.01],[0,0,.314])
    }
  }
  if(water){
    b.cyl(1.147,1.147,7.914,white,[0,1.389,0],beam,16)
    for(const sign of [-1,1]){
      const z=3.971*sign
      b.ball(1.152,chrome,[0,1.389,z],[1,1,.42],12)
      b.cyl(.512,.512,.204,blue,[0,1.389,z*1.112],beam,12)
      b.cyl(.372,.372,.281,white,[0,1.389,z*1.11],beam,12)
      b.cyl(.136,.136,.347,seal,[0,1.389,z*1.121],beam,12)
      for(const u of [.637,2.587]){
        b.cyl(1.198,1.198,.227,blue,[0,1.389,u*sign],beam,15)
        b.cyl(1.212,1.212,.097,seal,[0,1.389,(u+.163)*sign],beam,15)
      }
    }
    b.cyl(1.197,1.197,.842,blue,[0,1.389,0],beam,16)
  }else b.box(2.514,2.589,8.879,0xda5827,[0,1.421,0])
  return b
}

const loads=['CORES','WATER','OXYGEN','DRILLS','FILTERS','PARTS']
function sealArt(g:Pen,i:number){
  const light=i<6,code=light?i+71:i-5
  g.fillStyle=light?'#e7dcc3':'#18313c'
  g.fillRect(0,0,256,80)
  g.fillStyle='#d85028'
  g.fillRect(0,0,76,80)
  type(g,String(code).padStart(2,'0'),38,43,52,65,'#fff2da','Arial,sans-serif')
  type(g,light?loads[i]:'ORISON',168,42,46,154,light?'#233241':'#ffebc2','Arial,sans-serif')
}

export function* freightYard(site:Site,lots:ReturnType<typeof oreFields>){
  const yards=cranes(lots)
  const feet=yards.map(q=>pin(q.x,q.y,q.z,q.yaw,q.size))
  const marks:Pin[]=[]
  for(const [i,q] of yards.entries()){
    const label=(x:number,y:number,z:number,w:number,h:number,k:number)=>{
      const point=new T.Vector3(x,y,z).applyMatrix4(feet[i].matrix)
      marks.push(pin(point.x,point.y,point.z,q.yaw,[w*q.size,h*q.size,1],plaque(k,.531)))
    }
    label(0,14.074,6.401,5.336,.962,i+6)
    for(const [side,{x,z}] of berths.entries()){
      for(let j=0;j<2;j++)label(x-.693,1.783+j*2.75,z+4.689,.697,.347,(i+2*side+j)%6)
    }
  }
  const {b,l}=bridge()
  const enamelled=enamel(site,1.644)
  scatter(site,'Bridge cranes',b,enamelled,feet,{far:305,cast:true})
  scatter(site,'Crane lamps',l,site.lit,feet,{far:304})
  panels(site,'Cargo seals',marks,256,80,4,yards.length+6,sealArt,195)
  yield
  const mount=grip(),n=feet.length
  const batch=(name:string,g:Builder,k=1)=>transitBatch(site,name,g,enamelled,n*k)
  const bridgeTop=batch('Crane crosshead',crosshead())
  const trolley=batch('Running trolley',winch())
  const lift=batch('Locking spreader',mount.b)
  const locks=batch('Container clamps',mount.c,2)
  const ropes=transitBatch(site,'Hoist ropes',mount.line,site.paint,n)
  const wet=batch('Water cases',load(true))
  const dry=batch('Science cases',load(false))
  for(const mesh of [bridgeTop,trolley,lift,wet,dry])mesh.castShadow=true
  const local=new T.Matrix4(),world=new T.Matrix4()
  site.move.push(()=>{
    let count=0
    for(const q of yards){
      if(Math.hypot(q.x-site.focus.x,q.z-site.focus.z)>(site.small?151:247))continue
      const p=hoist(q,site.time)
      const put=(g:T.InstancedMesh,x:number,y:number,z:number,id=count,stretch=1)=>{
        local.makeScale(1,stretch,1).setPosition(x,y,z)
        g.setMatrixAt(id,world.multiplyMatrices(feet[q.id].matrix,local))
      }
      const {x,y,z}=p
      put(bridgeTop,x,0,0)
      put(trolley,x,0,z)
      put(ropes,x,y+3.37,z,count,p.rope)
      put(lift,x,y,z)
      for(let j=0;j<2;j++){
        const box=p.cargo[j]
        put(j?dry:wet,box.x,box.y,box.z)
        put(locks,x+(j?1:-1)*(1.451-.104*p.lock),y,z,2*count+j)
      }
      count++
    }
    for(const mesh of [bridgeTop,trolley,ropes,lift,wet,dry])publish(mesh,count)
    publish(locks,count*2)
  })
}
