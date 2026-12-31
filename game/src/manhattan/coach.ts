import {Vector3,type Scene} from 'three'
import { Rng } from '../core/math'
import { FRONT_DOOR, MID_DOOR, type BusModel, type Seat } from '../bus/model'
import type { Entrance } from '../bus/stepwells'
import type { BusPhysics } from '../bus/physics'
import { bench } from '../bus/saloon'
import type { Route } from '../world/route'
import { dressFare } from '../passengers/distance'
import { Rider } from '../passengers/rider'
import { departures, usesFront } from '../passengers/boarding'
import { SPECIALS } from '../passengers/rules'
import {FaultReader,accepted} from './reader'
import type { Fare } from './schedule'
import { elevation } from './line'
import { Company, type CompanyContext } from '../company/company'
import { Guest } from '../company/guest'
import type { Identity } from '../company/casting'
import { tailor } from '../company/wardrobe'
import { Platform } from '../company/platform'

const mouth=new Vector3()

// One identity and one occupied seat. From the street the passenger
// always wears an ordinary coat. Only cabin cameras see the guest.
class Traveller {
 readonly rider:Rider
 readonly performance
 guest?:Guest
 get visitor(){return this.guest?.figure}
 get exit(){
    const seat=this.rider.seat
    if(seat)return usesFront(seat,this.rider.access)?FRONT_DOOR:MID_DOOR
 }
 constructor(readonly ticket:Fare,readonly part:Identity,winter:boolean){
    const fitting=tailor(part,winter)
    this.performance=fitting.performance
    dressFare(fitting.fig.root)
    this.rider=new Rider(null,ticket.to,new Rng(part.look),fitting)
    if(ticket.guest)this.rider.reservedFor=SPECIALS.find(s=>s.id===ticket.guest)
 }
 show(model:BusModel){
   const r=this.rider
   if(!r.reservedFor||!r.seat||r.state!=='seated'||this.guest)return false
   const fig=r.reservedFor.figure()
   dressFare(fig.root)
   this.guest=new Guest(r.reservedFor.name,fig,r.fig,r.seat,this.performance)
   fig.root.traverse(o=>o.layers.set(1))
   model.cabin.add(fig.root)
   r.fig.root.traverse(o=>o.layers.disable(1))
   this.guest.pose(1,0)
   return true
 }
 watch(inside:boolean){
    if(!this.guest)return
    this.rider.fig.root.visible=!inside
    this.guest.figure.root.traverse(o=>{if(inside)o.layers.enable(0);else o.layers.disable(0)})
 }
 leave(){
   if(!this.guest)return
   this.rider.fig.root.visible=true
   this.guest.figure.dispose();this.guest=undefined
   this.rider.fig.root.traverse(o=>o.layers.enable(1))
 }
 step(dt:number,t:number,b:Pick<BusPhysics,'gLong'|'gLat'>,context:CompanyContext,bus?:BusPhysics,lead=false){
   const r=this.rider
   if(r.state!=='seated'){
     const fare=r.state==='waiting'&&!bus?'ready':r.state==='boarding'?r.checkingFare?'offer':'enter':undefined
     this.performance.travel(r.fig,dt,t,!!context.reduced,context.clock,bus,lead,fare)
   }
   r.update(dt,t,b.gLong,b.gLat)
   this.guest?.pose(dt,t)
 }
 dispose(){this.leave();this.rider.dispose()}
}

