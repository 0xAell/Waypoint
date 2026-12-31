import * as T from 'three'
import {Display} from './display'
import {Hands} from './hands'
import {entrance,fixtureContact,type Contact} from './aim'
import {Damage,type Focus} from './damage'
import {clamp,damp,smooth,wrapAngle} from '../core/math'
import {discContact,type Box} from '../world/colliders'
import type {Impact} from '../world/impact'
import type {Duty} from '../manhattan/duty'
import {elevation} from '../manhattan/line'
import {platformBounds,platformLevel,type Footpath,type Keepsake} from '../album/worlds/platform'
import {at,crossStreet,halls,local,type Point} from './addresses'
import {bank,gates} from '../park/chart'
import {bounds,buildings,streetLevel} from './streets'
import {collapse,door,Journal,type Directory} from './journal'
import {Room,type Fixture} from './rooms'
import {screened,silhouette,streetHeight} from './hail'
import {Homebound} from './homebound'
import {distance,Trail} from './trail'
import {detour} from './detour'
import {Sidewalk,outdoors} from './sidewalk'
import {inspect} from './market'
import {Customers,talk} from './customers'
import {footing} from './finishes'
import {browse} from './browse'
import {Counter} from './conversation'
import {platforms,timetableAt} from './shelter'
import {heading,stopTime} from './stopPrint'
import {seat,type Rest} from './rest'
import {Promenade} from './promenade'
import {plaque} from './gardens'
import {body,clearSegment,foldedLeaves,landing,landings,reachable,stepWell,vehicle,vehicleReach,type Car} from './landing'

export interface Stride {
  forward?:number; right?:number; turn?:number; look?:number; run?:boolean
}
type Sound='relay'|'stone'|'wood'|'door'|'glass'|'crash'|'use'|'cloth'|'water'|'snow'
type Action='board'|'use'|'none'
const finite=(x:number|undefined)=>x&&Number.isFinite(x)?x:0
const arrows=['↑','↗','→','↘','↓','↙','←','↖']

// One walking body shares the coach's coordinate system. Only Duty owns
// the vehicle, its brakes, the door latch, time and the passenger roster.
export class Stroll {
  readonly promenade
  private readonly shelters
  private readonly pavement
  private readonly customers
  private readonly log=new Journal()
  private readonly trail=new Trail()
  private readonly returnPace=new Homebound()
  private crossing?:{path:Trail}&Omit<Footpath,'via'>
  private readonly rooms=new Map<number,Room>()
  private readonly errands=new Map<number,'asked'|'ready'>()
  private readonly counter=new Counter()
  private readonly display
  private readonly damage
  private readonly hands
  private readonly driven={x:Infinity,z:Infinity}
  private readonly sight=new T.Ray()
  private readonly here={x:0,z:0}
  private readonly busDoor={x:0,z:0}
  private readonly lean={x:0,y:0,z:0}
  private rest?:Rest
  private readonly last={x:Infinity,z:Infinity}
  private steps:Box[]=[]
  private wings:Box[]=[]
  private streetCount=-1
  private room?:Room
  private passage:Point[]=[]
  private passageRoom?:Room
  private stalled=0
  private attempts=0
  private lastBlock:Point={x:Infinity,z:Infinity}
  private auto=false
  private onFoot=false
  private suspended=false
  private heading=0
  private tilt=0
  private rise=0
  private walkCycle=0
  private strength=0
  private stride=0
  private aboardTime=0
  private readonly alarms=new Map<number,{start:number;where:Contact}>()
  private compact=false
  private reduced=false

