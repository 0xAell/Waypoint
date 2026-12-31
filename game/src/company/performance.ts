import {clamp,damp,lerp,smooth,wrapAngle} from '../core/math'
import {Articulation} from './articulation'
import {longVisit} from './conversation'
import {Attention,inSight} from './attention'
import {Curbside,type Approaching} from './curbside'
import type {AtFarebox} from './pass'
import {Hands,move} from './hands'
import {watchTime} from './objects'
import {direction,type Beat} from './scenes'
import {exchange} from './moments'
import {Reading} from '../passengers/direction'
import type {Arm,Figure,Role} from '../passengers/figure'
import type {Hand,Identity} from './casting'
import type {CompanyContext,CompanyLine,Response} from './company'

const {abs,sin,cos,atan2,min,max}=Math
const beat=(t:number,start:number,end:number,rise=.24,fall=.41)=>smooth(start,start+rise,t)*smooth(end,end-fall,t)

// The same seat and body perform all reactions. Eyes lead the neck,
// trunk and hand. Arms solve in the coat's frame and stay inside the bay.
export class Performance extends Reading {
  private speech=new Articulation()
  private contact:Attention
  private sipping=false
  private queue?:Curbside
  private hand:Hand
  private hands:Hands
  private extent=0
  private water=0
  private seaLegs=0
  private movement=0
  private action?:Response['event']
  private last=-1
  private approach=0
  private sighting=false
  private readyAfter:number
  private side=1
  private base=0
  private cold=0
  constructor(private person:Identity,private winter=false,private slant=0){
    super()
    this.contact=new Attention(person)
    this.readyAfter=.07+person.delay*.45+((person.look>>>11)%29)*.067
    this.hand=person.handover.hand
    this.hands=new Hands(person)
  }

  // The ticket starts on the pavement. Keep the same book and hands
  // throughout the walk, including the first few steps off the cushion.
  travel(f:Figure,dt:number,t:number,reduced:boolean,clock=t,bus?:Approaching,lead=false,door?:AtFarebox){
    f.acting=this
    f.reduced=reduced
    watchTime(f,clock)
    const pay=this.hands.payment
    pay.step(f,dt,door)
    const settle=(value:number)=>damp(value,0,8,dt)
    if(bus){
      const q=this.queue??=new Curbside(this.person,this.winter)
      q.step(f,this,bus,lead,dt,t)
      this.cold=q.cold
      this.hand='wave'
      this.extent=q.wave
      this.movement=q.age
      this.side=this.person.look%2?1:-1
      this.hands.step(f,dt,t*this.person.tempo+f.seed*3.8,undefined,q.read)
      return
    }
    if(this.action){
      this.hands.interrupt(f)
      this.action=undefined
    }
    // The wave can still be coming down when the doors open. Lower
    // it inside the sleeve motion so a reach for the pass always wins.
    this.extent=this.queue?settle(this.extent):0
    this.cold=settle(this.cold)
    if(this.extent<.001)this.queue=undefined
    this.speech.step(f,null)
    const weight=pay.offer*(reduced?.41:1)
    const {x,z}=f.root.position
    const toward=weight?wrapAngle(atan2(x+.48,z+4.44)-f.root.rotation.y):0
    this.yaw=damp(this.yaw,weight*clamp(toward,-.69,.69),9,dt)
    this.pitch=damp(this.pitch,-.204*weight,9,dt)
    this.gaze=settle(this.gaze)
    this.focus=settle(this.focus)
    this.tilt=settle(this.tilt)
    this.twist=settle(this.twist)
    this.lean=settle(this.lean)
    this.arch=settle(this.arch)
    this.lids=settle(this.lids)
    this.raise=settle(this.raise)
    this.smile=damp(this.smile,.244*weight,8,dt)
    this.water=this.seaLegs=0
    for(const leg of f.legs){
      leg.raise=settle(leg.raise??0)
      leg.pitch=settle(leg.pitch??0)
    }
    this.hands.step(f,dt,t*this.person.tempo+f.seed*3.8)
  }

