import * as T from 'three'
import {Builder} from '../core/builder'
import {elevation,latitude,width} from '../manhattan/line'
import {commuters} from './crosstown'
import {reflect} from './film'
import {panels,plaque,type as letter} from './lettering'
import {pin,rod,scatter,type Pin} from './props'
import type {Site} from './site'

export const trestles=[92,82,72,63].map((street,i)=>{
  const z=latitude(street)
  const head=elevation(z)+11.66
  const piers=[-229,-201,-175,-148,-120,-93,-66,-39,-11.17,13.22,
    39,64,90,115,142.47,169.22,195,222,249,274,301,329,356]
  return {street,z,head,piers,span:width(street)+3.48,order:i}
})
type Line=typeof trestles[number]

/** Electric consists traverse the set on two separate rails. Cars enter
 * behind the termini outside the visible section, not on the avenue. */
export function railTraffic(line:Line,clock:number){
  const cars:{x:number;y:number;z:number;dir:number;index:number}[]=[]
  for(const dir of [-1,1]){
    const speed=12.6+dir*.94+line.order*.37
    const distance=clock*speed+line.order*48.7+dir*53.6
    for(let k=-2;k<=2;k++){
      const head=58+dir*((distance%316+316)%316+316*k)
      for(let j=0;j<4;j++){
        const x=head-j*12.63*dir
        if(x<-235||x>361)continue
        cars.push({x,y:line.head,z:line.z+dir*1.97,dir,index:j})
      }
    }
  }
  return cars
}

const foundry=0x264039,green=0x38554a,rust=0x745843,iron=0x243134,
  steel=0x707670,gold=0xc59b58,copper=0x93502e,timber=0x483629

function structure(){
  const bed=new Builder('indexed')
  bed.box(4.012,.35,8.21,timber,[2,-.57,0])
  bed.box(4.014,.237,8.41,iron,[2,-1.48,0])
  for(const sign of [-1,1]){
    const edge=sign*4.03
    bed.box(4.024,1.21,.164,green,[2,-.91,edge])
    for(const y of [-.241,-1.43])bed.box(4.026,.133,.433,foundry,[2,y,edge])
    for(const x of [.14,2.15]){
      bed.box(.137,1.34,.279,foundry,[x,-.876,edge])
      bed.box(.064,.81,.069,green,[x,.23,edge])
    }
    bed.box(4.027,.071,.085,rust,[2,.63,edge])
    bed.box(4.025,.042,.055,iron,[2,.19,edge])
    for(const delta of [-.72,.72]){
      const z=sign*1.97+delta
      bed.box(4.021,.184,.187,steel,[2,-.092,z])
    }
    bed.box(4.024,.134,.126,iron,[2,-.067,sign*3.1])
  }
  for(let i=0;i<5;i++)bed.box(.217,.222,7.43,rust,[i*.8,-.289,0])
  return bed
}

function engineering(){
  const details=new Builder('indexed')
  for(const sign of [-1,1]){
    const z=sign*4.191
    for(const x of [.12,2.1]){
      const end=x+1.77
      rod(details,[x,-1.37,z],[end,-.273,z],.096,foundry,4)
      rod(details,[x,-.273,z],[end,-1.37,z],.088,green,4)
      for(const y of [-1.261,-.42]){
        details.box(.22,.23,.069,iron,[x,y,z])
        details.box(.094,.103,.091,steel,[x,y,z+sign*.048])
      }
    }
  }
  details.box(.173,.29,8.17,foundry,[2,-1.69,0])
  for(const z of [-2.67,-.96,.96,2.67])details.box(4.01,.23,.191,iron,[2,-1.68,z])
  return details
}

function girder(){
  const b=new Builder('indexed')
  b.box(.57,1,.231,foundry,[0,.5,0])
  for(const z of [-.235,.235])b.box(.666,1,.103,green,[0,.5,z])
  for(const y of [.18,.79,.91]){
    b.box(.69,.034,.64,foundry,[0,y,0])
    b.box(.707,.012,.649,steel,[0,y+.018,0])
  }
  for(let i=0;i<5;i++)for(const x of [-.21,.21])b.box(.061,.011,.64,steel,[x,.32+.104*i,0])
  b.box(.82,.113,.82,0x8f8371,[0,.038,0])
  b.box(.91,.039,.91,rust,[0,.084,0])
  return b
}

