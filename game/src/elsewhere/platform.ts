import * as T from 'three'
import {Builder,roundedRect} from '../core/builder'
import {brass,charcoal,floor,porcelain,silver} from './atrium'
import {waiting} from './waiting'
import {lifts} from './lifts'
import {stations,stationTime} from './interchange'
import {panels,plaque,type as letter,type Pen} from './lettering'
import {pin,rod,scatter,type Pin,type V} from './props'
import type {Site} from './site'

const gleam=0xb1ffff,warm=0xffdbab,glass=0x75cbd1,reeds=0x1c605e,teal=0x147572
const face=3.941
const flat:V=[-Math.PI*.5,0,0]

/** All the boarding decks are on the east side of the beam. Reuse the
 * same rounded slab and light wells. Only the spanning truss stretches. */
export function landingDeck(){
  const frame=new Builder('indexed'),glaze=new Builder('indexed'),lit=new Builder('indexed')
  function layer(width:number,h:number,l:number,y:number,r:number,c:number){
    const shape=roundedRect(-width*.5,-l*.5,width,l,r) as T.Shape
    frame.extrude(shape,h,c,[face,y,0],flat,0,4)
  }
  layer(4.36,.198,36.81,-.198,.673,porcelain)
  layer(4.339,.102,36.764,-.3,.642,brass)
  layer(4.28,.213,36.586,-.51,.718,charcoal)
  layer(4.07,.184,35.991,-.677,.912,teal)
  frame.box(.337,.381,34.137,silver,[face,-.743,0])
  frame.box(.11,.025,34.51,brass,[2.04,.007,0])
  for(const x of [2.419,5.463]){
    frame.box(.27,.622,34.618,charcoal,[x,-.519,0])
    lit.box(.123,.059,34.443,gleam,[x,-.821,0],undefined,1.56)
  }
  for(let j=-8;j<=8;j++){
    const z=j*1.99
    frame.box(4.001,.211,.122,silver,[face,-.711,z])
    frame.box(3.88,.019,.033,0x8da49e,[face,.005,z])
    for(const x of [2.44,5.44])frame.box(.441,.218,.146,brass,[x,-.778,z])
  }
  layer(4.523,.211,36.96,3.195,.821,charcoal)
  layer(4.47,.131,36.917,3.398,.856,porcelain)
  layer(4.18,.136,36.593,3.502,.813,reeds)
  for(let i=-6;i<=6;i++){
    const z=i*2.714
    lit.box(.211,.104,2.661,warm,[face,3.197,z],undefined,1.76)
    frame.box(4.047,.064,.154,silver,[face,3.127,z])
    frame.box(3.816,.037,2.528,0x253f50,[face,3.651,z])
    for(const s of [-1,1])frame.box(.047,.042,2.528,0x40677a,[face+s*.75,3.665,z])
  }
  for(const sign of [-1,1]){
    const end=17.941*sign
    frame.box(4.031,2.851,.213,charcoal,[face,1.692,end])
    frame.box(3.901,1.351,.144,floor,[face,2.21,end+sign*.126])
    frame.box(3.899,.043,.164,brass,[face,1.506,end+sign*.132])
    for(const z of [sign*4.12,sign*8.63,sign*13.21,sign*17.22]){
      frame.box(.192,3.211,.213,porcelain,[5.931,1.599,z])
      rod(frame,[5.94,2.071,z],[5.229,3.171,z],.069,silver,6)
      lit.box(.211,1.47,.064,gleam,[5.948,1.377,z+.069],undefined,1.58)
    }
    const middle=10.919*sign
    glaze.box(.041,3.14,13.621,glass,[5.977,1.599,middle])
    frame.box(.112,.093,13.831,brass,[5.943,1.04,middle])
    frame.box(.121,.162,13.79,floor,[5.961,.098,middle])
    frame.box(.147,.164,4.461,charcoal,[5.687,.4,9.16*sign])
    for(let i=0;i<5;i++){
      const z=(7.414+.873*i)*sign
      frame.box(.518,.099,.813,brass,[5.582,.52,z])
      frame.box(.108,.472,.82,reeds,[5.798,.776,z])
      frame.box(.38,.293,.055,charcoal,[5.614,.621,z-.412])
    }
    for(const x of [1.906,5.907]){
      frame.box(.199,3.199,.38,porcelain,[x,1.61,end-.114*sign])
      lit.box(.071,2.95,.111,gleam,[x,1.665,end+.119*sign],undefined,1.46)
    }
  }
  // The unbroken panels and closing leaves meet at the same jambs.
  const gate=(a:number,b:number)=>{
    const z=.5*(a+b)
    glaze.box(.043,2.229,b-a,glass,[1.868,1.186,z])
    frame.box(.129,.116,b-a,charcoal,[1.863,2.353,z])
    frame.box(.102,.094,b-a,brass,[1.852,1.24,z])
    frame.box(.105,.153,b-a,silver,[1.849,.094,z])
    for(const v of [a,b])frame.box(.153,3.121,.107,porcelain,[1.868,1.56,v])
  }
  let last=-17.63
  for(const z of stations[0].entry){
    gate(last,z-.824)
    last=z+.824
    frame.box(.115,.169,1.761,teal,[1.838,2.35,z])
    frame.box(.146,.029,1.643,brass,[1.881,.006,z])
  }
  gate(last,17.63)
  return {frame,glaze,lit}
}

