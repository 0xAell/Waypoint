import {Rng} from '../core/math'
import {Colliders,discContact,type Box} from '../world/colliders'
import type {Task} from '../world/footfall'
import {lots,type Entry,type Kind} from './addresses'
import {people,person} from './neighbours'
import {rect,type Room} from './rooms'
import {streetLevel} from './streets'
import type {Sidewalk} from './sidewalk'
import {collapse} from './journal'
import type {Contact} from './aim'

type Note=[task:Task,line:string]
const notes:Record<Kind,Note[]>={
  apartment:[
    ['mail','A postcard from my sister. Took a month to get here.'],
    ['paper','I read the local scores first. Habit from coaching.'],
    ['bag','I lived up on the fourth floor when I drove your line.'],
    ['parcel','My neighbor sent for a new kettle. This must be it.'],
    ['tea','The sun reaches our windows just in time for tea.']
  ],
  bakery:[
    ['bread','This loaf gets a seat of its own on the way home.'],
    ['bag','I keep the end of the rye for soup on Sundays.'],
    ['tea','They save the broken pastries for the early shift.']
  ],
  cafe:[
    ['tea','I let it cool till I can hold the cup in one hand.'],
    ['paper','We do the crossword together over coffee.'],
    ['ledger','I come here to sketch the afternoon crowd.']
  ],
  florist:[
    ['roses','The ribbon is the color of her wedding dress.'],
    ['roses','Every year I buy another rose for the bunch.'],
    ['basket','My windowsill gets just enough sun for mint.']
  ],
  workshop:[
    ['parcel','A pair of silver pedals for the old delivery bike.'],
    ['pack','The missing spoke turned up in the storm drain.'],
    ['ledger','I draw every gear before I take the hub apart.']
  ],
  market:[
    ['basket','I cook the small apples down with cinnamon.'],
    ['bag','The last of the peaches. I can smell them from here.'],
    ['mail','A shopping list from home. They forgot the milk!']
  ],
  post:[
    ['mail','I still use my father’s address book.'],
    ['parcel','Books for my brother. We trade them back and forth.'],
    ['pack','My pen pal likes the stamps more than my letters.']
  ],
  hotel:[
    ['porter','I can tell which train came in by the luggage.'],
    ['case','I check out at noon. One last walk past the park.'],
    ['mail','A room key in a paper envelope. I save them all.']
  ],
  gallery:[
    ['ledger','My teacher said to start with the empty spaces.'],
    ['paper','The artist on the second page used to live above us.'],
    ['pack','One painting in there has my old school in it.']
  ],
  music:[
    ['case','I have a rehearsal across town after the matinee.'],
    ['bag','The tap on the first track is a shoe on the pedal.'],
    ['paper','The drummer on that cover taught me to play.']
  ],
  books:[
    ['paper','Everyone passed the same paper down our row.'],
    ['ledger','I copy the titles down. My wife picks the next one.'],
    ['bag','Someone pressed a fern in this old atlas.']
  ],
  tailor:[
    ['parcel','Two school jackets, both a size up for autumn.'],
    ['bag','The lining of my raincoat is a map of the city.'],
    ['ledger','I write the measurements in pencil. Kids grow fast.']
  ]
}

export interface Customer extends Box {
  entry:Entry
  u:number;d:number;y:number
  seed:number;facing:number;task:Task
  name:string;line:string;turns:number
  speaking:number;startled:number
  impact?:Contact
}

// Stable assignments place people under the actual awning. Check the full
// span of an outstretched arm as well as the narrower walking body.
export class Customers {
  private readonly grid=new Colliders()
  get all(){return this.grid.all as Customer[]}
  near(x:number,z:number,range:number){return this.grid.near(x,z,range) as Set<Customer>}
  present(p:Customer,bus:Box){return !discContact(p.x,p.z,.982,bus)}
  constructor(col:Colliders,stops:Colliders,pavement:Sidewalk){
    for(const {entry:e} of lots){
      if(e.x<=0||e.landmark||e.width<5.02)continue
      const seed=Math.imul(e.id+593,0x38698b)>>>0,rng=new Rng(seed)
      if(!rng.chance(e.kind==='apartment'?.218:.573))continue
      const a=rng.chance(.5)?1:-1
      const d=-.393
      for(const slide of [.709,1.379,1.971,2.693]){
        const sign=slide===.709||slide===1.971?a:-a
        const u=sign*(e.width*.5-slide)
        if(Math.abs(u)<1.91)break
        const guard=rect(e,u,-.722,1.154,1.279)
        if(col.overlaps(guard,.024)||stops.overlaps(guard,.083)||this.grid.overlaps(guard,.377))continue
        const block=[...pavement.near(guard.x,guard.z,1.4)]
          .some(p=>discContact(guard.x,guard.z,.721,p))
        if(block)continue
        const box=rect(e,u,d,.531,.389)
        const y=streetLevel(box.x,box.z)
        if(Math.abs(y-e.y)>.18)continue
        const host=person(e),name=rng.pick(people.filter(n=>n!==host.first))
        const [task,line]=rng.pick(notes[e.kind])
        const facing=e.yaw+Math.PI-sign*rng.range(.143,.545)
        const p:Customer={...box,entry:e,u,d,y,seed,facing,task,name,line,turns:0,speaking:0,startled:0}
        this.grid.add(p)
        break
      }
    }
  }
}

export function talk(p:Customer,r:Room,bits:number,weather:number){
  p.speaking=2.71
  const h=r.host.name,turn=p.turns++%4
  if(bits&collapse)return [
    'Watch your step. The entrance needs repair.',
    'I heard the glass go. Please leave the doorway clear.',
    'Mind the broken edge next to the frame.',
    'Can you check the damage at the door?'
  ][(p.seed+turn)%4]
  if(bits)return [
    'They could use a hand with the repairs.',
    'Please put things back before you go.',
    'I hope the shop can still open tomorrow.',
    'Give the broken pieces a little room.'
  ][(p.seed+turn)%4]
  if(r.favor==='done')return [
    h+' told me you helped out. Thanks, driver.',
    'You just made '+h+'’s day.',
    'I’ll cover the counter while '+h+' takes a break.',
    'Thanks for making time for '+h+'.'
  ][(p.seed+turn)%4]
  if(r.favor==='asked')return h+' said to check the rack inside.'
  if(r.favor==='ready')return h+' is waiting by the counter.'
  if(turn===0)return p.line
  if(turn===1)return [
    'Say hello to '+h+' behind the counter.',
    'Ask '+h+' inside. They could use a hand.',
    h+' has been at that desk all day.',
    'There’s a familiar face inside. Look for '+h+'.'
  ][p.seed%4]
  if(turn===2)return weather===1?'There’s room under the awning till the rain stops.':
    ['It’s good to see a driver stretch their legs.',
     'I like that bus of yours. Is the front seat free?',
     'Who’s that at the wheel of your bus?',
     'I’ll catch the next bus. No hurry.'][p.seed%4]
  return 'You’ll find me outside '+p.entry.name+'.'
}
