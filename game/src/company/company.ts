import type {Seat} from '../bus/model'
import type {AlbumFrame} from '../album/types'
import type {BusPhysics} from '../bus/physics'
import type {Fare} from '../manhattan/schedule'
import type {Rider} from '../passengers/rider'
import type {Guest} from './guest'
import {overheard,type Overheard} from './attention'
import {action} from './reactions'
import {cast,type Hand,type Identity} from './casting'
import {Conversation,longVisit,type Mouth} from './conversation'
import {Moments,type Moment} from './moments'
import {Listeners,type Listening} from './listeners'
import type {Excursion,Voice} from './script'
import type {Performance} from './performance'

export type {CompanyLine} from './conversation'
export type CompanyEvent='ordinary'|Excursion
export interface CompanyContext {
  position:'wheel'|'aisle'|'street'
  event?:CompanyEvent
  /** Local seconds on the duty clock. */
  clock?:number
  /** The driver's eye in cabin coordinates, including on the street. */
  x?:number
  y?:number
  z?:number
  yaw?:number
  /** Moving point of interest in cabin coordinates. */
  focus?:{x:number;y:number;z:number}
  /** Short-lived lights with a fixed location in the district, in record time. */
  display?:readonly import('../album/worlds/platform').DisplayLight[]
  /** Local water depth above the deck in metres. */
  water?:number
  reduced?:boolean
  quiet?:boolean
  /** A seated passenger is following the overhead programme. */
  viewing?:boolean
  /** The frame on the mounted televisions, including previews and fades. */
  song?:Readonly<AlbumFrame>|null
  blocked?:boolean
  rain?:boolean
  night?:boolean
  favor?:Fare
  asked?:boolean
  helped?:boolean
}
export type Action=Excursion|'idle'|'handover'|'again'|'outside'|'reboard'|'return'|'greet'|'asked'|'thanks'|'miss'|'rough'
export interface Response extends Mouth {
  seat:number
  door?:{x:number;z:number}
  overheard?:Overheard
  moment?:Moment
  listening?:Listening
  voice?:Voice
  gesture:Hand
  reaction:string
  event:Action
  time:number
}
interface Member {
  ticket:Fare
  rider:Rider
  readonly exit?:{x:number;z:number}
  readonly guest?:Guest
  readonly performance:Performance
}
export interface Passenger {
  part:Identity
  member:Member
  response:Response
  performance:Performance
  leaving:boolean
  restored:boolean
  handovers:number
  greeted:number
  asked:boolean
  helped:boolean
}

// The saloon owns the people. Company provides their actions and a
// single timed line for the mixing desk. Never construct a parallel Rider.
export class Company {
  context:CompanyContext={position:'wheel'}
  envelopes:Readonly<Record<string,ArrayLike<number>>>={}
  readonly responses:Response[]=[]
  readonly access:Fare|undefined
  private readonly stage=new Map<Fare,Passenger>()
  private readonly speakers=new Map<Voice,Mouth>()
  private readonly talk=new Conversation(this.speakers)
  private readonly moments=new Moments()
  private audience?:Listeners
  private readonly list
  private readonly adjacent
  private position:CompanyContext['position']='wheel'
  private event:CompanyEvent='ordinary'
  private reflectAt=Infinity
  private settledAt=Infinity
  private sinceJolt=10
  private now=0
  private leftAt=0
  private jolting=false
  private lastGhost?:Voice
  private listener?:Passenger
  private lastListener=0
  private ghostCue=false

  constructor(tickets:Fare[],private seats:Seat[]){
    this.list=cast(tickets)
    this.access=tickets.find(t=>this.person(t).cane)
    this.adjacent=seats.map(({x,z})=>({
      left:seats.find(s=>s.z===z&&x>s.x&&x-s.x<.49),
      right:seats.find(s=>s.z===z&&s.x>x&&s.x-x<.49),
    }))
  }
  get line(){return this.talk.line}
  get durations(){return this.talk.durations}
  set durations(v:Readonly<Record<string,number>>){this.talk.durations=v}
  person(ticket:Fare){return this.list.get(ticket)!}
  playScene(id:string){
    if(this.context.quiet||!this.talk.playScene(id))return false
    this.stopListening()
    this.moments.stop()
    return true
  }