  cue?:(kind:Sound,strength:number)=>void
  cars?:()=>readonly Car[]
  neighbours?:()=>readonly Point[]
  hideHands?:()=>boolean
  constructor(private readonly duty:Duty){
    this.shelters=platforms(duty.route)
    this.pavement=new Sidewalk(duty.district.col,this.shelters)
    this.customers=new Customers(duty.district.col,this.shelters,this.pavement)
    this.promenade=new Promenade(duty.route,duty.district.col,this.shelters,this.pavement,this.customers)
    const winter='winter' in duty.district?!!duty.district.winter:duty.sky===3
    this.display=new Display(duty.district.scene,this.pavement,this.customers,duty.bus,winter,duty)
    this.damage=new Damage(this.log,this.display)
    this.hands=new Hands(this.display.root)
  }
  get helped(){return this.log.count}
  get platforms():readonly Box[]{return this.shelters.all}
  // These customers stay beside their storefront. Moving pedestrians
  // yield on the street and never become permanent map obstacles.
  get shoppers():readonly Box[]{return this.customers.all}
  get fixtures():readonly Box[]{
    return this.pavement.all.filter(p=>!(this.log.damage(p.entry.id)&p.bit))
  }
  get current(){return this.room?.entry}
  get journal():Directory{return this.log}
  favor(id:number):Room['favor']{
    return this.rooms.get(id)?.favor??this.errands.get(id)??(this.log.helped(id)?'done':'new')
  }
  get active(){return this.onFoot}
  get seated(){return !!this.rest}
  get inside(){return !!this.room}
  get x(){return this.here.x}
  get z(){return this.here.z}
  get y(){return this.rise}
  get yaw(){return this.heading}
  get pitch(){return this.tilt}
  get returning(){return this.auto}
  get distance(){return distance(this.here,this.busDoor)}
  get canBoard(){
    if(!this.active||this.inside||this.seated||this.distance>1.72)return false
    const model=this.duty.model
    if((model.stepwells?.front??model.doors)<.99)return false
    return reachable(this.duty.bus,this.here,this.stepBlocks())
  }
  private get outing(){
    return this.suspended?this.duty.voyage?.performance?.worlds.outing:undefined
  }
  get place(){
    if(this.suspended)return this.outing?.place(this.here)??this.duty.voyage.performance?.worlds.name??'Platform'
    if(this.room)return this.room.entry.name
    const n=crossStreet(this.z)
    if(this.x<-11&&n>59){
      const near=bank(this.x,this.z)
      if(near.body&&near.distance<22)return near.body.name+' · E '+n+' St'
      if(this.x>-36&&gates.some(g=>g.street===90&&Math.abs(g.z-this.z)<9))return 'Engineers’ Gate · E 90 St'
    }
    const road=this.x<-13?'Park walk':this.x<10?'Fifth Ave':Math.abs(this.x-155.7)<16?'Madison Ave':''
    return (road?road+' · ':'')+'E '+n+' St'
  }
  private direction(label:string,p:Point){
    const angle=wrapAngle(this.heading-Math.atan2(this.x-p.x,this.z-p.z))
    const arrow=arrows[(8+Math.round(angle*4/Math.PI))%8]
    return label+' '+arrow+' '+Math.round(distance(this.here,p))+' m'
  }
  get hint(){
    if(this.auto)return 'Walking back · '+this.direction('Bus',this.busDoor)
    if(this.rest){
      if(this.room)return this.room.entry.name+' · '+this.direction('Exit',this.room.entry)
      return (this.rest.stop?'At the stop':this.rest.chess?.hint??'On the bench')+' · '+this.direction('Bus',this.busDoor)
    }
    if(this.room){
      const {host,favor,desk,shelf,entry}=this.room
      const back=' · '+Math.round(this.distance)+' m to bus'
      if(favor==='asked')return this.direction(this.log.damage(entry.id)&shelf.bit?'Fix '+shelf.label:host.label,shelf)+back
      if(favor==='ready')return this.direction(this.log.damage(entry.id)&desk.bit?'Fix '+desk.label:host.name,desk)+back
      if(favor==='done')return this.direction('Exit',entry)+' · '+this.helped+' helped'
      const well=halls[entry.id]?.well
      if(well&&this.pitch<.451){
        const {u,d}=local(entry,this.here)
        if(Math.hypot(u-well.x,d-well.d)<well.r+.396)return 'Look up at the skylight · '+this.direction('Exit',entry)
      }
      return this.direction('Exit',entry)+back
    }
    if(this.canBoard)return 'Bus waiting'
    const forward=-Math.cos(this.yaw),right=-Math.sin(this.yaw)
    if(this.x+right*1.92>bounds.east||this.x+right*1.92<bounds.west||
       this.z+forward*1.92>bounds.south||this.z+forward*1.92<bounds.north)
      return 'District edge · '+this.direction('Bus',this.busDoor)
    return this.direction('Bus',this.busDoor)
  }
  get prompt(){
    if(this.rest)return this.rest.chess?.prompt||'Stand up'
    const rest=this.bench()
    if(rest)return rest.stop?'Sit at the stop':rest.chess?'Sit at chess table':'Sit on '+(rest.indoor??'bench')
    if(this.reading()!==undefined)return 'Read '+this.duty.line.code+' timetable'
    const art=this.art()
    if(art)return 'Study '+art.title
    const f=this.focus()
    if(f?.customer)return 'Talk to '+f.customer.name
    if(f?.piece&&f.broken)return 'Put back '+f.piece.label
    if(f?.piece){
      if(outdoors(f.piece))return inspect(f.piece)[0]
      const {favor,host,desk,shelf}=f.room
      if(f.piece===desk)return (favor==='ready'?'Tell ':'Talk to ')+host.name
      if(f.piece===shelf&&favor==='asked')return host.action
      if(f.piece===shelf&&favor==='ready')return 'Look again · '+host.label
      const e=f.room.entry
      return browse(e,f.piece,local(e,this.here).d)[0]
    }
    if(f?.panel){
      if(this.patching(f))return 'Repair entrance'
      return this.inside?'Step outside':'Enter '+f.room.entry.name
    }
    const wall=this.wall()
    if(wall?.tier)return this.display.glass(wall)?'Glaze window':'Patch brickwork'
    return this.canBoard?'Board bus':''
  }
  get target(){
    if(this.seated||this.byPerson()||this.reading()!==undefined)return ''
    const f=this.focus()
    if(f)return this.damage.weakPoint(f)?.label??''
    const wall=this.wall()
    return wall&&wall.tier<3?(this.display.glass(wall)?'window pane':'brick facing'):''
  }
  private wall(){
    if(this.active&&!this.suspended&&!this.room)return this.damage.wall(this.duty.district.col,this.here,this.yaw,this.tilt,this.y)
  }
  private art(){
    if(!this.active||this.inside||this.suspended||this.x<310&&this.z>-3086)return
    for(const feature of this.duty.district.col.near(this.x,this.z,5.5)){
      const label=plaque(feature,this.x,this.z,this.yaw)
      if(label)return label
    }
  }
  private bench(){
    if(!this.active||this.auto||this.suspended||this.canBoard||this.tilt>.63)return
    if(this.room){
      const focus=this.focus()
      if(!focus?.piece||focus.person||focus.broken)return
      const point=seat(focus.piece,this.here,this.yaw)
      if(!point)return
      const r=this.room,bits=this.log.damage(r.entry.id)
      const solid=[...r.walls,r.host,...r.fixtures.filter(p=>!(bits&p.bit))]
      if(!clearSegment(this.here,point.foot,solid,body-.003))return
      point.indoor=focus.piece.label
      return point
    }
    const {x,z}=this
    const street=this.duty.district.col.near(x,z,2.17)
    const stops=this.shelters.near(x,z,2.17)
    for(const group of [street,stops])for(const box of group){
      const p=seat(box,this.here,this.yaw)
      if(!p)continue
      const blocks=[...street,...stops,...this.outdoor(x,z,2.42),this.duty.bus]
      if(this.cars)for(const c of this.cars())if(distance(c,p.foot)<vehicleReach+2)blocks.push(vehicle(c))
      for(const person of this.passers())if(distance(person,p.foot)<2.56)
        blocks.push({x:person.x,z:person.z,hx:.209,hz:.209,yaw:0})
      if(clearSegment(this.here,p.foot,blocks,body-.003))return p
    }
  }
  private patching(f:Focus){
    if(!f.broken)return false
    if(this.tilt<-.34||f.panel?.bit!==door)return true
    return !!f.aim?.trim&&!(this.log.damage(f.room.entry.id)&door)
  }