function terminal(){
  const b=new Builder('indexed')
  for(const sign of [-1,1]){
    b.box(19,5.66,.26,foundry,[0,2.42,sign*4.02])
    b.box(19,.35,4.89,0x624433,[0,5.76,sign*2.19],[sign*.31,0,0])
  }
  return b
}

const wheel=.346
const spacing=[-4.58,-2.88,2.88,4.58]

export function axles(car:{x:number;y:number;z:number;dir:number},
  seats=spacing.map(()=>new T.Matrix4())){
  for(let i=0;i<4;i++){
    const x=car.x+car.dir*spacing[i]
    seats[i].makeRotationZ(-x/wheel).setPosition(x,car.y+wheel,car.z)
  }
  return seats
}

function wheels(){
  const pair=new Builder('indexed')
  pair.cyl(.09,.09,2.28,iron,[0,0,0],[Math.PI*.5,0,0],7)
  for(const sign of [-1,1]){
    const z=sign*.72
    pair.cyl(wheel,wheel,.209,steel,[0,0,z],[Math.PI*.5,0,0],12)
    pair.cyl(.296,.296,.241,iron,[0,0,z],[Math.PI*.5,0,0],10)
    pair.box(.086,.48,.261,rust,[0,0,z])
  }
  return pair.geometry()
}

function carriage(){
  const b=new Builder('indexed')
  b.box(12.28,.39,2.83,iron,[0,.66,0])
  b.box(4.74,.311,1.85,steel,[0,.343,0])
  b.box(12.02,2.61,2.76,foundry,[0,2.04,0])
  b.box(12.23,.27,2.96,iron,[0,3.43,0])
  b.box(11.72,.318,2.46,0x51413b,[0,3.66,0])
  b.box(9.92,.24,1.21,timber,[0,3.9,0])
  b.box(10.2,.11,1.42,iron,[0,4.07,0])
  for(const s of [-1,1]){
    const z=s*1.388
    b.box(11.92,.76,.074,copper,[0,1.19,z])
    for(const y of [.93,1.61,2.98,3.23])b.box(11.96,.048,.093,gold,[0,y,z])
    for(const x of [-3.73,3.73]){
      b.box(2.74,.416,.32,iron,[x,.476,z*.82])
      for(const dx of [-.85,.85]){
        b.box(.41,.241,.38,foundry,[x+dx,.346,z*.82])
        b.box(.174,.147,.41,copper,[x+dx,.349,z*.83])
      }
    }
    for(let j=0;j<10;j++){
      const x=j*.92-4.14
      b.box(.796,1.21,.089,timber,[x,2.28,z])
      b.box(.724,.056,.142,foundry,[x,2.46,z+s*.052])
      b.box(.747,.048,.146,copper,[x,1.76,z+s*.049])
    }
    for(const dx of [-5.29,5.29]){
      b.box(.956,2.26,.137,green,[dx,1.97,z])
      b.box(.711,.966,.161,timber,[dx,2.29,z])
      b.box(.754,.16,.191,iron,[dx,1.59,z])
    }
    b.box(.12,2.49,.934,timber,[s*6.049,2.01,0])
    b.box(.22,.239,.28,iron,[s*6.255,.91,0])
    b.box(.063,1.77,.721,gold,[s*6.101,1.936,0])
    b.box(.078,1.716,.682,green,[s*6.107,1.936,0])
    b.box(.083,.673,.514,iron,[s*6.127,2.327,0])
    b.box(.1,.51,.056,gold,[s*6.129,1.692,s*.284])
    b.box(.109,.081,.143,iron,[s*6.134,1.531,s*.213])
    for(const d of [-.876,.876]){
      b.box(.142,1.06,.696,timber,[s*6.058,2.43,d])
      b.cyl(.149,.167,.248,gold,[s*6.09,1.36,d],[0,0,Math.PI*.5],9)
    }
    for(const sign of [-1,1]){
      b.box(.092,.87,.057,steel,[s*6.136,1.367,sign*1.22])
      b.box(.088,.671,.048,gold,[s*6.169,1.348,sign*1.22])
    }
    b.box(.126,.397,2.14,timber,[s*6.075,3.105,0])
    for(const y of [1.04,1.67])b.box(.114,.071,2.72,gold,[s*6.032,y,0])
  }
  return b.geometry()
}