export function footbridge(){
  const frame=new Builder('indexed'),glaze=new Builder('indexed'),lit=new Builder('indexed')
  frame.box(1.017,.158,7.731,porcelain,[.499,-.079,0])
  frame.box(1.018,.364,7.623,charcoal,[.499,-.338,0])
  frame.box(1.013,.148,7.463,reeds,[.499,-.571,0])
  frame.box(1.031,.167,7.86,porcelain,[.496,3.319,0])
  frame.box(1.013,.111,7.768,teal,[.494,3.456,0])
  for(const sign of [-1,1]){
    const z=sign*3.743
    glaze.box(.992,3.19,.029,glass,[.5,1.62,z])
    frame.box(1,.336,.14,charcoal,[.5,3.074,z])
    frame.box(1,.089,.194,brass,[.5,1.039,z])
    lit.box(1,.083,.213,gleam,[.5,2.993,z],undefined,1.62)
    frame.box(1,.184,.211,charcoal,[.5,-.683,sign*2.919])
    lit.box(1,.064,.134,warm,[.5,-.764,sign*2.921],undefined,1.74)
    for(let j=0;j<6;j++){
      const x=(j+.51)/6
      frame.box(.018,3.29,.19,brass,[x,1.621,z])
      if(j%2===0){
        const strut=new T.Shape()
        strut.moveTo(-.009,0)
        strut.lineTo(.009,0)
        strut.lineTo(.17,3.044)
        strut.lineTo(.152,3.044)
        strut.closePath()
        frame.extrude(strut,.122,porcelain,[x-.066,.109,z-.061],undefined,0,1)
      }
    }
  }
  for(let j=0;j<8;j++){
    const x=(j+.5)/8
    frame.box(.012,.118,6.391,silver,[x,-.652,0])
    lit.box(.013,.147,4.376,gleam,[x,3.219,0],undefined,1.35)
  }
  return {frame,glaze,lit}
}

const ink='#122638',aqua='#85faea',modern='Arial, sans-serif'
function wayfinding(g:Pen,i:number){
  const {visit,name}=stations[i],street=visit.block+1
  g.fillStyle=ink
  g.fillRect(0,0,384,96)
  g.fillStyle=aqua
  g.beginPath()
  g.arc(46,48,33,0,Math.PI*2)
  g.fill()
  g.fillStyle=ink
  for(let j=0;j<3;j++){
    g.save()
    g.translate(46,37+j*9)
    g.rotate(-.154)
    g.beginPath()
    g.moveTo(-22+j*5,-2)
    g.lineTo(0,1)
    g.lineTo(22-j*5,-4)
    g.lineTo(13-j*3,2)
    g.lineTo(-2,7)
    g.closePath()
    g.fill()
    g.restore()
  }
  letter(g,'SKYWAY',135,27,19,90,aqua,modern,800)
  letter(g,'E '+street+'   /   '+(visit.side===1?'FIFTH':'MADISON'),290,27,18,151,'#ffca83',modern,600)
  letter(g,name,224,63,39,275,'#fff9e8',modern,600)
  g.fillStyle='#277270'
  g.fillRect(0,91,384,3)
}