  // Alternate scenery shares the coordinate system. Restore the batched
  // walls and stop recording borough collisions until Manhattan returns.
  suspend(elsewhere:boolean){
    if(this.suspended===elsewhere)return
    this.suspended=elsewhere
    this.alarms.clear();this.aboardTime=0
    this.display.root.visible=!elsewhere
    if(elsewhere){this.hands.clear();this.display.clear()}
    else if(this.active)this.sync()
    else{
      const {bus,district}=this.duty
      this.display.sync(this.rooms,bus,this.log,district.sky?.night??0,this.compact)
      this.driven.x=bus.x;this.driven.z=bus.z
    }
  }
  private outdoor(x:number,z:number,range:number){
    if(this.suspended)return this.outing?.near(x,z,range)??[]
    const blocks:Box[]=[...this.pavement.near(x,z,range)].filter(p=>!(this.log.damage(p.entry.id)&p.bit))
    for(const p of this.customers.near(x,z,range)){
      if(distance(p,{x,z})<range+.58&&this.customers.present(p,this.duty.bus))blocks.push(p)
    }
    return blocks
  }
  private stepBlocks(){
    const col=this.duty.district.col
    if(this.streetCount!==col.all.length){
      const {x,z}=this.busDoor
      this.steps=[...col.near(x,z,2.16),...this.shelters.near(x,z,2.16)]
        .filter(a=>distance(a,this.busDoor)<2.16+Math.hypot(a.hx,a.hz))
      this.streetCount=col.all.length
    }
    const blocks=[...this.wings,...this.steps,...this.outdoor(this.busDoor.x,this.busDoor.z,2.16)]
    const cars=this.cars?.()
    if(cars)for(const c of cars)if(distance(c,this.busDoor)<2.16+vehicleReach)blocks.push(vehicle(c))
    return blocks
  }
  // Both the door interlock and the first footstep check the landing.
  // A passing vehicle can occupy a clear spot as the leaves are opening.
  landing(){
    const b=this.duty.bus
    const threshold=b.toWorld(b.hx,0,stepWell)
    this.wings=foldedLeaves(b)
    this.busDoor.x=threshold.x;this.busDoor.z=threshold.z
    this.streetCount=-1
    return landing(b,this.stepBlocks())
  }
  start(){
    // Only the album route has the regular walkable pavement under a
    // replacement landscape. The flood and other diversions still wait.
    if(this.active || (this.suspended && !this.duty.voyage?.performance?.worlds.substituted))return this.active
    const b=this.duty.bus
    const step=this.landing()
    if(!step){
      this.duty.notice('Front steps blocked · move the bus to a clear curb')
      return false
    }
    this.here.x=step.x;this.here.z=step.z
    this.heading=wrapAngle(b.yaw-Math.PI*.5);this.tilt=-.04
    this.onFoot=true;this.cancel()
    this.alarms.clear();this.aboardTime=0
    this.last.x=Infinity
    this.stream()
    this.walkCycle=this.strength=this.stride=0
    this.lean.x=this.lean.y=this.lean.z=0
    this.resolve()
    this.rise=this.level()
    this.trail.reset(this.here)
    return true
  }
  stop(){
    this.onFoot=false;this.cancel();this.hands.clear()
    this.room=undefined;this.rooms.clear();this.display.clear()
    this.driven.x=Infinity
  }
  dispose(){this.stop();this.hands.dispose();this.display.dispose()}
  private cancel(){
    this.auto=false;this.passage.length=0;this.crossing=undefined
    this.returnPace.reset()
    this.passageRoom=undefined
    this.rest?.chess?.clear()
    this.rest=undefined
    this.stalled=this.attempts=0
  }
  home(){
    if(!this.active)return
    this.cancel()
    this.auto=true
  }

  private sync(){
    this.display.sync(this.rooms,this.here,this.log,this.duty.district.sky?.night??0,this.compact,this.room,true)
  }
  private stream(){
    if(this.suspended)return
    if(distance(this.here,this.last)<.62)return
    this.last.x=this.x;this.last.z=this.z
    const radius=this.compact?9:14
    for(const [id,r] of this.rooms)if(r!==this.room&&distance(r.entry,this.here)>radius+3)this.rooms.delete(id)
    for(const box of this.duty.district.col.near(this.x,this.z,radius)){
      const address=buildings.get(box)
      if(!address?.bay)continue
      const {entry:e}=address
      if(!this.rooms.has(e.id)&&distance(e,this.here)<radius){
        const r=new Room(e,this.pavement.at(e))
        r.favor=this.favor(e.id)
        this.rooms.set(e.id,r)
      }
    }
    this.sync()
  }
  private open(r:Room){
    if(!r.hold){
      this.display.assemble(r)
      if(!(this.log.damage(r.entry.id)&door))this.cue?.('door',.58)
    }
    r.hold=1.48
  }
  private nearDoor(){
    let best:Room|undefined,range=2.15
    for(const r of this.rooms.values()){
      if(this.room&&r!==this.room)continue
      const p=local(r.entry,this.here)
      if(!this.room&&p.d>.05)continue
      const length=Math.hypot(p.u,p.d)
      if(length<range){best=r;range=length}
    }
    return best
  }
  private level(){
    if(this.suspended){
      const outing=this.outing
      return outing?.contains(this.here)?outing.level(this.x,this.z):platformLevel(this.x,this.z)
    }
    if(this.room)return this.room.entry.y
    const floor=streetLevel(this.x,this.z)
    const r=this.nearDoor()
    if(!r)return floor
    const {u,d}=local(r.entry,this.here)
    return floor+(r.entry.y-floor)*smooth(-.83,0,d)*(1-smooth(.84,1.7,Math.abs(u)))
  }