  private balance(f:Figure,c:CompanyContext,dt:number,t:number,age:number,scene?:Beat,tap=0){
    const sea=c.event==='boat'
    const depth=clamp(c.water??((c.event==='flood'||sea)?.129:0),0,.267)
    this.water=damp(this.water,smooth(.003,.098,depth),depth>.01?5:3.9,dt)
    this.seaLegs=damp(this.seaLegs,sea?1:0,sea?2:1.17,dt)
    const soft=c.reduced?.623:1
    const high=min(.12,.026+depth)
    const k=this.water*soft
    for(const leg of f.legs){
      const lead=leg.side===(this.person.look%2?1:-1)
      const lift=high*k*(lead?1:.849)
      const motion=this.seaLegs*.006*k*sin(t*2.4+leg.side*.536+f.seed)
      leg.raise=damp(leg.raise??0,lift+motion,lead?8.3:4.3,dt)
      const test=c.event==='land'?beat(age-(lead?0:.32),.38,1.09,.29,.33):0
      let dance=0
      if(scene?.hand==='shoes'){
        // The second foot is a partner in the dance. Leon demonstrates
        // his own left first, then the step facing his.
        const at=scene.time-(leg.side>0?0:.48)
        dance=.183*beat(at,.013,.49,.14,.18)
      }else if(this.person.voice==='leon'&&leg.side<0){
        dance=max(0,sin(t*3.2+f.seed))**2*(1-this.water)*.068
      }
      const toe=leg.side===-this.side ? .116*tap : 0
      leg.pitch=damp(leg.pitch??0,.093*k+soft*(dance+.108*test+toe),8.1,dt)
    }
    return this.seaLegs*soft*sin(t*1.59+f.seed*.052)
  }

