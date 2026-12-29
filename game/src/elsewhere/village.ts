import * as T from 'three'
import {Builder,canvasTexture} from '../core/builder'
import {Rng} from '../core/math'
import {elevation,FIFTH,half,MADISON} from '../manhattan/line'
import {blocks} from './surface'
import {Rooms,siding,cladding as wood} from './lodge'
import {vapour} from './air'
import {pin,rod,scatter,type Pin} from './props'
import type {Site} from './site'

const eaves=0x523428,ink=0x313036,cap=0xe8f2fa,sill=0x967151,stone=0x8d8076
const paints=[0x93553d,0xae7151,0x655048,0x90392e,0x465d56,0x926b4a,0xb3976f,0xb76443,0xbe955d,0x653d36,0xe6d3aa,0x546575]
const shutters=[0x4e6b5c,0x50392f,0x9c422c,0x446059]

export interface Lot {x:number;z:number;angle:number;scale:number;style:number;finish:number;color:T.Color}
export function settlements(){
  const rng=new Rng(19637),lots:Lot[]=[],finishSeed=new Rng(58177)
  for(const {i,a,b} of blocks()){
    const market=i%7===2||i%7===5
    const approaches=[[FIFTH+half(FIFTH),1],[MADISON-half(MADISON),-1],[MADISON+half(MADISON),1]]
    for(const [curb,side] of approaches){
      const clear=side>0&&i%5===3
      const count=clear?0:market?3:rng.int(1,2)
      for(let k=0;k<count;k++){
        const gap=(b-a)/count
        const x=curb+side*rng.range(14.8,20.4)
        const z=a+(k+.5)*gap+rng.range(-1.4,1.4)
        const mode=rng.next()
        const tower=mode<.09&&!lots.some(l=>l.style===3&&Math.hypot(l.x-x,l.z-z)<337)
        const nearby=lots.filter(l=>Math.abs(l.x-x)<35&&Math.abs(l.z-z)<105)
        let style=tower?3:mode<.29?2:mode<.58?1:0
        if(!tower&&nearby.at(-1)?.style===style)style=(style+1+(i%2))%3
        const available=paints.filter(c=>!nearby.some(l=>l.finish===c))
        const finish=tower?0xe6d3aa:finishSeed.pick(available)
        const scale=rng.range(.82,1.126)
        const color=new T.Color(rng.range(.79,1.09),rng.range(.79,1.09),rng.range(.76,1.02))
        lots.push({x,z,angle:-side*Math.PI*.5,scale,style,finish,color})
      }
    }
  }
  return lots
}

function joinery(b:Builder,rooms:Rooms,x:number,y:number,z:number,width:number,style:number){
  b.box(width+.23,1.66,.15,eaves,[x,y,z])
  rooms.add(x,y,z+.091,width,1.44)
  b.box(.075,1.51,.089,sill,[x,y,z+.084])
  b.box(width,.078,.089,sill,[x,y+.19,z+.086])
  b.box(width+.48,.13,.37,sill,[x,y-.85,z+.078])
  b.box(width+.4,.068,.28,cap,[x,y-.752,z+.147])
  for(const sign of [-1,1]){
    const dx=x+sign*(width*.5+.366)
    b.box(.463,1.56,.106,shutters[style],[dx,y,z+.054])
    for(const sy of [-1,1])b.box(.563,.072,.05,ink,[dx,y+sy*.55,z+.114])
  }
}

/** Recessed lights sit inside timber frames. Only the nearest houses
 * need full balcony balusters, shutters and icicles. */
