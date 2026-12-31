import {Quaternion,Vector3,type Object3D} from 'three'
import {Landmark} from '../album/saloon/landmarks'
import {screens} from '../album/saloon/screens'
import type {AlbumFrame} from '../album/types'
import type {DisplayLight} from '../album/worlds/platform'
import type {Seat} from '../bus/model'
import type {BusPhysics} from '../bus/physics'
import {bench} from '../bus/saloon'
import {damp,lerp,smooth} from '../core/math'
import type {Fare} from '../manhattan/schedule'
import type {CompanyContext,Passenger,Response} from './company'

type Screen=typeof screens[number]
type Cue='screen'|'window'|'swell'
type Cast=ReadonlyMap<Fare,Passenger>
export interface Listening {
  kind:'screen'|'window'|'tap'|'nod'|'display'
  time:number
  duration:number
  weight:number
  yaw:number
  pitch:number
}

// Stay on this side of the aisle. A set directly above the forehead
// is too steep. Pass over it only if the next sightline is clear.
// By the last third of the ray the reader is looking over seated heads.
function television(seats:Seat[],q:Response){
  let set:Screen|undefined,distance=2.15
  for(const screen of screens){
    const dz=q.z-screen.z
    if(q.x*screen.x<=0||dz<.84||dz>=distance)continue
    distance=dz
    set=screen
  }
  if(!set)return
  for(const seat of seats){
    const along=(q.z-seat.z)/distance
    if(!(seat.taken||seat.visitor)||along<=0||along>.61)continue
    if(Math.abs(lerp(q.x,set.x,along)-seat.x)<.225)return
  }
  return set
}

const point=new Vector3(),rotation=new Quaternion()
function inside(joint:Object3D){
  point.sub(joint.position).applyQuaternion(rotation.copy(joint.quaternion).invert()).divide(joint.scale)
}

// Work back from the glass through the previous seated pose. This keeps
// the eyes steady as the head turns and as the bus rolls on its springs.
function look(p:Passenger,note:Listening){
  const f=p.member.rider.fig
  inside(f.root)
  inside(f.hips)
  inside(f.torso)
  inside(f.head)
  // Midpoint of the two sockets in the local portrait.
  point.y-=.013
  point.z+=.141
  note.yaw=Math.atan2(-point.x,-point.z)
  note.pitch=Math.atan2(point.y,Math.hypot(point.x,point.z))
}

// Rotate the burst into cabin space, including the height of the road.
// Let the gaze drift down with the embers. A rider cannot track one
// through the roof, the seat behind or a companion in the window seat.
function glint(b:BusPhysics,light:DisplayLight,time:number){
  const x=light.x-b.x,z=light.z-b.z,c=Math.cos(b.yaw),s=Math.sin(b.yaw)
  const fall=13*smooth(.54,2.86,time-light.at)
  point.set(x*c-z*s,light.y-b.y-fall,x*s+z*c)
  const side=Math.abs(point.x)
  return side>Math.max(26,-point.z*.43)&&point.z<.39*side&&
    point.y>3&&point.y<.85*side&&point.lengthSq()<288*288
}

function clearWindow(seats:Seat[],q:Response){
  if(!q.x)return false
  for(const s of seats)if(s.z===q.z&&s.x*q.x>0&&Math.abs(s.x)>Math.abs(q.x)&&(s.taken||s.visitor))return false
  return true
}

function free(p:Passenger,c:CompanyContext){
  const {response:q,part,member}=p
  const f=member.rider.fig
  if(p.leaving||q.door||q.moment||q.overheard||member.ticket.guest||part.cane||
    part.activity==='nap'||part.activity==='watch'||part.activity==='cup'||
    f.sit<.97||(f.seatPose?.passing??0)>.08||q.event!=='idle'&&q.time<6)return false
  return c.position!=='aisle'||c.viewing&&(c.y??0)<1.87||Math.abs((c.z??-4.45)-q.z)>1.38
}

