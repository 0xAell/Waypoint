import {Rng} from '../core/math'
import type {Fare} from '../manhattan/schedule'
import {pairs,type Voice} from './script'
import {longRun} from './longRun'
import {secondVisit} from './reactions'

export type Hand = 'salute'|'brow'|'chest'|'hush'|'raise'|'grip'|'fold'|'lift'|'shrug'|'point'|'wave'|'chin'|'brace'|'stop'|'watch'
export type Look = 'double'|'window'|'lap'|'neighbor'|'nod'|'ceiling'|'aisle'|'shoes'|'still'|'blink'|'smile'|'sigh'|'tilt'|'peek'
export type Activity = 'swatch'|'diagram'|'sketch'|'recorder'|'rolls'|'seeds'|'phone'|'reader'|'cup'|'photo'|'transfer'|'rest'|'watch'|'nap'
export interface Handover {
  hand:Hand
  then:Look
  reaction:string
}
export interface Identity {
  id:number
  card:boolean
  name:string
  voice?:Voice
  partner?:Fare
  cane?:boolean
  row?:number
  look:number
  activity:Activity
  handover:Handover
  again:Handover
  tempo:number
  delay:number
}
type Part = [name:string,activity:Activity,hand:Hand,then:Look,reaction:string]
const regulars:Record<Voice,Part>={
  vera:['Vera','swatch','brow','smile','Looks over her glasses and sizes up the uniform'],
  leon:['Leon','diagram','salute','nod','Returns an old porter’s salute to a fellow night worker'],
  june:['June','sketch','lift','double','Hides behind a sketch, then peeks over it twice'],
  kit:['Kit','recorder','point','aisle','Aims the microphone at the new driver and follows Evelyn'],
  inez:['Inez','rolls','chest','neighbor','Startles, then checks the face beside her'],
  frank:['Frank','seeds','chin','shoes','Rubs his jaw and looks for a pair of feet on the pedals'],
}
// One thought followed by another. A delayed double take and a quick
// glance at the empty footwell need different eyes as well as wrists.
const neighbors:Part[]=[
  ['Alma','reader','hush','neighbor','Stifles a gasp and looks for a witness'],
  ['Sid','watch','watch','double','Checks the hour and looks twice at the wheel'],
  ['Pat','rest','salute','still','Stays at attention half a beat too long'],
  ['Ruth','photo','chest','lap','Holds a photograph against her heart and studies it'],
  ['Leo','phone','raise','double','Starts to take a picture, lowers the phone and tries again'],
  ['Danny','reader','fold','nod','Marks the page with a thumb and nods approval'],
  ['Mira','cup','grip','shoes','Steadies a cup and looks down to check for spills'],
  ['Gia','nap','brow','blink','Wakes, rubs one eye and tries the other'],
  ['Ted','rest','stop','window','Starts to object and checks the sidewalk instead'],
  ['Moe','transfer','lift','lap','Reads the route on the transfer again'],
  ['Rae','phone','point','neighbor','Points out the new driver to the next seat'],
  ['Nico','rest','wave','aisle','Sends an eager little wave after the departing driver'],
  ['Maris','watch','shrug','nod','Shrugs, then accepts the new arrangement'],
  ['Imani','reader','chin','double','Turns the same question over twice'],
  ['Shan','nap','fold','blink','Wakes from a doze with both arms tucked in'],
  ['Rafi','transfer','brace','still','Plants both hands on his knees and waits'],
  ['Nora','cup','raise','smile','Raises a coffee in a quiet toast'],
  ['Em','rest','brow','ceiling','Shields the eyes and checks above the driver’s cap'],
  ['Dara','phone','lift','window','Tries to see the driver in the side window'],
  ['Rose','watch','wave','neighbor','Waves once and looks around to see who else waved'],
  ['Ari','photo','grip','aisle','Hangs on to a print and tracks the driver down the aisle'],
  ['Asha','transfer','hush','smile','Tries unsuccessfully to contain a laugh'],
  ['Jack','watch','watch','nod','Makes a mental note of the change of shift'],
  ['Nell','rest','stop','double','Starts to call out, stops, then very nearly does again'],
  ['Lou','nap','chest','blink','Wakes with a hand over his heart'],
  ['Max','reader','brace','window','Braces against a bend that never comes'],
  ['Ty','phone','shrug','lap','Considers the matter settled and returns to the phone'],
  ['Naomi','rest','wave','smile','Greets a familiar face and smiles to herself'],
  ['Cal','watch','chin','ceiling','Looks for an explanation somewhere overhead'],
  ['Bess','photo','raise','aisle','Shows a little print to the passing driver'],
  ['Manny','transfer','grip','neighbor','Holds on to the transfer and checks the next seat'],
  ['Zoe','cup','hush','window','Swallows a startled sip and turns to the glass'],
  ['Wes','rest','point','shoes','Leans in to point out the empty footwell'],
  ['Linn','reader','fold','still','Sits very still with a finger between pages'],
  ['Clara','phone','brace','lap','Catches her phone and checks the screen'],
  ['Vik','nap','shrug','blink','Barely opens one eye before going back to sleep'],
]