  seat(member:Member,restored=false){
    const {ticket,rider}=member
    if(this.stage.has(ticket)||rider.state!=='seated'||!rider.seat)return
    const part=this.person(ticket)
    const {x,y,z}=rider.fig.root.position
    const response:Response={
      id:part.id,name:part.name,seat:this.seats.indexOf(rider.seat),voice:part.voice,alights:ticket.to,
      x,y:y+1.36,z,gesture:part.handover.hand,reaction:'Settles into the seat',event:'idle',time:0,
    }
    const p:Passenger={
      part,member,response,performance:member.performance,leaving:false,restored,
      handovers:0,greeted:-10,asked:false,helped:false,
    }
    this.stage.set(ticket,p)
    this.responses.push(response)
    if(part.voice)this.speakers.set(part.voice,response)
    if(this.position==='street')this.react(p,'outside')
    if(this.position==='aisle'){
      this.react(p,'handover')
      if(part.voice&&!this.ghostCue)this.remark()
    }
  }

  private fit(p:Passenger,dt:number){
    const pair=this.adjacent[p.response.seat]
    if(pair)p.member.rider.fig.seatPose?.share(!!pair.left?.taken,!!pair.right?.taken,dt)
  }

  // A saved stop can be rendered before simulation resumes. Set the
  // sleeping, reading and holding poses without running the cue clock.
  restorePoses(){
    for(const p of this.stage.values()){
      const {fig,seat}=p.member.rider
      this.fit(p,1)
      fig.seatPose?.follow(fig,seat,1)
      p.performance.step(fig,p.response,undefined,{position:'wheel',reduced:this.context.reduced,clock:this.context.clock},1,0,null)
    }
  }

  departing(people:Member[]){
    for(const person of people){
      const p=this.stage.get(person.ticket)
      if(!p)continue
      p.leaving=true
      this.audience?.stop(p)
      this.stopListening(p)
      this.moments.stop(p.response)
      if(p.part.voice)this.speakers.delete(p.part.voice)
    }
    this.talk.checkSeats()
  }

  missed(index:number){
    let who:Voice|undefined
    for(const p of this.stage.values()){
      if(p.member.ticket.to!==index||p.leaving)continue
      this.react(p,'miss')
      who??=p.part.voice
    }
    if(who&&!this.context.quiet)this.talk.cue('miss',who)
  }

  private nearest(x:number,z:number){
    let closest:Passenger|undefined
    let distance=Infinity
    const yaw=this.context.yaw
    const dx=yaw===undefined?0:-Math.sin(yaw),dz=yaw===undefined?0:-Math.cos(yaw)
    for(const p of this.stage.values()){
      if(p.leaving)continue
      const q=p.response
      const d=Math.hypot(q.x-x,q.z-z)
      if(d>=1.36)continue
      const facing=((q.x-x)*dx+(q.z-z)*dz)/Math.max(.01,d)
      const score=d-.327*facing
      if(score<distance){closest=p;distance=score}
    }
    return closest
  }
  near(x:number,z:number){
    const p=this.nearest(x,z)
    if(!p)return
    const guest=this.context.position==='aisle'&&p.member.guest
    return guest?{...p.response,name:guest.name}:p.response
  }
  greet(x:number,z:number,ticket?:Fare){
    if(this.context.position!=='aisle')return false
    const p=ticket?this.stage.get(ticket):this.nearest(x,z)
    if(!p||p.leaving||this.now-p.greeted<1.9)return false
    if(ticket&&(p.member.rider.state!=='seated'||Math.hypot(p.response.x-x,p.response.z-z)>2.04))return false
    p.greeted=this.now
    this.react(p,'greet')
    if(p.part.voice&&!this.context.quiet)this.talk.cue('greet',p.part.voice)
    return true
  }

