import {at,type Entry} from './addresses'
import {layout,type Slot} from './arrangement'
import {person} from './neighbours'
import {rememberChair} from './rest'
import {door,fixture,left,right} from './journal'
import type {Box} from '../world/colliders'
import type {Stall} from './sidewalk'
import type {Contact} from './aim'

export type Part=Slot|'desk'|'planter'|'seat'|'table'
export interface Fixture extends Box {
  part:Part; label:string; bit:number
  u:number; d:number; w:number; l:number; h:number
}
export interface Leaf extends Box {
  u:number; w:number; bit:number
}

export function rect(e:Entry,u:number,d:number,w:number,l:number):Box{
  return {...at(e,u,d),hx:w*.5,hz:l*.5,yaw:e.yaw}
}
export function panes(e:Entry){
  const gap=Math.min(e.landmark?2.05:1.58,e.width-.59),edge=(e.width-gap)*.5
  const panel=(u:number,w:number,bit:number):Leaf=>({...rect(e,u,.019,w,.1),bit,u,w})
  return [panel(0,gap,door),panel((gap+edge)*-.5,edge,left),panel((gap+edge)*.5,edge,right)]
}
// The staff keep a walking lane in front of each chair. The two seats at
// a tea table both face the aisle so there is room to stand up again.
function seating(e:Entry,p:Fixture){
  return p.part==='seat'||p.part==='display'&&(e.kind==='apartment'||e.kind==='hotel')||
    p.part==='cart'&&(e.kind==='books'||e.kind==='apartment')
}
export function alongWall(e:Entry,p:Fixture){
  return p.part==='case'||p.part==='display'||seating(e,p)
}
export function fixtures(e:Entry){
  const pieces:Fixture[]=[],w=e.width,d=e.depth
  const side=e.id%2?1:-1,plan=(e.id>>>4)%3
  const add=(part:Part,label:string,u:number,depth:number,width:number,l:number,h:number)=>{
    pieces.push({part,label,u,d:depth,w:width,l,h,bit:fixture<<pieces.length,...rect(e,u,depth,width,l)})
  }
  // Leave a continuous centre aisle to the desk in the smallest kiosk.
  const {case:cabinet,display,stand,cart,bureau}=layout[e.kind]
  const shallow=d<=4,r=w*.5
  const span=shallow?1.38:Math.min(3.45,w-1.12),rear=shallow?d-1.27:d-1.5
  add('desk',e.kind==='apartment'?'console':'counter',shallow?-side*(r-.96):0,rear,span,shallow?.44:.68,.97)
  if(w>2.88&&d>4.3){
    // The deeper pilasters in the landmark halls need space behind the case.
    add('case',cabinet,side*(r-(e.landmark?.64:.42)),rear*.56,.53,Math.min(4.23,rear*.88-1),2.03)
    if(d>5.15)add('planter','pot',-side*(r-.56),1.1,.55,.55,.68)
  }else add('case',cabinet,side*(r-.28),shallow?rear:rear*.49,.26,.93,1.54)
  if(w>4.5&&d>5.3){
    add('display',display,-side*(r-(e.landmark?.824:.74)),rear*.52+.49,.93,Math.min(2.1,rear*.34),1.08)
    if(w>5.8&&rear>4.37)add('stand',stand,side*Math.min(r-1.69,1.91+plan*.33),Math.min(2.68,rear*(.248+plan*.041)),1.04,1.12,.79)
  }
  if(w>6.35&&d>7.4){
    const seat=['market','workshop','tailor','post'].includes(e.kind)?'stool':'chair'
    const x=side*(r-1.79)
    add('seat',seat,x,rear-1.57,.67,.65,.5)
    if(d>9.68){
      add('table','side table',x,rear-2.27,.58,.55,.697)
      add('seat',seat,x,rear-2.97,.67,.65,.5)
    }
    if(w>8.15&&d>8.2)add('cart',cart,
      -side*Math.min(r-2.47,1.83+(1-plan)*.201),rear*(.443-.03*plan),1.23,1.33,.84)
    if(w>8.35&&d>9.58)add('bureau',bureau,-side*(r-.97),rear-.58,1.03,1.19,1.18)
  }
  return pieces
}
export class Room {
  readonly leaves
  readonly fixtures
  readonly walls:Box[]
  readonly host
  readonly desk
  readonly shelf
  favor:'new'|'asked'|'ready'|'done'='new'
  speaking=0
  startled=0
  impact?:Contact
  open=0
  hold=0
  alarm(at?:Contact,offset=0){
    this.speaking=0
    this.startled=2.68+offset
    this.impact=at
  }
  constructor(readonly entry:Entry,readonly outdoor:Stall[]=[]){
    this.leaves=panes(entry)
    this.fixtures=fixtures(entry)
    for(const p of this.fixtures)if(seating(entry,p))rememberChair(p,p.u,p.label==='stool')
    this.desk=this.fixtures[0]
    this.shelf=this.fixtures[1]
    const u=this.desk.u+(entry.depth>4?Math.min(.63,this.desk.w*.157):0)
    const depth=this.desk.d+this.desk.hz+.365
    this.host={...person(entry),...rect(entry,u,depth,.55,.47),u,d:depth}
    const r=entry.width*.5,d=entry.depth
    this.walls=[rect(entry,0,d-.04,entry.width,.1),
      rect(entry,-r+.04,d*.5,.1,d),rect(entry,r-.04,d*.5,.1,d)]
  }
}