// Pick two overlapping bookings in each third of the route. The first
// two get on at dispatch. Everyone travels on their original ticket,
// including after a missed pickup. Never draw from the timetable RNG.
function speakingParts(list:Fare[]){
  const parts=new Map<Fare,{voice:Voice;partner:Fare;row:number}>()
  const stops=list.reduce((n,t)=>Math.max(n,t.to),0)
  const eligible=list.filter(t=>!t.guest)
  const offset=((list[0]?.style??0)+1)%pairs.length
  const possible=[]
  for(let i=0;i<eligible.length;i++){
    for(let j=i+1;j<eligible.length;j++){
      const a=eligible[i],b=eligible[j]
      const start=Math.max(a.from,b.from)
      const end=Math.min(a.to,b.to)
      if(start>=end)continue
      const span=Math.max(a.to,b.to)-Math.min(a.from,b.from)
      const merit=2*(end-start)+1.5*span-Math.abs(a.from-b.from)*.45
      possible.push({a,b,start,merit})
    }
  }
  for(const slot of [0,2,1]){
    const target=stops*slot/3
    let best,score=-Infinity
    for(const option of possible){
      const {a,b,start,merit}=option
      if(parts.has(a)||parts.has(b))continue
      const value=merit-2.8*Math.abs(start-target)-(slot===0&&start!==0?50:0)
      if(value>score){best=option;score=value}
    }
    if(!best)break
    const [voice,other]=pairs[(slot+offset)%pairs.length]
    const {a,b}=best
    const row=[2,5,1][slot]
    parts.set(a,{voice,partner:b,row})
    parts.set(b,{voice:other,partner:a,row})
  }
  return parts
}

function supporting(order:Part[],index:number):Part{
  const first=order[index%order.length]
  const group=Math.floor(index/order.length)%3
  if(!group)return first
  const [name,,handover]=longRun[first[0]][group-1]
  return [name,first[1],...handover]
}

export function cast(list:Fare[]){
  const parts=speakingParts(list)
  const order=new Rng(list[0]?.style).shuffle(neighbors.slice())
  const players=new Map<Fare,Identity>()
  let k=0
  for(const [index,fare] of list.entries()){
    const part=parts.get(fare)
    const [name,activity,hand,then,reaction]=part?regulars[part.voice]:supporting(order,k++)
    const look=(fare.style^Math.imul(0x6d2b79f5,index+1))>>>0
    const rng=new Rng(look)
    players.set(fare,{
      id:index+1,name,...part,card:fare.paid,look,activity,handover:{hand,then,reaction},again:secondVisit(name),
      tempo:rng.range(.81,1.21),delay:rng.range(.044,activity==='nap'?1.07:.58),
    })
  }
  // Pick one existing booking, keeping the timetable, named roles and
  // other passengers' assignments intact. An empty hand takes precedence.
  let best:Identity|undefined,score=-Infinity
  const end=list.reduce((n,t)=>Math.max(n,t.to),0)
  for(const [ticket,part] of players){
    if(ticket.from===0||ticket.to>=end||ticket.guest||part.voice)continue
    const a=part.activity
    const free=a==='rest'||a==='watch'||a==='nap'
    const value=(ticket.from<=4?70:0)+(free?125:a==='transfer'?27:a==='photo'?18:a==='phone'?14:0)
      +(ticket.to-ticket.from)*1.6-Math.abs(ticket.from-2)*.55
    if(value>score){score=value;best=part}
  }
  if(best)best.cane=true
  return players
}