  step(f:Figure,q:Response,friend:Response|undefined,c:CompanyContext,dt:number,t:number,line:CompanyLine|null,envelope?:ArrayLike<number>,hearing?:CompanyLine,witness?:Response){
    f.acting=this
    f.reduced=!!c.reduced
    watchTime(f,c.clock??t)
    const k=c.reduced?.36:1
    const seed=f.seed
    const side=this.side=f.seatSide||1
    const e=q.event
    const changed=this.action!==e||q.time<this.last
    // These two bits of business are optional. After a change in motion
    // preferences, leave any partial drawing alone for this encounter.
    const watching=(this.person.voice==='kit'||this.person.voice==='june')&&
      e==='whales'&&c.event===e&&!c.reduced&&(!friend||q.time<4)
    const putDown=this.sighting&&!watching
    if(changed)this.sighting=watching
    else if(putDown)this.sighting=false
    if(this.action&&(changed||putDown)){
      this.hands.interrupt(f)
      this.extent=0
    }
    this.action=e
    this.last=q.time
    const sudden=e==='rough'||e==='break'
    const age=(q.time-(sudden?.017:this.person.delay))*this.person.tempo
    const reprise=e==='again'
    const handover=e==='handover'||reprise
    // A passer-by gets a brief nod. Let the hand come to rest first,
    // then the eyes return to the paper or the view through the window.
    const temple=q.gesture==='salute'||q.gesture==='brow'&&!!f.extras.rims
    const hello=e==='greet'
    const span=hello ? this.person.activity==='nap'?2.65:2.1+.19*(seed&3) : 4.27
    const response=e==='idle'?0:beat(age,0,sudden?1.5:reprise?2.45:span,sudden?.098:.21,.72)
    const scene=friend&&!response?direction(line??hearing,!line):undefined
    const note=q.listening
    const tap=note?.kind==='tap'&&!friend&&!line?note.weight:0
    const swell=this.balance(f,c,dt,t,age,scene,tap)
    // Recognition takes less time than surprise. Keep room for a
    // second glance even during the shorter greeting on a return.
    const glanceAt=reprise?age*(1.451+.19*Math.abs(sin(seed))):age
    const follow=beat(glanceAt,1.29,3.93,.36,.68)
    const phase=t*this.person.tempo+seed*3.8
    const glance=beat(phase%12,4.8,8.94,.5,.82)
    // A strange skyline can keep a rider's attention for a moment.
    // The stop is still theirs, and the bag still needs picking up.
    const visit=longVisit(c.event)
    const ordinary=!c.event||c.event==='ordinary'
    const routine=ordinary?1:visit?smooth(8,14,q.time):0
    this.approach=q.door?this.approach+dt*(visit?1-response:1):0
    const at=this.approach*this.person.tempo-this.readyAfter
    const ready=friend||line||!ordinary&&!visit?0:smooth(0,.71,at)*(1-response)
    const gather=ready*smooth(1.28,2.67,at)
    const asleep=this.person.activity==='nap'&&!friend&&!line?beat(phase%27,4.2,24,3.2,1.8)*(1-ready):0
    const talking=line?beat(line.elapsed,0,line.duration,.17,.24):0
    const nearby=inSight(c)
    const atPlayer=e==='greet'||e==='reboard'||e==='outside'&&nearby
    const eye=c.y??(c.position==='wheel'?1.932:2.047)
    const watch=this.contact.step(c,q,nearby,dt,phase)*(!friend&&!line?1-asleep:0)
    const ear=q.overheard
    const overhear=ear&&!friend&&!line?
      beat(ear.time,0,ear.duration,.331,.682)*(1-response)*(1-ready)*(1-watch):0
    const conversational=!!friend&&!handover
    const picture=sin(phase*.64)
    const activity=this.person.activity
    let turn=lerp(side*.18,-side*.55,glance)+.093*picture
    const read=f.extras.item&&activity!=='rolls'&&activity!=='cup'
    let lift=activity==='rest'?.04:-(read?.536:.25)*(1-glance)+.052*picture-asleep*.211
    let tilt=.042*picture+.095*side*asleep
    let smile=.044+max(0,cos(phase*.24))*.12
    let arch=0,raise=0,blink=0,lean=0
    const aim=(x:number,y:number,z:number,amount:number)=>{
      const horizontal=Math.hypot(x-q.x,z-q.z)
      // Stay turned over the same shoulder while something passes behind.
      const behind=z>q.z&&abs(x-q.x)<horizontal*.34&&abs(this.yaw)>.13
      const toward=behind?Math.sign(this.yaw)*1.32:clamp(atan2(q.x-x,q.z-z),-1.32,1.32)
      turn=lerp(turn,toward,amount)
      lift=lerp(lift,clamp(atan2(y-q.y,horizontal),-.56,.62),amount)
    }
    if(q.door&&ready){
      // Some people check their bag first, others the curb. Keep the
      // assigned door in sight while waiting for the aisle to clear.
      const bagFirst=!!f.extras.item&&!!(this.person.look&4)
      const glanceBack=beat((at+seed)%9.4,5.27,7.88,.77,.89)
      aim(q.door.x,1.82,q.door.z,ready*(.746-.423*glanceBack))
      aim(2.74,1.933,q.z-.774,ready*beat(at-(bagFirst?1.08:0),.07,2.19,.27,.57))
      if(f.extras.item)aim(q.x,1.21,q.z-.294,ready*beat(at+(bagFirst?1.97:0),1.87,3.53,.48,.66))
      lean-=.05*gather
      raise+=.24*ready*beat(at,.09,1.813)
    }
    if(watch)aim(c.x??0,eye,c.z??-4.45,.932*watch)
    if(ear&&overhear){
      // First look at what made the sound. If a smile escapes, the
      // listener generally looks back down before the speaker notices.
      const w=overhear,at=ear.time/ear.duration
      const glance=w*smooth(.917,.464,at)
      const nod=beat(at,.22,.72,.193,.275)
      aim(ear.x,ear.y,ear.z,.839*glance)
      tilt+=side*.082*w
      raise+=.318*glance
      switch(ear.kind){
        case 'feet':
          aim(ear.x,.647,ear.z-.296,nod*w)
          smile+=.318*w
          lean-=.041*w
          break
        case 'pane':
          aim(side*1.391,1.91,q.z-.238,.847*nod*w)
          arch+=.543*w*side
          break
        case 'grin':
          smile+=.55*w
          blink+=.143*w
          lift-=.126*nod*w
          break
        case 'chuckle':
          smile+=.497*w
          blink+=.223*w
          lift-=.063*(1-cos(at*19.84))*w
          lean-=.031*w*nod
          break
        case 'perplexed':
          arch+=.837*w*side
          tilt+=.068*side*glance
          smile-=.137*w
          break
        case 'nod':
          lift-=.183*nod*w
          smile+=.317*w
          blink+=.093*w
          break
      }
    }
    if(friend&&(conversational||!response)){
      aim(friend.x,friend.y,friend.z,1)
      tilt+=.052*side*(line?-1:1)
      raise+=.24*talking
      smile+=.24
      // Where the listener looks gives the speaker's line its context.
      // Sight lines are in metres, so the same scene plays across any
      // two available seats, including a pair on the same bench.
      if(scene){
        const w=scene.weight,at=scene.time
        const toward=q.x>friend.x?1:q.x<friend.x?-1:side
        const nod=beat(at,.26,.73,.22,.24)
        switch(scene.eyes){
          case 'feet':aim(q.x+.052,.65,q.z-.33,w);break
          case 'hands':aim(q.x+.029,1.313,q.z-.356,w);break
          case 'hem':aim(friend.x,.658,friend.z-.259,w);break
          case 'page':aim(friend.x,1.409,friend.z-.31,w);break
          case 'pane':aim(friend.x+Math.sign(friend.x)*.37,1.953,friend.z-.44,w);break
          case 'window':aim(side*1.93,1.99,q.z-.52,w);break
          case 'ahead':aim(0,1.91,-5.95,w);break
          case 'sky':aim(0,3.67,q.z-.52,w);break
        }
        switch(scene.mood){
          case 'ask':
            raise+=.42*w;tilt+=.077*toward*w;lean-=.043*w;break
          case 'doubt':
            arch+=.88*toward*w;lift+=.073*w;tilt-=.103*toward*w;smile-=.14*w;break
          case 'deadpan':
            raise-=.18*w;smile-=.31*w;blink+=.079*w;break
          case 'think':
            raise-=.45*w;smile-=.234*w;blink+=.196*w;lean-=.032*w;break
          case 'warm':
            smile+=.38*w;tilt+=.074*toward*w;blink+=.115*w;lift-=.064*nod;break
          case 'confide':
            lean-=.096*w;tilt-=.071*toward*w;raise+=.21*w;lift+=.043*w;break
          case 'surprise':
            raise+=.809*w;arch+=.29*toward*w;lift+=.073*nod;lean+=.044*w;break
          case 'smile':
            smile+=.463*w;raise+=.107*w;blink+=.15*w;break
          case 'laugh':
            smile+=.674*w;blink+=.252*w;lean-=.039*w
            lift+=.078*nod-.084*abs(sin(at*7.87))*w;break
          case 'listen':
            smile-=.291*w;tilt+=.064*toward*w;lean-=.033*w;break
          case 'nod':
            lift-=.169*nod;blink+=.17*nod;smile+=.169*w;break
          case 'recall':
            smile+=.143*w;blink+=.113*w;tilt-=.05*toward*w;break
        }
      }else if(!line)lift-=.063*beat(phase%3,.21,.74,.15,.21)
    }
    if(line&&!friend){
      if(line.topic==='solo')lift-=.091
      else if(c.position!=='street'||nearby)aim(c.x??-.5,eye,c.z??-4.45,talking)
    }
    if(response>0){
      const a=reprise?this.person.again:this.person.handover
      const dx=atPlayer?c.x??0:e==='outside'?1.29:-.48
      const dz=atPlayer?c.z??-4:-4.44
      aim(dx,atPlayer?eye:1.94,dz,response)
      const second=follow*response
      if(handover){
        if(a.then==='window')turn=lerp(turn,-side*.99,second)
        if(a.then==='neighbor'&&witness)aim(witness.x,witness.y,witness.z,second)
        else if(a.then==='neighbor'||a.then==='aisle')aim(c.x??0,eye,c.z??q.z,second)
        if(a.then==='lap'||a.then==='shoes')lift-=second*(a.then==='shoes'?.52:.41)
        if(a.then==='ceiling')lift+=second*.37
        if(a.then==='double'){
          turn+=side*.57*beat(glanceAt,1.26,2.26)
          raise+=.53*beat(glanceAt,2.22,3.1)
        }
        if(a.then==='nod')lift-=.131*beat(glanceAt,1.64,2.32,.26,.32)
        if(a.then==='blink')blink=max(blink,beat(glanceAt,1.26,1.74,.107,.178),beat(glanceAt,2,2.29,.074,.12))
        if(a.then==='peek'){
          lift+=.133*second
          lean-=.092*second
          raise+=.43*second
        }
        if(a.then==='sigh'){
          blink=max(blink,.64*second)
          lift-=.232*second
          lean+=.052*second
        }
        if(a.then==='smile'||reprise&&(this.person.voice==='vera'||a.then==='blink'))smile+=.45*second
        else if(reprise)smile+=.173*second
      }
      if(e!==c.event&&(e==='whales'||e==='snow'||e==='space'||e==='past'||e==='future')){
        turn=lerp(turn,-side*(.73+.23*sin(age)),response)
        lift=lerp(lift,e==='whales'?.51+.11*picture:.223,response)
      }
      if(e!==c.event&&(e==='flood'||e==='break')){
        lift-=.55*response
        turn+=side*.68*response
      }
      if(e==='miss')turn=lerp(turn,-side*1.28,response)
      if(e==='greet'||e==='thanks'||e==='return'){
        smile+=.53*response
        if(hello){
          if(temple)turn*=1+.206*response
          const nod=beat(age,.386,.973,.214,.308)
          lift-=(.157+.039*(seed&1))*nod
          blink=max(blink,.283*nod)
          tilt-=side*.055*nod
          if(this.person.activity==='nap')blink=max(blink,.93*beat(age,.89,1.38,.14,.22))
        }else lift-=.124*beat(age,.75,1.42)
      }
      const startle=sudden||e==='handover'
      if(sudden)blink=max(blink,beat(age,0,.29,.061,.14))
      arch=side*((reprise?.21:.46)*response+(a.then==='tilt'?.727*second:0))
      raise+=(startle?.99:.58)*response*(1-.49*follow)
      tilt+=.113*side*response
      if(handover&&a.then==='tilt')tilt=lerp(tilt,side*.219,second)
    }
    // Stay with a moving object after the initial startle. A few looks
    // back at the other riders break up a long sighting.
    const event=c.event
    let attention=0
    if(event&&event!=='ordinary'&&!friend&&(e===event||!response)){
      const track=c.focus
      const exposed=smooth(0,.34,age)*(1-ready)
      const periodic=beat((phase+f.seed)%8.71,1.14,4.47,.526,.739)
      if(track){
        attention=exposed*(1-.32*periodic*smooth(2.7,6.4,age))
        aim(track.x,track.y,track.z,attention)
        if(event==='whales'||event==='space'){
          raise+=.246*attention
          smile+=.341*attention
        }
      }else if(event==='break'||event==='repair'){
        attention=exposed*(.41+.52*max(periodic,response))
        aim(0,1.754,4.532,attention)
        smile+=event==='repair'?.252*attention:-.25*attention
      }else if(event==='flood'||event==='boat'||event==='land'){
        attention=exposed*max(.558*periodic,response)
        if(event==='flood'||event==='land')aim(0,.618,q.z-.39,attention)
        else{
          turn=lerp(turn,-side*.899,attention)
          lift=lerp(lift,-.146,attention)
          if(this.person.voice==='inez')smile-=.38*attention
        }
      }else{
        attention=exposed*max(.71*periodic,response)
        turn=lerp(turn,-side*(.988+.131*picture),attention)
        const above=event==='whales'||event==='space'
        lift=lerp(lift,(above?.445:.154)+.079*picture,attention)
      }
    }
    // The calf turns in the front vestibule, then its mother passes
    // overhead. June pauses between strokes to look up. Kit holds one
    // earpiece close to listen for the answering call.
    const sighting=this.sighting&&!friend?q.time:0
    if(sighting&&this.person.voice==='june'){
      const down=beat(sighting,4.67,14.34,.63,.71)*(1-beat(sighting,9.63,10.93,.44,.51))
      aim(q.x,1.315,q.z-.357,down)
      lean-=.034*down
      raise+=.233*down
    }
    if(sighting&&this.person.voice==='kit'){
      const hold=beat(sighting,4.12,7.56,.78,.8)
      turn=lerp(turn,.069,hold)
      tilt-=.132*hold
      blink=max(blink,.89*beat(sighting,5.15,6.73,.51,.79))
      smile+=.28*beat(sighting,6.45,8.91,.74,1.07)
    }
    if(line?.soft){
      // A reflection under the breath. Keep watching the street.
      const thought=beat(line.elapsed/line.duration,.21,.86,.26,.28)*talking
      tilt+=side*.063*thought
      lift-=.106*thought
      blink+=.16*thought
      smile+=.166*talking
    }
    const sharing=q.moment&&exchange(q,q.moment,aim)
    const engaged=sharing?.weight??0
    if(sharing){
      smile+=sharing.smile
      raise+=sharing.raise
      lift+=sharing.lift
      lean+=sharing.lean
      tilt+=sharing.tilt
    }
    let check=0,sip=0,taste=0
    // A second cue can arrive while someone is still responding to the
    // first. Don't start a new sip in the brief intake of breath between.
    const drinking=this.sipping||e==='idle'||age>.21
    if(activity==='cup'&&routine&&drinking&&!friend&&!line&&!c.reduced){
      const at=phase%24+.128*sin(Math.floor(phase/24)*2.13+seed)
      sip=routine*beat(at,10.07,13.61,.916,1.174)*(1-response)*(1-watch)*(1-ready)*(1-overhear)*(1-engaged)*smooth(.868,.994,f.sit)
      const careful=this.person.name==='Mira',long=this.person.name==='Nora'
      taste=sip*beat(at,11.13,12.59,long?.614:.84,.52)*(careful?.677:1)
      turn=lerp(turn,.026*side,sip)
      lift=lerp(lift,.027+.082*taste,sip)
      if(careful)lift-=.29*sip*beat(at,10.1,10.98,.31,.4)
      tilt+=.024*side*sip
      lean+=.021*taste
      blink=max(blink,.148*sip+(long?.852:careful?.154:.51)*taste)
      smile-=.142*sip
    }
    this.sipping=sip>.01
    if(activity==='watch'&&!friend&&!line){
      if(routine&&response<.01)check=routine*beat(phase%20,1.91,5.44,.74,.96)*(1-watch)*(1-ready)*(1-overhear)*(1-engaged)
      if(sharing)check=max(check,sharing.check)
      // Lift the eyes in time for Sid’s nod or Jack’s look across
      // the aisle. On a second visit the glance at the dial is shorter.
      const hour=max(check,q.gesture==='watch'?response*beat(glanceAt,.561,1.699,.318,.401):0)
      turn=lerp(turn,.071,hour)
      lift=lerp(lift,-.57,hour)
      tilt+=.094*hour
    }
    const hearingSong=note&&!friend&&!line?note.weight*(1-watch)*(1-response):0
    if(note?.kind==='nod'){
      // A reader already looking down needs room for the downstroke.
      const down=smooth(.18,.55,note.time/note.duration)
      lift+=lerp(.082+.14*smooth(-.28,-.49,lift),-.16,down)*hearingSong
      blink=max(blink,.19*down*hearingSong)
      smile+=.147*hearingSong
    }
    const looking=note?.kind==='screen'||note?.kind==='window'||note?.kind==='display'?hearingSong:0
    if(note&&looking){
      turn=lerp(turn,this.yaw+this.twist+note.yaw,looking)
      lift=lerp(lift,this.pitch+note.pitch,looking)
      raise+=.21*looking
      if(note.kind==='display'){
        // A pencil stops, then a smile follows the light falling down.
        const delight=looking*smooth(.22,.88,note.time)
        smile+=.319*delight
        tilt-=side*.079*delight
        raise+=.235*looking*(1-delight)
      }else if(note.kind==='window'){
        tilt-=side*.073*looking
        smile+=.14*looking
      }
      attention=max(attention,looking)
    }
    tilt+=swell*.061
    const care=1-(f.seatPose?.passing??0)*.82
    turn=clamp(turn,-1.35,1.35)*k
    lift=clamp(lift,-.57,.59)*k
    this.gaze=clamp(turn-this.yaw-this.twist,-.34,.34)
    this.focus=clamp(lift-this.pitch,-.218,.183)
    const beforeYaw=this.yaw+this.twist,beforePitch=this.pitch
    const speed=(sudden?4.89:3.86)*dt
    this.yaw+=clamp(damp(this.yaw,.74*turn,9,dt)-this.yaw,-speed,speed)
    this.pitch=damp(this.pitch,.74*lift+(line?.text.endsWith('?')?.041*talking:0),8,dt)
    this.tilt=damp(this.tilt,tilt*k,6,dt)
    this.twist=damp(this.twist,.113*turn*care,5,dt)
    if(note&&looking&&dt>0){
      // The target was sampled in the previous head pose. Counter the
      // neck's motion at Portrait's two eye speeds to settle on the line.
      const pan=(this.yaw+this.twist-beforeYaw)/damp(0,1,29,dt)
      const rise=(this.pitch-beforePitch)/damp(0,1,23,dt)
      // Shallow sockets, a resting upward bias and each face's slant.
      this.gaze=lerp(this.gaze,clamp(.7*(note.yaw-pan),-.34,.34),looking)
      this.focus=lerp(this.focus,clamp(.66*(note.pitch-rise)-.088+.26*this.slant,-.218,.183),looking)
    }
    this.lean=damp(this.lean,(lean-.053*response-.02*glance-.045*asleep+.024*swell)*k*care,5,dt)
    this.smile=damp(this.smile,clamp(smile,-.3,1),12,dt)
    this.arch=damp(this.arch,arch*k,14,dt)
    this.raise=damp(this.raise,raise*k,17,dt)
    // Opening sleepy eyes and blinking at what’s in front of them are
    // independent. Suppress the nap, never the intended blink.
    this.lids=max(blink,asleep*(1-response)*(1-attention))
    this.hand=q.gesture
    this.movement=age
    const settle=hello?span-.66:sudden?1.62:reprise?1.94:3.28
    const reach=temple ? beat(age,.143,settle,.323,.476) : beat(age,.22,settle)
    this.extent=damp(this.extent,response*reach*care*k,temple?17:12,dt)
    this.base=sin(phase*3.2)*.014*k
    attention=max(attention,response,friend?1:talking,glance,watch*.92,ready,overhear,engaged)
    this.hands.step(f,dt,phase,{response:q,line,age:glanceAt,extent:this.extent,attention,check,sip,taste,gather:.827*gather,talk:talking,water:this.water,scene,together:!!friend&&!response,
      sighting,show:sharing?.show,toast:sharing?.toast,toward:friend?q.x>friend.x?1:q.x<friend.x?-1:side:sharing?.side??side})
    this.speech.step(f,line,envelope)
  }

