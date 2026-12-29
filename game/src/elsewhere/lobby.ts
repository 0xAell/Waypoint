import * as T from 'three'
import {Rng} from '../core/math'
import {parlor} from './salon'
import {Builder} from '../core/builder'
import {elevation} from '../manhattan/line'
import {canopyDepth,frontAt,podium} from './masonry'
import {retail} from './fronts'
import type {Plot} from './boulevard'
import {scatter,rod,type Pin} from './props'
import {panels,plaque,type as letter} from './lettering'
import {banner,exhibitions} from './posters'
import type {Site} from './site'

const ashlar=0xcbbb9a,marble=0xe3d5bb,sand=0xa78f74,brass=0xc69953,
  black=0x272425,green=0x173d39

function archway(){
  const frame=new Builder('indexed'),glass=new Builder('indexed')
  const shape=new T.Shape()
  shape.moveTo(-1,.26);shape.lineTo(-1,2.53)
  shape.absarc(0,2.53,1,Math.PI,0,true)
  shape.lineTo(1,.26);shape.closePath()
  frame.extrude(shape,.127,black,undefined,undefined,0,6)
  glass.add(new T.ShapeGeometry(shape,6),0xffe1a8,[0,0,.137])
  for(let j=0;j<11;j++){
    const a=(j+.5)*Math.PI/11
    frame.box(.34,.243,.29,j===5?marble:ashlar,[1.11*Math.cos(a),2.53+1.11*Math.sin(a),.12],[0,0,a-Math.PI*.5])
    if(j%2===1)rod(frame,[0,2.53,.173],[Math.cos(a),2.53+Math.sin(a),.173],.027,black,5)
  }
  for(const sign of [-1,1]){
    frame.box(.164,2.48,.277,ashlar,[sign*1.079,1.39,.125])
    frame.box(.073,2.26,.062,black,[sign*.377,1.39,.184])
  }
  frame.box(2.17,.11,.12,black,[0,2.49,.19])
  frame.box(2,.053,.064,black,[0,1.33,.178])
  frame.box(2.46,.19,.44,marble,[0,.27,.197])
  frame.box(2.13,.34,.39,sand,[0,.024,.17])
  return {frame,glass}
}

function doors(){
  const trim=new Builder('indexed'),lit=new Builder('indexed'),glass=new Builder('indexed')
  trim.box(3.57,3.33,.24,ashlar,[0,1.63,.11])
  trim.box(3.01,3.13,.27,black,[0,1.57,.194])
  trim.box(2.66,2.66,.071,brass,[0,1.36,.321])
  for(const sign of [-1,1]){
    const x=sign*.65
    trim.box(1.22,2.49,.079,green,[x,1.34,.342])
    trim.box(.99,.48,.095,black,[x,.491,.359])
    trim.box(.87,.39,.122,green,[x,.492,.365])
    glass.add(new T.PlaneGeometry(.923,1.53),0xffffff,[x,1.69,.413])
    trim.box(1.02,.041,.05,brass,[x,2.13,.421])
    trim.box(.061,1.61,.048,brass,[x,1.68,.421])
    trim.cyl(.028,.029,.571,brass,[sign*.167,1.41,.464],undefined,7)
    trim.box(.48,3.39,.454,sand,[sign*1.686,1.66,.224])
    trim.box(.33,3.21,.48,marble,[sign*1.686,1.75,.251])
    trim.box(.312,.692,.112,black,[sign*1.684,2.16,.51])
    trim.box(.173,.101,.37,brass,[sign*1.681,2.21,.67])
    lit.cyl(.126,.117,.47,0xffce85,[sign*1.681,2.41,.801],undefined,7,2.24)
    trim.cyl(.071,.197,.119,black,[sign*1.681,2.689,.801],undefined,7)
  }
  trim.box(4.07,.226,.72,ashlar,[0,3.41,.25])
  trim.box(4.38,.116,.87,marble,[0,3.57,.305])
  trim.box(3.23,.16,.77,marble,[0,.033,.306])
  return {trim,lit,glass}
}

function porteCochere(){
  const b=new Builder('indexed'),bulbs=new Builder('indexed')
  b.box(4.37,.492,3.94,green,[0,3.52,2.09])
  for(const y of [3.25,3.76])b.box(4.51,.079,4.03,brass,[0,y,2.09])
  for(const sign of [-1,1]){
    rod(b,[sign*1.92,5.38,.09],[sign*1.92,3.74,3.67],.042,black)
    b.box(.147,1.76,.171,brass,[sign*1.92,4.69,.091])
    for(let j=0;j<5;j++)bulbs.ball(.087,0xffdd9c,[sign*1.71,3.186,1.23+.59*j],1,6,1.56)
  }
  return {b,bulbs}
}

function portico(){
  const b=new Builder('indexed')
  b.cyl(.373,.484,6.59,ashlar,[0,3.69,0],undefined,14)
  for(const [y,r,h] of [[.11,.678,.61],[.48,.613,.193],[.68,.529,.126],[6.76,.447,.173],[6.95,.52,.24],[7.13,.61,.19]]){
    b.cyl(r,r,h,marble,[0,y,0],undefined,14)
  }
  b.box(1.39,.29,1.38,marble,[0,7.34,0])
  for(const sign of [-1,1])b.box(.06,5.93,.09,marble,[sign*.167,3.73,.371])
  return b
}

const names=['THE ASHLANDS','BARTON HOUSE','LOMBARD COURT','HOTEL LUMEN','THE LARCHES','WINDHAM HALL',
  'QUILLING HOUSE','EASTLIGHT HOTEL','THE ACORN','THE HAWTHORN','ELMSDALE','THE ROBINS']
