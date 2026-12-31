import {type Turn,validNext} from './interline'
import {installWorks,type WorkOrder} from './works'
import {RoadCrew} from './roadcrew'
import {ticket as diversion} from '../voyage/events'
import {requestDistance} from './onRequest'
import type {YardSlip} from './yardCard'
import {AirRide} from '../bus/airRide'
import {roadInput} from './iron'
import {indexOfService,isPattern,type Pattern} from './patterns'
import {Book} from '../guide/directory'
import {BusPhysics,type Controls} from '../bus/physics'
import type {BusModel} from '../bus/model'
import type {DoorLever,Entrance} from '../bus/stepwells'
import type {Sound} from '../core/audio'
import {Rng,clamp} from '../core/math'
import {datum,District,skies} from './district'
import {obstructed} from './plate'
import {services,alignment,dock,MPH,type Service} from './line'
import {clearCurb} from './layby'
import {allSignals,berth,lights,manifest,run} from './schedule'
import {academy,drive} from './instructor'
import {people,inCrosswalk} from './crossing'
import {Foot} from './foot'
import {ReliefDriver} from './reliefDriver'
import type {Relief} from './relief'
import {SPECIALS} from '../passengers/rules'
import {ShiftNotes,invites} from './notes'
import {Clearance} from './clearance'
import {Driveline} from './driveline'
import {Operation,type MachineState} from './operation'
import {Fleet} from './fleet'
import type {FirstCall} from './firstCall'
import {Meter, type Measure} from './meter'
import {Sightlines} from './sightlines'
import {Junctions} from './signals'
import {Voyage} from '../voyage/through'
import type {Choice,Detour} from '../voyage/events'
import {Saloon} from './coach'

export interface RecordCard {
 turn?:Turn
 slot?:number
 yard?:YardSlip; pattern?:Pattern; code:string; year:number; sky:number; time:number; seed:number
 aboard:number; calls:number; onTime:number; exact:number; missed:number; red:number
 crashes:number; rough:number; speeding:number; tows:number; points:number; visit:string
 stamps?:number; passage?:Detour; plant?:MachineState; start?:number; detail?:Landing[]; metres?:number; reliefMetres?:number; reliefSeconds?:number; layover?:number
 ticket?:Choice; rest?:boolean; note?:'case'|'invite'; collected?:number; caseSolved?:boolean; leaf?:number; favor?:boolean; helped?:boolean; manual?:boolean
}
export const recordKey='waypoint-avenues-v1'
export function readLog():RecordCard[]{
  try{
   const entries=JSON.parse(localStorage.getItem(recordKey)??'[]')
   if(Array.isArray(entries))return entries.filter(q=>q&&(q.pattern===undefined||isPattern(q.pattern))&&['13M','13L','13P'].includes(q.code)&&[0,1,2,3].includes(q.sky)&&Number.isSafeInteger(q.year)&&Number.isSafeInteger(q.points)&&Number.isSafeInteger(q.aboard)&&Number.isSafeInteger(q.time)&&(q.turn===undefined||q.slot===undefined&&validNext(q.turn,services.findIndex(l=>l.code===q.code),q.sky)&&q.manual===q.turn.plant.measured)).slice(0,30)
  }catch{ /* A shift still works on a public terminal. */ }
  return []
}
export type Status='approach'|'loading'|'closing'|'parked'|'curb'|'finished'
export interface Landing {clear?:boolean;miss:boolean;early:number;exact:boolean;gap:number;seconds:number;dwell:number;meter?:Measure}
export class Duty {
 slot?:number
 school?:FirstCall
 readonly voyage:Voyage
 notes
 readonly meter=new Meter()
 readonly suspension=new AirRide(roadInput)
 readonly relief=new ReliefDriver()
 readonly book=new Book(this)
 readonly foot:Foot
 private lastStreetNoise=-1
 private entered=0
 private left=0
 private usedCards=0
 readonly gear=new Driveline()
 readonly clearance=new Clearance(this)
 readonly operation:Operation
 readonly route
 readonly stages
 readonly signals
 readonly sightlines
 readonly walks
 readonly grid
 readonly plan
 readonly timetable
 planned=true
 recovery=true
 readonly bus
 readonly coach
 readonly calls:Landing[]=[]
 boardings
 // Night Album may continue on the same bus after the final call.
 circulate=false
 circuits=0
 // The relief driver may offer another circuit only once the last berth
 // is secure. Keep the ordinary duty intact through the final door seal.
 private extending=false
 get rollingOn(){return this.extending}
 get canStay(){
    return !this.extending&&!this.circulate&&this.index===this.stages&&
      !!this.voyage.performance&&this.foot.sitting&&this.relief.position==='aisle'&&
      !this.relief.exitRequested&&this.relief.atDoor(this)
 }
 stayAboard(){
    if(!this.canStay)return false
    this.extending=true
    return true
 }
 // The log, week and curb checkpoint are settled before resetting the calls.
 extendNight(){
    if(!this.extending||this.active||this.circulate||this.index!==this.stages)return false
    this.extending=false
    this.circulate=true
    this.slot=undefined
    this.turnRound()
    return true
 }
 status:Status='parked'
 index=0
 s=0
 lat=0
 time=0
 // The road moves while Evelyn checks the coach. The public timetable
 // starts on sign-on. Both clocks survive a relief at the curb.
 inspection=0
 get roadTime(){return this.time+this.inspection+this.relief.waiting}
 running=0
 testBrake=false
 testPull=0
 yard?:YardSlip
 turn=0
 pneumatic=0
 setBrake=false
 queued=false
 red=0
 speeding=0
 crashes=0
 rough=0
 tows=0
 visitor=''
 activity=''
 activityTime=0
 flash=''
 flashTime=0
 private displayLine?: readonly [string,string] | 'courtesy'
 get courtesy(){return this.flashTime>0 && this.displayLine==='courtesy'}
 get deskText(){
    if(this.flashTime>0 && this.displayLine!=='courtesy' && !this.relief.operating && this.voyage.performance)return this.displayLine
 }
 report=''
 reportTime=0
 private lastHit=-10
 private lastSway=-10
 readonly works?:WorkOrder
 readonly crew?:RoadCrew
 get postedLimit(){return this.works?.onSite(this.s)?15:25}
 private lastLimit=-10
 private lastRelay=-10
 private blink=0
 private stopRequest=false
 private arrive=0
 private safety?:number
 private readonly rng
 readonly start

