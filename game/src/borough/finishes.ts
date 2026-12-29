import type {Entry,Kind} from './addresses'
import {brass,cream,honey,iron,linen,shade,steel,walnut,wood} from './joinery'

export const floors=['boards','terrazzo','marble','checks','cement','mosaic','parquet'] as const
export const surfaces=['plaster','tile','brick','cloth','concrete','silk','oak'] as const
type Lamp='dome'|'drum'|'globe'|'opal'|'strip'|'track'|'ring'|'lantern'|'chandelier'
export interface Finishes {
  wall:string;dado:string;trim:string;ceiling:string;base:string
  floor:typeof floors[number];surface:typeof surfaces[number];lamp:Lamp
  warmth:number;rug:number
}
function style(wall:string,dado:string,trim:string,ceiling:string,base:string,
  floor:Finishes['floor'],surface:Finishes['surface'],lamp:Lamp,warmth:number,rug=0):Finishes{
  return {wall,dado,trim,ceiling,base,floor,surface,lamp,warmth,rug}
}
const room:Record<Kind,Finishes>={
  bakery:style('#e6dbc6','tint',wood,'#d8b38d','#b8794d','boards','tile','dome',.86),
  cafe:style('#9b5644','tint',walnut,'#735040','#d5cabc','checks','brick','drum',.87,1),
  market:style('#ded7c6','#bdc8a7','tint','#d6d2c1','#bbb7a5','terrazzo','tile','strip',.48),
  florist:style('#e4dece','tint','#6d7962','#b4c4bd','#cab499','mosaic','plaster','globe',.56),
  tailor:style('#b6aa90','tint',walnut,'#e3d3bd','#9c7651','parquet','cloth','opal',.75,2),
  workshop:style('#7c7975','tint',iron,'#5a5e5c','#888783','cement','brick','strip',.27),
  music:style('#6c4d53','#412c34',wood,'#3f3337','#88553b','boards','cloth','ring',.71,3),
  books:style('#ad8763','#59412e',walnut,'#956646','#895c40','parquet','oak','lantern',.96,2),
  post:style('#d6c9ae','tint','#784d32','#d8d4c3','#b8a286','terrazzo','plaster','opal',.76),
  apartment:style('#d6c8ae','tint',walnut,cream,'#bdad94','marble','silk','lantern',.82,1),
  hotel:style('#c7b08b','tint',brass,cream,'#d7ceb7','marble','silk','chandelier',.91,2),
  gallery:style('#e0ddd4','#d2cec1',linen,'#ddd9cb','#cdc5b9','cement','plaster','track',.45),
}
const flats=[
  room.apartment,
  style('#acb5b4','#696863',steel,'#d8dad1','#a4a6a3','cement','concrete','opal',.49,3),
  style('#e2d2ac','#694831',walnut,cream,'#976746','parquet','silk','globe',.92,2),
  style('#b4b7a8','tint',brass,'#c1b59f','#b39b7a','mosaic','plaster','ring',.73,1),
]
const venues:Record<number,Finishes>={
  165:style('#bba080','#554236',walnut,'#8b6647','#ad8467','mosaic','silk','lantern',.92),
  248:style('#bdba96','#74583b',walnut,'#e1dbc8','#b78959','parquet','cloth','globe',.79),
  283:style('#eeeae4','#e5dfd1',cream,'#e4e3de','#c4c0b9','terrazzo','plaster','ring',.33),
  421:style('#d8cbb1','#b7aa91','#a59472','#cfc2a7','#c7bda8','marble','plaster','lantern',.68),
  660:style('#81775e','#363c40',brass,'#baa990','#b8a692','checks','cloth','globe',.95,1),
  728:style('#8d8b83','#75736d',iron,'#84837e','#78766d','cement','concrete','track',.29),
  879:style('#773c3d','#543523',honey,cream,'#aa7953','parquet','silk','chandelier',.95,2),
  1308:style('#e0c8a6','#b19873',brass,'#ded4b7','#cebb9d','marble','silk','chandelier',.92,2)
}
export function finishes(e:Entry):Finishes{
  const spec=venues[e.id]??(e.kind==='apartment'?flats[e.id%4]:room[e.kind])
  const tint=shade(e)
  return {...spec,dado:spec.dado==='tint'?tint:spec.dado,trim:spec.trim==='tint'?tint:spec.trim}
}

/** Match the runner in the floor shader, including its inset from the
 * front door and the clearance around the desk. */
export function footing(e:Entry,u:number,d:number){
  const {rug,floor}=finishes(e)
  if(rug&&e.depth>4.63&&e.width>3.162&&Math.abs(u)<Math.min(e.width*.193,1.213)&&
    d>.474&&d<e.depth-2.217)return 'cloth'
  return floor==='boards'||floor==='parquet'?'wood':'stone'
}

export function signboard(e:Entry){
  const w=Math.min(e.landmark?3.25:2.91,e.width*.567,(e.height-1.561)*2.24)
  const h=Math.min(w*.452,1.236)
  const y=Math.min(e.height-.202-h*.5,e.landmark?2.83:2.321)
  return {w,h,y,z:.272-e.depth}
}
export function pictures(e:Entry){
  const plans:{side:number;z:number;y:number;w:number;h:number;slot:number}[]=[]
  const y=Math.min(1.941,e.height-.671),max=Math.min(y-1.011,e.height-y-.201)
  if(max<.27)return plans
  const height=Math.min(e.kind==='gallery'?1.53:1.226,1.88*max)
  const count=Math.max(1,Math.floor(e.depth/(e.kind==='gallery'?2.98:2.62)))
  const spread=(e.depth-.61)/count
  for(const side of [-1,1]){
    for(let j=0;j<count;j++){
      const d=.28+spread*(j+.5)
      const horizontal=(j+e.id+(side>0?1:0))%3!==0
      const w=Math.min(spread-.53,height*(horizontal?1.42:.78))
      // The tall shelf uses this wall, keep the art clear of its silhouette.
      if(side===(e.id%2?1:-1)&&Math.abs(d-.56*(e.depth-1.5))<Math.min(2.21,e.depth*.226)+w*.4)continue
      plans.push({side,z:-d,y,w,h:height,slot:plans.length%8})
    }
  }
  return plans
}
