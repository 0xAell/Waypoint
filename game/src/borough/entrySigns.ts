import type {Builder} from '../core/builder'
import type {Entry,Kind} from './addresses'
import {elevationOf} from './awning'
import {bent,masonry} from './journal'
import {panes} from './rooms'
import {box,type,type Brush} from './paint'
import {brass,iron,paper,sides} from './joinery'

type Word='ENTRANCE'|'LOBBY'

// Mounted to the door frame itself. Leave 2.1 metres of clear headroom,
// including under the shallow awning at the Carlyle.
export function doorway(e:Entry,bits=0){
  if(bits&(bent|masonry)||!e.landmark&&e.width<5.87&&e.kind!=='hotel')return
  const rail=elevationOf(e).y
  const h=Math.min(e.landmark?.288:.239,rail-2.186)
  const text:Word=e.kind==='hotel'||e.kind==='apartment'?'LOBBY':'ENTRANCE'
  return {text,w:panes(e)[0].w+.077,h,y:rail-.036-h*.5,z:.18}
}

export function entranceFrame(e:Entry,b:Builder,bits:number,detail:boolean){
  const sign=doorway(e,bits)
  if(!sign)return
  const {w,h,y,z}=sign
  b.box(w+.052,h+.039,.084,brass,[0,y,z-.05])
  if(!detail)return
  for(const s of sides){
    b.box(.024,h+.012,.012,iron,[s*(w+.028)*.5,y,z-.003])
    b.box(w+.016,.011,.016,iron,[0,y+s*(h+.014)*.5,z-.007])
    b.box(.084,.131,.097,brass,[s*w*.411,y+h*.343,z-.117])
  }
}

const descriptions:Record<Kind,string>={
  bakery:'BAKERY',cafe:'COFFEE',books:'BOOKS',tailor:'TAILOR',market:'MARKET',music:'RECORDS',
  florist:'FLOWERS',hotel:'HOTEL',workshop:'BIKES',gallery:'ART',post:'PARCELS',apartment:'LOBBY'
}
const trades=Object.keys(descriptions) as Kind[]
const place=(tile:number,offset:number,w:number)=>({
  x:512*(tile%4)+330+offset,y:256*Math.floor(tile/4)+2,w,h:35
})

// Four blank letter cells at the end of each strip hold a set of short
// names for the projecting signs, plus the two longer lintel inscriptions.
export function shingle(kind:Kind){
  const n=trades.indexOf(kind)
  return {text:descriptions[kind],print:place(24+Math.floor(n/2),90*(n%2),86)}
}
export const headPrint=(text:Word)=>place(text==='LOBBY'?31:30,0,177)

export function legend(g:Brush,text:string,x:number,y:number,w:number,h:number,side=false){
  const field=text==='LOBBY'?'#3a2925':'#16363b'
  box(g,x,y,w,h,field)
  const edge=h*.116
  box(g,x+edge,y+edge,w-2*edge,1,'#c8a260')
  box(g,x+edge,y+h-edge-1,w-2*edge,1,'#c8a260')
  const font=side?'bold 19px Arial':'bold 22px Georgia'
  type(g,text,x+w*.5,y+h*.716,font,paper,w*(side?.898:.851))
}
export function signAtlas(g:Brush){
  for(const kind of trades){
    const {print:{x,y,w,h},text}=shingle(kind)
    legend(g,text,x,y,w,h,true)
  }
  for(const text of ['ENTRANCE','LOBBY'] as const){
    const {x,y,w,h}=headPrint(text)
    legend(g,text,x,y,w,h)
  }
}
