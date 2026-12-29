import {clamp} from '../core/math'
import {scenes,speech,type Aside,type Scene,type Speech,type Voice} from './script'

export interface Mouth {
  id:number
  name:string
  x:number
  y:number
  z:number
  alights?:number
}
export interface CompanyLine extends Speech,Mouth {
  serial:number
  elapsed:number
  duration:number
  /** A thought to oneself, well after the first sighting. */
  soft?:boolean
}
interface Pause {
  quiet?:boolean
  blocked?:boolean
  hold?:boolean
  pairsOnly?:boolean
  rain?:boolean
  night?:boolean
  arrival?:number
}
interface Exchange {
  lines:readonly Speech[]
  participants:Voice[]
  next:number
  at:number
  expires:number
  priority:number
  soft?:boolean
}
// The city has been outside the window for a while. Favour the more
// personal observations, especially Leon's wish and Inez's storefront.
const quietVoices={
  past:['inez','kit','vera','leon','june','frank'],
  future:['june','frank','inez','kit','leon','vera'],
  snow:['kit','june','leon','inez','vera','frank'],
  space:['leon','june','kit','frank','inez','vera'],
} as const
export const longVisit=(event?:string):event is keyof typeof quietVoices=>
  event==='past'||event==='future'||event==='snow'||event==='space'
const pauses=[.49,.66,.43,.71,.38,.56,.44]
const spoken=(line:Speech)=>clamp(.48+line.text.split(/\s+/).length*.307+.14*(line.text.match(/[,.!?]/g)?.length??0),1.1,6)
const staying=(place:Mouth|undefined,arrival?:number)=>
  !!place&&(arrival===undefined||place.alights===undefined||place.alights>arrival)

// An exchange owns the room, including its short thinking pauses. Nothing
// here uses wall time or waits on the asynchronous decoder. The same clock
// therefore works for caption-only play, offline files and a paused bus.
export class Conversation {
  line:CompanyLine|null=null
  durations:Readonly<Record<string,number>>={}
  private serial=0
  private time=0
  private resume=9
  private after=0
  private lastCue=-Infinity
  private active?:Exchange
  private pending?:Exchange
  private interrupted?:Exchange
  private readonly heard=new Set<string>()
  private readonly recent=new Map<Aside,number>()
  private readonly comments=new Map<Voice,number>()
  private readonly threads=new Map<Speech['topic'],number>()

  constructor(private seats:ReadonlyMap<Voice,Mouth>) {}

  get booked(){return !!this.active||!!this.pending}
  get partner(){
    const a=this.active
    return a&&a.participants.length===2?a.participants:undefined
  }

  clear(){
    this.time=this.after=0
    this.resume=9
    this.lastCue=-Infinity
    this.heard.clear()
    this.recent.clear()
    this.comments.clear()
    this.threads.clear()
    this.stop()
  }
  private stop(){
    this.line=null
    this.active=this.pending=this.interrupted=undefined
    this.after=this.time+.16
  }

  // Also called at the door latch, before the first rider stands up.
  checkSeats(){
    if(this.active?.participants.some(v=>!this.seats.has(v))){
      this.active=undefined
      this.line=null
      this.after=this.time+.22
      this.resume=this.time+8
    }
    if(this.pending?.participants.some(v=>!this.seats.has(v)))this.pending=undefined
    if(this.interrupted?.participants.some(v=>!this.seats.has(v)))this.interrupted=undefined
  }

  cancel(...topics:Aside[]){
    const {pending,active}=this
    if(pending&&topics.some(t=>pending.lines[0].topic===t))this.pending=undefined
    if(active&&!this.line&&topics.some(t=>active.lines[0].topic===t))this.active=undefined
  }

  private canHear(scene:Scene,arrival?:number){
    const first=this.seats.get(scene.lines[0].voice)
    return first&&scene.lines.every(l=>{
      const other=this.seats.get(l.voice)
      return other&&staying(other,arrival)&&Math.abs(first.z-other.z)<1.68&&Math.hypot(first.x-other.x,first.z-other.z)<2.24
    })
  }
  private book(scene:Scene){
    this.active={
      participants:[...new Set(scene.lines.map(l=>l.voice))],
      lines:scene.lines,next:0,at:this.time+.14,expires:Infinity,priority:0,
    }
    return true
  }
  // Used to stage a specific shot with the actual riders, no stand-ins.
  playScene(id:string){
    const scene=scenes.find(s=>s.id===id)
    if(!scene||!this.canHear(scene))return false
    this.stop()
    return this.book(scene)
  }