 constructor(readonly line:Service,readonly sky:number,readonly seed:number,readonly model:BusModel,
   readonly district:District,readonly fleet:Fleet,private audio:Sound,readonly rest=false,choice:Choice='chance',readonly connection?:Turn){
    this.rng=new Rng(seed+164)
    const listed=skies[sky].hour*3600+this.rng.int(0,11)*300
    this.start=connection?.departure??listed
    district.begin(sky,this.start,seed)
    const r=this.route=alignment(line)
    this.stages=line.calls.length
    this.plan=lights(line,r)
    const incidental=choice==='chance'&&line.pattern==='request'&&!diversion(choice,seed,this.stages).kind&&new Rng(seed^0x181aba).chance(.26)
    if(choice==='works'||incidental){
       this.works=installWorks(r,this.plan,seed)
       if(this.works)this.crew=new RoadCrew(this.works,r,district.scene,district.col)
    }
    this.grid=allSignals(this.plan)
    this.walks=new Map(this.grid.map(l=>[l,people(l,seed,sky===2)]))
    this.boardings=manifest(line,seed,rest?1:0)
    this.timetable=run(line,r,this.boardings,sky)
    this.signals=new Junctions(this.grid,line,r,this.timetable,this.start)
    this.sightlines=new Sightlines(this.signals.root)
    district.scene.add(this.signals.root)
    this.bus=new BusPhysics(r,datum,district.col)
    this.bus.transit=this.gear
    this.bus.airRide=this.suspension
    this.bus.wetness=district.winter?.84:skies[sky].rain?.74:.08
    this.bus.ice=district.winter?.53:0
    this.bus.locked=true
    this.s=r.stops[0];this.lat=dock(r,this.s)
    this.bus.place(this.s,this.lat)
    this.gear.airC=[15,9,4,-3][sky]
    this.model.handover(false)
    this.model.gesture?.clear()
    this.model.damage.reset()
    this.model.finish.begin(skies[sky].rain)
    this.model.cabinLight=true
    this.model.doors=this.model.doorTarget=0
    this.model.setBlind(line.pattern==='limited'?'LIMITED':line.pattern==='request'?'ON REQUEST':line.name.toUpperCase(),line.code)
    this.model.sync(this.bus,.001,0,this.gear);this.model.root.updateMatrixWorld(true)
    this.fleet.reset(r,this.plan,seed,this.walks,sky===2)
    this.foot=new Foot(this,audio)
    this.notes=new ShiftNotes(line,this.boardings,seed,rest)
    this.coach=new Saloon(model,district.scene,r,this.boardings,(paid,ticket)=>{
      if(this.notes.met(ticket)){
        const slip=this.circulate&&!this.operation.detailed
        if(slip)this.notes.identify(this.coach.company.person(ticket).name)
        this.notice(this.notes.question,6.2,slip?'courtesy':undefined)
      }
      this.audio.play(paid?'ticket':'click')
      this.report=this.coach.report
      this.reportTime=.99
    },sky)
    this.coach.expect(0,this.s)
    this.operation=new Operation(this,audio)
    this.voyage=new Voyage(this,choice)
    this.model.indicate(this)

 }
 /** Only used on the direct passenger departure. On duties, training
  * runs and restored routes, every normal boarding rule still applies. */
 startAboard(){
    if(!this.circulate||!this.relief.operating||this.status!=='parked'||this.index||this.calls.length)return
    this.doors()
    if(!this.calls.length)return
    this.coach.openingCall()
    this.coach.weigh(this.bus)
    this.model.stepwells.resume()
 }
 continueFrom(q:Relief){
    if(q.turn&&(!validNext(q.turn,indexOfService(this.line),this.sky)||q.turn.departure!==this.start))return false
    if((q.pattern??'local')!==(this.line.pattern??'local'))return false
    if(q.seats.some(k=>!this.model.seats[k]))return false
    // An old relief carries the timing card issued at sign-on. Never
    // compare calls already made with a later service revision.
    if(!q.planned||!q.recovery){
       this.planned=!!q.planned
       this.recovery=false
       const issued=q.planned?run(this.line,this.route,this.boardings,this.sky,false):run(this.line,this.route)
       this.timetable.splice(0,this.timetable.length,...issued)
       this.signals.reprint(this.timetable,this.start)
    }
    this.yard=q.yard
    this.index=q.index;this.time=q.time;this.inspection=q.inspection??0;this.status='loading'
    this.s=this.stop.s;this.lat=dock(this.route,this.s)
    this.bus.place(this.s,this.lat)
    this.running=q.running??0
    this.relief.metres=q.reliefMetres??0;this.relief.seconds=q.reliefSeconds??0;this.relief.waiting=q.layover??0
    this.fleet.reset(this.route,this.plan,this.seed,this.walks,this.sky===2,this.roadTime)
    this.calls.push(...q.calls)
    this.arrive=this.calls[this.index].seconds
    this.red=q.red;this.rough=q.rough;this.speeding=q.speeding
    this.crashes=q.crashes;this.tows=q.tows;this.gear.psi=q.psi
    const special=this.coach.restore(this.index,this.calls.map(v=>!v.miss),q.seats,this.s)
    const m=this.calls[this.index].meter
    this.entered=this.coach.boardings-(m?.board??0)
    this.left=this.coach.exits-(m?.exit??0)
    this.usedCards=this.coach.tap-(m?.tap??0)
    this.visitor=SPECIALS.find(person=>person.id===special)?.name??''
    this.coach.weigh(this.bus)
    this.model.stepwells.resume(q.entrances)
    this.model.setBlind(this.blind(),this.line.code)
    this.model.sync(this.bus,.016,this.district.sky.night,this.gear)
    this.calls.forEach((v,i)=>{if(!v.miss&&!v.clear)this.notes.docked(i)})
    this.notes.asked=q.asked;this.notes.helped=q.helped
    this.notes.read=q.read;this.notes.answer=q.answer
    if(q.plant)this.operation.restore(q.plant)
    if(q.passage)this.voyage.restore(q.passage)
    this.model.indicate(this)
    this.notice('Back on duty · boarding complete')
    return true
 }
 dispose(){
   this.school?.bay.dispose()
   this.crew?.dispose();this.works?.release()
   this.voyage.dispose();this.operation.dispose();this.foot.dispose();this.coach.dispose();this.sightlines.dispose();this.signals.dispose()
 }
 get lit(){return this.blink>0&&(this.blink% .8<.4)}
 get clock(){return this.start+this.time}
 get stop(){return this.timetable[this.index]}
 // A through station is still a real point on the timetable and trip tape.
 // Only the braking target advances. A missed alighter or requested walk
 // takes precedence over the printed plan.
 private localCall=-1
 get rolling(){
   return this.status==='approach'&&!!this.stop.clear&&!this.coach.waiting&&
     !this.coach.gettingOff&&!this.book.due&&!(this.relief.needsStop&&this.localCall===this.index)
 }
 get tooCloseToCall(){
   return this.rolling&&this.route.delta(this.s,this.stop.s)<requestDistance(this.bus.v,this.bus.wetness>.5)&&!this.gap.can
 }
 askForStop(){
   const late=this.tooCloseToCall
   this.localCall=this.index+Number(late)
   return !late
 }
 get runningTo(){return this.rolling?this.timetable[this.index+1]:this.stop}
 get guidance(){return this.guidanceTo(this.runningTo.s)}
 private guidanceTo(target:number){
   const g=academy(this.route,this.plan,this.s,this.bus,target,this.roadTime)
   const taxi=this.fleet.ranks.read(this.s,this.lat,this.bus.wetness>.5)
   if(taxi)g.safe=Math.min(g.safe,taxi.safe)
   return {...g,taxi:taxi&&taxi.room<g.near+1?taxi:undefined}
 }
 get gap(){
    const g=berth(this.route,this.bus,this.stop.s)
    const blocked=g.aligned && obstructed(this.route,this.stop.s,this.bus,this.operation.access)
    if(blocked)g.can=g.exact=false
    return {...g,blocked}
 }
 get exact(){return this.calls.filter(x=>x.exact).length}
 get missed(){return this.calls.filter(x=>x.miss).length}
 // Early arrival can always be corrected by waiting with doors open.
 get served(){return this.calls.reduce((n,v)=>n+Number(!v.clear),0)}
 get timely(){return this.calls.filter((x,i)=>!x.clear&&!x.miss&&x.early>=-80&&(x.early-x.dwell<=35||i===this.stages)).length}
 get holdUntil(){return this.index===this.stages?0:Math.max(0,Math.ceil(this.stop.due-this.time-35))}
 get active(){return this.status!=='finished'}
 get parked(){
   if(this.status==='curb')return this.model.stepwells.front>.99&&this.model.stepwells.settled&&this.bus.locked
   return (this.status==='loading'&&this.coach.clear&&!this.operation.edge&&this.model.doors>.97&&this.model.stepwells.settled)||this.status==='parked'||this.status==='approach'&&this.setBrake&&this.gap.can}
 get requested(){return this.stopRequest||this.status==='approach'&&this.relief.needsStop&&!this.rolling}
 get points(){
   const calls=this.served
   const penalty=(this.missed*54+(calls-this.timely)*12+(calls-this.exact)*11)/Math.max(1,calls)
   return Math.round(clamp(100-penalty-10*this.red-this.rough*1.1-this.crashes*12-this.speeding*.18-this.tows*4,0,100))
 }
 score():RecordCard{
   const {seed,sky,exact,missed,red,rough,crashes,tows,points}=this
   return {turn:this.connection,slot:this.slot,yard:this.yard,pattern:this.line.pattern,manual:this.operation.detailed,rest:this.rest,ticket:this.voyage.choice,stamps:this.voyage.choice==='tour'?this.voyage.marks:undefined,passage:this.voyage.age?this.voyage.plan.kind??undefined:undefined,plant:this.operation.snapshot(),code:this.line.code,start:this.start,detail:this.calls.map(x=>({...x})),year:Date.now(),seed,sky,exact,missed,red,rough,crashes,tows,points,aboard:this.coach.boardings,calls:this.calls.length,onTime:this.timely,speeding:Math.round(this.speeding),visit:this.visitor,time:Math.round(this.time),
      metres:Math.round(this.running),reliefMetres:Math.round(this.relief.metres),reliefSeconds:Math.round(this.relief.seconds),layover:Math.round(this.relief.waiting),
      note:this.notes.discovered&&this.notes.kind!=='quiet'?this.notes.kind:undefined,
      leaf:invites.indexOf(this.notes.story),collected:this.notes.clues,caseSolved:this.notes.solved,favor:this.notes.asked,helped:this.notes.helped}
 }
 notice(message:string,seconds=3,displayLine?:readonly [string,string] | 'courtesy'){
    this.flash=message;this.flashTime=seconds;this.displayLine=displayLine
 }
 hold(){
    if(this.status!=='approach')return this.notice('Door interlock engaged')
    if(Math.abs(this.bus.v)>.16||Math.abs(this.bus.spin)>.048)return this.notice('Stop before setting the parking brake',2,['STOP','TO PARK'])
    if(this.setBrake&&!this.operation.release())return
    this.setBrake=!this.setBrake
    this.audio.play(this.setBrake?'airbrake':'relay')
    this.notice(this.setBrake?'Parking brake set':'Parking brake released',1.6,['PARK',this.setBrake?'SET':'RELEASED'])
 }
 // Doors may be worked singly at a stop. The master switch honors
 // a waiting passenger before it arms any automatic closing command.
 get lockedStep():Entrance|undefined {
    if(this.status!=='loading')return
    const w=this.model.stepwells
    if(!w.frontTarget&&(this.coach.frontBusy||this.operation.edge||!this.operation.ready))return 'front'
    if(!w.rearTarget&&this.coach.rearExits)return 'rear'
 }
 get stepRequest(){
    return this.lockedStep==='front'?'Front door requested':'Rear door requested'
 }
 private valve(which:DoorLever,open:boolean){
    const charge=this.model.stepwells.set(which,+open)
    if(!charge)return
    this.gear.door(charge)
    this.audio.play('door',open)
 }
 // A personal stop on a straight avenue is independent of the next
 // scheduled call. No alighting queue, new fares, or punched tickets.
 get canPullIn(){
    return !!this.voyage.performance&&this.status==='approach'&&!this.operation.detailed&&
       !this.school?.live&&this.voyage.canLeave&&!this.operation.edge&&this.model.stepwells.sealed
 }
 private pullIn(){
    if(!this.canPullIn||(this.relief.operating&&!this.relief.needsStop))return false
    if(!clearCurb(this,this.s,this.bus.z)||!berth(this.route,this.bus,this.s).can||!this.foot.walk.landing())return false
    this.status='curb'
    this.queued=false
    this.bus.locked=true
    this.setBrake=false
    this.pneumatic=.47
    this.audio.play('airbrake')
    this.valve('front',true)
    this.flashTime=0
    return true
 }
 doors(which:DoorLever='both'){
    if(!this.active||this.relief.position==='street'||this.foot.crossingStep)return
    const w=this.model.stepwells
    if(this.status==='curb'){
      if(which==='rear'||(w.frontTarget&&this.relief.needsStop))return
      this.valve('front',!w.frontTarget)
      this.pneumatic=.47
      return
    }
    if(this.status==='closing'){
      // A single handle reverses the doors in the safety interval.
      // Keep the same signed call, counters, passenger queue and clock.
      if(which==='both')return
      this.valve(which,true)
      this.status='loading'
      this.queued=false
      this.flashTime=0
      return
    }
    if(this.status==='loading'){
      const demand=this.lockedStep
      if(which==='both'&&!demand){this.queued=!this.queued;return}
      const side=which==='both'?demand!:which
      const front=side==='front'
      this.queued=false
      if(!(front?w.frontTarget:w.rearTarget)){
        if(this.gear.warning)return this.notice('Allow air pressure to build')
        this.valve(side,true)
        this.flashTime=0
        return
      }
      if(front&&(this.operation.edge||!this.operation.ready))return this.notice('Clear the plate and raise the bus first')
      if(front?this.coach.frontBusy:this.coach.rearExits>0)return this.notice(front?'Front step occupied':'Rear step occupied',1.52)
      if(!(front?w.rearTarget:w.frontTarget)){
        if(demand)return this.notice(this.stepRequest)
        if(!this.operation.canClose)return this.notice('Wait for the aisle to clear')
        this.close()
      }else this.valve(side,false)
      return
    }
    if(!this.voyage.moored)return this.notice('Stepwell draining · hold the brake',1.43)
    if(this.operation.waiting)return this.notice('Start the engine and check the service brake')
    if(this.gear.warning||this.gear.spring)return this.notice('Allow air pressure to build')
    const g=this.gap
    if(!g.can){
      if(Math.abs(this.bus.v)>.115)return this.notice('Stop completely before opening',2.2,['BRAKE','TO OPEN'])
      if(which!=='rear'&&this.pullIn())return
      if(which!=='rear' && !this.relief.operating && this.canPullIn && Math.abs(g.longitudinal)>=4.75){
        if(!clearCurb(this,this.s,this.bus.z))return this.notice('Keep the crossing clear · EXIT requests a safe stop',2.5,['NO STOP','TRY EXIT'])
        if(!berth(this.route,this.bus,this.s).can)return this.notice('Draw parallel and closer to the curb',2.5,['ALIGN','TO CURB'])
        return this.notice('No clear landing · EXIT requests a safe stop',2.5,['NO ROOM','TRY EXIT'])
      }
      if(g.blocked)return this.notice(this.operation.access?'Plate blocked · ease ahead until clear':'Door blocked · ease ahead until clear')
      if(Math.abs(g.longitudinal)>4.75)return this.notice(g.longitudinal>0?'Pull up to the stop pole':'Ease back to the pole or call recovery')
      return this.notice('Keep both doors parallel and within 3 ft of the curb',2.5,['ALIGN','TO CURB'])
    }
    this.status='loading'
    if(!this.operation.detailed)this.setBrake=false
    this.queued=false
    this.bus.locked=true
    this.audio.play('airbrake')
    this.valve(which,true)
    this.entered=this.coach.boardings;this.left=this.coach.exits;this.usedCards=this.coach.tap
    this.calls.push({miss:false,meter:this.meter.arrive(),early:this.stop.due-this.time,exact:g.exact,gap:g.f,seconds:this.time,dwell:0})
    this.coach.open(this.index)
    this.stopRequest=false
    this.arrive=this.time
    this.flashTime=0
    this.school?.arrive()
    this.turn=0
    this.activity=''
    // A single thread of paper clues per duty. The discovery is made
    // on boarding and waits in the tray until the driver has time.
    if(this.notes.docked(this.index)){
       this.activity=this.notes.head
       this.activityTime=5
       this.audio.play('ticket')
    }
 }
 private close(){
    this.valve('both',false)
    this.status='closing';this.queued=false
    this.flashTime=0
    this.pneumatic=.47
 }
 private blind(){
   const up=this.stop.stop.uptown
   if(this.line.pattern==='request')return up?'MADISON REQ':'FIFTH REQ'
   return this.line.pattern==='limited'?up?'MADISON LTD':'FIFTH LTD':up?'MADISON AV':'FIFTH AV'
 }
 // The first and last call share one pole. Reprint the timetable relative
 // to the running clock, preserving weather, air, passengers' chairs and cab.
 private turnRound(){
    this.circuits++
    const seed=(this.seed+7919*this.circuits)&0x7fffffff
    this.boardings=manifest(this.line,seed,this.circuits%2)
    this.notes=new ShiftNotes(this.line,this.boardings,seed,!!(this.circuits%2))
    this.coach.turnRound(this.boardings)
    this.planned=this.recovery=true
    const schedule=run(this.line,this.route,this.boardings,this.sky)
    for(const stage of schedule)stage.due+=this.time
    this.timetable.splice(0,this.timetable.length,...schedule)
    this.signals.reprint(this.timetable,this.start)
    this.calls.length=0
    this.index=0
    this.status='parked'
    this.localCall=-1
    this.queued=this.stopRequest=false
    this.visitor=this.activity=this.report=''
    this.activityTime=this.reportTime=0
    this.model.setBlind(this.line.name.toUpperCase(),this.line.code)
    this.coach.expect(0,this.stop.s)
    this.notice(this.line.code+' · Circuit '+(this.circuits+1)+' · '+this.stop.stop.name,3)
 }
 private next(signal=true){
    this.status='approach'
    this.stopRequest=false
    this.index++
    this.coach.expect(this.index,this.stop.s)
    this.model.setBlind(this.index===this.stages?'LAST STOP':this.blind(),this.line.code)
    if(signal){this.turn=-1;this.blink=4.8}
 }
 recover(){
   if(this.school?.live){
      if(Math.abs(this.bus.v)>.12)return this.notice('Stop before restarting the exercise')
      this.fleet.recover(this.bus)
      this.school.begin()
      return
   }
   if(!this.active||this.status!=='approach')return this.notice('Finish boarding first')
   const r=this.route
   const delta=r.delta(this.s,this.stop.s)
   const moved=this.fleet.recover(this.bus)
   const back=delta<0?this.stop.s:Math.min(0,delta-14)+this.s
   this.s=r.wrap(this.works&&Math.abs(this.works.progress(back))<72?this.works.mid-78:back)
   this.lat=dock(r,this.s)
   this.bus.place(this.s,this.lat)
   this.setBrake=false
   this.tows++
   this.notice(moved?'Lane cleared · recovery logged':'Returned to the lane · recovery logged')
 }
 signal(direction:number){
    this.turn=this.turn===direction?0:direction
    this.blink=7.6
    this.audio.play('relay')
 }
 private approach(human:Controls,dt:number,steering:boolean,training:boolean){
   const b=this.bus
   const curb=this.relief.landing
   const call=this.runningTo.s
   const adv=this.guidanceTo(curb??call)
   const scheduled=curb===undefined?adv.remaining:this.route.delta(this.s,call)
   const g=this.gear
   if(this.operation.detailed){
     steering=steering&&g.range==='D'
     training=training&&g.range==='D'
     if(human.reverse)human={...human,reverse:0,throttle:0,brake:human.brake*.395}
   }
   // A stop pole can line up with the plate when the original mark
   // is just behind us. Permit assisted inching only while blocked.
   // Obstacles and the driver's own braking remain downstream.
   if(training&&adv.remaining<-.78&&adv.remaining> -4.39&&!adv.wait&&this.gap.blocked)adv.safe=.53
   if(this.fleet.incident.bodies.size&&b.v>=-.08&&!human.reverse){
     const room=this.fleet.incident.clearance(b,b.hx,b.hz)
     if(room<40){
       const coast=Math.max(0,room-2.21)
       adv.safe=Math.min(adv.safe,Math.sqrt((b.wetness>.6?2.71:3.08)*coast),1.52*coast)
       if(room<14||adv.safe<b.v)this.notice(this.relief.operating?'Obstruction · Mr. March is braking':'Obstruction ahead · R for road service',.29)
     }
   }
   b.locked=this.setBrake||this.operation.edge||g.spring&&Math.abs(b.v)<.14
   const carry=this.circulate&&!this.operation.detailed&&!this.relief.operating
   const controls=drive(b,this.route,this.s,curb??call,human,adv,steering,training,carry)
   // Last-resort intervention for a person in the street. The driver's
   // service brake remains in charge outside the emergency envelope.
   if(this.safety!==undefined&&(this.safety!==adv.signal.s||adv.color!=='red'))this.safety=undefined
   if(adv.color==='red'&&adv.wait&&!human.reverse&&g.range!=='R'&&(this.safety!==undefined||b.v>.1&&adv.distance<.39*b.v+b.v*b.v/7.88+1.15)){
     const paths=this.walks.get(adv.signal)!
     if(this.safety!==undefined||inCrosswalk(adv.signal,this.roadTime,paths)||inCrosswalk(adv.signal,this.roadTime+1.85,paths)){
       this.safety=adv.signal.s
       controls.throttle=0;controls.reverse=0;controls.brake=1
       this.notice('Crosswalk occupied · emergency brake',1.94)
     }
   }
   this.clearance.step(dt,human,controls)
   if(g.spring){
     controls.throttle=0;controls.brake=1;controls.reverse=0
   }else controls.throttle*=g.ratio
   b.update(dt,controls)
   this.meter.sample(dt,b.v,b.gLong,b.gLat,adv.wait&&adv.distance<15,steering,training,this.relief.operating,b.throttle,g.cylinder/85,this.postedLimit)
   const q=this.route.project(b.x,b.z)
   const ds=this.route.delta(this.s,q.s)
   this.s=q.s;this.lat=q.lat
   this.running+=Math.abs(b.v)*dt
   if(ds>=0&&ds>adv.distance&&adv.color==='red'&&ds<2){
      this.red++
      this.notice('Red light · stop before the crosswalk')
      this.audio.play('fine')
   }
   if(Math.abs(b.v)*MPH>this.postedLimit+.5){
      this.speeding+=dt
      if(this.time>this.lastLimit+8){this.notice('Speed limit · '+this.postedLimit+' mph',2);this.lastLimit=this.time}
   }
   if((Math.abs(b.gLat)>3.05||b.gLong< -3.38)&&this.time>this.lastSway+3.5){
      this.lastSway=this.time;this.rough++
      this.notice('Ease off · passengers jolted',1.9)
   }
   if(this.coach.gettingOff&&!this.stopRequest&&scheduled<118&&scheduled>0){
      this.stopRequest=true
      if(this.time>this.lastRelay+3){this.lastRelay=this.time;this.audio.play('click')}
   }
   if(steering&&this.works&&ds>0&&ds<2){
      const p=this.works.progress(this.s)
      if(p>=-81&&p-ds< -81&&this.turn!==-1)this.signal(-1)
      if(p>=18&&p-ds<18&&this.turn!==1)this.signal(1)
   }
   // At walking speed a safe request can start inside the normal signal
   // window. Indicate before steering in, even on that shorter approach.
   if(steering&&adv.remaining<31&&adv.remaining>(curb===undefined?23:9)&&this.turn===0)this.signal(1)
   const left=this.route.delta(q.s,this.stop.s)
   if(this.rolling&&left<=0){
      this.calls.push({clear:true,miss:false,meter:{...this.meter.arrive(),load:this.coach.seated},early:this.stop.due-this.time,exact:false,seconds:this.time,gap:0,dwell:0})
      this.next(false)
      return
   }
   if(left< -19&&scheduled<0&&this.index<this.stages){
      this.calls.push({miss:true,meter:{...this.meter.arrive(),load:this.coach.seated},early:this.stop.due-this.time,exact:false,seconds:this.time,gap:0,dwell:0})
      // Those on the sidewalk disperse. People aboard stay until the next call.
      this.coach.bypass()
      this.next()
      this.notice('Missed stop · serve riders at the next stop',4)
   }
 }
 step(dt:number,human:Controls,steering:boolean,training:boolean,small:boolean,reduced:boolean,checking=false){
   if(!this.active)return
   const b=this.bus
   const driving=this.relief.operating&&!checking
   if(driving&&this.school?.live)this.school.end()
   if(this.school?.live)steering=training=false
   this.voyage.before(dt,reduced)
   this.operation.prepare(dt,human,driving,checking)
   if(driving){
     human=this.operation.reliefReady?this.relief.step(this,dt):{steer:0,throttle:0,brake:.62}
     steering=training=true
   }
   if(checking||this.operation.stand||this.school?.live)this.inspection+=dt
   else if(this.relief.layover(this))this.relief.waiting+=dt
   else this.time+=dt
   this.flashTime-=dt;this.reportTime-=dt;this.activityTime-=dt
   const lit=this.lit
   this.blink-=dt
   if(!lit&&this.lit&&this.turn)this.audio.play('relay')
   if(this.blink<=0)this.turn=0
   this.coach.weigh(b)
   if(this.status==='approach')this.approach(human,dt,steering,training)
   else{
      b.locked=true
      // The door interlock holds the vehicle, but a seated driver can
      // still wind the wheel before the doors close and observe the rack.
      b.update(dt,{throttle:0,brake:1,steer:checking?0:human.steer,wheel:checking?undefined:human.wheel})
   }
   if(this.school?.live)this.school.step(dt,reduced)
   else if(this.school?.bay.root.visible&&this.index>0&&this.route.delta(this.timetable[0].s,this.s)>115)this.school.bay.root.visible=false
   if(driving)this.relief.metres+=Math.abs(b.v)*dt
   const springs=this.suspension
   const grip=this.voyage.landscape.substituted?0:1-(b.keel?.share??0)
   springs.update(b,dt,reduced,grip)
   if(springs.impact&&!(this.foot.walk.active&&!this.foot.walk.inside))
      this.audio.joint(springs.impact,springs.rear)
   const compressor=this.gear.compressor
   const pull=checking&&b.locked&&this.setBrake?this.testPull:0
   if(pull)this.gear.effort(dt,0,b.mass,b.wetness,pull,0,false)
   this.gear.update(dt,b.v,pull||b.throttle,this.testBrake?1:b.locked?this.operation.airService:b.brake,b.backing)
   if(this.operation.cranking)this.gear.rpm=195+Math.sin(this.roadTime*32)*29
   if(compressor&&!this.gear.compressor)this.audio.play('airbrake')
   const walker=this.foot.walk
   this.fleet.step(b,this.s,this.lat,this.roadTime,dt,walker.active&&!walker.inside?walker:undefined,!this.voyage.visitors,
     this.operation.hazards||this.status!=='approach'?0:this.turn)
   if(this.fleet.collateral.length){
     const hits=this.fleet.collateral
     const broke=walker.collateral(hits,reduced)
     const ear=walker.active?walker:b
     if(this.roadTime-this.lastStreetNoise>.18){
       let loud=0,surface='car'
       for(const hit of hits){
         const closing=hit.closing*clamp(1-Math.hypot(ear.x-hit.x,ear.z-hit.z)/52,0,1)
         if(closing>loud){loud=closing;surface=hit.surface??'car'}
       }
       if(loud>1.35){
         this.lastStreetNoise=this.roadTime
         this.audio.impact(surface,loud,broke)
       }
     }
   }
   for(const hit of b.hits){
     this.model.damage.hit(hit,b.yaw)
     if(hit.severity<.63||this.time<this.lastHit+.9)continue
     this.crashes++;this.lastHit=this.time
     this.audio.impact(hit.surface,hit.closing,hit.broken)
     this.notice('Contact · check clearance',2)
   }
   this.district.update(b,dt,this.roadTime,small,reduced,this.foot.walk.active?this.foot.walk:b)
   if(this.crew?.step(this.roadTime,dt,b,reduced)){
      this.audio.fx('bump',.84)
      this.rough++
      this.notice('Clipped a marker · give the crew room',2)
   }
   this.voyage.view(dt,small,reduced)
   if(!this.voyage.landscape.substituted&&this.district.pigeons.step(b,this.roadTime,reduced,walker.active?walker:b))this.audio.fx('flap',.92)
   const op=this.operation
   const falling=this.voyage.falling
   this.model.windshield.update(this.roadTime,falling==='rain'||falling==='snow',reduced,
      this.relief.operating?1:op.wiper,this.voyage.precip,falling==='snow',!!this.voyage.performance)
   this.model.windshield.demister(op.air.film,op.air.demand,this.district.sky.night)
   this.model.handover(this.relief.operating)
   this.model.sync(b,dt,this.district.sky.night,this.gear)
   this.model.indicate(this)
   if(this.status==='loading')this.model.root.updateMatrixWorld(true)
   this.operation.plate.update(this.operation.ramp,this.route)
   const reader=this.coach.reader,held=reader.active
   this.coach.checkTickets=op.detailed
   reader.step(dt,this.relief.operating)
   this.coach.company.context.song=this.voyage.performance?.frame
   this.coach.company.context.display=this.voyage.performance?.worlds.outing?.display
   this.coach.step(b,dt,this.roadTime,this.status==='loading'&&op.ready)
   if(!held&&reader.active)this.audio.play('relay')
   this.model.farePause(!!reader.active,this.roadTime,reduced)
   if(this.status==='loading'){
     const stop=this.calls.at(-1)!
     stop.dwell=this.time-this.arrive
     if(stop.meter){
       const m=stop.meter
       m.board=this.coach.boardings-this.entered
       m.tap=this.coach.tap-this.usedCards
       if(reader.record)m.check=reader.record
       m.exit=this.coach.exits-this.left
       m.load=this.coach.boardings-this.coach.exits
     }
     if(this.queued&&!this.foot.crossingStep&&this.model.stepwells.settled&&this.operation.canClose)this.close()
   }else if(this.status==='curb'&&this.model.stepwells.sealed){
     this.pneumatic-=dt
     if(this.pneumatic<=0){
       this.audio.play('relay')
       this.status='approach'
     }
   }else if(this.status==='closing'&&this.model.stepwells.sealed){
     this.pneumatic-=dt
     if(this.pneumatic<=0){
       this.audio.play('relay')
       if(this.index===this.stages){
         if(this.circulate)this.turnRound()
         else this.status='finished'
         return
       }
       this.next()
       const visitor=this.coach.reveal()
       if(visitor){
         this.visitor=visitor.name
         this.activity='An unfamiliar face in the passenger mirror.'
         this.activityTime=11
       }
     }
   }
 }
}