  private leave(p:Passenger){
    this.audience?.stop(p)
    this.stopListening(p)
    this.moments.stop(p.response)
    this.stage.delete(p.member.ticket)
    this.responses.splice(this.responses.indexOf(p.response),1)
    if(p.part.voice)this.speakers.delete(p.part.voice)
    const f=p.member.rider.fig
    f.acting=undefined
    f.talk=f.tap=0
    f.lips.stop()
  }
  clear(){
    for(const p of this.stage.values())this.leave(p)
    this.talk.clear()
    this.moments.clear()
    this.audience=undefined
    this.now=this.leftAt=0
    this.jolting=false
    this.lastGhost=undefined
    this.lastListener=0
    this.sinceJolt=10
    this.ghostCue=false
    this.position='wheel'
    this.event='ordinary'
    this.reflectAt=this.settledAt=Infinity
  }

  private react(p:Passenger,event:Action){
    this.audience?.stop(p)
    const q=p.response
    if(event==='handover')event=p.handovers++?'again':'handover'
    q.event=event
    q.time=0
    const [gesture,reaction]=action(p.part,event)
    q.gesture=gesture
    q.reaction=reaction
  }
  private all(event:Action){
    for(const p of this.stage.values())if(!p.leaving)this.react(p,event)
  }

  private witness(p:Passenger){
    const q=p.response
    if(q.time>6||q.event!=='handover'&&q.event!=='again')return
    if((q.event==='again'?p.part.again:p.part.handover).then!=='neighbor')return
    let best=2.27,result:Response|undefined
    for(const neighbor of this.stage.values()){
      if(neighbor===p||neighbor.leaving)continue
      const r=neighbor.response
      // Prefer a face on the same bench and avoid the back of a head.
      const distance=Math.hypot(r.x-q.x,r.z-q.z)+(r.z===q.z?0:r.z>q.z?.61:.42)
      if(distance<best){
        best=distance
        result=r
      }
    }
    return result
  }

  private stopListening(p?:Passenger){
    const ear=this.listener
    if(!ear||p&&ear!==p&&ear.response.overheard?.speaker!==p.part.id)return
    ear.response.overheard=undefined
    this.listener=undefined
  }

  private overhear(){
    const line=this.line,partners=this.talk.partner
    const privateMoment=this.context.quiet||this.event!=='ordinary'||this.position==='street'
    if(this.listener){
      const p=this.listener,q=p.response,ear=q.overheard
      const carryingOn=!line||partners&&(!q.voice||!partners.includes(q.voice))
      if(!privateMoment&&!p.leaving&&!q.door&&(q.event==='idle'||q.time>5)&&
        ear&&ear.time<ear.duration&&carryingOn)return
      this.stopListening()
    }
    if(privateMoment||!line||line.elapsed)return
    const note=overheard[line.key]
    if(!note)return
    let best=Infinity
    for(const p of this.stage.values()){
      const q=p.response
      if(p.leaving||q.door||p.member.ticket.guest||p.part.activity==='nap'||p.member.rider.fig.sit<.92)continue
      if(q.event!=='idle'&&q.time<5||q.voice&&partners?.includes(q.voice))continue
      const dz=q.z-line.z,dx=q.x-line.x,d=Math.hypot(dx,dz)
      if(dz<-.08||d>1.86)continue
      const score=d+(q.id===this.lastListener?1.38:0)+.16*p.part.delay
      if(score<best){
        this.listener=p
        best=score
      }
    }
    const ear=this.listener
    if(!ear)return
    this.lastListener=ear.part.id
    ear.response.overheard={
      kind:note[0],speaker:line.id,x:line.x,y:line.y,z:line.z,
      time:-note[1]*line.duration-ear.part.delay*.49,
      duration:1.913/ear.part.tempo,
    }
  }

  private remark(){
    if(this.context.quiet)return
    // A rider who missed the previous trip to the aisle is seeing the
    // relief driver for the first time. Give them the first opportunity.
    const watching=[...this.stage.values()].filter(p=>p.part.voice&&!p.leaving)
    watching.sort((a,b)=>a.handovers-b.handovers||
      Number(a.part.voice===this.lastGhost)-Number(b.part.voice===this.lastGhost))
    for(const p of watching)if(this.talk.cue('handover',p.part.voice,p.handovers>1)){
      this.ghostCue=true
      break
    }
  }

