import * as T from 'three'
import {aisleOrigin,walkFloor} from '../album/stereo/mount'
import type { WalkPose } from '../arcade'
import {durations,envelopes} from '../company/recordings'
import {prefs} from '../core/preferences'
import {BusModel} from '../bus/model'
import type {Controls} from '../bus/physics'
import {roofEye} from '../bus/cockpit'
import {AisleMirror} from './visor'
import {clamp,smooth} from '../core/math'
import type {Hud} from '../ui/hud'
import type {Sound} from '../core/audio'
import type {Input} from '../core/input'
import {canvasTap} from '../core/tap'
import type {Setting} from '../core/profile'
import type {Game} from '../game'
import type {Journey} from '../story/journey'
import {desk,shiftReceipt} from './weekBook'
import {Week,week,isSlot,validSlot} from './roster'
import {chart,mayRepeat} from './tape'
import {csv,recordable} from './meter'
import {takeHome} from '../core/takeHome'
import {circuitKeys} from './operation'
import {FirstCall} from './firstCall'
import {briefing} from './briefing'
import {wheelBrief} from './wheelDrill'
import {Check} from './check'
import {Yard} from './yard'
import {Clip} from './clip'
import {printDocket} from './docket'
import {Cab} from './cab'
import {Validator} from './validator'
import {Stance} from './stance'
import {cabLens,deckDrop} from './seating'
import {Fitting} from './fitting'
import {NightService} from '../album/night'
import {Palm} from './palm'
import {Console} from './console'
import {District,skies} from './district'
import {TripCamera,photoLocation} from './tripCamera'
import {followEye} from '../borough/follow'
import {FilmRoll} from './filmRoll'
import {tickets as names} from '../voyage/events'
import {saveTicket} from './memento'
import {second,restart,type Turn} from './interline'
import {Duty,readLog,recordKey} from './duty'
import {readRelief,keepDuty,settleDuty,type Relief} from './relief'
import {history,packet,recall} from './filing'
import type {ShiftNotes} from './notes'
import {PublicAddress} from './publicAddress'
import {Flashers} from './flashers'
import {Fleet} from './fleet'
import {Neighbors} from './neighbors'
import {services} from './line'
import {patterned,isPattern,type Pattern,indexOfService} from './patterns'
import {isChoice,type Choice} from '../voyage/events'
import {Platforms} from './platforms'
import {button,dispatch,review,board,riderPass,clock} from './sheet'

class Street {
 readonly clip:Clip
 readonly flashers:Flashers
 readonly camera=new T.PerspectiveCamera(76,1,.069,1900)
 readonly validator:Validator
 readonly console:Console
 readonly visor:AisleMirror
 readonly mirror=new T.PerspectiveCamera(40,3.3,.11,43)
 constructor(road:HTMLElement,readonly district:District,readonly fleet:Fleet,readonly model:BusModel,
     readonly neighbors:Neighbors,readonly platforms:Platforms){
   this.clip=new Clip(model.body)
   this.flashers=new Flashers(model.body)
   this.validator=new Validator(model.body)
   this.console=new Console(this.model,this.camera,road)
   this.visor=new AisleMirror(this.model.body, this.model.visorPrint)
   this.district.scene.add(this.model.root,this.fleet.group,this.neighbors.group,this.platforms.group)
   this.district.packing.transit(this.model.root)
   this.district.packing.transit(this.fleet.group)
   for(const m of this.fleet.group.children)if(m instanceof T.InstancedMesh)this.district.batches.add(m)
   this.model.body.add(this.mirror)
 }
}

// Build the city in short stretches. Until Play, nothing reads a route,
// touches the cab controls, advances traffic, or starts an audio clock.
function* layOut(){
  const district=yield* District.assemble()
  yield 'traffic'
  const fleet=new Fleet(district.col)
  yield 'riders'
  const neighbors=new Neighbors()
  yield 'stops'
  const platforms=new Platforms(district.col)
  // The full articulated coach is one indivisible job. Leave it under
  // the punched ticket so it cannot stall the moving station backdrop.
  return (road:HTMLElement)=>new Street(road,district,fleet,new BusModel(true),neighbors,platforms)
}