function lodge(site:Site,style:number,pins:Pin[],lots:Lot[],smoke:Pin[]){
  const core=new Builder('indexed'),trim=new Builder('indexed'),glow=new Builder('indexed')
  const rooms=new Rooms(),rng=new Rng(style+463)
  const tower=style===3
  const hw=tower?4.26:style===2?5.91:4.86,hd=style===0?4.19:5.12
  const deck=style===2?9.64:style===0?4.48:6.85,rise=tower?4.44:3.06
  core.box(2*hw+.18,1.64,2*hd+.1,stone,[0,.21,0])
  core.box(2*hw,deck-.62,2*hd,wood,[0,deck*.5+.31,0])
  const gable=new T.Shape()
  gable.moveTo(-hw,0);gable.lineTo(hw,0);gable.lineTo(0,rise);gable.closePath()
  core.extrude(gable,hd*2,wood,[0,deck,-hd])
  const length=Math.hypot(hw,rise),pitch=Math.atan2(rise,hw)
  const outer=length+.93
  for(const sign of [-1,1]){
    const x=sign*Math.cos(pitch)*outer*.5,y=deck+rise-Math.sin(pitch)*outer*.5
    const rotation:[number,number,number]=[0,0,-sign*pitch]
    core.box(outer+.05,.41,hd*2+2.17,eaves,[x,y+.072,0],rotation)
    core.box(outer+.29,.32,hd*2+2.35,cap,[x,y+.42,0],rotation)
    for(const side of [-1,1]){
      const z=side*(hd+1.116)
      trim.box(outer+.073,.28,.114,sill,[x,y-.041,z],rotation)
      for(let k=0;k<8;k++){
        const run=rng.range(.07,1.02)
        const q=run*outer
        const icicle=rng.range(.124,.48)
        trim.cone(.043,icicle,0xd6e8f6,[sign*Math.cos(pitch)*q,deck+rise-Math.sin(pitch)*q-.134,z],[0,0,Math.PI],5)
      }
    }
    for(let j=0;j<4;j++){
      const z=(j-1.5)*2.02
      core.box(.101,1.47,1.226,eaves,[sign*(hw+.021),2.166,z])
      rooms.add(sign*(hw+.084),2.166,z,1.12,1.37,sign)
      core.box(.161,.099,1.37,cap,[sign*(hw+.044),1.437,z])
      for(let k=1;k<(deck>9?3:deck>6?2:1);k++){
        const h=2.166+2.886*k
        core.box(.107,1.49,1.222,eaves,[sign*(hw+.021),h,z])
        core.box(.154,.076,1.31,cap,[sign*(hw+.057),h-.743,z])
        rooms.add(sign*(hw+.084),h,z,1.11,1.35,sign)
      }
    }
    core.box(.224,deck+.14,.201,eaves,[sign*(hw-.054),deck*.5,hd])
  }
  for(let y=1.244;y<deck-.14;y+=.28){
    trim.box(hw*2,.036,.04,eaves,[0,y,hd+.031])
    for(const sign of [-1,1])trim.box(.038,.036,hd*2,eaves,[sign*(hw+.023),y,0])
  }
  const floors=style===2?3:style===0?1:2
  for(let j=0;j<floors;j++){
    const h=1.99+j*2.852
    core.box(hw*2+.21,.179,.205,eaves,[0,h+1.245,hd+.03])
    for(const x of [-hw*.62,0,hw*.62]){
      if(!j&&!x)continue
      joinery(trim,rooms,x,h,hd+.09,style===2?1.93:1.52,style)
    }
    if(!j||tower)continue
    core.box(hw*2+.42,.198,1.72,eaves,[0,h-1.43,hd+.76])
    core.box(hw*2+.5,.131,.212,sill,[0,h-.355,hd+1.548])
    core.box(hw*2+.59,.101,.207,cap,[0,h-.25,hd+1.55])
    for(let x=-hw-.11;x<hw+.22;x+=.384)trim.box(.125,1.04,.132,eaves,[x,h-.891,hd+1.544])
    for(const s of [-1,1]){
      rod(trim,[s*hw,h-2.42,hd],[s*hw,h-1.49,hd+1.38],.102,sill,4)
      trim.box(.161,1.07,1.61,wood,[s*hw,h-.88,hd+.735])
    }
  }
  core.box(1.75,2.7,.217,eaves,[0,1.496,hd])
  core.box(1.37,2.48,.138,shutters[style],[0,1.436,hd+.151])
  trim.box(.864,.89,.087,0x473d34,[0,1.988,hd+.231])
  glow.box(.78,.78,.074,0xfbb672,[0,1.988,hd+.243],undefined,1.42)
  trim.ball(.089,0xcd8d42,[.462,1.21,hd+.29],1,7)
  for(let k=0;k<3;k++)trim.box(2.61,.13,.36,stone,[0,.138+(2-k)*.101,hd+.339+k*.35])
  if(tower){
    const z=-1.72,h=deck+rise
    core.box(3.15,6,3.15,0xe0d1b4,[0,h+1,z])
    core.box(3.59,.34,3.59,sill,[0,h+3.48,z])
    for(const s of [-1,1]){
      glow.box(.851,1.83,3.216,0xffc676,[s*.64,h+2.08,z],undefined,1.71)
      glow.box(3.21,1.83,.851,0xffc676,[0,h+2.08,z+s*.64],undefined,1.71)
    }
    core.cone(2.82,7.17,0x44635e,[0,h+7.155,z],[0,.7854,0],4)
    core.ball(.281,0xe2a84a,[0,h+10.82,z],1,7)
    core.cyl(.052,.048,2.01,sill,[0,h+11.46,z],undefined,6)
  }else{
    const chimney=new T.Vector3()
    for(const p of pins){
      chimney.set(-1.87,deck+rise+1.533,-1.79).applyMatrix4(p.matrix)
      const k=rng.range(.8,1.29)
      smoke.push(pin(chimney.x,chimney.y,chimney.z,0,[3.67*k,9.18*k,1]))
    }
    core.box(.84,3.268,.87,stone,[-1.87,deck+rise-.29,-1.79])
    core.box(1.056,.219,1.084,eaves,[-1.87,deck+rise+1.36,-1.79])
    core.box(1.047,.12,1.053,cap,[-1.87,deck+rise+1.526,-1.79])
    core.cyl(.81,.81,.11,eaves,[0,deck+.787,hd+.052],[Math.PI/2,0,0],13)
    glow.cyl(.627,.627,.118,0xffc985,[0,deck+.787,hd+.064],[Math.PI/2,0,0],13,1.49)
    trim.box(.097,1.25,.111,sill,[0,deck+.79,hd+.149])
    trim.box(1.25,.096,.111,sill,[0,deck+.79,hd+.149])
  }
  siding(site,core,pins.map((p,i)=>({...p,tint:new T.Color(lots[i].finish)})))
  rooms.fit(site,pins)
  scatter(site,'Shutters and galleries',trim,site.paint,pins,{far:106,cast:true})
  scatter(site,'The lights indoors',glow,site.lit,pins,{far:121})
}