function trains(site:Site){
  const cars=new T.InstancedMesh(carriage(),site.paint,128)
  const windows=commuters(site)
  const trucks=new T.InstancedMesh(wheels(),site.paint,128)
  trucks.name='Crosstown axles'
  trucks.receiveShadow=true
  cars.name='Crosstown train'
  cars.receiveShadow=true
  cars.castShadow=true
  for(const mesh of [cars,windows,trucks]){
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    site.root.add(reflect(mesh))
  }
  const m=new T.Matrix4(),tint=new T.Color()
  const seats=spacing.map(()=>new T.Matrix4())
  site.move.push(()=>{
    let count=0,pairs=0
    for(const line of trestles){
      const far=site.small?198:311
      if(Math.abs(line.z-site.focus.z)>far)continue
      for(const car of railTraffic(line,site.time)){
        const {x,y,z,dir,index}=car
        const d=Math.hypot(x-site.focus.x,z-site.focus.z)
        if(d>far)continue
        if(d<(site.small?66:119)){
          for(const seat of axles(car,seats))trucks.setMatrixAt(pairs++,seat)
        }
        m.makeRotationY(dir>0?0:Math.PI)
        m.setPosition(x,y,z)
        cars.setMatrixAt(count,m)
        const seating=index*5+line.order*9+(dir===1?3:0)
        windows.setColorAt(count,tint.setRGB(seating,index,dir))
        windows.setMatrixAt(count++,m)
      }
    }
    windows.instanceColor!.needsUpdate=true
    for(const mesh of [cars,windows,trucks]){
      mesh.count=mesh===trucks?pairs:count
      mesh.visible=mesh.count>0
      mesh.instanceMatrix.needsUpdate=true
    }
  })
}

export function viaduct(site:Site){
  const pieces:Pin[]=[],piers:Pin[]=[],lintels:Pin[]=[],plates:Pin[]=[],labels:Pin[]=[],ends:Pin[]=[]
  for(const line of trestles){
    const {z,head,piers:columns,span,order}=line
    for(let x=-240;x<370;x+=4)pieces.push(pin(x,head,z))
    for(const x of columns){
      for(const sign of [-1,1]){
        const offset=z+sign*span
        const y=elevation(offset)-.41
        piers.push(pin(x,y,offset,0,[1,head-y-1.973,1]))
      }
      lintels.push(pin(x,head-1.92,z,0,[.716,.24,2*span+.79]))
      lintels.push(pin(x,head-2.21,z,0,[.513,.39,2*span+.61]))
      lintels.push(pin(x,head-2.46,z,0,[.728,.14,2*span+.73]))
    }
    for(const x of [.9,155.7])for(const sign of [-1,1]){
      const yaw=sign<0?Math.PI:0
      plates.push(pin(x,head-1.13,z+sign*4.23,yaw,[7.23,1.31,.248]))
      labels.push(pin(x,head-1.13,z+sign*4.37,yaw,[7.11,1.21,1],plaque(order,.46)))
    }
    ends.push(pin(-231,head,z),pin(358,head,z))
  }
  const solid=()=>new Builder('indexed').box(1,1,1,foundry)
  scatter(site,'Elevated railway',structure(),site.paint,pieces,{far:343,cast:true,mirror:true})
  scatter(site,'Rivet plates',engineering(),site.paint,pieces,{far:121})
  scatter(site,'Crosstown piers',girder(),site.paint,piers,{far:193,cast:true})
  scatter(site,'Flange beams',solid(),site.paint,lintels,{far:241,cast:true})
  scatter(site,'Rail depots',terminal(),site.paint,ends,{far:324})
  scatter(site,'Vitreous enamel',solid(),site.paint,plates,{far:210})
  panels(site,'Elevated signs',labels,512,96,2,trestles.length,(g,i)=>{
    g.fillStyle='#163835';g.fillRect(0,0,512,96)
    g.strokeStyle='#f7e6ae';g.lineWidth=2;g.strokeRect(7,7,498,82)
    letter(g,trestles[i].street+' ST    •    CROSSTOWN',256,51,43,461,'#fbe8bf')
  })
  trains(site)
}