  // A question to a particular rider stays with them. For an open
  // reaction, give whoever has been listening longest the first chance.
  private comment(topic:Aside,who?:Voice,repeat=false,arrival?:number){
    let choice:Speech|undefined,when=Infinity
    for(const l of speech){
      if(l.topic!==topic||who&&l.voice!==who||!staying(this.seats.get(l.voice),arrival)||this.heard.has(l.key))continue
      if(topic==='handover'&&l.key.endsWith('2')!==repeat)continue
      const last=this.comments.get(l.voice)??(this.line?.voice===l.voice?0:-1)
      if(last<when){choice=l;when=last}
    }
    return choice
  }
  private pause(a:Exchange){
    if(a.participants.length===2&&a.next>0&&a.next<a.lines.length){
      this.interrupted={...a,expires:this.time+11}
    }
  }
  cue(topic:Aside,who?:Voice,repeat=false){
    const priority=topic==='greet'||topic==='thanks'||topic==='miss'?3:
      topic==='rough'||topic==='return'||topic==='outside'?1:2
    const cooldown=topic==='rough'?28:topic==='handover'?14:topic==='greet'?3:8
    if((this.pending?.priority??0)>priority||this.time-(this.recent.get(topic)??-Infinity)<cooldown)return
    if(priority<2&&this.time<this.lastCue+5)return
    const choice=this.comment(topic,who,repeat)
    if(!choice)return
    const delay=topic==='greet'?.23:topic==='handover'?.82:topic==='outside'?.91:.47
    const beat={participants:[choice.voice],lines:[choice],next:0,at:this.time+delay,expires:this.time+5.8,priority}
    this.pending=beat
    this.resume=this.time+18
    // Keep the next reply in mind through a brief interruption. The
    // current speaker gets to finish a sentence before yielding the floor.
    if(this.active&&!this.line){
      this.pause(this.active)
      this.active=undefined
    }
    return true
  }

  observe(topic:keyof typeof quietVoices,arrival?:number){
    if(!this.recent.has(topic)||this.time<this.after||this.booked||this.time-this.lastCue<15)return false
    for(const who of quietVoices[topic]){
      // There is one take per person per place. The heard list excludes
      // the rider who already pointed it out at the start of the visit.
      const line=this.comment(topic,who,false,arrival)
      if(!line)continue
      this.active={participants:[who],lines:[line],next:0,at:this.time,expires:this.time+1,priority:1,soft:true}
      return true
    }
    return false
  }

  private ambient({night,rain,arrival,pairsOnly}:Pause){
    let scene:Scene|undefined,when=Infinity
    for(const s of scenes){
      const opening=s.lines[0],last=this.threads.get(opening.topic)??-1
      if(last>=when||this.heard.has(opening.key)||!this.canHear(s,arrival))continue
      when=last
      scene=s
    }
    if(scene){
      this.book(scene)
      return
    }
    // The weather on the avenue may bear no relation to this landscape.
    if(!pairsOnly)for(const kind of [rain?'rain':null,night?'night':null,'solo'] as const){
      if(!kind)continue
      const line=this.comment(kind,undefined,false,arrival)
      if(!line)continue
      this.active={participants:[line.voice],lines:[line],next:0,at:this.time+.17,expires:this.time+6,priority:0}
      return
    }
    this.resume=this.time+3
  }

  step(dt:number,options:Pause){
    if(!(dt>0))return
    this.time+=dt
    if(options.quiet){
      this.stop()
      this.resume=this.time+9
      return
    }
    this.checkSeats()
    if(this.pending&&this.time>this.pending.expires)this.pending=undefined
    if(this.interrupted&&this.time>this.interrupted.expires)this.interrupted=undefined
    let a=this.active
    if(this.line&&a){
      this.line.elapsed+=dt
      if(this.line.elapsed<this.line.duration)return
      this.line=null
      this.after=this.time+pauses[this.serial%pauses.length]
      if(a.next===a.lines.length||this.pending){
        if(this.pending)this.pause(a)
        if(a.priority&&this.interrupted)this.interrupted.at=this.after+1.38
        // After a story on the long excursions, leave a stretch of
        // scenery to itself. A direct greeting can still get an answer.
        const rest=options.pairsOnly&&a.participants.length===2?55:24
        this.resume=this.time+rest+(this.serial*7%11)
        this.active=a=undefined
      }
    }
    if(a&&this.time>a.expires)this.active=a=undefined
    if(options.blocked||this.time<this.after)return
    if(!a&&this.pending){
      this.active=a=this.pending
      this.pending=undefined
    }
    if(!a&&!options.hold&&this.interrupted&&this.time>=this.interrupted.at){
      this.active=a=this.interrupted
      a.expires=Infinity
      this.interrupted=undefined
    }
    if(!a&&!options.hold&&this.seats.size&&this.time>=this.resume){
      this.ambient(options)
      a=this.active
    }
    if(!a||this.time<a.at)return
    const l=a.lines[a.next++]
    const {id,name,x,y,z}=this.seats.get(l.voice)!
    const duration=this.durations[l.key]
    this.heard.add(l.key)
    this.line={...l,id,name,x,y,z,serial:++this.serial,elapsed:0,duration:duration>0&&Number.isFinite(duration)?duration:spoken(l)}
    if(a.soft)this.line.soft=true
    if(a.participants.length===2)this.threads.set(l.topic,this.serial)
    else this.comments.set(l.voice,this.serial)
    if(a.priority){
      this.lastCue=this.time
      this.recent.set(l.topic as Aside,this.time)
    }
  }
}