  private handover(){
    const {position,quiet}=this.context
    if(position===this.position)return
    const last=this.position
    this.position=position
    this.talk.cancel('handover','outside','return')
    if(position==='wheel'){
      for(const p of this.stage.values()){
        if(p.handovers&&this.now-this.leftAt<Math.max(.58,p.part.delay+.137))p.handovers--
      }
      this.all('return')
      if(!quiet&&this.now-this.leftAt>3.8)this.talk.cue('return')
    }else if(position==='street'){
      this.all('outside')
      if(!quiet)this.talk.cue('outside')
    }else if(last==='street')this.all('reboard')
    else{
      this.leftAt=this.now
      this.ghostCue=false
      this.all('handover')
      this.remark()
    }
  }

  step(b:BusPhysics,dt:number,t:number,open:boolean,arrival?:number){
    if(!(dt>0))return
    this.now+=dt
    const c=this.context
    for(const p of this.stage.values()){
      if(p.member.rider.state!=='seated'){this.leave(p);continue}
      const preparing=p.leaving||arrival!==undefined&&p.member.ticket.to<=arrival
      p.response.door=preparing?p.member.exit:undefined
      p.response.time+=dt
      if(p.response.overheard)p.response.overheard.time+=dt
      if(p.leaving||p.member.ticket!==c.favor)continue
      if(p.restored){
        p.asked=!!c.asked
        p.helped=!!c.helped
        p.restored=false
        continue
      }
      if(c.asked&&!p.asked){
        this.react(p,'asked')
        p.asked=true
      }
      if(c.helped&&!p.helped){
        this.react(p,'thanks')
        if(p.part.voice&&!c.quiet)this.talk.cue('thanks',p.part.voice)
        p.helped=true
      }
    }
    const event=c.event??'ordinary'
    const visit=longVisit(event)
    if(event!==this.event){
      if(this.event!=='ordinary')this.talk.cancel(this.event)
      this.event=event
      if(visit){
        const pause=event==='past'?36:event==='future'?33:event==='snow'?38:41
        this.reflectAt=this.now+pause
        this.settledAt=this.reflectAt+32
      }
      if(event!=='ordinary'){
        this.all(event)
        if(!c.quiet)this.talk.cue(event)
      }
    }
    this.sinceJolt+=dt
    if(b.gLong> -1.96&&Math.abs(b.gLat)<1.84)this.jolting=false
    if(!this.jolting&&this.sinceJolt>3.5&&(b.gLong< -3.38||Math.abs(b.gLat)>3.05)){
      this.jolting=true
      this.sinceJolt=0
      this.all('rough')
      if(!c.quiet&&event==='ordinary')this.talk.cue('rough')
    }
    this.handover()
    // On a long detour, let another rider put a thought into the quiet.
    // Leave the stop, the PA and the driver's own changes of seat clear.
    if(visit&&this.now>=this.reflectAt&&this.now<this.settledAt-10&&
      !open&&!c.blocked&&!c.quiet&&c.position!=='street'&&this.sinceJolt>5){
      if(this.talk.observe(event,arrival)){
        this.reflectAt=Infinity
        this.settledAt=this.now+32
      }else this.reflectAt=this.now+1.61
    }
    const hold=open||event!=='ordinary'&&(!visit||this.now<this.settledAt)
    this.talk.step(dt,{...c,arrival,hold:hold||c.position==='street',pairsOnly:visit})
    this.overhear()
    const line=this.line
    this.moments.step(this.stage,this.now,dt,c,b.v,hold||this.talk.booked)
    if(c.song&&!c.song.preview)this.audience??=new Listeners(this.seats)
    this.audience?.step(this.stage,b,dt,c,hold||this.talk.booked)
    if(line?.topic==='handover'&&!line.elapsed)this.lastGhost=line.voice
    for(const p of this.stage.values()){
      const {member,part,response:q,performance:act}=p
      const partner=part.voice&&part.partner&&this.talk.partner?.includes(part.voice)?this.stage.get(part.partner):undefined
      const fig=member.rider.fig
      this.fit(p,dt)
      const speaking=line?.id===q.id?line:null
      const attention=partner?.response
      const hearing=partner&&partner.response.id===line?.id?line:undefined
      act.step(fig,q,attention,c,dt,t,speaking,speaking?this.envelopes[speaking.key]:undefined,hearing,this.witness(p))
      member.guest?.respond(q,c,dt,t)
    }
  }
}
