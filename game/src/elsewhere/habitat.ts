import * as T from 'three'
import {Builder} from '../core/builder'
import {airlocks,port,sortie} from './airlock'
import {portholes} from './glasshouse'
import {enamel} from './enamel'
import {panels,plaque,type,type Pen} from './lettering'
import {publish,transitBatch} from './lifts'
import {observers} from './observers'
import type {oreFields} from './outpost'
import {pin,rod,scatter,type Pin} from './props'
import type {Site} from './site'

const ice=0x94eeff,blue=0x387390,trim=0xc64826,seal=0x182739,steel=0x425467,
  white=0xece8d8,brass=0xeea34b,tube=0xb6bec6

function vestibule(){
  const b=new Builder('indexed'),l=new Builder('indexed')
  b.box(4.782,.641,2.731,steel,[0,port.floor-.3205,7.521])
  b.box(4.782,.263,3.104,white,[0,3.661,7.547])
  b.box(4.853,.139,3.24,trim,[0,3.773,7.568])
  b.box(4.423,.857,.283,seal,[0,4.223,9.143])
  b.box(4.583,.111,.406,white,[0,4.671,9.19])
  b.box(2.474,3.17,.184,steel,[0,1.88,6.71])
  b.box(2.021,3.039,.152,seal,[0,1.831,6.837])
  b.box(1.926,2.998,.153,tube,[0,1.83,6.87])
  b.box(.077,2.984,.135,steel,[0,1.841,6.89])
  l.box(2.137,.087,.117,ice,[0,3.456,7.081],undefined,1.974)
  l.box(2.323,.099,.147,ice,[0,3.515,9.068],undefined,2.136)
  for(const side of [-1,1]){
    const x=side*1.721
    b.box(1.176,3.317,2.473,white,[x,1.929,7.385])
    b.box(1.269,3.279,.211,blue,[x,1.871,8.978])
    b.box(.974,1.529,.158,seal,[x,2.539,9.083])
    b.box(.873,1.369,.127,steel,[x,2.539,9.134])
    for(let i=0;i<6;i++){
      b.box(.757,.043,.105,tube,[x,2.976-.097*i,9.207],[.195,0,0])
      b.box(.781,.082,.117,white,[x,.694+.134*i,9.081])
    }
    b.box(.763,.236,.039,seal,[x,2.199,9.217])
    for(let i=0;i<5;i++)l.box(.078,.11,.056,i===4?brass:ice,[x+.131*(i-2),2.202,9.223],undefined,1.586)
    for(const edge of [1.172,2.307]){
      b.box(.089,3.516,.174,seal,[side*edge,1.907,9.089])
      b.box(.086,.374,.178,brass,[side*edge,.649,9.094])
    }
    for(let k=0;k<3;k++)b.box(.11,2.137,.168,brass,[1.119*side,1.704,7.271+k*.419])
    l.box(.077,1.921,.064,ice,[1.062*side,1.928,7.321],undefined,1.179)
  }
  return {b,l}
}

function deck(){
  const b=new Builder('indexed')
  b.box(2.871,.734,2.641,steel,[0,port.floor-.367,9.824])
  b.box(2.966,.143,2.641,tube,[0,port.floor-.099,9.824])
  for(let j=0;j<9;j++)b.box(2.296,.042,.183,seal,[0,port.floor-.024,8.984+j*.239])
  for(const side of [-1,1]){
    const x=side*1.337
    for(const z of [9.162,10.117,11.053]){
      b.cyl(.047,.047,1.096,steel,[x,.77,z],undefined,7)
      b.cyl(.111,.111,.144,brass,[x,.341,z],undefined,7)
      b.cyl(.062,.062,.091,trim,[x,1.083,z],undefined,7)
    }
    for(const h of [.796,1.312])rod(b,[x,h,9.013],[x,h,11.082],.043,h<1?steel:brass)
    b.box(.189,.089,2.116,brass,[x,port.floor+.019,10.065])
  }
  rod(b,[-1.342,1.311,11.052],[1.342,1.311,11.052],.043,brass)
  b.box(2.51,.352,.135,seal,[0,.169,11.14])
  for(let i=-5;i<=5;i++)b.box(.103,.238,.021,brass,[.214*i,.169,11.211],[0,0,-.481])
  return b
}