export const businesses=[
  'LARCH BAKERY','VESPER POST','CLOUD HOTEL','SKI SCHOOL','THE WHITE ELK','SUMMIT CAFÉ',
  'LAKE GUIDES','NORTH LIGHT','WINTER TIMBER','THE BLUE DIAL','RED FIR INN','FROSTLINE SKI',
  'SOUTH LAUNCH','LAST TRAM','MORROW LODGE','SKI REPAIR','PINE & SNOW','MOUNTAIN RESCUE',
  'PASSES & MAPS','THE SNOW SHED','RIDGE HOTEL','BOOTMAKER','COPPER HILL','SLED WORKS',
  'ALPINE MAIL','JUNIPER TEA','THREE LAKES','THE STONE INN','FOREST SHOP','BASIC SUPPLIES',
  'ICE STATION','GLACIER TOURS',
]

function signs(site:Site,homes:Lot[]){
  const inks=['#213b38','#742c24','#574335','#254059','#734320','#f2e1b9','#403a39']
  const map=site.texture(canvasTexture(1024,1024,g=>{
    g.textAlign='center'
    for(const [i,word] of businesses.entries()){
      g.save()
      g.translate((i%2)*512,Math.floor(i/2)*64)
      g.fillStyle=inks[i%inks.length]
      g.fillRect(0,0,512,64)
      for(let j=0;j<5;j++){
        g.fillStyle='rgba(29,13,8,.061)'
        g.fillRect(0,12*j+4,512,5)
      }
      g.fillStyle=g.strokeStyle=i%inks.length===5?'#40241f':'#ffe2ae'
      g.lineWidth=2
      g.strokeRect(4,4,504,56)
      g.font=i%3===1?'bold 41px "Barlow Condensed", serif':'bold 36px Georgia, serif'
      g.fillText(word,256,45,406)
      for(const x of [29,483]){
        for(let k=0;k<6;k++){
          g.save()
          g.translate(x,32)
          g.rotate(k*Math.PI/3)
          g.fillRect(-1,0,2,15)
          g.fillRect(-3,9,6,2)
          g.restore()
        }
      }
      g.restore()
    }
  }))
  const boards:Pin[]=[]
  const lodges=[2,4,9,10,14,20,27]
  const shops=businesses.map((_,i)=>i).filter(i=>!lodges.includes(i))
  let shop=0,lodge=0
  const pos:number[]=[],uv:number[]=[],indices:number[]=[]
  for(const [k,lot] of homes.entries()){
    if(lot.style===3||k%3===0)continue
    const width=2.16*lot.scale
    const id=lot.style===2?lodges[lodge++%lodges.length]:shops[shop++%shops.length]
    const cos=Math.cos(lot.angle),sin=Math.sin(lot.angle)
    const depth=(lot.style===0?4.671:6.994)*lot.scale
    const x=lot.x+sin*depth,z=lot.z+cos*depth
    const y=elevation(lot.z)+.17+3.18*lot.scale
    boards.push(pin(x,y,z,lot.angle,lot.scale))
    const i=pos.length/3
    for(const d of [-1,1])for(const s of [-1,1]){
      pos.push(x+d*cos*width,y+s*.279*lot.scale,z-d*sin*width)
      uv.push(((id%2)+(d<0?.004:.996))*.5,1-(Math.floor(id/2)+(s>0?.019:.981))/16)
    }
    indices.push(i,i+2,i+1,i+1,i+2,i+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  const finish=new T.MeshBasicMaterial({map})
  finish.color.setScalar(1-site.light.dark*.41)
  site.root.add(new T.Mesh(g,finish))
  const frame=new Builder('indexed')
  frame.box(4.443,.623,.126,eaves,[0,0,-.079])
  frame.box(4.526,.081,.184,cap,[0,.318,-.047])
  for(const side of [-1,1]){
    frame.box(.093,.417,.117,ink,[1.87*side,.479,-.179])
    frame.box(.114,.116,.383,ink,[1.87*side,.626,-.267])
    for(const y of [-.171,.171])frame.ball(.046,0xcc9955,[2.09*side,y,.012],1,6)
  }
  scatter(site,'Hand-painted lodge signs',frame,site.paint,boards,{far:121})
}

export function village(site:Site,homes:Lot[]){
  const smoke:Pin[]=[]
  for(let i=0;i<4;i++){
    const lots=homes.filter(l=>l.style===i)
    if(!lots.length)continue
    const pins=lots.map(l=>pin(l.x,elevation(l.z)+.17,l.z,l.angle,l.scale,l.color))
    lodge(site,i,pins,lots,smoke)
  }
  vapour(site,'Chimneys below the pass',smoke,'steam')
  signs(site,homes)
}