function interest(p:Passenger,cue:Cue){
  const {activity,voice,handover}=p.part
  switch(cue){
    case 'screen':return activity==='reader'?2:activity==='transfer'||activity==='phone'?1.45:1
    case 'window':return handover.then==='window'?2:activity==='photo'||activity==='sketch'?1.6:1
    case 'swell':return handover.then==='nod'||handover.then==='shoes'||voice==='kit'?2:activity==='rest'?1.4:1
  }
}

function taps(p:Passenger){
  const s=p.member.rider.seat
  if(!s||s.narrow||s.z===bench[1]||s.z===bench[8])return false
  const {activity,voice,handover,look}=p.part
  // Leon already works out his steps with the diagram on his lap.
  return voice==='kit'||activity==='rest'&&(handover.then==='shoes'||look%3===1)
}

export class Listeners {
  private current?:Passenger
  private screen?:Screen
  private landmark?:Landmark
  private light?:DisplayLight
  private nextLight=0
  private readonly after={screen:0,window:0,swell:0}
  private level=0
  private rising=false
  private strength=0
  private readonly note:Listening={kind:'screen',time:0,duration:0,weight:0,yaw:0,pitch:0}
  private record=''
  private last=0
  private stalled=0
  private start=0
  private next=0
  private line=0
  private readonly rests=new Map<number,number>()

  constructor(private seats:Seat[]){}

  stop(p?:Passenger){
    if(!this.current||p&&p!==this.current)return
    this.current.response.listening=undefined
    this.current=undefined
    this.screen=undefined
    this.landmark=undefined
    this.light=undefined
  }

  step(stage:Cast,b:BusPhysics,dt:number,c:CompanyContext,busy:boolean){
    const f=c.song
    // Quiet can also mean Evelyn is inside a building. The last world
    // may linger during a fade after the conductor has stopped the song.
    if(!f||f.preview||!c.quiet||c.position==='street'){
      this.record=''
      return this.stop()
    }
    const {id,time,cue}=f
    if(this.record!==id||time<this.last||time-this.last>.75){
      this.stop()
      this.record=id
      this.next=time+.25
      this.nextLight=time+.08
      this.after.screen=this.after.swell=time
      this.after.window=time+1.05+(f.number%7)*.16
      this.level=f.energy
      this.rising=false
      this.stalled=0
      this.rests.clear()
    }
    // Detect just the leading edge of a rise above the running level.
    // The recording clock can pause, stutter or seek independently of dt.
    const rise=f.energy-this.level
    this.level=damp(this.level,f.energy,1.3,Math.max(0,time-this.last))
    const swelling=rise>.13&&f.energy>.48,accent=swelling&&!this.rising
    this.rising=swelling
    this.stalled=time===this.last?this.stalled+dt:0
    this.last=time
    if(busy||c.blocked||c.reduced||f.paused||this.stalled>.46||f.blend<.73||c.event&&c.event!=='ordinary')
      return this.stop()
    const n=this.note,p=this.current
    const moving=b.v>2.3&&Math.abs(Math.cos(b.yaw))>.78
    if(p){
      n.time=Math.max(0,time-this.start)
      if(!free(p,c)||n.time>=n.duration)return this.stop()
      if(n.kind==='tap'||n.kind==='nod'){
        const u=n.time/n.duration
        n.weight=this.strength*smooth(0,.26,u)*smooth(.95,.39,u)
        return
      }
      if(this.light){
        if(!c.display?.includes(this.light)||!glint(b,this.light,time)||
          point.x*p.response.x<=0||!clearWindow(this.seats,p.response))return this.stop()
        n.weight=smooth(0,.475,n.time)*smooth(n.duration,n.duration-.56,n.time)
      }else if(this.landmark){
        if(!moving||cue||!clearWindow(this.seats,p.response))return this.stop()
        const {x,y,z}=p.response
        this.landmark.update(f.number,b,1,dt)
        const angle=Math.min(1.34,this.landmark.azimuth)
        point.set(x+Math.sign(x)*28*Math.sin(angle),y+28*Math.tan(this.landmark.elevation),z-28*Math.cos(angle))
        n.weight=smooth(0,.64,n.time)*smooth(n.duration,n.duration-.86,n.time)
      }else{
        const set=television(this.seats,p.response)
        if(cue?.start!==this.line||!set||set!==this.screen)return this.stop()
        const u=n.time/n.duration
        const scan=.071*(smooth(.27,.38,u)+smooth(.54,.65,u)-1)
        point.set(set.x+scan,set.y-.004,set.z)
        n.weight=smooth(0,.47,n.time)*smooth(n.duration,n.duration-.55,n.time)
      }
      look(p,n)
      return
    }
    if(c.display&&time>=this.nextLight){
      for(const light of c.display){
        if(time<light.at)break
        if(time-light.at>.96||!glint(b,light,time))continue
        this.notice(stage,c,time,light)
        if(this.current)return
      }
    }
    if(time<this.next)return
    const gap=(f.next?.start??f.duration)-time
    if(cue&&time>=this.after.screen&&time>=cue.start&&time<=cue.start+.48&&cue.end-time>=1.62&&cue.text.trim())
      this.offer('screen',stage,c,f)
    else if(accent&&time>=this.after.swell){
      this.strength=.65+.35*smooth(.13,.37,rise)
      this.offer('swell',stage,c,f)
    }else if(!cue&&moving&&time>=this.after.window&&gap>=3.38)this.offer('window',stage,c,f)
  }