  private contact(b:Box,r=body){
    const hit=discContact(this.x,this.z,r,b)
    if(!hit)return 0
    this.here.x+=hit.nx*hit.depth;this.here.z+=hit.nz*hit.depth
    return hit.depth
  }
  private passers(){
    const people:Point[]=[]
    for(const {rider} of this.duty.coach.people){
      if(rider.state==='waiting'||rider.state==='walking')people.push(rider.fig.root.position)
    }
    const others=this.neighbours?.()
    if(others)for(const p of others)people.push(p)
    return people
  }
  private byPerson(){
    if(!this.active||this.room)return false
    const s=Math.sin(this.heading),c=Math.cos(this.heading)
    for(const p of this.passers()){
      const dx=p.x-this.x,dz=p.z-this.z
      if(Math.abs(dx)>2.38||Math.abs(dz)>2.38)continue
      const ahead=-dx*s-dz*c
      if(ahead>0&&ahead<2.164&&Math.abs(dx*c-dz*s)<.378)return true
    }
    return false
  }
  private resolve(prev?:Point,dt=0){
    // Across an open or damaged storefront the body can touch pavement
    // furniture before its centre reaches the outside of the building.
    const exposed=!this.room||local(this.room.entry,this.here).d<.431
    const other=exposed?this.duty.district.col.near(this.x,this.z,.48):[]
    const stops=exposed?[...this.shelters.near(this.x,this.z,.48),...this.outdoor(this.x,this.z,.48)]:[]
    const cars=exposed?this.cars?.():undefined
    const crowd=exposed?this.passers().filter(p=>Math.abs(p.x-this.x)<.64&&Math.abs(p.z-this.z)<.64):[]
    let resolved=false
    for(let i=0;i<5;i++){
      let depth=0
      if(exposed){
        depth+=this.contact(this.duty.bus)
        if(this.distance<1.18)for(const leaf of this.wings)depth+=this.contact(leaf)
        for(const b of stops)depth+=this.contact(b)
        for(const b of other){
          const s=buildings.get(b)
          if(s?.bay&&this.rooms.has(s.entry.id))continue
          depth+=this.contact(b)
        }
        if(cars)for(const c of cars){
          if(Math.abs(c.x-this.x)<vehicleReach&&Math.abs(c.z-this.z)<vehicleReach)
            depth+=this.contact(vehicle(c))
        }
        for(const p of crowd){
          // Reject the whole inward part of a stride. If another walker
          // has stepped in since the last pose, ease that existing overlap
          // out at walking speed, once per tick regardless of solver passes.
          const len=distance(p,this.here)
          const radius=prev?Math.min(.524,distance(p,prev)+dt*1.12):.49
          const push=radius-len
          if(push<=0||len<.001)continue
          this.here.x+=(this.x-p.x)*push/len
          this.here.z+=(this.z-p.z)*push/len
          depth+=push
        }
      }
      for(const r of this.rooms.values()){
        if(this.room&&r!==this.room)continue
        const e=r.entry,p=local(e,this.here)
        if(!this.room&&(Math.abs(p.u)>e.width*.5+.5||Math.abs(p.d)>.54))continue
        const damaged=this.log.damage(e.id)
        for(const leaf of r.leaves){
          if(damaged&leaf.bit||leaf.bit===door&&r.open>.78)continue
          depth+=this.contact(leaf)
        }
        if(!this.room&&p.d>-.289){
          depth+=this.contact(r.walls[1])+this.contact(r.walls[2])
        }
        if(r===this.room){
          depth+=this.contact(r.host)
          for(const wall of r.walls)depth+=this.contact(wall)
          for(const piece of r.fixtures)if(!(damaged&piece.bit))depth+=this.contact(piece)
        }
      }
      if(depth<.001){resolved=true;break}
    }
    if(this.suspended&&!this.outing?.contains(this.here))platformBounds(this.here)
    this.here.x=clamp(this.x,bounds.west,bounds.east)
    this.here.z=clamp(this.z,bounds.north,bounds.south)
    return resolved
  }

  private move(dx:number,dz:number,dt:number){
    const prev={x:this.x,z:this.z}
    for(const r of this.rooms.values()){
      const e=r.entry,{u,d}=local(e,this.here)
      // A shoulder reaching the jamb from the side (even through a
      // broken pane) must wake the door before the closed leaf pins it.
      const jamb=r.leaves[0].w*.5+body+.043
      if((!this.room||this.room===r)&&Math.abs(u)<Math.max(1.06,jamb)&&Math.abs(d)<1.23){
        if(Math.abs(d)<.53||d*(dx*e.nx+dz*e.nz)>.0001||this.auto)this.open(r)
      }
      r.speaking=Math.max(0,r.speaking-dt)
      r.startled=Math.max(0,r.startled-dt)
      r.hold=Math.max(0,r.hold-dt)
      r.open=clamp(r.open+dt*(r.hold?2.61:-1.94),0,1)
    }
    this.here.x+=dx;this.here.z+=dz
    if(!this.resolve(prev,dt)){
      this.here.x=prev.x;this.here.z=prev.z
    }
    if(this.room){
      if(local(this.room.entry,this.here).d<=0)this.room=undefined
    }else for(const r of this.rooms.values()){
      const {u,d}=local(r.entry,this.here)
      if(d>0&&Math.abs(u)<r.entry.width*.5&&local(r.entry,prev).d<=0){
        this.log.visit(r.entry.id)
        this.room=r;break
      }
    }
    return distance(this.here,prev)
  }