function countdown(g:Pen,i:number){
  g.fillStyle=ink
  g.fillRect(0,0,192,48)
  const note=i?'NEXT   '+String(i).padStart(2,'0')+' s':'AT STATION'
  letter(g,note,96,25,27,168,i?'#ffca83':aqua,'monospace',700)
}

function network(g:Pen,i:number){
  const side=stations[i].visit.side
  g.fillStyle=ink
  g.fillRect(0,0,160,128)
  letter(g,side===1?'DOWNTOWN':'UPTOWN',80,17,18,141,aqua,modern)
  g.lineWidth=3
  g.strokeStyle=aqua
  g.beginPath()
  g.ellipse(80,64,64,23,0,0,Math.PI*2)
  g.stroke()
  for(const stop of stations){
    const mark=stop.visit.index
    const a=(mark+.5)*Math.PI/7
    const x=80+64*Math.cos(a),y=64+23*Math.sin(a)
    g.fillStyle=i===mark?'#ff855f':aqua
    g.beginPath();g.arc(x,y,i===mark?7:3.7,0,Math.PI*2);g.fill()
  }
  letter(g,'NEXT   '+stations[(i+1)%stations.length].name,80,107,17,141,'#ffe1b9',modern,600)
}

function indicators(site:Site){
  const names:Pin[]=[],times:Pin[]=[],maps:Pin[]=[]
  for(const q of stations){
    const clue=plaque(q.visit.index,.91),blank=plaque(0,1.14)
    for(const s of [-1,1]){
      const yaw=s<0?Math.PI:0
      names.push(pin(q.x+face,q.walk+2.21,q.z+s*18.172,yaw,[3.841,1.287,1],clue))
      names.push(pin(q.x+face,q.walk+2.441,q.z+s*17.812,yaw+Math.PI,[3.743,.983,1],clue))
      maps.push(pin(q.x+face,q.walk+1.117,q.z+s*17.812,yaw+Math.PI,[2.141,1.463,1],clue))
      times.push(pin(q.x+face,q.walk+.955,q.z+s*18.061,yaw,[3.106,.756,1],blank))
    }
    names.push(pin(q.shaft-.704,q.ground+4.488,q.z,-Math.PI*.5,[6.321,1.584,1],clue))
    maps.push(pin(q.shaft-.669,q.walk+1.452,q.z,-Math.PI*.5,[1.059,.821,1],clue))
    maps.push(pin(q.shaft-.669,q.ground+1.452,q.z,-Math.PI*.5,[1.059,.821,1],clue))
    times.push(pin(q.shaft-.702,q.ground+3.205,q.z,-Math.PI*.5,[3.098,.771,1],blank))
  }
  panels(site,'Lift directories',maps,160,128,4,stations.length,network,82)
  panels(site,'Station names',names,384,96,4,stations.length,wayfinding,212)
  const clocks=panels(site,'Arrival clocks',times,192,48,6,30,countdown,158)
  const mark=plaque(0,1.14)
  site.move.push(()=>{
    const data=clocks.instanceColor!
    const m=clocks.instanceMatrix.array
    let changed=false
    for(let i=0;i<clocks.count;i++){
      const x=m[i*16+12],z=m[i*16+14]
      const stop=stations.find(q=>Math.abs(q.x-x)<32&&Math.abs(q.z-z)<19)!
      const value=stationTime(stop,site.time).until
      if(value===data.getX(i))continue
      mark.r=value
      clocks.setColorAt(i,mark)
      changed=true
    }
    if(changed)data.needsUpdate=true
  })
}

export function* railwayStations(site:Site){
  const decks=stations.map(q=>pin(q.x,q.walk,q.z))
  const spans=stations.map(q=>pin(q.east,q.walk,q.z,0,[q.shaft-.661-q.east,1,1]))
  const tint=site.material(new T.MeshLambertMaterial({
    vertexColors:true,transparent:true,opacity:.298,depthWrite:false,
  }))
  function add(name:string,b:ReturnType<typeof footbridge>,pins:Pin[]){
    scatter(site,name,b.frame,site.paint,pins,{far:381,cast:true,mirror:true})
    scatter(site,name+' glass',b.glaze,tint,pins,{far:220})
    scatter(site,name+' lights',b.lit,site.lit,pins,{far:294,mirror:true})
  }
  add('Boarding decks',landingDeck(),decks)
  add('Concourse spans',footbridge(),spans)
  lifts(site,tint)
  yield
  indicators(site)
  waiting(site)
}