const plaques=[...names,'TICKETS','ENTRANCE']
const letterGold='#edca77'

export function lobbies(site:Site,plots:Plot[],rooms:T.Texture,timber:Pin[]){
  const fixtures:Pin[]=[],door:Pin[]=[],panes:Pin[]=[],inset:Pin[]=[],namesOnDoors:Pin[]=[],plates:Pin[]=[]
  const canopies:Pin[]=[],columns:Pin[]=[],banners:Pin[]=[],museums:Pin[]=[],entries:Pin[]=[]
  let exhibit=0,hall=0
  for(const p of plots){
    if(p.side>3||retail(p))continue
    const gallery=p.kind==='gallery',hotel=p.kind==='hotel',tower=p.kind==='tower'
    const rng=new Rng(p.seed*613)
    const h=podium(p)
    const name=hall++%names.length
    const theatre=p.kind==='theatre'
    const threshold=frontAt(p,0,0,.044)
    door.push(threshold)
    entries.push(frontAt(p,0,0,.044,1,new T.Color(4+(p.seed%97)/101,-.5,.78)))
    const caption=theatre?names.length:gallery?names.length+1:name
    namesOnDoors.push(frontAt(p,0,2.952,.405,[2.65,.337,1],plaque(caption,.74)))
    const margin=theatre?5.68:gallery?3.43:2.18
    const span=p.width*.5-margin
    const n=Math.floor(span/(gallery?4.53:2.95))
    for(const sign of [-1,1])for(let i=0;i<n;i++){
      const u=sign*(margin+span*(i+.5)/n)
      const ground=elevation(p.z-(p.side===2?1:-1)*u)-elevation(p.z)
      const size=gallery?1.29:Math.min(1.09,(span/n-.12)/2.46)
      const high=(h-ground-.81)/3.71
      const scale:[number,number,number]=[size,high,1]
      const slot=frontAt(p,u,ground,.017,scale)
      fixtures.push(slot)
      const publicHall=hotel||tower||gallery||theatre
      const furnishings=publicHall?rng.int(2,6):rng.int(0,3)
      const decor=publicHall?rng.int(3,6):rng.int(0,2)
      const lit=publicHall?rng.range(.66,.94):rng.chance(.37+.2*site.light.dark)?.74:.04
      const tint=new T.Color(decor+rng.range(.01,.99),furnishings+(publicHall?.5:0),lit)
      panes.push(frontAt(p,u,ground,.017,scale,tint))
    }
    if(hotel||tower){
      const depth=canopyDepth(p,timber,2.34)
      canopies.push(frontAt(p,0,0,.044,[1,1,depth]))
      plates.push(frontAt(p,0,3.51,.044+4.11*depth,[4.16,.401,1],plaque(name,.92)))
    }
    if(gallery){
      const k=exhibit++%exhibitions.length
      for(const sign of [-1,1]){
        for(let j=0;j<4;j++){
          columns.push(frontAt(p,sign*(3.26+3.82*j),0,1.12))
        }
        banners.push(frontAt(p,sign*19.02,5.34,1.31,[2.57,6,1],plaque(k,.54)))
        inset.push(frontAt(p,sign*19.02,8.37,.68,[2.97,.113,1.38],new T.Color(brass)))
      }
      inset.push(frontAt(p,0,7.98,.91,[31.1,1.04,1.96],new T.Color(ashlar)))
      inset.push(frontAt(p,0,8.61,.98,[32.4,.24,2.16],new T.Color(marble)))
      museums.push(frontAt(p,0,8.02,1.901,[12.24,.79,1],plaque(k,.22)))
      for(let j=0;j<4;j++){
        inset.push(frontAt(p,0,-.37-j*.103,.97+j*.095,[31.3+j*.18,1.22,1.92+j*.193],new T.Color(marble)))
      }
    }
  }
  const arch=archway(),gates=doors(),cover=porteCochere()
  const view=parlor(site,rooms)
  scatter(site,'Fanlights',arch.frame,site.paint,fixtures,{far:165,cast:true})
  scatter(site,'Lobby windows',arch.glass,view,panes,{far:219,mirror:true})
  scatter(site,'Lodge entrance glass',gates.glass,view,entries,{far:179,mirror:true})
  scatter(site,'Brass doors',gates.trim,site.paint,door,{far:179,cast:true})
  scatter(site,'Vestibule lamps',gates.lit,site.lit,door,{far:179,mirror:true})
  scatter(site,'Porte cochères',cover.b,site.paint,canopies,{far:174,cast:true,mirror:true})
  scatter(site,'Drop-off lamps',cover.bulbs,site.lit,canopies,{far:137,mirror:true})
  scatter(site,'Gallery porticoes',portico(),site.paint,columns,{far:263,cast:true,mirror:true})
  scatter(site,'Gallery pediments',new Builder('indexed').box(1,1,1,0xffffff),site.paint,inset,{far:244,cast:true})
  panels(site,'Hotel plates',[...namesOnDoors,...plates],512,64,2,plaques.length,(g,index)=>{
    g.fillStyle='#163834';g.fillRect(0,0,512,64)
    letter(g,plaques[index],256,34,43,461,letterGold)
  })
  panels(site,'Visitors’ banners',banners,192,448,4,exhibitions.length,banner,208)
  panels(site,'Museum capitals',museums,768,64,1,exhibitions.length,(g,i)=>{
    g.fillStyle='#c4b497';g.fillRect(0,0,768,64)
    letter(g,exhibitions[i],384,31,49,716,'#4b3d2e')
  })
}