  private avoid(){
    this.stalled=0
    this.attempts=distance(this.here,this.lastBlock)<.43?this.attempts+1:1
    this.lastBlock={...this.here}
    const r=this.room??this.passageRoom
    const reach=this.attempts===1?7.86:12.89
    const blocks:Box[]=[this.duty.bus,...this.wings,...this.outdoor(this.x,this.z,reach+1)]
    for(const b of this.duty.district.col.near(this.x,this.z,reach+1)){
      const lot=buildings.get(b)
      if(r&&lot?.entry===r.entry&&lot.bay)continue
      if(distance(b,this.here)<reach*1.43+Math.hypot(b.hx,b.hz)+body)blocks.push(b)
    }
    for(const b of this.shelters.near(this.x,this.z,reach+1))blocks.push(b)
    if(r){
      const bits=this.log.damage(r.entry.id)
      blocks.push(...r.walls,r.host)
      for(const p of r.fixtures)if(!(bits&p.bit))blocks.push(p)
      for(const p of r.leaves)if(p.bit!==door&&!(bits&p.bit))blocks.push(p)
    }
    if(this.cars)for(const c of this.cars())if(distance(c,this.here)<reach+vehicleReach)blocks.push(vehicle(c))
    for(const {x,z} of this.passers())if(Math.hypot(x-this.x,z-this.z)<reach+1){
      blocks.push({x,z,hx:.178,hz:.178,yaw:0})
    }
    if(this.attempts<4){
      const options=this.auto?this.trail.nearby(this.here,reach):this.passage.slice(-1)
      if(this.auto&&this.distance<reach-1.6){
        // A post can leave a valid landing between itself and the
        // folded leaves which can only be reached from inside the bus.
        // Let the pedestrian search choose a point on the near side.
        options.unshift(...landings(this.duty.bus,this.stepBlocks()))
      }
      const path=detour(this.here,options,blocks,reach)
      if(path){
        if(this.auto)this.trail.rejoin(path.goal,path.via)
        else this.passage=path.via
      }
      return
    }
    this.cancel()
    this.duty.notice('Route blocked · step clear and try again')
  }