  // Just one observer for a group of bursts. Leave the reader of the
  // current line alone. Prefer the sketchbook on a genuinely clear side.
  private notice(stage:Cast,c:CompanyContext,time:number,light:DisplayLight){
    let chosen:Passenger|undefined,best=0
    for(const p of stage.values()){
      const {part,response:q}=p
      if(q.x*point.x<=0||time<(this.rests.get(part.id)??0)||!free(p,c)||!clearWindow(this.seats,q))continue
      const score=(part.activity==='sketch'?2.4:interest(p,'window'))+.22*Math.sin(part.look+light.at)
      if(score>best){chosen=p;best=score}
    }
    if(!chosen)return
    const n=this.note
    this.start=time+.092+.13*chosen.part.delay
    n.duration=light.at+2.94-this.start
    n.time=n.weight=n.yaw=n.pitch=0
    n.kind='display'
    this.current=chosen
    this.light=light
    this.nextLight=time+8
    this.next=this.start+n.duration+.72
    this.rests.set(chosen.part.id,time+16)
    chosen.response.listening=n
  }

  // A single passenger reacts. Give that rider a rest, and let a
  // different activity take precedence before repeating the same one.
  private offer(kind:Cue,stage:Cast,c:CompanyContext,f:AlbumFrame){
    const {time}=f
    this.after[kind]=time+1.4
    let best=0
    for(const candidate of stage.values()){
      const {part,response}=candidate
      if(time<(this.rests.get(part.id)??0)||!free(candidate,c))continue
      const set=kind==='screen'?television(this.seats,response):undefined
      if(kind==='screen'&&!set||kind==='window'&&!clearWindow(this.seats,response))continue
      const near=c.viewing&&Math.abs(response.z-(c.z??-4.45))<2.4
      const variation=Math.sin(part.look%199+f.number*3.71+Math.floor(time)*part.tempo)
      const score=interest(candidate,kind)+.34*variation+(near?.22:0)
      if(score<=best)continue
      this.current=candidate
      this.screen=set
      best=score
    }
    const target=this.current
    if(!target)return
    const {part,response}=target,n=this.note
    this.start=time+.07+.37*part.delay
    if(kind==='screen'){
      this.after.screen=time+8+part.look%5
      this.line=f.cue!.start
      n.kind='screen'
      n.duration=Math.min(f.cue!.end-this.start,3.2/part.tempo)
    }else if(kind==='window'){
      this.landmark=new Landmark(response)
      this.after.window=time+17+part.look%7
      n.kind='window'
      n.duration=Math.min((f.next?.start??f.duration)-this.start-.14,3.94/part.tempo)
    }else{
      this.start=time+.025+.19*part.delay
      this.after.swell=time+11+part.look%7
      n.kind=taps(target)?'tap':'nod'
      n.duration=.87/part.tempo
    }
    n.time=n.weight=n.yaw=n.pitch=0
    this.next=this.start+n.duration+2
    this.rests.set(part.id,time+19+part.look%11)
    response.listening=n
  }
}