export class Saloon {
 readonly reader=new FaultReader()
 // A through passenger rides outside the fare manifest but uses the
 // same physical step, hand lever, interlock and suspension.
 extra?:{rider:Rider;step?:Entrance}
 // Someone changing with the last rider can have a place at a door
 // before they physically set foot on it. Keep this out of the count
 // of people already in the bus.
 reservedStep?:Entrance
 checkTickets=false
 readonly people:Traveller[]=[]
 company:Company
 private stop=0
 private curb?:{x:number;z:number;near:boolean}
 private queue:Traveller[]=[]
 private fittings:Fare[]=[]
 private prepared:Traveller[]=[]
 private fittingIn=0
 private off:{rider:Rider;front:boolean;delay:number;ahead?:Rider}[]=[]
 private atDoor?:Traveller
 private next=0
 private y=0
 private openFor=0
 private frontExits=0
 // A request stays up until the last heel clears that step. For the
 // entrance, hold the brake while people find their places as well.
 get rearExits(){return this.gettingOff-this.frontExits+Number(this.extra?.step==='rear'||this.reservedStep==='rear')}
 get frontBusy(){return this.reservedStep==='front'||this.extra?.step==='front' || this.waiting>0 || this.frontExits>0 || this.people.some(p=>p.rider.state==='boarding')}
 private mark=0
 private platform?:Platform
 boardings=0
 paid=0
 tap=0
 exits=0
 waiting=0
 gettingOff=0
 report=''
 constructor(private model:BusModel,private scene:Scene,private route:Route,private list:Fare[],
   private noise:(paid:boolean,fare:Fare)=>void,private sky=0){
    this.company=new Company(list,model.seats)
 }
 // Change the passenger manifest at the common terminal. Anyone still
 // walking away keeps their existing rig until they clear the pavement.
 turnRound(list:Fare[]){
   const company=this.company
   this.list=list
   this.company=new Company(list,this.model.seats)
   this.company.durations=company.durations
   this.company.envelopes=company.envelopes
   this.company.context=company.context
   company.clear()
   this.exits=this.boardings=this.tap=this.paid=0
   this.platform=this.curb=undefined
   this.report=''
 }
 private fit(fare:Fare){
   return new Traveller(fare,this.company.person(fare),this.sky===3)
 }
 // Fit the next stop's coats one at a time while the bus is standing.
 // Keep them out of the world, seat map and conversation until dispatch.
 private plan(index?:number){
   for(const p of this.prepared)p.dispose()
   this.prepared=[]
   this.fittings=index===undefined?[]:this.list.filter(q=>q.from===index+1)
   this.fittingIn=.21
 }
 seatNumbers(){
    return this.people.filter(p=>p.rider.state==='seated').map(p=>this.model.seats.indexOf(p.rider.seat!))
 }
 restore(index:number,arrived:boolean[],seats:number[],s:number){
    this.dispose()
    this.mark=s
    this.stop=index;this.exits=0
    this.queue=[];this.waiting=0;this.gettingOff=0;this.frontExits=0
    this.y=elevation(this.route.at(s).z)+.17
    const riding=this.list.filter(t=>t.from<=index&&arrived[t.from])
    this.boardings=riding.length
    this.tap=riding.filter(f=>f.paid).length
    this.paid=riding.length-this.tap
    let k=0
    for(const fare of riding){
       if(fare.to<=index){this.exits++;continue}
       const a=this.fit(fare)
       a.rider.resumeSeat(this.model,this.model.seats[seats[k++]],this.route)
       this.people.push(a)
       this.company.seat(a,true)
       if(fare.guest&&fare.from<index)a.show(this.model)
    }
    this.company.restorePoses()
    this.plan(index)
    for(const p of this.people)p.step(1,0,{gLong:0,gLat:0},this.company.context)
    return riding.find(t=>t.guest&&t.from<index)?.guest
 }
 // Actors switch between the pavement and the same bus-local frame at
 // the landing. Count their feet rather than their seating reservation.
 weigh(b:BusPhysics){
   const load=b.payload
   load.reset()
   const plate=this.model.cabin.userData.ramp===1
   const count=this.people.length+(this.extra?1:0)
   for(let i=0;i<count;i++){
      const r=(this.people[i]??this.extra!).rider
      if(r.state==='seated')load.add(r.seat!.x,r.seat!.z)
      else if(r.state==='boarding'||r.state==='leaving'){
         const {x,z}=r.fig.root.position
         load.walker(x,z,plate&&z<-3.5)
      }
   }
   b.passengers=load.total
 }
 get seated(){return this.people.filter(x=>x.rider.state==='seated').length}
 get clear(){return !this.reservedStep&&this.stepsEmpty}
 get stepsEmpty(){
   return !this.extra?.step&&!this.off.length&&!this.queue.length&&!this.atDoor&&!this.people.some(x=>['boarding','leaving'].includes(x.rider.state))
 }
 expect(index:number,s:number){
   this.reader.clear()
   this.mark=s
   this.stop=index
   const route=this.route
   const stop=route.at(s)
   this.curb={x:stop.x,z:stop.z,near:false}
   this.y=elevation(stop.z)+.17
   this.queue=this.list.filter(q=>q.from===index).map((fare,i)=>{
     // A missed stop or a saved duty can go straight to this call.
     const person=this.prepared[0]?.ticket===fare?this.prepared.shift()!:this.fit(fare)
     const q=route.offset(s+3.56-i*.98,stop.hw+1.02+Math.sin(fare.style)*.13)
     person.rider.standAt(this.scene,q.x,q.y+.17,q.z,q.yaw+Math.PI*.5,route)
     this.people.push(person)
     return person
   })
   this.plan(index)
   this.waiting=this.queue.length
   const leaving=this.people.filter(p=>p.rider.state==='seated'&&p.rider.to<=index)
   this.gettingOff=leaving.length
   this.frontExits=leaving.filter(p=>usesFront(p.rider.seat!,p.rider.access)).length
 }
 bypass(){
   this.curb=undefined
   this.company.missed(this.stop)
   for(const p of this.queue){
     const index=this.people.indexOf(p)
     if(index>=0)this.people.splice(index,1)
     p.dispose()
   }
   this.queue=[]
 }
 open(index:number){
   this.curb=undefined
   this.platform=undefined
   const leaving=this.people.filter(p=>p.rider.state==='seated'&&p.rider.to<=index)
   this.company.departing(leaving)
   for(const person of leaving)person.leave()
   const plan=departures(leaving.map(p=>p.rider),this.model)
   this.off=plan.turns.map((turn,i,all)=>({
     rider:turn.rider,front:turn.front,delay:turn.delay,
     ahead:all[i-1]?.front===turn.front?all[i-1].rider:undefined,
   }))
   this.frontExits=leaving.filter(p=>usesFront(p.rider.seat!,p.rider.access)).length
   this.openFor=0;this.next=plan.boarding
 }
 // Prefer a row with a view across the aisle to a friend. The first
 // person may still be walking when the second reaches the register.
 private nearPartner({part}:Traveller){
   // Use the first right aisle seat or the open single in front.
   // Leave the opposite side available for the overnight visitor.
   if(part.cane)return (s:Seat)=>s.z===bench[1]?(s.x===.503?0:4):s.narrow?3:11
   if(part.row===undefined)return
   const seat=this.people.find(p=>p.ticket===part.partner)?.rider.seat
   const z=seat?.z??bench[part.row]
   return (s:Seat)=>Math.abs(s.z-z)*3.4+(seat&&s.x*seat.x>=0?1:0)
 }
 // The Hermit turns his lantern into the aisle and raises his free
 // arm on the window side. Keep that place last only while sharing
 // the ride. The rest of the shift can still use both cushions.
 private spareWindow(ticket:Fare){
   if(this.list.some(t=>t.guest==='hermit'&&t!==ticket&&ticket.to>t.from&&ticket.from<t.to))
     return this.model.seats.find(s=>s.z===bench[1]&&s.x<-.7)
 }
 reveal(){
   return this.people.find(p=>p.show(this.model))?.rider.reservedFor
 }
 // Join the opening service at the end of the first dwell. Keep the
 // manifest, the door interlocks and this very same cast for the rest of
 // the route, including the people who leave at the next stop.
 openingCall(){
   if(this.stop || this.boardings || this.atDoor || this.openFor || this.off.length)return
   for(const person of this.queue){
     const fare=person.ticket
     person.rider.startAboard(this.model,this.route,this.nearPartner(person),this.spareWindow(fare))
     if(fare.paid)this.tap++
     else this.paid++
     this.boardings++
     this.company.seat(person,true)
   }
   this.queue=[]
   this.waiting=0
   this.company.restorePoses()
 }
 private admit(b:BusPhysics,platform:Platform){
   const traveller=this.atDoor=this.queue.shift()!
   const {rider,ticket}=traveller
   const register=(resolved=false)=>{
     rider.checkingFare=false
     this.atDoor=undefined;this.waiting--;this.boardings++
     if(ticket.paid)this.tap++
     else this.paid++
     this.report=resolved&&this.reader.record?accepted(this.reader.record):ticket.paid?'Card accepted':'Transfer accepted'
     this.noise(ticket.paid,ticket)
     this.next=Math.max(this.next,this.openFor+(rider.access?.86:.22))
   }
   const board=()=>{
     const ready=platform.advance(this.queue.map(q=>q.rider))
     this.next=Math.max(this.next,this.openFor+ready)
     rider.board(this.model,()=>{},()=>{
        if(this.reader.offer(ticket,this.checkTickets,()=>register(true)))rider.checkingFare=true
        else register()
     },this.nearPartner(traveller),this.spareWindow(ticket))
   }
   rider.approachDoor(b,this.y,board,this.model,platform.approach(rider.fig.root.position))
 }
 step(b:BusPhysics,dt:number,t:number,open:boolean){
   if(open){
     if(this.fittings.length){
       this.fittingIn-=dt
       if(this.fittingIn<=0){
         this.prepared.push(this.fit(this.fittings.shift()!))
         this.fittingIn=.363
       }
     }
     if(!this.platform){
       this.platform=new Platform(this.route,this.mark,b,this.model)
       const ready=this.platform.form(this.queue.map(q=>q.rider))
       this.next=Math.max(this.next,ready)
       for(const a of this.off)a.delay+=Math.max(0,ready-2.16)
     }
     const platform=this.platform
     this.openFor+=dt
     const w=this.model.stepwells
     // Hold the clock on the closed side. On release, preserve the
     // planned spacing right back to the last seat. Keep the queue
     // clear of people who still have to cross it to reach the exit.
     if(!w.frontTarget || this.rearExits>0&&!w.rearTarget)this.next+=dt
     for(let i=this.off.length-1;i>=0;i--){
       const a=this.off[i],front=a.front
       if(!(front?w.frontTarget:w.rearTarget)){a.delay+=dt;continue}
       if(a.delay>this.openFor||(front?w.front:w.rear)<.98)continue
       this.off.splice(i,1)
       a.rider.leave(this.model,this.scene,b,this.y,()=>{
         this.exits++;this.gettingOff--
         if(front){
           this.frontExits--
           this.next=Math.max(this.next,this.openFor+platform.clearance)
         }
         // Allow a slower walker one extra stride off the plate before
         // calling the queue forward to the same piece of pavement.
         if(a.rider.access)this.next=Math.max(this.next,this.openFor+.55)
       },a.ahead,front?platform.departure():undefined)
     }
     // The queue in Manhattan starts almost on the step. Release the
     // line on the last actual front exit, even if the schedule would
     // have let the first person walk directly into an alighting rider.
     if(this.queue.length&&!this.frontExits&&!this.atDoor&&this.next<this.openFor&&w.frontTarget&&w.front>.98)
       this.admit(b,platform)
   }
   // Someone gathering their things for the next stop is unlikely to
   // start a four-line story. Give them about one block at low speed,
   // or the length of an exchange at cruising speed.
   if(this.curb&&!this.curb.near)this.curb.near=Math.hypot(b.x-this.curb.x,b.z-this.curb.z)<Math.max(79,b.v*15.5)
   this.company.step(b,dt,t,open,this.curb?.near?this.stop:undefined)
   const line=this.company.line
   for(let i=this.people.length-1;i>=0;i--){
     const p=this.people[i]
     if(p.rider.state==='gone'){
       p.dispose();this.people.splice(i,1);continue
     }
     const entering=p.rider.state==='boarding'
     const waiting=p.rider.state==='waiting'&&this.atDoor!==p
     p.step(dt,t,b,this.company.context,waiting?b:undefined,!open&&this.queue[0]===p)
     if(line?.id===p.part.id){
       // Sample the speaking mouth once the head turn and the lip
       // pose for this frame have reached the rig.
       const f=p.rider.fig,source=f.portrait.speechSource??f.head
       this.model.cabin.worldToLocal(source.getWorldPosition(mouth))
       line.x=mouth.x
       line.y=mouth.y
       line.z=mouth.z
     }
     if(entering&&p.rider.state==='seated')this.company.seat(p)
   }
 }
 dispose(){
   this.plan()
   this.company.clear()
   this.platform=undefined
   this.curb=undefined
   this.reader.clear()
   this.atDoor=undefined;this.queue=[];this.off=[];this.frontExits=0
   for(const p of this.people)p.dispose()
   this.people.length=0
 }
}