  private toLanding(){
    if(this.distance>3.21)return Infinity
    const blocks=this.stepBlocks()
    return this.trail.until(this.here,2.5,p=>distance(p,this.busDoor)<=1.72&&reachable(this.duty.bus,p,blocks))
  }
  private guide(dt:number){
    if(this.crossing){
      const {path,end,look,settle}=this.crossing,remaining=distance(this.here,end)
      if(remaining<.0008){
        if(look!==undefined){
          this.heading=this.reduced?look:this.returnPace.face(this.heading,look,dt)
          if(Math.abs(wrapAngle(this.heading-look))>.008)return [0,0]
        }
        this.cancel()
        if(settle)this.useItem(settle)
        return [0,0]
      }
      const pace=this.returnPace.pace(path,this.here,path.next(this.here),this.heading,remaining,remaining<5.6,dt)
      this.heading=pace.aim
      this.tilt=damp(this.tilt,-.063,5,dt)
      return pace.stride
    }
    while(this.passage.length&&distance(this.here,this.passage[0])<.055)this.passage.shift()
    if(!this.passage.length)this.passageRoom=undefined
    const seat=this.rest
    if(seat&&!this.passage.length){
      if(distance(this.here,seat.foot)>.31)this.cancel()
      else if(!seat.settled){
        const turn=wrapAngle(seat.yaw-this.heading)
        const step=this.reduced?turn:clamp(turn,-dt*4.79,dt*4.79)
        this.heading=wrapAngle(this.heading+step)
        const look=seat.chess?-.37:-.067
        this.tilt=this.reduced?look:damp(this.tilt,look,7,dt)
        if(Math.abs(turn-step)<.027&&(!seat.chess||Math.abs(look-this.tilt)<.028))seat.settled=true
      }else{
        const look=wrapAngle(this.heading-seat.yaw)
        this.heading=wrapAngle(seat.yaw+clamp(look,-2.19,2.19))
      }
      return [0,0]
    }
    if(this.auto&&this.canBoard){
      const face=Math.atan2(this.x-this.busDoor.x,this.z-this.busDoor.z)
      this.heading=this.reduced?face:this.returnPace.face(this.heading,face,dt)
      this.tilt=damp(this.tilt,-.079,7,dt)
      if(Math.abs(wrapAngle(face-this.heading))<.037){
        this.cancel();this.duty.notice('The coach is waiting',1.6,'courtesy')
      }
      return [0,0]
    }
    const target=this.auto?this.trail.next(this.here):this.passage[0]
    if(!target)return
    if(this.auto){
      const back=this.returnPace.pace(this.trail,this.here,target,this.heading,this.toLanding(),this.inside,dt)
      this.heading=back.aim
      this.tilt=damp(this.tilt,-.079,5,dt)
      return back.stride
    }
    const dx=target.x-this.x,dz=target.z-this.z,len=Math.hypot(dx,dz)
    const speed=1.69
    const k=Math.min(1,speed*dt/Math.max(.001,len))
    const yaw=Math.atan2(-dx,-dz)
    this.heading=wrapAngle(this.heading+clamp(wrapAngle(yaw-this.heading),-dt*4.75,dt*4.75))
    this.tilt=damp(this.tilt,-.079,7,dt)
    return [dx*k,dz*k]
  }
  step(dt:number,controls:Stride={},reduced=false,small=false){
    if(!this.active||!(dt>0))return
    dt=Math.min(.05,dt)
    this.reduced=reduced
    if(reduced||this.hideHands?.())this.hands.clear()
    else this.hands.advance(dt)
    this.compact=small
    this.stream()
    this.heading=wrapAngle(this.heading-finite(controls.turn)%(Math.PI*2))
    this.tilt=clamp(this.tilt+finite(controls.look),-1.29,1.26)
    const f=clamp(finite(controls.forward),-1,1),r=clamp(finite(controls.right),-1,1)
    const len=Math.hypot(f,r)
    if(len>.15)this.cancel()
    const speed=controls.run?(this.inside?2.6:4.36):1.98
    const amount=speed*dt/Math.max(1,len)
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw)
    const [dx,dz]=this.guide(dt)??[amount*(r*c-f*s),amount*(-r*s-f*c)]
    const x=this.x,z=this.z
    const effect=this.outing?.step(this.here,dt)
    if(effect)this.cue?.(effect,.4)
    const span=this.move(dx,dz,dt)
    if(this.auto||this.crossing||this.passage.length){
      const progress=(this.x-x)*dx+(this.z-z)*dz
      const waiting=dx===0&&dz===0&&this.auto&&!this.returnPace.pivot&&!this.canBoard
      if(waiting||progress<(dx*dx+dz*dz)*.21)this.stalled+=dt
      else this.stalled=Math.max(0,this.stalled-dt*2)
      // Wait long enough for a closed pair of sliding leaves to open.
      if(this.stalled>.414){
        if(this.crossing)this.cancel()
        else if(this.rest){this.cancel();this.duty.notice('Leave room to sit down')}
        else this.avoid()
      }
    }
    // The feet keep their position on the clear side of the seat. Lower
    // the eyes over the slats, then ease back up before the next stride.
    const back=this.rest?.settled?this.rest:undefined
    const k=reduced?1:1-Math.exp(-dt*10.26)
    this.lean.x+=((back?back.eye.x-this.x:0)-this.lean.x)*k
    this.lean.z+=((back?back.eye.z-this.z:0)-this.lean.z)*k
    this.lean.y+=((back?back.height-1.636:0)-this.lean.y)*k
    if(back?.chess){
      back.chess.gaze(back.eye,this.y+back.height,this.heading,this.tilt,!!this.hideHands?.())
      if(back.chess.tick(dt,reduced))this.cue?.('wood',.41)
    }
    if(!this.suspended){
      this.display.advance(dt,reduced)
      this.display.update(dt,this.here,reduced,this.duty.district.sky?.night,this.y+1.636+this.lean.y)
    }
    if(!this.auto)this.trail.remember(this.here)
    this.rise+=clamp(damp(this.rise,this.level(),21,dt)-this.rise,-dt*4.76,dt*4.76)
    this.strength=reduced?0:damp(this.strength,Math.min(1,span/(1.7*dt)),10,dt)
    this.stride+=span
    this.walkCycle+=span*4.47
    if(this.stride>.71){
      this.stride-=.71
      let surface:Sound=this.duty.sky===1?'water':'stone'
      if(this.suspended){
        surface=this.duty.voyage?.performance?.worlds.footfall(this.duty.roadTime,this.here,this.heading)??surface
      }else if(this.room){
        const e=this.room.entry,{u,d}=local(e,this.here)
        surface=footing(e,u,d)
      }else if(this.display.winter){
        const curb=streetLevel(this.x,this.z)-elevation(this.z)
        surface=curb>.106||curb<-.063?'snow':'water'
      }
      if(!this.suspended)this.display.footfall(this.here,this.heading,surface,this.room)
      this.cue?.(surface,(controls.run?.73:.49)*(surface==='cloth'?.634:surface==='snow'?.82:1))
    }
  }

  private reading(){
    if(!this.active||this.suspended||this.room||!this.duty.timetable||this.canBoard)return
    return timetableAt(this.shelters,this.x,this.z,this.heading,this.tilt)
  }
  private focus():Focus|undefined{
    if(!this.active||this.suspended)return
    const s=Math.sin(this.heading),c=Math.cos(this.heading)
    const view={eye:this.here,level:this.y,s,c,slope:Math.tan(this.tilt)}
    if(!this.room){
      for(const p of this.customers.near(this.x,this.z,2.52)){
        const dx=p.x-this.x,dz=p.z-this.z,ahead=-dx*s-dz*c
        if(ahead<0||ahead>2.348||Math.abs(dx*c-dz*s)>.407)continue
        if(!this.customers.present(p,this.duty.bus))continue
        const r=this.rooms.get(p.entry.id)
        if(r&&local(p.entry,this.here).d<.061)return {room:r,person:true,customer:p,broken:false}
      }
    }
    if(!this.room&&this.tilt<-.116){
      let nearest=1.482,result:Focus|undefined
      for(const r of this.rooms.values())for(const piece of r.outdoor){
        const dx=piece.x-this.x,dz=piece.z-this.z
        const ahead=-dx*s-dz*c,rel=this.heading-piece.yaw
        const side=Math.abs(dx*c-dz*s)
        const edge=Math.abs(Math.cos(rel))*piece.hx+Math.abs(Math.sin(rel))*piece.hz
        const length=Math.hypot(dx,dz)-Math.min(piece.hx,piece.hz)
        if(ahead<=.12||side>edge+.102||length>nearest)continue
        if(1.636+Math.tan(this.tilt)*ahead<-.862)continue
        nearest=length
        const contact=fixtureContact(piece,r.entry.y+piece.rise,view)
        result={room:r,piece,broken:!!(this.log.damage(r.entry.id)&piece.bit),aim:{contact}}
      }
      if(result)return result
    }
    if(this.room){
      const {host,desk}=this.room
      const dx=host.x-this.x,dz=host.z-this.z
      const ahead=-dx*s-dz*c
      const height=1.636+ahead*Math.tan(this.tilt)
      const person=ahead>0&&ahead<3.2&&Math.abs(dx*c-dz*s)<.326&&height>.01&&height<2.04
      let nearest=2.15,best:Fixture|undefined
      for(const piece of this.room.fixtures){
        const dx=piece.x-this.x,dz=piece.z-this.z
        const reach=Math.hypot(dx,dz)
        const across=Math.abs(dx*c-dz*s)
        const d=reach-Math.max(piece.hx,piece.hz)*.59
        if(-s*dx-c*dz<reach*.48||across>Math.min(.86,reach*.55)+.39||d>1.41)continue
        const score=d+across*.83
        if(score<nearest){nearest=score;best=piece}
      }
      if(person&&ahead<2.64)best=desk
      if(best){
        const contact=fixtureContact(best,this.room.entry.y,view)
        return {room:this.room,piece:best,person,broken:!!(this.log.damage(this.room.entry.id)&best.bit),aim:{contact}}
      }
    }
    for(const r of this.rooms.values()){
      if(this.room&&this.room!==r)continue
      const f=entrance(r,view,this.inside,this.log.damage(r.entry.id))
      if(f)return f
    }
  }
  private leavesAisle(r:Room,restored:number){
    if(r!==this.room)return true
    const e=r.entry,bits=this.log.damage(e.id)&~restored
    const path=[...r.walls,r.host,...r.fixtures.filter(p=>!(p.bit&bits)),...r.leaves.slice(1)]
    const goal=at(e,0,.431)
    if(clearSegment(this.here,goal,path,body-.001))return true
    return !!detour(this.here,[goal],path,Math.max(e.depth,e.width)+1)
  }

  private gesture(repair:boolean,reach:number){
    if(!this.reduced&&!this.hideHands?.())this.hands.begin(repair,reach)
  }
  private nearbyItem(){
    const room=this.outing
    if(!room?.pick||!this.active||this.auto||this.seated)return
    const c=Math.cos(this.tilt)
    this.sight.origin.set(this.x,this.y+1.636,this.z)
    this.sight.direction.set(-Math.sin(this.yaw)*c,Math.sin(this.tilt),-Math.cos(this.yaw)*c)
    const item=room.pick(this.sight)
    return item?.walk && this.canBoard?undefined:item
  }
  seesCoach(ray:T.Ray,reach:number){
    if(!this.active||this.auto||this.inside||reach>39)return false
    if(this.outing?.obscures?.(ray,reach))return false
    const span=reach*.5
    const x=ray.origin.x+ray.direction.x*span,z=ray.origin.z+ray.direction.z*span
    if(!this.suspended){
      for(const b of this.duty.district.col.near(x,z,span+.4)){
        if(screened(ray,reach,b,streetHeight(b)))return false
      }
      for(const b of this.shelters.near(x,z,span+.4)){
        if(screened(ray,reach,b,b.hx>.2?1.03:2.72))return false
      }
      for(const b of this.outdoor(x,z,span+.4)){
        if(screened(ray,reach,b,'h' in b&&typeof b.h==='number'?b.h+.18:1.92))return false
      }
    }
    for(const car of this.cars?.()??[]){
      if(screened(ray,reach,vehicle(car),(car.hz??2.24)>3?3.12:1.59))return false
    }
    for(const other of this.passers())if(silhouette(ray,reach,other))return false
    return true
  }
  pointAt(ray:T.Ray){
    if(this.active&&!this.auto)return this.outing?.pick?.(ray)
  }
  useItem(item:Keepsake){
    if(!this.active||this.auto||!this.outing)return false
    if(item.walk){
      if(this.crossing)return false
      const path=new Trail()
      const {end,via,look,settle}=item.walk(this.here)
      path.rejoin(end,via)
      this.cancel()
      this.hands.clear()
      this.crossing={path,end,look,settle}
      return true
    }
    if(item.seat){
      if(this.seated){
        this.cancel();this.cue?.('cloth',.39)
        return true
      }
      const box=item.seat
      const yaw=Math.atan2(this.x-box.x,this.z-box.z)
      const spot=seat(box,this.here,yaw)||seat(box,this.here,this.heading)
      if(!spot||!clearSegment(this.here,spot.foot,this.outing.near(this.x,this.z,2.67),body-.003))return false
      this.cancel();this.hands.clear()
      spot.indoor=item.visit
      this.rest=spot;this.passage.push(spot.foot)
      this.cue?.('cloth',.45)
      return true
    }
    const sound=item.use?.()
    if(sound)this.cue?.(sound,.56)
    return !!sound
  }
  interact():Action{
    if(!this.active)return 'none'
    if(this.seated){
      const line=this.rest?.chess?.play()
      if(line){
        this.duty.notice(line,3.2)
        this.cue?.('cloth',.31)
        return 'use'
      }
      this.cancel()
      this.cue?.('cloth',.41)
      return 'use'
    }
    const chance=this.nearbyItem()
    if(chance&&this.useItem(chance))return 'use'
    const bench=this.bench()
    if(bench){
      this.cancel()
      this.hands.clear()
      this.rest=bench
      this.passage.push(bench.foot)
      this.cue?.('cloth',.47)
      return 'use'
    }
    const reading=this.reading()
    if(reading!==undefined){
      const {line,timetable,start}=this.duty
      const here=timetable[reading],next=timetable[reading+1]
      this.duty.notice(heading(line)+' · '+here.stop.name+' '+stopTime(start+here.due)+' → '+next.stop.name+' '+stopTime(start+next.due),4.31)
      return 'use'
    }
    const art=this.art()
    if(art){
      this.duty.notice(art.title+' · '+art.detail,3.6)
      return 'use'
    }
    const f=this.focus()
    if(!f){
      const wall=this.wall()
      if(!wall?.tier)return this.canBoard?'board':'none'
      this.log.mark(wall,0)
      this.gesture(true,distance(this.here,wall))
      this.sync()
      this.cue?.('use',.7)
      this.duty.notice('The patch is in place')
      return 'use'
    }
    const {room:r,piece}=f,e=r.entry
    if(f.customer){
      this.duty.notice(f.customer.name+' · '+talk(f.customer,r,this.log.damage(e.id),this.duty.sky))
      this.cue?.('cloth',.34)
    }else if(piece){
      if(f.broken){
        if(discContact(this.x,this.z,body-.001,piece)){
          this.duty.notice('Step clear to put it back')
          return 'none'
        }
        if(!this.leavesAisle(r,piece.bit)){
          this.duty.notice('Leave a path to the door · put it back from the aisle')
          return 'none'
        }
        this.log.mend(e.id,piece.bit)
        this.gesture(true,distance(this.here,piece)-Math.min(piece.hx,piece.hz))
        this.sync()
        this.duty.notice('Back in place')
      }else if(outdoors(piece)){
        this.duty.notice(inspect(piece)[1])
      }else if(piece===r.desk){
        const h=r.host
        const d=this.duty
        const reply=this.counter.reply(r,this.log.damage(e.id),d.sky,d.clock,d.relief?.operating?d.bus:undefined)
        if(r.favor==='ready'){
          this.log.help(e.id)
          this.errands.delete(e.id)
          r.favor='done'
        }else if(r.favor==='new'){
          r.favor='asked'
          this.errands.set(e.id,'asked')
        }
        r.speaking=2.62
        this.duty.notice(h.name+' · '+reply,reply.length>47?3.77:3.08)
      }else if(piece===r.shelf&&(r.favor==='asked'||r.favor==='ready')){
        r.favor='ready'
        this.errands.set(e.id,'ready')
        if(!this.reduced&&!this.hideHands?.())this.hands.inspect(r.host.object,distance(this.here,f.aim?.contact??piece))
        this.duty.notice(r.host.reply)
      }else{
        const [,note,item]=browse(e,piece,local(e,this.here).d)
        if(item&&!this.reduced&&!this.hideHands?.())this.hands.inspect(item,distance(this.here,f.aim?.contact??piece))
        this.duty.notice(note,3.23)
      }
      this.cue?.(piece===r.shelf?'cloth':'use',.63)
    }else if(f.panel&&this.patching(f)){
      if(r.leaves.some(p=>discContact(this.x,this.z,body,p))){
        this.duty.notice('Step clear of the entrance first')
        return 'none'
      }
      this.log.mend(e.id,collapse)
      this.gesture(true,Math.abs(local(e,this.here).d))
      this.sync()
      this.cue?.('use',.7)
      this.duty.notice('The entrance is secure')
    }else{
      this.cancel();this.passageRoom=r;this.open(r)
      if(Math.abs(local(e,this.here).u)>.42)this.passage.push(at(e,0,this.inside?.65:-.69))
      this.passage.push(at(e,0,this.inside?-1.02:1.18))
    }
    return 'use'
  }
  strike(){
    if(this.seated||this.byPerson()||this.reading()!==undefined)return false
    const f=this.focus()
    if(!f){
      const wall=this.wall()
      if(!wall||wall.tier>=3||!this.damage.strikeWall(wall,wall.tier+1,this.reduced))return false
      this.sync()
      const where={x:wall.x,z:wall.z,y:streetLevel(wall.x,wall.z)+wall.height*.01}
      this.rooms.get(wall.id)?.alarm(where)
      this.display.alarm(wall.id,0,where)
      this.gesture(false,distance(this.here,wall))
      const glass=this.display.glass(wall)
      this.cue?.(glass?'glass':'crash',.48+.18*wall.tier)
      const lines=glass?['The pane chipped','Cracks spread across the glass','The sash split open']:
        ['The stone chipped','The facing cracked','Loose brickwork fell away']
      this.duty.notice(lines[wall.tier])
      return true
    }
    const hit=this.damage.strike(f,this.reduced)
    if(!hit)return false
    const piece=f.piece
    if(piece&&!this.reduced)this.display.fall(f.room.entry.id,piece.bit)
    this.gesture(false,piece?distance(this.here,piece)-Math.min(piece.hx,piece.hz):Math.abs(local(f.room.entry,this.here).d))
    this.sync()
    this.display.alarm(f.room.entry.id,0,f.room.impact)
    this.cue?.(hit.glass?'glass':'crash',.89)
    this.duty.notice('The '+hit.label+' gave way')
    return true
  }

  /** Static collisions can arrive from either the coach or another vehicle.
   * Never consume the caller's array. Ignore previously handled impulses. */
  collateral(hits:readonly Impact[],reduced=false){
    if(this.suspended||!hits.length)return false
    const changed=this.damage.coach(hits,reduced)
    if(!changed.size)return false
    if(this.onFoot){
      this.sync()
      for(const [id,where] of changed){
        this.rooms.get(id)?.alarm(where)
        this.display.alarm(id,0,where)
      }
    }else{
      this.driven.x=Infinity
      for(const [id,where] of changed)this.alarms.set(id,{start:this.aboardTime,where})
    }
    return true
  }

  drive(dt:number,reduced=false,small=false){
    if(this.onFoot||this.suspended||!(dt>0))return
    const bus=this.duty.bus
    this.reduced=reduced
    if(this.compact!==small)this.driven.x=Infinity
    this.compact=small
    if(bus.hits.length)this.collateral(bus.hits,reduced)
    const display=this.damage.displays(bus,this.pavement,reduced)
    if(display!==undefined){
      this.driven.x=Infinity
      this.alarms.set(display.id,{start:this.aboardTime,where:display.where})
      this.cue?.('crash',.63)
    }
    // The impact, bouncing fragments and clock still advance every tick.
    this.aboardTime+=dt
    this.display.advance(dt,reduced)
  }

  // Called once before rendering, ahead of reflections and mirrors. Keep
  // the cast and all instancing work off unrendered simulation steps.
  prepare(){
    if(this.onFoot||this.suspended)return
    const {bus,district}=this.duty
    const night=district.sky?.night??0
    if(distance(bus,this.driven)>3.9){
      this.display.sync(this.rooms,bus,this.log,night,this.compact)
      this.driven.x=bus.x;this.driven.z=bus.z
    }else if(!this.aboardTime)return
    // Alarms can start at different points inside an unrendered interval.
    // Give each its own start offset before advancing the retained poses.
    for(const [id,{start,where}] of this.alarms)if(this.aboardTime-start<2.68)this.display.alarm(id,start,where)
    this.display.update(this.aboardTime,bus,this.reduced,night)
    this.alarms.clear()
    this.aboardTime=0
  }

  camera(cam:T.PerspectiveCamera){
    const bob=this.strength
    cam.fov=cam.aspect<.89?86:73
    cam.position.set(this.x+this.lean.x,this.y+1.636+this.lean.y+.026*bob*Math.sin(this.walkCycle),this.z+this.lean.z)
    cam.rotation.set(this.tilt,this.heading,.006*bob*Math.sin(this.walkCycle*.5),'YXZ')
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld(true)
    if(this.suspended)return
    this.hands.restore()
    this.display.frame(cam,this.room)
    if(this.hideHands?.()){this.hands.clear();this.rest?.chess?.hide()}
    this.hands.frame(cam,this.duty.clock)
  }
}