function leaf(){
  const b=new Builder('indexed')
  b.box(1.144,3.219,.127,seal,[0,1.891,0])
  b.box(1.056,3.119,.136,white,[0,1.891,.014])
  b.box(1.073,.214,.137,trim,[0,1.574,.018])
  b.box(.749,.851,.145,steel,[0,2.386,.023])
  b.box(.655,.74,.147,seal,[0,2.386,.027])
  b.box(.604,.687,.149,blue,[0,2.386,.032])
  b.box(.583,.134,.151,0x84c4ce,[0,2.605,.037])
  for(let i=0;i<4;i++)b.box(.788,.093,.131,tube,[0,.671+.159*i,.028])
  b.box(.084,.134,.154,brass,[.323,1.589,.039])
  return b
}

// Sector colour, orbit and type form a unit on the cast aluminium panel.
const sectors=['Cradle','Moraine','Weather','Landing','Echo','Caldera','Copper','Ascent','Vista']
const band=['#207187','#a93920','#7a5259','#264468']
function identity(g:Pen,i:number){
  const bg=band[i%4],white='#fff2cf',font='Arial,sans-serif'
  g.fillStyle=bg
  g.fillRect(0,0,240,56)
  g.fillStyle=white
  g.beginPath();g.arc(30,27,15,0,Math.PI*2);g.fill()
  g.strokeStyle=bg;g.lineWidth=3
  g.beginPath();g.ellipse(30,27,24,6,-.439,0,Math.PI*2);g.stroke()
  g.strokeStyle=white;g.lineWidth=1.6;g.stroke()
  type(g,sectors[i%sectors.length].toUpperCase(),116,30,26,119,white,font)
  g.fillStyle='#122538'
  g.fillRect(184,0,56,56)
  type(g,String(i+1).padStart(2,'0'),211,31,39,44,'#ffdf8d',font)
}

export function* habitation(site:Site,lots:ReturnType<typeof oreFields>){
  const bays=airlocks(lots)
  const mounts=bays.map(q=>pin(q.x,q.y,q.z,q.yaw,q.size))
  const mat=enamel(site,.913)
  const {b,l}=vestibule()
  scatter(site,'Airlock vestibules',b,mat,mounts,{far:176,cast:true})
  scatter(site,'Airlock lamps',l,site.lit,mounts,{far:176})
  scatter(site,'Observation deck',deck(),mat,mounts,{far:133,cast:true})
  const signs:Pin[]=[]
  for(const q of bays){
    const x=q.x+9.287*Math.sin(q.yaw)*q.size
    const z=q.z+9.287*Math.cos(q.yaw)*q.size
    signs.push(pin(x,q.y+4.223*q.size,z,q.yaw,[4.166*q.size,.771*q.size,1],plaque(q.id,.33)))
  }
  panels(site,'Habitat emblems',signs,240,56,6,bays.length,identity,134)
  yield
  const doors=transitBatch(site,'Pressure doors',leaf(),mat,bays.length*2)
  doors.castShadow=true
  const step=new T.Matrix4(),frame=new T.Matrix4()
  site.move.push(()=>{
    let n=0
    for(const bay of bays){
      if(Math.hypot(site.focus.x-bay.x,site.focus.z-bay.z)>(site.small?108:176))continue
      const p=sortie(bay,site.time)
      for(const side of [-1,1]){
        step.makeTranslation(side*(.572+1.073*p.door),0,port.door)
        doors.setMatrixAt(n++,frame.multiplyMatrices(mounts[bay.id].matrix,step))
      }
    }
    publish(doors,n)
  })
  portholes(site,bays)
  yield
  observers(site,bays,enamel(site,.491,false))
}
