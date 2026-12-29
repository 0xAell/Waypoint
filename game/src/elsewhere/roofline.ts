import * as T from 'three'
import {Builder} from '../core/builder'
import {Rng} from '../core/math'
import {elevation,latitude} from '../manhattan/line'
import {pin,rod,scatter,type Pin} from './props'
import type {Site} from './site'

type Style='tank'|'chimneys'|'lantern'|'needle'|'pyramid'
type Deck={floors:number;scale:number}
interface Building{
  x:number;z:number;w:number;d:number
  style:Style;decks:Deck[];finish:number;seed:number
}

/** Tenements, hotels and civic towers beyond the last row of trees.
 * A row of low roofs leaves space around each taller silhouette. */
export function roofs(){
  const result:Building[]=[]
  const rng=new Rng(561682)
  const styles:Style[]=['pyramid','needle','lantern']
  const place=(x:number,z:number,w:number,d:number,i:number,face:number)=>{
    const group=Math.floor(i/4)
    const lot=new Rng(1517+31*group+13*face)
    const tall=i%4===lot.pick([0,1,1,2,2,3])
    const style=tall?styles[(group+face)%3]:rng.pick(['tank','chimneys'] as const)
    const decks:Deck[]=[{floors:rng.int(tall?12:6,tall?19:16),scale:1}]
    if(tall){
      decks.push({floors:rng.int(4,8),scale:.816})
      if(style==='needle')decks.push({floors:rng.int(5,12),scale:.678})
      decks.push({floors:rng.int(4,9),scale:.539})
      decks.push({floors:rng.int(2,5),scale:.394})
    }else if(rng.chance(.68))decks.push({floors:rng.int(1,4),scale:rng.range(.49,.92)})
    result.push({x,z,w,d,style,decks,finish:tall?rng.pick([1,2,3,4,6]):rng.int(0,7),seed:rng.range(1,366)})
  }
  const top=latitude(97),bottom=latitude(57)
  for(let i=0;i<90;i++){
    const z=top+18.3+i*36.1
    place(-rng.range(294,332),z,rng.range(32,46),rng.range(27,35.8),i,0)
    place(rng.range(374,418),z,rng.range(34,47),rng.range(27,35.63),i,1)
  }
  for(const sign of [-1,1])for(let i=0;i<21;i++){
    const z=(sign<0?top:bottom)+sign*56
    place(-235+30.7*i,z,29.87,36,i,2+sign)
    place(-226+30.7*i,z+sign*86,28.48,47,i,3+sign)
  }
  return result
}

const gold=0xdda948,stone=0xc1ae90,slate=0x51413e,copper=0x417365
function spire(){
  const b=new Builder('indexed')
  for(const x of [-4.93,-2.46,0,2.46,4.93]){
    const h=19.1-2*Math.abs(x)
    b.box(2.531,h,10,slate,[x,h/2,0])
    b.box(1.333,h+1,10.82,stone,[x,h/2,0])
    b.box(2.58,.78,11.1,gold,[x,h,0])
  }
  b.box(3.28,6.83,4.01,stone,[0,21.89,0])
  b.cyl(.31,1.41,15.8,gold,[0,31.69,0],undefined,6)
  return b
}

function tower(){
  const b=new Builder('indexed')
  b.cyl(8,8,1.43,slate,[0,.66,0],undefined,8)
  b.cyl(6.1,6.9,5,stone,[0,3.49,0],undefined,8)
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4
    b.cyl(.461,.697,8.71,stone,[5*Math.sin(angle),9.99,5*Math.cos(angle)],undefined,6)
  }
  b.cyl(4.67,6.319,1.47,slate,[0,14.677,0],undefined,8)
  b.lathe([[5,15],[5.3,16.3],[4.98,18.39],[3.76,20.14],[.97,21.736],[.32,24.78],[0,25]],copper,undefined,undefined,9)
  return b
}

function pyramid(){
  const b=new Builder('indexed')
  b.box(14.55,1.81,14.19,slate,[0,.88,0])
  b.cyl(.44,10.53,23.42,copper,[0,13.18,0],[0,Math.PI*.25,0],4)
  for(const x of [-1,1])for(const z of [-1,1])rod(b,[x*7.46,1.291,z*7.44],[0,25.89,0],.25,gold,5)
  b.cyl(.273,.548,4.82,gold,[0,26.4,0],undefined,6)
  return b
}

function tanks(){
  const b=new Builder('indexed')
  b.box(8.34,2.73,6.5,slate,[0,1.2,0])
  b.cyl(3.948,3.981,6.13,0x74533b,[0,5.61,0],undefined,8)
  b.cyl(.33,4.471,2.51,slate,[0,9.89,0],undefined,8)
  return b
}

export function skyline(site:Site,windows:T.Material){
  const walls:Pin[]=[],bands:Pin[]=[],lights:Pin[]=[]
  const roof:Record<Style,Pin[]>={tank:[],chimneys:[],lantern:[],needle:[],pyramid:[]}
  for(const {x,z,w,d,decks,style,finish,seed} of roofs()){
    let at=elevation(z)-4
    for(const {floors,scale} of decks){
      const h=floors*3.41
      walls.push(pin(x,at+h*.5,z,0,[w*scale,h,d*scale],new T.Color(finish,seed,floors)))
      at+=h
      bands.push(pin(x,at-.311,z,0,[w*scale+.89,1.16,d*scale+.91],new T.Color(0x685546)))
    }
    roof[style].push(pin(x,at,z,seed%2<1?0:Math.PI*.5))
    if(style==='tank'||style==='chimneys')continue
    const scale=decks[decks.length-1].scale
    lights.push(pin(x,at-1.13,z,0,[w*scale+.47,.53,d*scale+.47],new T.Color(0xffc76a)))
    if(style==='lantern')lights.push(pin(x,at+9.53,z,0,[5.8,6.98,5.8],new T.Color(0xffb950)))
    const beacon=style==='needle'?39.72:style==='lantern'?25.18:29.09
    lights.push(pin(x,at+beacon,z,0,[.93,.92,.93],new T.Color(0xff3723)))
  }
  const stacks=new Builder('indexed')
  stacks.box(2.611,7.77,2.84,slate,[-3.73,3.82,0])
  stacks.box(4.91,4.5,6.81,slate,[3.44,2.12,0])
  const limits={far:808,mirror:true,receive:false}
  scatter(site,'Far avenues',new T.BoxGeometry(),windows,walls,limits)
  scatter(site,'Cornices',new T.BoxGeometry(),new T.MeshLambertMaterial(),bands,limits)
  scatter(site,'Tenement tanks',tanks(),site.paint,roof.tank,limits)
  scatter(site,'Factory flues',stacks,site.paint,roof.chimneys,limits)
  scatter(site,'Bronze pinnacles',spire(),site.paint,roof.needle,limits)
  scatter(site,'Copper roofs',pyramid(),site.paint,roof.pyramid,limits)
  scatter(site,'Octagonal towers',tower(),site.paint,roof.lantern,limits)
  const lit=new T.MeshBasicMaterial()
  lit.color.multiplyScalar(site.mode?2.3:1.2)
  scatter(site,'Tower lights',new T.BoxGeometry(),lit,lights,limits)
}