import {GuidePage,guidePage} from '../guide/page'
type Page='viewfinder'|'roster'|'stance'|'trace'|'guide'|'rig'|'history'|'archive'|'packet'|'dispatch'|'driving'|'overview'|'timetable'|'controls'|'home'|'leave'|'inside'
const directions=['Driver’s seat','Follow','Curbside','Passenger view']
export class Manhattan {
 check?:Check|Yard
 street?:Street
 private construction?:ReturnType<typeof layOut>
 private staged?:(road:HTMLElement)=>Street
 get prepared(){return !!(this.street||this.staged)}
 prepareStreet(){
   if(this.prepared)return true
   const piece=(this.construction??=layOut()).next()
   if(!piece.done)return false
   this.staged=piece.value
   this.construction=undefined
   return true
 }
 private openRoad(){
   if(this.street)return this.street
   while(!this.staged)this.prepareStreet()
   const street=this.staged(this.cab.road)
   this.staged=undefined
   return street
 }
 duty?:Duty
 page:Page='home'
 view=0
 steering=true
 // A new driver on the through service can learn each halt before
 // taking the brake. Respect any explicit choice in either direction.
 private pedalChoice?:boolean
 get training(){return this.pedalChoice??(!!this.duty?.circulate||this.settings.touch)}
 set training(on:boolean){this.pedalChoice=on}
 choice:Choice='chance'
 pattern:Pattern='local'
 private picking=false
 private teaching:false|'wheel'|'curb'=false
 private choosingSeat=false
 readonly album=new FilmRoll()
 readonly night:NightService
 finder?:TripCamera
 photo?:{view:HTMLCanvasElement;capture:()=>HTMLCanvasElement;eco:()=>boolean}
 selected=0
 sky=0
 readonly log=readLog()
 requests=true
 onRecord?:()=>void
 hasSheet=()=>false
 onBoard(key:string,walk?:'free'|'guided'):void{
    if(!this.live||!this.duty)return
    if (key === 'timetable') {this.act('timetable');return}
    // A record can also be playing on an ordinary, scheduled duty.
    if(!this.duty.circulate&&!(key==='arcade'&&this.night.active))return
    if(key==='arcade'){
       const rear=this.night.saloon?.cabinets.stereo
       if(!rear||!this.street||!this.night.active)return
       const d=this.duty
       const pose:WalkPose=rear.departure(this.street.camera)
       if(!d.foot.sitting&&d.relief.operating&&!d.foot.walk.active) {
          pose.x=-d.foot.x;pose.z=aisleOrigin-d.foot.z;pose.y=d.foot.y-walkFloor
          pose.yaw=d.foot.yaw-Math.PI;pose.pitch=d.foot.pitch
          if(walk&&d.foot.z>4.25){
            pose.stride=d.foot.strideAtRear
            pose.strolling=walk==='guided'
          }
       }else if(!rear.ready){
          // Follow the same row and path as a walk from the front seat.
          // The welcome camera must never carry us over the passengers.
          if(!d.relief.operating||!d.foot.sitting)return
          this.standInAisle()
          this.input.handOff()
          this.night.returnWalk?.begin('rear')
          return
       }
       this.input.throughAisle(()=>{
          this.crossing=pose
          this.act('rear')
          this.crossing=undefined
       })
    }else if(key==='rear')this.act(key)
    else if(key==='options')this.hud.onOptions()
    else if(key==='keys')this.hud.onControls()
    else if(key==='passport')this.hud.onPassport()
 }
 readonly week=new Week()
 private crossing?:WalkPose
 returnThroughAisle(p:WalkPose){
    if(this.page!=='inside'||!this.duty)return
    this.duty.foot.atRear(-p.x,aisleOrigin-p.z,p.yaw+Math.PI,p.pitch,walkFloor+p.y,p.fov,p.stride)
    this.input.onFoot=true
    this.view=3
    this.resume()
    if(p.goal==='seat')this.night.resumeWindow()
    if(p.goal==='wheel')this.night.walkBack()
    if(p.goal==='stop'&&!this.duty.relief.exitRequested)this.act('exit')
 }
 private turn=0
 private read=0
 private pa=new PublicAddress()
 private planned=0
 private recovered?:ShiftNotes
 private archiveIndex=-1
 private recordIndex=-1
 private recorded=0
 private saved=false
 private minimal=false
 private lastView=-1
 private atlas?:GuidePage
 readonly sight=new Stance()
 private readonly fit=new Fitting()
 private readonly palm=new Palm(()=>{
    if(!this.live||!this.street||!this.duty||this.duty.relief.operating||this.check||this.view!==0)return
    return {wheel:this.duty.model.wheel,cam:this.street.camera,angle:this.duty.bus.steer,console:this.street.console,reader:this.street.validator,duty:this.duty}
 },key=>this.act(key))
 private glance=0
 private readonly ear=new T.Vector3()
 private readonly skyEye=new T.Vector3()
 private readonly target=new T.Vector3()
 private readonly offset=new T.Vector3()
 private get settings(){return this.game.profile.settings}
 constructor(readonly cab:Cab,private game:Game,private hud:Hud,private input:Input,private sound:Sound,
    private journey:Journey,private toggle:(key:Setting)=>void,private refresh:()=>void){
   this.night=new NightService(this,sound)
   input.canWalk=()=>!!this.duty?.relief.operating&&!this.night.stereo?.open&&!this.night.rail?.expanded&&
     !this.finder&&!this.hasSheet()&&(this.live||(this.page==='inside'&&!!this.journey.arcade&&!this.journey.arcade.reading.active&&!this.journey.paused))
   input.surface=this.palm
   cab.root.addEventListener('click',event=>{
     const el=(event.target as Element).closest<HTMLButtonElement>('button[data-city]')
     if(!el||el.closest('[hidden]'))return
     el.blur()
     this.act(el.dataset.city!)
   })
   addEventListener('gamepaddisconnected',event=>{
     if(!this.fit.kit?.has(event.gamepad.index))return
     this.fit.lost()
     if(this.page==='rig'||(this.live&&!this.duty?.relief.operating))this.pause('rig')
   })
   this.steering=this.settings.assist
   try{
     const opts=JSON.parse(localStorage.getItem('waypoint-driver-v1')??'null')
     if(opts&&typeof opts.wheel==='boolean'&&typeof opts.pedal==='boolean'){
        this.training=opts.pedal;this.steering=opts.wheel
        if(typeof opts.requests==='boolean')this.requests=opts.requests
        if(services[Number(opts.line)])this.selected=Number(opts.line)
        if(skies[Number(opts.sky)])this.sky=Number(opts.sky)
     }
   }catch{ /* use defaults */ }
 }
 get active(){return this.page!=='home'&&this.page!=='inside'}
 get live(){return this.page==='driving'}
 get small(){return this.settings.touch||this.settings.eco||innerWidth<760}
 songMute(){this.toggle('muted')}
 releaseControls(){
   this.palm.clear()
   this.input.clear()
   if(this.page==='inside')this.journey.arcade?.restoreGaze()
 }
 finishHandover(){
    if(!this.duty||!this.live||!this.duty.foot.take())return
    this.input.handOff()
    this.input.resetLook()
    this.glance=0
    this.input.onFoot=false
    this.view=0
 }
 standInAisle(){
    const rear=this.night.saloon?.cabinets.stereo
    if(!rear?.showing||!this.duty||!this.street)return
    const at=rear.departure(this.street.camera)
    this.duty.foot.atRear(-at.x,aisleOrigin-at.z,at.yaw+Math.PI,at.pitch,at.y+walkFloor,at.fov)
    this.input.onFoot=true
    rear.dismiss()
 }
 /** Dragging to look wins over pressing a button. A tap on the rear
  * threshold picks the same three-dimensional scene as the walker. */
 listenOn(canvas:HTMLCanvasElement) {
   const commit=canvasTap(canvas)
   const onGlass=(e:PointerEvent) => {
      const s=this.street, d=this.duty
      if(!this.live||!s||!d||this.minimal||this.finder||this.check||this.night.stereo?.open||this.night.rail?.expanded||
          (!d.relief.operating&&this.view!==0)||
          (this.night.saloon?.film.cutaway&&!this.night.saloon.cabinets.stereo.showing))return false
      const cabin=this.night.saloon?.cabinets
      if(s.console.busy){
        // The red plunger above the instrument bank is still in reach
        // when leaning in. The panel handles the other switches itself.
        if(s.console.side===-1&&s.console.rack.through&&!d.relief.operating){
          const key=cabin?.buttons.hit(d,s.camera,e.clientX,e.clientY)
          if(typeof key==='object'&&'kind' in key&&key.kind==='alight')return key
        }
        return false
      }
      if(!d.relief.operating){
        if(Math.abs(d.bus.v)<=.115&&s.visor.mail(s.camera,e.clientX,e.clientY))return 'letter' as const
        if(s.visor.hit(s.camera,e.clientX,e.clientY))return 'visor' as const
      }
      const focus=this.night.saloon?.focus(s.camera,e.clientX,e.clientY)
      if(focus&&focus!=='window')return focus
      const item=cabin?.buttons.hit(d,s.camera,e.clientX,e.clientY)
      if(focus&&!(typeof item==='object'&&'cord' in item))return focus
      if(item!==undefined)return item
      if (!d.relief.operating && s.console.box.call(d,s.camera,e.clientX,e.clientY))return 'remind' as const
      if (!d.relief.operating && s.console.box.invites(d,s.camera,e.clientX,e.clientY))
        return cabin?.buttons.pads.find(p=>p.kind==='door')
      if(!d.foot.walk.active)return cabin?.hit(s.camera,e.clientX,e.clientY)
   }
   let finger:PointerEvent|undefined
   type Paper=import('../album/saloon/pocket').Paper
   const paper=(hit:Paper)=>{
     const cabin=this.night.saloon
     if(!cabin||!this.live||this.night.stereo?.open)return
     const punch=cabin.transfer(hit)
     this.sound.fx(punch?'stamp':'paper',punch?1:.93)
   }
   let pressed:ReturnType<typeof onGlass>
   const lift=()=>{
      if(typeof pressed==='object'&&'touch' in pressed)pressed.touch=false
      finger=undefined
   }
   this.input.foregroundTap=e=>{
      if(finger!==e)return false
      const buttons=this.night.saloon?.cabinets.buttons, d=this.duty
      if(pressed==='letter')return true
      if(pressed==='visor')return this.street!.visor.grasp()
      if(pressed==='take-guide'||pressed==='flip-guide'||
         pressed==='ride-front'||pressed==='ride-step'||pressed==='ride-rear'){
        const hit=pressed
        const cabin=this.night.saloon
        return cabin?.hold(hit!=='take-guide',()=>{
          lift()
          if(cabin===this.night.saloon)paper(hit==='take-guide'?hit:'flip-guide')
        })??true
      }
      if(typeof pressed==='object'&&'cord' in pressed&&buttons&&d&&this.street){
        return buttons.cords.grip(pressed,this.street.camera,()=>{
          lift()
          if(this.live&&this.duty===d&&this.night.saloon?.cabinets.buttons===buttons&&!this.night.stereo?.open){
            this.sound.play('relay')
            d.relief.pull(d)
          }
        })
      }
      if(typeof pressed==='object'&&'kind' in pressed&&pressed.kind==='scenery'&&buttons&&this.street&&d){
        return buttons.lever(this.street.camera,pressed,d,()=>{
          lift()
          if(this.live&&this.duty===d&&!d.relief.operating&&!this.night.stereo?.open){
            this.sound.play('relay')
            this.act('scenery')
          }
        })
      }
      return true
   }
   addEventListener('blur',lift)
   canvas.addEventListener('pointerdown',e=>{
      if(e.button!==0||!e.isPrimary)return
      lift()
      pressed=onGlass(e)
      if(typeof pressed==='object'&&'touch' in pressed)pressed.touch=true
      finger=pressed!==false&&pressed!==undefined?e:undefined
   },true)
   for(const event of ['pointercancel','lostpointercapture'] as const)
     canvas.addEventListener(event,e=>{if(finger?.pointerId===e.pointerId)lift()})
   canvas.addEventListener('pointermove',e=>{
      if(e.pointerType==='mouse'&&!e.buttons){
        if(this.page==='inside'&&this.journey.arcade){
          const hover=this.journey.arcade.interactive(e.clientX,e.clientY)
          const cue=typeof hover==='string'?hover:hover?'pointer':''
          if(canvas.style.cursor!==cue)canvas.style.cursor=cue
          return
        }
        const hit=onGlass(e)
        // Palm has already picked the wheel or fare reader. Only
        // override it for a nearer control that can take the press.
        if(hit!==false&&hit!==undefined){
          const movable=hit==='visor'||hit==='flip-guide'||hit==='take-guide'||
            typeof hit==='object'&&('cord' in hit||'kind' in hit&&hit.kind==='scenery')
          const cue=movable?'grab':'pointer'
          if(canvas.style.cursor!==cue)canvas.style.cursor=cue
        }
      }
      if(finger?.pointerId===e.pointerId&&Math.hypot(finger.clientX-e.clientX,finger.clientY-e.clientY)>9) lift()
   })
   canvas.addEventListener('pointerup',e=>{
      const start=finger
      if(start?.pointerId===e.pointerId)lift()
      if(start?.pointerId===e.pointerId&&Math.hypot(start.clientX-e.clientX,start.clientY-e.clientY)<=9){
        // A moving camera must not turn a jukebox tap into a walk.
        const hit=onGlass(e)
        if(hit===undefined||hit===false||hit!==pressed)return
        commit(()=>{
          if(!this.live||this.night.stereo?.open)return
          if(hit==='radio')this.night.useCabinet()
          else if(hit==='arcade')this.onBoard('arcade')
          else {
            const d=this.duty, cabin=this.night.saloon
            if(!d||!cabin)return
            if(hit==='remind')return this.act('remind')
            if(hit==='visor'||hit==='letter')return this.street!.visor.tap(d,this.input.lookX,this.input.lookY,hit==='letter')
            if(hit==='screen'||hit==='window'||hit==='guest'||hit==='detail')
              return cabin.look(cabin.looking===hit?'auto':hit)
            if(hit==='board'||hit==='approach')return this.act('board-step')
            if(hit==='wheel')return this.act('walk-cab')
            if(typeof hit==='number'){
              const place=d.model.seats[hit]
              if(!place||place.taken||place.visitor)return
              this.standInAisle()
              if(cabin.sit(place))this.windowRide()
              return
            }
            if(hit==='front'){
              if(!d.relief.exitRequested)this.act('exit')
              return
            }
            if(typeof hit==='string')return paper(hit)
            if('visit' in hit)return d.foot.walk.useItem(hit)
            if('cord' in hit){
              cabin.cabinets.buttons.cords.tap(hit)
              this.sound.play('relay')
              return d.relief.pull(d)
            }
            if(!('kind' in hit)){
              d.coach.company.greet(d.foot.x,d.foot.z,hit)
              return
            }
            cabin.cabinets.buttons.press(hit,d)
            this.sound.play('relay')
            if(hit.kind==='stop'||hit.kind==='alight')this.act('exit')
            else if(hit.kind==='door')this.act(d.status==='closing'?'frontDoor':'doors')
            else if(hit.kind==='scenery')this.act('scenery')
            else if(hit.kind==='relief')this.act('bags')
          }
        })
      }
   })
 }
 showConsole(){
    this.minimal=false
    this.cab.road.classList.remove('minimal')
 }
 windowRide(){
    this.input.handOff();this.glance=0
    this.input.resetLook();this.input.onFoot=true;this.view=3;this.read=0
    this.street?.console.turn(0,true)
 }
 private store(){
   if(this.night.starting||this.duty?.circulate)return
   try{localStorage.setItem('waypoint-driver-v1',JSON.stringify({wheel:this.steering,pedal:this.training,sky:this.sky,line:this.selected,requests:this.requests}))}catch{/* private window */}
 }
 private dropMap(){this.atlas?.dispose();this.atlas=undefined}
 private display(html:string,focus=''){
   this.dropMap()
   const p=this.cab.panel
   this.night.hide()
   this.cab.root.hidden=false;this.cab.road.hidden=true;p.hidden=false
   p.innerHTML=html
   p.querySelector('.ms-sound')?.setAttribute('aria-label','Toggle sound')
   const b=p.querySelector<HTMLButtonElement>('[data-city="'+focus+'"]')
   if(b)b.focus({preventScroll:true})
   if(this.page==='timetable'){
     const call=p.querySelector<HTMLElement>('.here')
     if(call)call.parentElement!.scrollTop=Math.max(0,call.offsetTop-68)
   }
   this.refresh()
 }
 link(fragment:string){
   // A shared route takes you to the run card. No audio, clock or steering
   // preference changes until a driver picks a shift.
   if(fragment.toLowerCase()==='#album'){
      this.choose('',true)
      this.camera(true)
      return
   }
   if(/^#(school|wheel)$/i.test(fragment)){
      this.choose('',true)
      this.act(fragment.toLowerCase()==='#wheel'?'wheel-brief':'school')
      return
   }
   if(fragment.toLowerCase()==='#roster'){
      this.choose('',true)
      this.openWeek()
      return
   }
   const ride=/^#ride(?:\/|$)/i.test(fragment)
   const [route,kind,duty]=(ride?('#'+(fragment.split('/').slice(1).join('/')||'13M')):fragment).split('/')
   const line=services.findIndex(l=>route.toUpperCase()==='#'+l.code)
   if(line<0)return
   this.selected=line
   // The lighting study opens a City only run card. Leave the saved
   // timetable alone until the visitor chooses to start this shift.
   if(kind==='late'||kind==='dusk'){
      this.sky=kind==='late'?2:1
      this.choice='local'
   }else this.choice=isChoice(kind)?kind:'chance'
   this.pattern=isPattern(duty)?duty:'local'
   this.choose('',true)
   if(ride)this.selectSeat()
 }
 private camera(index=false){
   const original=this.page, d=this.duty, p=this.photo,cam=this.street?.camera
   if(!p||this.finder||this.check||(!index&&(!d?.active||!cam)))return
   const {lookX,lookY}=this.input,glance=this.glance
   const song=this.night.frame
   const stamp=song&&!song.preview&&song.blend>.19?{
     subject:song.destination,record:song.number,at:Math.floor(song.time),
     detail:song.titleEn+'  ·  '+song.artist
   }:undefined
   const mark=(!index&&d)?{
      route:d.line.code,minute:clock(d.clock,false),
      subject:d.foot.walk.active?d.foot.walk.place:
         d.voyage.kind&&d.voyage.blend>.19?names[d.voyage.kind][0]:photoLocation(d.bus,d.line),
      detail:[d.line.name,skies[d.sky].name,d.foot.walk.active?'On foot':
          d.foot.sitting?'By the window':d.relief.operating?'Aisle':directions[this.view]].join('  ·  '),
      ...stamp
   }:undefined
   const home=this.choosingSeat
   if(this.live){this.input.clear();this.pa.cancel();this.sound.pause(true);this.game.mode='paused'}
   this.night.hide()
   this.page='viewfinder'
   this.display('')
   this.finder=new TripCamera(this.cab.panel,p.view,this.album,this.refresh,p.capture,()=>{
     this.finder?.dispose();this.finder=undefined
     if(original==='driving'){
       this.resume()
       this.input.lookX=lookX; this.input.lookY=lookY; this.glance=glance
     }
     else if(original==='dispatch'){
       this.choose('',true)
       if(home)this.selectSeat()
     }else this.pause(original,'shutter')
   },p.eco(),mark,index?undefined:cam)
 }
 private selectSeat(){
   this.choosingSeat=true
   this.display(riderPass(this.selected,this.sky,this.choice,this.pattern),'ride-right')
   this.cab.panel.scrollTop=0
 }
 choose(focus='',quiet=false){
   if(this.night.active){this.night.end();this.duty?.dispose();this.duty=undefined}
   this.recovered=undefined
   this.picking=this.teaching=this.choosingSeat=false
   this.page='dispatch'
   this.game.mode='paused'
   this.hud.hideScreen();this.hud.showDrive(false)
   this.input.clear();this.input.resetLook()
   if(!quiet)this.sound.start()
   this.sound.pause(true)
   this.display(dispatch(this.selected,this.sky,this.steering,this.training,this.log,this.choice,this.pattern),focus)
 }
 private openWeek(slot?:number,focus=''){
   this.week.refresh()
   const active=readRelief()?.slot
   this.turn=isSlot(slot)?slot:active??this.week.next()
   this.page='roster'
   const panel=this.cab.panel
   const prev=focus?panel.scrollTop:0
   this.display(desk(this.week,this.turn,this.steering,this.training),focus)
   panel.scrollTop=prev
 }
 start(line=this.selected,sky=this.sky,seed=Math.floor(Math.random()*2147483646)+1,checkpoint?:Relief,detailed=false,choice:Choice=checkpoint?(checkpoint.passage?.choice??'local'):this.choice,repeatRest?:boolean,pattern:Pattern=checkpoint?checkpoint.pattern??'local':this.pattern,slot=checkpoint?.slot,practice=false,connection:Turn|undefined=checkpoint?.turn){
    this.check?.dispose();this.check=undefined
    this.night.end()
    this.sky=sky;this.selected=line;this.pattern=pattern;this.store()
    this.pa.reset()
    this.planned=0
    this.duty?.dispose()
    const {model,district,fleet}=this.street??=this.openRoad()
    this.input.onFoot=false
    this.duty=new Duty(patterned(services[line],pattern),sky,seed,model,district,fleet,this.sound,checkpoint?.rest??repeatRest??!!(this.log[0]?.visit||this.log[0]?.note),choice,connection)
    this.street.visor.reset()
    const d=this.duty,neighbors=this.street.neighbors
    const zones=this.street.platforms
    zones.assign(fleet)
    d.foot.walk.neighbours=()=>{
       const base=neighbors.visibleAt(d.roadTime,district.park.people.present)
       return zones.walkers.length?base.concat(zones.walkers):base
    }
    d.foot.walk.hideHands=()=>this.minimal
    if(connection&&!checkpoint){
       if(connection.plant.measured)d.operation.begin()
       d.operation.restore(restart(connection,d.gear.airC),true)
       d.gear.psi=connection.pressure
       d.notice('Second run · '+d.line.code+' · '+clock(d.start,false),3)
    }else if(detailed&&!checkpoint)d.operation.begin()
    if(practice&&detailed&&!checkpoint)d.school=new FirstCall(d)
    const company=this.duty.coach.company
    company.durations=durations;company.envelopes=envelopes
    this.recorded=0;this.saved=false
    if(checkpoint&&this.duty.continueFrom(checkpoint)){
      this.recorded=checkpoint.index;this.saved=true
    }
    if(isSlot(slot)&&(!checkpoint||this.saved)&&choice==='chance'&&validSlot(slot,line,{seed,sky,rest:d.rest,pattern:d.line.pattern})){
      d.slot=slot
      if(slot===1)d.notes.identify('Kit')
    }
    this.street.console.startShift(d)
    printDocket(d,this.week.enamel)
    this.sight.adjust(d.model.finish)
    this.street.neighbors.assign(this.duty.grid,seed,sky===2)
    neighbors.pavement=d.foot.walk.promenade
    neighbors.birds=district.pigeons
    this.view=0;this.minimal=false;this.lastView=-1
    this.sound.start();this.sound.hush();this.sound.enter(false)
    if(this.requests&&!this.check&&!checkpoint&&!practice&&!detailed&&slot===undefined&&!connection&&!d.yard)this.night.invite()
    this.primeCrew()
    this.resume()
    this.step(1/60)
 }
 private primeCrew(){
   const s=this.sound
   if(s.muted||!prefs.mix.overall||!prefs.mix.speech)return
   if(s.voices)void s.crew?.load('march')
   if(s.announce)void s.crew?.load('board')
 }
 private resume(){
   this.dropMap()
   this.street?.console.turn(0,true)
   this.fit.secure()
   this.input.clear();this.input.resetLook()
   this.hud.hideScreen();this.hud.showDrive(false)
   this.game.mode='drive';this.page='driving'
   this.cab.root.hidden=false;this.cab.road.hidden=false;this.cab.panel.hidden=true
   this.cab.panel.innerHTML=''
   this.cab.road.classList.toggle('minimal',this.minimal)
   this.sound.pause(false)
   this.read=0;this.lastView=-1;this.glance=0;this.refresh()
 }
 // Update the stop record, never start a second checkpoint from the menu.
 // A late pagehide from a second tab must not replace a newer dispatch.
 atCurb(){
    this.night.conductor?.flush()
    const d=this.duty
    if(d?.circulate)return false
    if(!d||!this.saved||this.recorded!==d.index||d.status!=='loading'||!d.parked)return false
    const q=readRelief()
    return !!q&&q.seed===d.seed&&q.slot===d.slot&&q.line===indexOfService(d.line)&&(q.pattern??'local')===(d.line.pattern??'local')&&q.index===d.index&&d.time>=q.time&&keepDuty(d)
 }
 pause(tab:Page='overview',focus=''){
    this.night.hide()
    if(!this.duty||!this.active||this.page==='dispatch'||this.page==='roster')return
    this.input.clear()
    this.pa.cancel()
    this.sound.pause(true)
    this.game.mode='paused'
    this.page=tab
    if(tab!=='packet')this.atCurb()
    if(tab==='guide'){
       this.display(guidePage(this.duty))
       this.atlas=new GuidePage(this.cab.panel,this.duty)
       return
    }
    if(tab==='stance'){
       this.display(this.sight.html(),focus)
       this.sight.bind(this.cab.panel)
       this.cab.panel.scrollTop=0
       return
    }
    if(tab==='rig'){
       this.display(this.fit.html(),focus)
       this.fit.preview(this.cab.panel)
       return
    }
    if(tab==='packet'&&this.duty.notes.discovered){
       this.duty.notes.read=this.duty.notes.clues
       this.atCurb()
       this.display(packet(this.duty.notes,this.duty),focus)
       return
    }
    if(tab==='leave'){
      this.display(`<section class="ms-card ms-confirm"><h2>End this duty?</h2><p>${this.saved?'Resume from '+this.duty.line.calls[this.recorded].name+' in Dispatch. A new service replaces this checkpoint at its second stop.':'Only completed circuits go in the driver’s log.'}</p><div class="ms-bottom">${button('resume','Keep driving','arrow','ms-yes')+button('home','End duty')}</div></section>`,'resume')
    }else this.display(review(this.duty,this.steering,this.training,tab,this.settings.muted,shiftReceipt(this.duty.score(),this.duty.active,this.week),this.night.canBoard),focus)
 }
 private finish(){
    settleDuty(this.duty!)
    const card=this.duty!.score()
    if(card.slot!==undefined)this.week.file(card)
    this.log.unshift(card)
    this.log.length=Math.min(this.log.length,30)
    this.persist()
    this.onRecord?.()
    if(this.duty!.extendNight()){
       this.recorded=0;this.saved=false
       this.night.rail?.say('Shift complete · Mr. March will keep driving.')
       this.refresh()
       return
    }
    this.pause('overview')
 }
 private persist(){
    try{localStorage.setItem(recordKey,JSON.stringify(this.log))}catch{/* keep current log */}
 }
 private quit(){
    this.night.end()
    this.dropMap()
    this.pa.stop()
    this.check?.dispose();this.check=undefined
    this.page='home';this.input.onFoot=false;this.input.clear();this.input.resetLook()
    this.duty?.dispose();this.duty=undefined
    this.cab.root.hidden=true;this.cab.panel.innerHTML=''
    this.sound.hush();this.sound.pause(true)
    this.game.showTitle()
    this.refresh()
 }
 returned(){
    if(this.page!=='inside')return
    if(this.game.mode==='title'){this.night.end();this.duty?.dispose();this.duty=undefined;this.page='home'}
    else if(this.game.mode==='drive'&&!this.game.tour){this.duty?.foot.take();this.input.onFoot=false;this.view=0;this.resume()}
 }
 private showRecord(index:number,leg?:number){
    const q=index<0?this.duty?.score():this.log[index]
    if(!q||!recordable(q))return
    this.recordIndex=index
    const file=chart(q,index>=0||!this.duty?.active,leg)
    const scroll=this.page==='trace'?this.cab.panel.scrollTop:0
    this.page='trace'
    this.display(file.text,leg?'leg-'+leg:'trace-back')
    file.bind(this.cab.panel)
    this.cab.panel.scrollTop=scroll
 }
 act(key:string){
    if(this.finder)return this.finder.act(key)
    if(this.night.shelf.open)return
    if(key==='walk-cab'){
       if(this.night.active&&this.live&&!this.check&&this.duty?.relief.position==='aisle'){
         this.standInAisle()
         return this.night.walkBack()
       }
       key='bags'
    }
    if(key==='songs'||(key==='radio'&&this.night.active))return
    if(this.live&&this.night.rail?.expanded&&key==='pause')return this.night.rail.stow()
    const rear=this.night.saloon?.cabinets.stereo
    const foot=this.duty?.foot
    const pocket=this.night.saloon?.cabinets.pocket
    if(this.live&&pocket&&(pocket.active||pocket.chosen)){
      if(key==='pause'){
        pocket.drop()
        this.sound.fx('paper',.85)
        return
      }
      const mark=pocket.key(key)
      if(mark)this.sound.fx(mark,mark==='stamp'?1:.93)
      if(mark||pocket.chosen&&key!=='mute')return
    }
    if(this.live&&this.duty&&this.night.active){
       const d=this.duty
       if(key==='board-step')return d.foot.use(key,this.input)
       if(key==='scenery'){
         if(!d.foot.walk.active){
           const view=d.voyage.sceneryChoice
           view.cityOnly=!view.cityOnly
           d.notice(view.cityOnly?'City route':'Record landscapes',1.65,view.cityOnly?['CITY','MANHATTAN']:['TOUR','ON RECORD'])
         }
         return
       }
       if((key==='exit'||key==='bags')&&d.foot.walk.active)return d.foot.use('bags',this.input)
       if((key==='rear'||key==='cabinet')&&!this.crossing){
         // Y follows the physical runner. The illustrated market remains
         // an explicit storybook activity, never an alternate way in.
         if(d.foot.walk.active||d.foot.crossingStep||d.relief.exitRequested)return
         if(rear?.showing)return this.onBoard('arcade')
         this.input.handOff()
         if(!d.relief.operating){
           if(!d.foot.stand())return
           this.windowRide()
           this.night.returnWalk?.begin(key,this.street!.camera)
         }else this.night.returnWalk?.begin(key)
         return
       }
       if(key==='exit'||key==='bags'){
         this.standInAisle()
         if(d.foot.crossingStep)return
         if(key==='bags'&&d.relief.operating){
           this.input.handOff()
           d.relief.exitRequested=false
           return this.night.walkBack()
         }
         if(!d.relief.operating&&this.street){
           if(!d.foot.stand())return
           this.windowRide()
           if(this.night.returnWalk?.begin(key==='exit'?'step':'aisle',this.street.camera)){
             if(key==='exit'){
               d.askForStop()
               d.relief.exitRequested=true
               d.queued=false
             }
           }else if(key==='exit')d.foot.use('exit',this.input)
           return
         }
       }
    }
    if(this.live&&rear&&foot&&(key==='doors'||key==='enter')&&!this.night.rail?.expanded&&
       !this.hasSheet()&&!this.minimal&&this.street&&!foot.walk.active&&this.duty?.relief.operating){
       if((rear.showing||(!foot.sitting&&foot.z>2.35))&&rear.inSight(this.street.camera))return this.night.useCabinet()
       if(rear.showing)return this.standInAisle()
       // Interacting at the last row keeps the same walk and lens.
       if(!foot.sitting&&foot.rear&&Math.cos(foot.yaw)<-.32)return this.onBoard('arcade')
    }
    if(key==='shutter'&&(this.live||this.page==='overview'))return this.camera()
    if(key==='album'&&this.page==='dispatch')return this.camera(true)
    const d=this.duty
    this.read=0
    if(key==='memento'&&(this.page==='trace'||this.page==='overview')){
       const q=this.page==='trace'&&this.recordIndex>=0?this.log[this.recordIndex]:d&&!d.active?d.score():undefined
       const button=this.cab.panel.querySelector<HTMLButtonElement>('[data-city="memento"]')
       if(q&&button)void saveTicket(q,button)
       return
    }
    if(this.check&&d&&this.live&&key!=='pause'&&key!=='mute'){
      if((key==='walkaround'||key==='course')&&!this.check.full&&this.check.index===0&&this.check.elapsed<0){
        this.check.dispose()
        this.check=new Yard(d,this.cab.road,this.sound,this.street!.flashers)
        return
      }
      if(this.check.full&&key==='remind')return this.check.report()
      const signOff=['exercise','doors','enter'].includes(key)&&this.check.press()
      if(signOff||key==='curtail'){
        this.check.dispose();this.check=undefined
        this.input.clear();this.input.resetLook()
        this.view=0;this.lastView=-1
        d.notice(signOff?'Pre-trip complete · open doors to board':'Ready for boarding',2)
      }
      return
    }
    if(this.page==='guide'&&this.atlas){
       if(key==='timetable'){this.pause('timetable');return}
       if(key==='pause'||key==='guide'||key==='resume'||this.atlas.act(key)){
         this.resume()
         if(d?.book.pin&&!d.foot.walk.active&&key==='pin')d.notice('Walk from '+d.timetable[d.book.call].stop.name,3)
       }
       return
    }
    if(this.page==='trace'){
       const ix=this.recordIndex
       if(key==='trace-back'||key==='pause'||key==='enter'){
         if(ix<0)return this.pause('overview','trace')
         this.page='history'
         this.display(history(this.log),'record-'+ix)
         this.cab.panel.querySelector<HTMLElement>('[data-city="record-'+ix+'"]')?.scrollIntoView({block:'nearest'})
       }else if(key.startsWith('leg-'))this.showRecord(ix,Number(key.slice(4)))
       else if(key==='repeat'&&(ix>=0||!d?.active)){
         const q=ix>=0?this.log[ix]:d?.score()
         if(q&&mayRepeat(q))this.start(services.findIndex(x=>x.code===q.code),q.sky,q.seed,undefined,q.manual,q.ticket,q.rest,q.pattern??'local',q.slot,false,q.turn)
       }
       return
    }
    if(this.page==='overview'&&key==='trace')return this.showRecord(-1)
    if(this.page==='history'&&key.startsWith('record-'))return this.showRecord(Number(key.slice(7)))
    if((key==='export'&&this.page==='timetable')||(this.page==='history'&&key.startsWith('save-'))){
       const q=key==='export'?d?.score():this.log[Number(key.slice(5))]
       if(!q)return
       const rows=csv(q)
       if(rows)takeHome('Waypoint-'+q.code+'-'+q.year+'.csv',new Blob(['\uFEFF',rows],{type:'text/csv;charset=utf-8'}))
       return
    }
    if(key==='roster'&&this.page==='dispatch')return this.openWeek()
    if(key==='back-week'&&d&&!d.active)return this.openWeek()
    if(this.page==='roster'){
       if(key==='dispatch'||key==='pause')return this.choose('roster',true)
       if(key.startsWith('day-')){
          const i=Number(key.slice(4))
          if(isSlot(i))this.openWeek(i,key)
          return
       }
       const job=week[this.turn]
       if(key==='week-resume'){
         const q=readRelief()
         if(q&&q.slot===this.turn)return this.start(q.line,q.sky,q.seed,q)
         return this.openWeek()
       }
       if(key==='clock-in'||key==='clock-cold'||key==='enter')return this.start(job.line,job.sky,job.seed,undefined,key==='clock-cold'||key==='enter'&&this.turn===8,'chance',job.rest,job.pattern,this.turn)
       if(key==='assist'||key==='course'){
         if(key==='assist')this.steering=!this.steering
         else this.training=!this.training
         this.store()
         return this.openWeek(this.turn,key)
       }
       if(key==='mute'||key==='radio')this.toggle(key==='mute'?'muted':'radio')
       return
    }
    if(key==='dispatch'){
      if(this.choosingSeat)return this.choose('ride',true)
      this.choose()
      return
    }
    if(key==='history'||key==='pause'&&this.page==='archive'){
       this.page='history'
       this.recovered=undefined
       this.display(history(this.log))
       return
    }
    if(this.page==='history'){
       if(key.startsWith('archive-')){
         const i=this.archiveIndex=Number(key.split('-')[1])
         if(!this.log[i]?.note)return
         this.recovered=recall(this.log[i])
         this.page='archive';this.display(packet(this.recovered))
       }else if(key==='pause'||key==='enter')this.choose()
       return
    }
    if(key.startsWith('lead-')&&(this.page==='packet'||this.page==='archive')){
       const n=this.page==='archive'?this.recovered:d?.notes
       if(!n)return
       const opened=n.choose(Number(key.split('-')[1]))
       this.sound.play(opened?'ticket':'click')
       if(this.page==='archive'){
          if(opened){this.log[this.archiveIndex].caseSolved=true;this.persist()}
          this.display(packet(n),key)
       }else{
          if(opened&&d&&!d.active&&this.log[0]?.seed===d.seed){this.log[0].caseSolved=true;this.persist()}
          this.pause('packet',key)
       }
       return
    }
    if(this.page==='archive')return
    if(key==='stance'&&this.page==='controls'&&d?.active&&!this.check&&!d.relief.operating){
       this.sight.open(d.model.finish)
       this.street?.console.turn(0,true)
       return this.pause('stance','stance-wheel')
    }
    if(this.page==='stance'){
       if(key==='stance-back'||key==='pause'){
          this.sight.revert()
          return this.pause('controls','stance')
       }
       if(key==='stance-apply'||key==='enter'){
          const stored=this.sight.save()
          this.view=0;this.glance=0
          this.resume()
          if(!stored)d?.notice('Seat set for this session',2)
          return
       }
       if(key==='stance-zero')this.sight.reset()
       else if(key==='stance-road'||key==='stance-wide')this.sight.frame(key==='stance-road'?'road':'wide')
       else if(key==='stance-left'||key==='stance-right'||key==='stance-wheel'){
          this.sight.tab=key==='stance-left'?'left':key==='stance-right'?'right':'wheel'
       }else return
       this.sight.adjust(d!.model.finish)
       return this.pause('stance',key)
    }
    if(key==='rig'&&this.page==='controls'){
       this.fit.start()
       this.pause('rig','rig-read')
       return
    }
    if(this.page==='rig'){
       if(key.startsWith('rig-')){
          if(this.fit.command(key))this.steering=false
          return this.pause('rig',this.fit.active?'resume':'rig-read')
       }
       if(key==='controls'||key==='pause')return this.pause('controls','rig')
       if(key==='resume'&&this.fit.active)return this.resume()
       return
    }
    if(key==='assist'||key==='course'||key==='mute'||key==='radio'){
       if(this.live&&d?.school?.live&&(key==='assist'||key==='course'))return d.notice('Driving aids return at the first pickup')
       if(key==='assist')this.steering=!this.steering
       else if(key==='course')this.training=!this.training
       else this.toggle(key==='mute'?'muted':'radio')
       if(key==='mute'){this.pa.cancel();if(this.live)this.primeCrew()}
       if((key==='assist'||key==='course')&&this.live&&d?.circulate)this.sound.play('relay')
       this.store()
       if(this.page==='dispatch')this.choose(key)
       else if(!this.live)this.pause(this.page,key)
       else if(key==='assist'||key==='course')d?.notice((key==='assist'?'Steering assist':'Pedal coach')+((key==='assist'?this.steering:this.training)?' on':' off'),2)
       return
    }
    if(key==='home'){this.quit();return}
    if(key==='next-run'&&this.page==='overview'&&d&&!d.active){
       const job=second(d.score(),d.gear.psi)
       if(job)this.start(job.line,d.sky,job.seed,undefined,d.operation.detailed,job.ticket,!!(d.visitor||d.notes.discovered),job.pattern,undefined,false,job.turn)
       return
    }
    if(key==='again'){this.choose();return}
    if(this.page==='dispatch'){
       if(this.choosingSeat){
          if(key==='pause')return this.choose('ride',true)
          if(key==='ride-left'||key==='ride-right'||key==='enter'){
            this.choosingSeat=false
            this.start()
            this.act('bags')
            this.duty!.foot.window(key==='ride-left'?-1:1)
            this.read=0
          }
          return
       }
       if(key==='ride')return this.selectSeat()
       if(key==='wheel-brief'){
          this.teaching='wheel'
          this.display(wheelBrief(),'learn-wheel')
          this.cab.panel.scrollTop=0
          return
       }
       if(this.teaching){
          if(key==='learn'||key==='learn-wheel'||key==='enter'){
             const wheel=this.teaching==='wheel'||key==='learn-wheel'
             this.teaching=false
             this.start(this.selected,this.sky,undefined,undefined,true,this.choice,undefined,this.pattern,undefined,true)
             if(wheel)this.act('column')
          }else this.choose('school',true)
          return
       }
       if(key==='school'){
          this.teaching='curb'
          this.display(briefing(services[this.selected],this.sky),'learn')
          this.cab.panel.scrollTop=0
          return
       }
       if(this.picking){
         if(key==='requests'){
           this.requests=!this.requests
           this.store()
           this.display(board(this.choice,this.requests),'requests')
           return
         }
         const detail=key.slice(5)
         if(key.startsWith('trip-')&&isChoice(detail))this.choice=detail
         this.choose('tickets',true)
         return
       }
       if(key==='tickets'){
         this.picking=true
         this.display(board(this.choice,this.requests),'trip-'+this.choice)
         this.cab.panel.scrollTop=0
         return
       }
       if(key==='pause')return this.quit()
       if(key==='relief'){
          const save=readRelief()
          if(save)this.start(save.line,save.sky,save.seed,save)
          else this.choose()
          return
       }
       if(key==='operator')return this.start(this.selected,this.sky,undefined,undefined,true)
       if(key==='inspect'){
         this.start()
         this.check=new Check(this.duty!,this.cab.road,this.sound)
         return
       }
       if(key==='begin'||key==='enter'){this.start();return}
       const [op,v]=key.split('-')
       if(op==='work'&&isPattern(v)){this.pattern=v;this.choose(key);return}
       if(op==='choose'&&services[+v])this.selected=+v
       if(op==='sky'&&skies[+v])this.sky=+v
       if(op==='choose'||op==='sky')this.choose(key)
       return
    }
    if(!d)return
    if(d.active&&(key==='guide'||(this.live&&key==='timetable'&&d.foot.walk.active))){
       this.pause('guide')
       return
    }
    if(key==='packet'){
       if(this.page==='packet'){if(d.active)this.resume();else this.pause();return}
       if(!d.notes.discovered){d.notice('Nothing in the tray yet',1.7);return}
       if(this.live&&!d.parked){d.notice('Read the papers when safely parked');return}
       this.sound.play('ticket')
       this.pause('packet')
       return
    }
    if(key==='remind'&&this.live&&!d.relief.operating&&d.status==='loading'){
       if(d.coach.reader.help())this.sound.play('click')
       return
    }
    if(key==='remind'&&this.live&&!d.relief.operating&&d.status==='approach'){
       if(d.notes.alert(d.index,d.guidance.remaining)){
         this.sound.play('click')
         this.street?.console.box.reminder.press(d)
         d.notice('“Thank you. I nearly missed it.”',3.2,d.circulate&&!d.operation.detailed?'courtesy':undefined)
       }
       return
    }
    if(key==='follow'&&this.page==='packet'&&d.parked&&d.notes.kind==='invite'){
       this.resume()
       this.act('rear')
       if(this.journey.active)this.journey.followInvitation(d.notes.story.key)
       return
    }
    if(key==='repeat-lesson'&&this.page==='overview'&&d.school?.live){
       if(Math.abs(d.bus.v)>.12)return
       this.resume();d.recover();return
    }
    if(key==='pause'){
       if(!d.active)return this.choose()
       if(this.live)this.pause()
       else this.resume()
       return
    }
    if(key==='timetable'||key==='overview'||key==='controls'||key==='leave')return this.pause(key,key==='leave'?'':key)
    if(!this.live){
      if(key==='resume'||key==='enter'){
          if(d.active)this.resume()
          else this.choose()
      }
      return
    }
    if(d.relief.position==='street'){
      if(key!=='picture'){d.foot.use(key,this.input);return}
    }else{
      if(key==='finish-ride'){
        if(d.index===d.stages&&d.relief.atDoor(d)&&d.relief.operating&&!d.relief.exitRequested){
           this.finishHandover()
           d.doors()
        }
        return
      }
      if(!rear&&d.relief.operating&&(key==='doors'||key==='enter')&&d.foot.rear&&!d.foot.sitting)key='rear'
      if(key==='bags'||key==='rear'||key==='exit'&&!d.relief.operating){
        this.input.handOff();this.glance=0
        if(key==='rear'){
           if(!d.relief.operating)d.foot.stand()
           d.relief.exitRequested=false
           this.input.onFoot=false
           this.pa.stop();this.sound.seats?.stop();this.sound.crew?.stop()
           this.night.hide()
           this.page='inside';this.cab.root.hidden=true
           this.journey.enter(false,true,this.night.passage,this.crossing)
           this.refresh()
        }else if(d.relief.operating){
           if(d.foot.take()){this.input.onFoot=false;this.view=0}
        }else if(d.foot.stand()){
           this.view=3;this.input.onFoot=true
           if(key==='exit')d.foot.use(key,this.input)
        }
        return
      }
      if(d.relief.operating&&key!=='picture'&&key!=='lights'){
        d.foot.use(key,this.input)
        return
      }
    }
    const desk=this.street!.console
    if(key==='switches'||key==='selector'||key==='column'||key==='forward'){
       if(Math.abs(d.bus.v)>.14)return d.notice('Stop to examine the cab',1.5)
       const to=key==='selector'?1:key==='switches'?-1:key==='column'?2:0
       this.palm.clear()
       this.input.resetLook()
       this.glance=0;this.view=0
       d.operation.panel=false
       desk.turn(to===desk.side?0:to)
       return
    }
    if(desk.busy&&(key==='camera'||key==='desk'||key==='picture'||key==='reset')){
       this.palm.clear()
       desk.turn(0,true)
       if(key==='camera')return
    }
    if(key==='rangeD'||key==='rangeR'){
       if(!d.school?.live)return
       key=key==='rangeD'?'selectD':'selectR'
    }
    if(key==='panelPark')key='slow'
    if(key==='slow'||circuitKeys.includes(key)){
      const h=this.controls(d)
      if(!h)return
      d.operation.sample(h)
    }
    if(circuitKeys.includes(key))return d.operation.action(key)
    if(key==='doors'||key==='enter')d.doors()
    if(key==='frontDoor'||key==='rearDoor')d.doors(key==='frontDoor'?'front':'rear')
    if(key==='camera'){
      this.view=(this.view+1)%directions.length
      this.glance=0;this.input.resetLook();d.notice(directions[this.view],1.3)
    }
    if(key==='picture'){
      this.minimal=!this.minimal
      this.cab.road.classList.toggle('minimal',this.minimal)
    }
    if(key==='horn'){this.sound.play('horn');d.model.pressHorn();d.district.pigeons.horn()}
    if(key==='lights'){d.model.cabinLight=!d.model.cabinLight;this.sound.play('relay');d.notice('Saloon lights '+(d.model.cabinLight?'on':'off'),1.4)}
    if(key==='slow')d.hold()
    if(key==='reset'){d.recover();this.input.resetLook()}
    if(key==='one'||key==='two'){
      const was=d.turn
      d.signal(key==='one'?-1:1)
      if(!this.settings.reduced)d.model.gesture.signal(was,d.turn)
    }
 }
 private controls(d:Duty){
    const human:Controls=this.input.controls()
    if(!d.relief.operating&&this.input.running&&!this.input.space){
      // A short pedal throw for easing out of a bay, and a shallow
      // corrective steering angle for lining up both doors at the curb.
      human.throttle*=.375
      human.steer*=.186
      if(human.reverse)human.brake*=.414
    }
    if(d.relief.operating||this.check)this.fit.secure()
    else if(!this.fit.sample(human,this.steering)){
       this.pause('rig','controls')
       return
    }
    if(this.palm.wheel!==undefined&&!human.steer)human.wheel=this.palm.wheel
    // A simultaneous service pedal or reverse demand must never knock
    // emergency braking down to a partial application.
    if(this.input.space){ human.reverse=0;human.throttle=0;human.brake=1 }
    return human
 }
 step(dt:number){
    const behind=this.page==='inside'
    if((!this.live&&!behind)||!this.duty)return
    const d=this.duty,b=d.bus
    // Freeze traffic while the driver is using the drawer. Keep the drawer
    // alive on this frame so a real-time click can reach its second action.
    if(!d.relief.operating&&(this.night.stereo?.open||this.night.rail?.expanded||this.hasSheet())) {
       this.night.before(dt)
       this.night.after(dt,this.settings.reduced,!this.night.rail?.expanded || this.minimal || !!this.finder)
       return
    }
    const unloading=d.status==='loading'
    const human=this.controls(d)
    if(!human)return
    const foyer=this.night.saloon?.cabinets.stereo
    if(!behind&&human.throttle>.3&&this.night.active&&this.night.returnWalk?.continuePastCabinet())this.input.handOff()
    if(foyer?.showing&&this.night.active&&!behind&&!this.finder&&!this.hasSheet()&&
       !this.night.stereo?.open&&!this.night.rail?.expanded){
       if(foyer.ready&&human.throttle>.3)return this.onBoard('arcade')
       // W always moves in the direction we're looking, even if the
       // invitation has just started settling towards the window.
       if(human.throttle>.3||(human.reverse??0)>.3||human.steer||this.input.lookX||this.input.lookY)this.standInAisle()
    }
    this.night.before(dt)
    const shoulder=!this.street!.console.busy&&this.view===0&&!this.check?this.input.shoulder:0
    const goal=shoulder*(shoulder>0?.978:1.026)
    this.glance=this.settings.reduced?goal:goal+(this.glance-goal)*Math.exp(-13*dt)
    const walk=d.foot.walk
    // Everyone shares bus-local coordinates, including a driver passing outside.
    const near=walk.active&&!walk.inside
    const eye=near?d.model.body.worldToLocal(this.ear.set(walk.x,walk.y+1.636,walk.z))
      :d.relief.operating?d.foot:this.sight.eye(roofEye)
    const yaw=near?walk.yaw-b.yaw:d.relief.operating?d.foot.yaw:this.glance+this.input.lookX
    d.coach.company.context={
      position:d.relief.position, event:'ordinary',clock:d.clock,
      viewing:this.night.active&&d.foot.sitting,
      reduced:this.settings.reduced, quiet:behind||walk.inside||this.night.playing, blocked:this.pa.busy||!!this.check,
      x:eye.x,y:eye.y,z:eye.z,yaw,
      night:d.sky===2, rain:skies[d.sky].rain,
      favor:d.notes.favor, asked:d.notes.asked, helped:d.notes.helped
    }
    d.model.marchSpeech=behind||this.settings.reduced?0:this.pa.jaw
    if(d.school?.live)d.school.look=this.view===0&&!this.street!.console.busy?yaw:0
    // Sample accepted control changes before drawing the hands and the
    // switch travel. AI and delayed door changes enter here on the next tick.
    this.street!.console.rack.follow(d,this.settings.reduced,this)
    d.step(dt,human,this.steering,this.training,this.small,this.settings.reduced,!!this.check)
    const beforeRear=d.foot.z
    d.foot.step(dt,this.input,this.settings.reduced,this.small,behind)
    this.night.after(dt,this.settings.reduced,this.minimal||!!this.finder)
    // Crossing the aisle on foot needs no second confirmation. Use the
    // forward crossing, so a return to a stationary coach cannot bounce.
    if(this.night.active&&d.relief.operating&&!d.foot.walk.active&&
       !d.foot.sitting&&!behind&&beforeRear<4.416&&d.foot.z>=4.416){
       this.onBoard('arcade','free')
       if(!this.live)return
    }
    if(!d.circulate&&d.index>0&&d.index<d.stages&&((d.index>this.recorded&&d.status==='loading'&&d.parked)||
        (unloading&&d.status==='closing'))){
       this.recorded=d.index
       this.saved=keepDuty(d)
    }
    this.street!.validator.update(d)
    const atWheel=this.street!.console.wheelView
    this.street!.console.step(d,dt,this.settings.reduced,human.throttle,d.relief.operating||this.view!==0||!!this.check)
    this.street!.visor.step(d,dt,this.settings.reduced,
       d.relief.operating||this.view!==0||!!this.check||this.street!.console.busy,
       human.throttle>.03||!!human.steer||!!shoulder,this.input.lookX,this.input.lookY)
    if(atWheel&&!this.street!.console.wheelView)this.palm.clear()
    this.street!.clip.update(dt,d.notes,this.settings.reduced)
    this.street!.flashers.update(d.operation.hazards?2:d.turn,d.operation.hazards?d.operation.hazard:d.lit)
    this.street!.flashers.traffic(d.fleet.watch,d.operation.hazards?0:d.turn)
    this.check?.step(dt,this.street!.flashers.lit)
    if(behind)return
    const co=d.coach.company
    if(!this.check&&!this.night.playing)this.pa.step(d,dt,this.sound)
    else this.pa.stop()
    const enabled=this.sound.voices&&!this.sound.muted&&!!prefs.mix.speech&&!!prefs.mix.overall&&!this.check&&!this.night.playing
    const mix=this.sound.seats
    if(mix&&enabled&&this.planned<=d.roadTime){
      this.planned=d.roadTime+1.5
      const nearest=co.responses.filter(q=>q.voice).sort((a,b)=>a.z-b.z).slice(0,2)
      for(const actor of nearest)if(actor.voice&&!mix.present(actor.voice))void mix.load(actor.voice)
    }
    const ctx=co.context
    this.sound.streetDistance=walk.active?walk.distance:0
    this.sound.inBuilding=walk.inside
    const listener={position:ctx.position,x:ctx.x??0,z:ctx.z??0,
      yaw,distance:this.sound.streetDistance,inside:walk.inside}
    mix?.hear(co.line,listener,enabled&&!this.pa.busy)
    const current=this.pa.line
    this.sound.crew?.hear(current,listener,!!current&&!current.fallback&&!this.sound.muted&&
       !!prefs.mix.overall&&!!prefs.mix.speech&&(current.voice==='board'?this.sound.announce:this.sound.voices))
    const road=this.sound.motion
    if(road&&!this.sound.muted&&prefs.mix.overall&&(prefs.mix.ambient||prefs.mix.effects)){
      const a=d.voyage,side=Math.sin(yaw)
      road.update({
        rpm:d.gear.rpm,active:d.gear.engine||!!d.operation.cranking,throttle:b.throttle,speed:b.v,
        voice:this.sound.speaking||this.pa.busy,open:d.model.stepwells.airGap,
        wet:a.falling==='rain',sweep:d.model.windshield.sweep,
        sky:a.performance?.worlds.outing?.celebration?.(walk.active?walk.x:b.x,walk.active?walk.z:b.z,b.yaw+yaw),
        skates:walk.active?a.performance?.worlds.outing?.skates?.(walk):undefined,
        seat:eye.z,distance:this.sound.streetDistance,inside:walk.inside,view:d.relief.operating?0:this.view,
        side,kind:a.kind,ticket:a.plan.kind,age:a.age,lift:a.lift,blend:a.blend
      })
      if(!walk.inside&&!a.landscape.substituted&&this.read<=0){
        const place=walk.active?walk:b
        const pass=d.fleet.approach(place,b.yaw+yaw,walk.active?0:b.v)
        if(pass){
          const gain=(.11+.123*(walk.active||this.view===1||this.view===2?1:d.model.stepwells.airGap))*(this.sound.speaking?.5:1)
          road.pass(pass.side,pass.van,pass.speed,gain*pass.near)
        }
      }
    }
    this.sound.update(b.v,b.throttle,Math.max(b.slip,b.skid*2),0,d.district.sky.night,d.gear.engine||!!d.operation.cranking,d.gear.rpm)
    if(!d.active){this.finish();return}
    this.read-=dt
    if(this.read<=0){
      this.cab.render(d,this.view,this.steering,this.training,this.settings.touch,this.settings.muted,this.pa.line)
      this.read=.079
    }
 }
 prepare(dt:number,renderer:T.WebGLRenderer,eco:boolean,mirrors:boolean,walkCam?:T.PerspectiveCamera){
    const d=this.duty!,st=this.street!
    const {district:D,camera:cam,model:m,fleet}=st
    const b=d.bus,input=this.input
    const touch=this.settings.touch
    const small=this.small
    if(!d.relief.operating&&!input.dragging&&Math.abs(b.v)>1&&!this.settings.reduced){
      input.lookX*=Math.exp(-1.5*dt);input.lookY*=Math.exp(-1.5*dt)
    }
    const fitting=this.page==='stance'
    const view=fitting?0:this.view,x=fitting?0:input.lookX+this.glance,y=fitting?0:input.lookY
    cam.aspect=innerWidth/Math.max(1,innerHeight)
    cam.layers.set(0)
    const focus=d.foot.walk.active?d.foot.walk:b
    for(const person of d.coach.people)person.watch(view===3&&!d.foot.walk.active)
    m.handover(d.relief.operating)
    const cockpit=this.check?this.check.cockpit:view===0&&!d.relief.operating
    // Follow the fitted eye on each frame, including the step back
    // when the passenger interrupts either guided walk.
    let proximity=+cockpit
    const overlap=d.relief.operating?d.foot.cabOverlap:0
    if(!this.check&&!this.finder&&overlap){
      const seat=this.sight.eye(roofEye),foot=d.foot
      proximity=overlap*smooth(.94,.055,Math.hypot(foot.x-seat.x,foot.y-seat.y,foot.z-seat.z))
    }
    m.setDriverView(cockpit,proximity)
    m.body.updateWorldMatrix(true,false)
    d.signals.update(d.roadTime,focus.x,focus.z)
    const guests=d.voyage.visitors
    fleet.draw(focus,D.sky.night,small,!!guests,d.voyage.rain)
    if(!d.voyage.landscape.substituted){
      D.leaves.draw(focus,small)
      D.pigeons.draw(focus,d.roadTime,small,this.settings.reduced)
      D.roadside.draw(focus,b,fleet.population,D.forecast,d.roadTime,D.sky.night,small,this.settings.reduced)
    }
    st.platforms.draw(fleet,focus,small,this.settings.reduced,!!guests)
    guests?.cars(fleet.population)
    d.foot.walk.prepare()
    st.neighbors.render(b,d.roadTime,d.voyage.rain,small,this.settings.reduced,d.sky===2,focus,guests)
    if(!d.voyage.landscape.substituted)D.park.people.render(focus.x,focus.z,d.roadTime,small,this.settings.reduced,d.sky===1,d.sky===2)
    guests?.finish()
    cam.up.set(0,1,0)
    const seat=(p:T.Vector3,a:number,h:number,z:number)=>p.set(a,h,z).applyMatrix4(m.body.matrixWorld)
    const side=(p:T.Vector3,a:number,h:number,z:number)=>p.set(a,h,z).applyMatrix4(m.root.matrixWorld)
    const wide=clamp(1.3-cam.aspect,0,.98)
    if(this.check){
       const [x,y,z,a,h,f]=this.check.pose
       seat(cam.position,x,y,z);seat(this.target,a,h,f)
       cam.fov=Math.min(112,(this.check.full?this.check.lens:this.check.cockpit?66:62)+wide*33)
    }else if(d.relief.operating){
       d.foot.camera(cam)
    }else if(view===0){
       const eye=this.sight.eye(roofEye)
       seat(cam.position,eye.x,eye.y,eye.z)
       const focus=this.settings.reduced||fitting?0:Math.min(1,Math.abs(this.glance))
       if(fitting&&this.sight.tab!=='wheel'){
          const left=this.sight.tab==='left'
          seat(this.target,left?-1.588:1.568,(left?1.826:1.976)-(cam.aspect<.95?.13:0),left?-5.137:-6.17)
          cam.fov=(left?29:13)*(cam.aspect<.95?1.58:1)
       }else{
          const drop=deckDrop(innerWidth,innerHeight)
          seat(this.target,eye.x-Math.sin(x)*10-b.steer*1.22,this.sight.dip(.21)-drop-y*6,eye.z-Math.cos(x)*10)
          const lens=cabLens(innerWidth,innerHeight)
          cam.fov=this.sight.fov(lens)-focus*(cam.aspect<.95?14:19)
          if(fitting)this.sight.syncLens(this.cab.panel,cam.fov)
       }
       st.console.pose(this.target)
       if(!fitting&&!st.console.busy)st.visor.pose(cam,this.target)
    }else if(view===3){
       seat(cam.position,.04,2.14,-4.27)
       seat(this.target,.04+Math.sin(x)*6,1.47-y*4,-4.27+Math.cos(x)*6)
       cam.fov=cam.aspect<.95?90:73
    }else if(view===2){
       const loose=d.voyage.kind==='break'&&!this.settings.reduced?d.voyage.blend:0
       side(cam.position,(4.51+.23*loose)*Math.cos(x)+wide,1.65+y*3.2+.32*loose, -6.26+Math.sin(x)*6-wide*1.42-1.95*loose)
       side(this.target,.18,1.57+.287*loose,-2.42-1.63*loose)
       cam.fov=73
    }else{
       const dist=14+wide*5,height=5.32+y*5+wide*1.38
       side(this.offset,Math.sin(x)*dist,height,Math.cos(x)*dist)
       followEye(this.offset,d,x,dist,height)
       if(this.lastView!==view||this.skyEye.distanceToSquared(this.offset)>30)this.skyEye.copy(this.offset)
       else this.skyEye.lerp(this.offset,1-Math.exp(-dt*14))
       cam.position.copy(this.skyEye)
       side(this.target,0,1.56,-1.9)
       cam.fov=61
    }
    this.lastView=view
    if(!d.relief.operating){cam.lookAt(this.target);cam.updateProjectionMatrix();cam.updateMatrixWorld(true)}
    if(!this.check&&!this.finder&&d.relief.operating)this.night.saloon?.film.pose(cam)
    if(!this.check&&!this.finder&&d.relief.operating)this.night.saloon?.cabinets.stereo.pose(cam)
    if(walkCam)this.night.saloon?.cabinets.stereo.follow(cam,walkCam,this.journey.arcade?.shift??0)
    this.finder?.pose(cam)
    if(st.console.busy)st.console.locate()
    d.sightlines.view(cam,this.check||d.relief.operating?0:view===1?9.64+wide*5:view===2?3.2:0)
    // All rendered layers now agree about the pose at this instant.
    D.scene.updateMatrixWorld()
    this.night.saloon?.cabinets.stereo.prepare(cam,dt,
       !this.check&&!d.foot.walk.active&&(d.relief.operating||view===0||view===3),walkCam)
    // From the record alcove the oblique near plane can amplify the
    // road decal's slope bias enough to draw a shadow through the deck.
    // The tyre imprint is entirely underfoot in that view.
    m.roadShadow.visible=!walkCam
    D.skylight.prepare(!eco&&renderer.shadowMap.enabled)
    D.passing.follow(m.body.matrixWorld,eco||d.voyage.landscape.substituted?0:D.sky.night,this.settings.reduced)
    D.packing.away(d.voyage.away,d.voyage.place==='alpine')
    d.voyage.render(renderer,cam,eco)
    if(!d.voyage.landscape.substituted)D.park.render(renderer,cam,eco)
    if(!d.voyage.landscape.substituted)D.wet.render(renderer,D.scene,cam,d.route,d.s,b.wetness,this.settings.reduced?0:d.roadTime,!eco&&(view!==3||proximity>0),small)
    if(!this.check&&!this.finder&&st.visor.mount.visible)
       D.wet.withoutReflection(()=>st.visor.render(renderer,D.scene,cam,small||eco||!mirrors,eco))
    m.finish.begin(d.voyage.rain,proximity||1)
    if(!this.check&&proximity>0){
      D.wet.withoutReflection(()=>m.finish.traffic(renderer,D.scene,cam,m.body,m.root,eco||touch||!mirrors))
    }else if(!eco&&!touch&&view!==3&&(view===0?mirrors:!small)){
      D.wet.withoutReflection(()=>m.finish.render(renderer,D.scene,cam,m.body,m.root,d.roadTime))
    }
 }
 mirror(renderer:T.WebGLRenderer){
    if(!this.live||this.check||!this.street||!this.duty||this.minimal||this.view>=2)return
    const win=this.cab.glass.getBoundingClientRect()
    if(!win.width)return
    const {district:D,mirror:cam}=this.street
    const eye=this.duty.clearance,reverse=eye.reversing
    cam.layers.set(reverse?0:1)
    cam.aspect=win.width/win.height
    cam.position.set(reverse?0:.08,reverse?2.72:2.34,reverse?5.74:-4.3)
    cam.fov=reverse?55:40
    cam.rotation.set(0,Math.PI,0);cam.rotateX(reverse?-.665:-.34)
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
    eye.paint(cam,this.cab.get('.ms-clearance'))
    const y=innerHeight-win.bottom
    renderer.setRenderTarget(null)
    renderer.autoClear=false
    renderer.setScissorTest(true)
    renderer.setScissor(win.left,y,win.width,win.height)
    renderer.setViewport(win.left,y,win.width,win.height)
    renderer.setClearColor(D.sky.fog.color,1)
    renderer.clear(true,true,false)
    try{D.wet.withoutReflection(()=>renderer.render(D.scene,cam))}
    finally{
       renderer.setScissorTest(false)
       renderer.setViewport(0,0,innerWidth,innerHeight)
       renderer.autoClear=true
    }
 }
}
