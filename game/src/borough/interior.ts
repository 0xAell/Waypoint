import {Builder} from '../core/builder'
import {Rng} from '../core/math'
import type {Entry,Kind} from './addresses'
export {finishRoom} from './millwork'
import {alongWall,type Fixture} from './rooms'
import {layout,type Arrangement} from './arrangement'

import {PI,consoleCase,iron,shade,wood,workTop,type Kit} from './joinery'
import {breadCart,breadRack,cafeDesk,coffeeRack,espresso,groceryDesk,market,pastryCase,teaStand} from './provisions'
import {bookcase,booksTable,postalDesk,readingDesk,recordBins,recordWall,sorting,soundDesk,turntable} from './paperGoods'
import {fabrics,rail,swatches,tailorDesk,tyreStand,workBench,workshopDesk,workshopWall} from './workroom'
import {flowerDesk,flowerShelves,flowersStand,plant} from './botanical'
import {chair,galleryDesk,lobbyDesk,lounge,luggage,mail,parcels,plinth,sideTable,sofa,trolley,wallExhibit} from './lobby'
type Build=(kit:Kit)=>void
const desk:Record<Kind,Build>={
  bakery:cafeDesk,cafe:cafeDesk,market:groceryDesk,florist:flowerDesk,books:readingDesk,
  music:soundDesk,post:postalDesk,workshop:workshopDesk,tailor:tailorDesk,
  apartment:lobbyDesk,hotel:lobbyDesk,gallery:galleryDesk
}
const build:Record<Arrangement,Build>={
  'bread rack':breadRack,'cup rack':coffeeRack,'produce rack':market,'flower rack':flowerShelves,
  'record rack':recordWall,'sorting rack':sorting,'tool rack':workshopWall,'coat rack':rail,
  'mail rack':mail,'luggage rack':luggage,exhibit:wallExhibit,bookcase,
  'pastry case':pastryCase,'fruit crates':market,'flower shelf':flowerShelves,'book table':booksTable,
  'record bins':recordBins,'parcel table':parcels,workbench:workBench,'sewing table':swatches,
  bench:sofa,sofa,plinth,pedestal:plinth,'bread cart':breadCart,'cake stand':teaStand,
  'espresso bar':k=>{consoleCase(k);espresso(k,0,k.h,0)},'flower stand':flowersStand,'reading stand':booksTable,
  turntable:k=>{workTop(k,wood,iron);turntable(k,0,k.h,0)},'wheel stand':tyreStand,
  'fabric stand':fabrics,'lamp table':lounge,'baggage cart':trolley
}

export function furnishing(e:Entry,p:Fixture,room:Builder,glow:Builder,glass:Builder){
  const side=alongWall(e,p)
  const w=side?p.l:p.w,d=side?p.w:p.l,h=p.h
  const angle=side?-PI*.5*Math.sign(p.u):0
  const b=new Builder('indexed'),lit=new Builder('indexed'),clear=new Builder('indexed')
  const rng=new Rng(e.id*317+p.bit)
  const k:Kit={b,lit,clear,e,p,w,h,d,rng,tint:shade(e)}
  switch(p.part){
    case 'desk':desk[e.kind](k);break
    case 'planter':plant(b,rng,0,0,0,.206);break
    case 'table':sideTable(k);break
    case 'seat':chair(k);break
    default:build[layout[e.kind][p.part]](k)
  }
  const add=(target:Builder,part:Builder)=>{if(!part.empty)target.merge(part,[p.u,0,-p.d],angle)}
  add(room,b);add(glow,lit);add(glass,clear)
}