  override arm(arm:Arm,role:Role){
    if(role!=='local')return
    if(this.cold>.001){
      arm.upper.position.y+=.019*this.cold
      arm.upper.position.z-=.012*this.cold
      arm.upper.position.x-=arm.side*.007*this.cold
    }
    const free=this.hands.arm(arm)
    if(free!==false&&this.extent>.001)this.signal(arm,free)
    this.hands.blend(arm)
    this.hands.clearance(arm)
  }

  private signal(arm:Arm,free?:boolean){
    const d=arm.side
    const both=this.hand==='fold'||this.hand==='brace'||this.hand==='shrug'
    if(free===undefined&&d===this.side&&!both)return
    const a=this.movement
    const reach=(x:number,y:number,z:number,rx:number,ry:number,rz:number,pole=0,width=.075)=>{
      move(arm,min(1,this.extent),[d*x,y+this.base,z],[d*width,-1,pole],[rx,d*ry,d*rz])
    }
    switch(this.hand){
      case 'salute':case 'brow':case 'hush':case 'chin':
        return this.hands.face(arm,this.hand,min(1,this.extent))
      case 'chest':return reach(.078,.371,-.213,.08,.184,-2.02)
      case 'raise':return reach(.155,.553,-.305,2.87,.31,.15)
      case 'grip':return reach(.104,.211,-.302,1.18,.12,-.53)
      case 'fold':return reach(.113,.22+d*.048,-.234-d*.018,.09,.15,-1.42)
      case 'lift':return reach(.112,.424,-.31,1.97,.19,-.65)
      case 'shrug':return reach(.138,.281,-.307,1.83,.7,-.19)
      case 'point':return reach(.106,.463,-.348,1.714,.16,-.18)
      case 'wave':
        if(this.queue)return reach(.182,.602,-.279,2.748,.482,.174*sin(a*6.8),-.03,.119)
        return reach(.146,.569,-.294,3.1,.748,.321*sin(a*6.8))
      case 'brace':return reach(.131,.153,-.325,1.166,.17,-.39)
      case 'stop':return reach(.143,.407,-.368,2.976,.65,.024)
      case 'watch':return reach(.097,.309,-.267,.388,-.58,-1.38)
    }
  }
}
