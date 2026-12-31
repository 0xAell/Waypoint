import {turnAhead} from './run-box'
import {inspectors} from './console'
import {board,openDesk,Switchboard} from './switchboard'
import {bindings} from '../core/bindings'
import {approachCard,brakeCue,departureAdvice} from './lining'
import {icon} from '../ui/glyphs'
import { button,clock,distance } from './sheet'
import type {Duty} from './duty'
import {cause} from './reader'
import {FT,MPH} from './line'

function tool(id:string,label:string,pic:Parameters<typeof icon>[0]){
 return `<button data-city="${id}" aria-label="${label}" title="${label}">${icon(pic)}</button>`
}
const pedal=(key:string,label:string,text:string)=>`<button data-pedal="${key}" aria-label="${label}">${text}</button>`
const tag=(id:string,text='')=>`<span data-display="${id}">${text}</span>`
export class Cab {
 readonly root=document.createElement('div')
 readonly panel=document.createElement('div')
 readonly road=document.createElement('div')
 readonly glass
 private displays=new Map<string,HTMLElement>()
 private bar
 private landing
 private scale
 private clockRow
 private pedals
 private repeaters
 private abs
 private light
 private entry
 private guest
 private message
 private switches:Switchboard
 constructor(){
    this.root.id='manhattan'
    this.root.hidden=true
    this.panel.className='ms-panel'
    this.road.className='ms-road'
    this.root.append(this.road,this.panel)
    this.road.innerHTML=`
    <div class="ms-stop ms-dark">
     <div class="ms-head"><b>${tag('code')}</b>${tag('street')}<strong>${tag('distance')}</strong></div>
     <div class="ms-name">${tag('name')}</div>
     <div class="ms-times">${tag('count')}<span>${tag('schedule')}</span>${tag('offset')}</div>
     <div class="ms-curb" hidden><span>Front <b>${tag('frontGap')}</b></span><span>Rear <b>${tag('rearGap')}</b></span><i></i></div>
     <div class="ms-length"><i></i></div>
    </div>
    <div class="ms-glass" aria-hidden="true"><div class="ms-clearance" hidden><svg viewBox="0 0 336 100" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="1.6"><path/><path/><path stroke="#ff6542"/><path stroke="#ffce6c"/><path/></svg><span></span></div></div>
    <div class="ms-utility ms-dark">
     ${openDesk+tool('mute','Sound · M','sound')+tool('camera','Change view · C','camera')+tool('timetable','Timetable','map')+tool('pause','Pause · Esc','pause')}
    </div>
    ${board}
    ${inspectors}
    <div class="ms-instruments">
     <div class="ms-nav ms-dark"><button data-city="one" aria-label="Signal left" title="Signal left · 1"><b class="ms-left">◀</b></button><p>${tag('direction')}</p><button data-city="two" aria-label="Signal right" title="Signal right · 2"><b class="ms-right">▶</b></button></div>
     <div class="ms-face ms-dark">
       <div class="ms-pedals" aria-hidden="true"><i data-axis="brake"></i><i data-axis="power"></i></div>
       <div class="ms-abs" hidden>ABS</div>
       <div class="ms-limit">SPEED<br>LIMIT<b>${tag('limit','25')}</b></div>
       <div class="ms-value"><strong>${tag('mph')}</strong><small>MPH</small></div>
       <div class="ms-lamps"><i></i><i></i><i></i></div>
       <div class="ms-phase">${tag('signal')}<small>${tag('signalft')}</small></div>
     </div>
     <div class="ms-clock ms-dark">${tag('gear')} <span>${tag('clock')}</span> · ${tag('riders')}</div>
    </div>
    <div class="ms-center">
      <button type="button" data-city="packet" class="ms-letter">${icon('book')}${tag('envelope')}</button>
      <button type="button" data-city="remind" class="ms-letter">${icon('sound')}${tag('reminder')}</button>
      <div class="ms-note" role="status">${tag('note')}</div>
      <div class="ms-routine ms-dark">
       <div class="ms-live-read">${tag('action')}</div>
       <div class="ms-explain">${tag('tip')}</div>
      </div>
    </div>
    <div class="ms-commands">
     <div class="ms-group ms-dark"><button data-city="rangeR" aria-label="Select reverse" title="Select reverse · 4" hidden>R</button><button data-city="rangeD" aria-label="Select drive" title="Select drive · 6" hidden>D</button>${tool('assist','Steering assist · G','wheel')+tool('course','Pedal coach · X','adjust')+tool('slow','Parking brake · T','clock')+tool('horn','Horn · H','horn')}</div>
     <div class="ms-doors">${button('bags','Aisle','case','ms-aisle')+button('doors',tag('doors'),'doors','ms-door')}</div>
    </div>
    <div class="ms-touch ms-steer">
      ${pedal('KeyA','Steer left',icon('left'))+pedal('KeyD','Steer right',icon('right'))}
    </div><div class="ms-touch ms-go">
      ${pedal('KeyS','Brake / reverse','Brake')+pedal('KeyW','Accelerator','Drive')}
    </div>
    <div class="ms-conversation" hidden lang="en" role="status" aria-atomic="true"><b>${tag('speaker')}</b>${tag('words')}</div>
    <div class="ms-walk" hidden>
      <div class="ms-compass ms-dark">
        <div class="ms-head"><b>${tag('route')}</b>${tag('where')}<strong>${tag('pace')}</strong></div>
        <div class="ms-name">${tag('location')}</div>
        ${tag('return')}
      </div>
      <div class="ms-footbar">
        <p class="ms-flash ms-dark" role="status">${tag('walkNote')}</p>
        <div class="ms-footbuttons ms-dark">
         <button data-city="seat-controls">${tag('seating')}</button>
         <button data-city="finish-ride" hidden>End ride</button>
         <button data-city="bags"><kbd>B</kbd>Drive</button>
         <button data-city="exit"><kbd>Q</kbd>${tag('request')}</button>
         <button data-city="rear"><kbd>Y</kbd>Long Aisle</button>
         <button data-city="reset"><kbd>R</kbd>${tag('find')}</button>
         <button data-city="remind"><kbd>F</kbd>${tag('greet')}</button>
         <button data-city="doors"><kbd>E</kbd>${tag('use')}</button>
        </div>
        <p class="ms-foothelp">${tag('foothelp')}</p>
      </div>
      <span class="ms-sight" aria-hidden="true"></span>
      <div class="ms-pad ms-dark">
       ${pedal('KeyW','Walk forward','▲')+pedal('KeyA','Step left','◀')+pedal('KeyS','Step back','▼')+pedal('KeyD','Step right','▶')}
      </div>
    </div>
    <button class="ms-restore" data-city="picture" aria-label="Show instruments">${icon('expand')}</button>`
    document.body.append(this.root)
    this.switches=new Switchboard(this.road)
    this.glass=this.get('.ms-glass')
    for(const node of this.root.querySelectorAll<HTMLElement>('[data-display]'))this.displays.set(node.dataset.display!,node)
    this.bar=this.get('.ms-length i')
    this.landing=this.get('.ms-curb')
    this.clockRow=this.get('.ms-times')
    this.scale=this.get('.ms-curb i')
    this.repeaters=[this.get('.ms-left'),this.get('.ms-right')]
    this.pedals = Array.from(this.road.querySelectorAll<HTMLElement>('.ms-pedals i'))
    this.abs = this.get('.ms-abs')
    this.light=this.get('.ms-lamps')
    this.entry=this.get('.ms-door')
    this.guest=this.get('.ms-aisle')
    this.message=this.get('.ms-note')
 }
 get(key:string){return this.root.querySelector<HTMLElement>(key)!}
 private set(key:string,text:string){
    const node=this.displays.get(key)!
    if(node.textContent!==text)node.textContent=text
 }
 render(d:Duty,view:number,wheel:boolean,training:boolean,touch:boolean,muted:boolean,address?:import('./publicAddress').CabLine|null){
    const relief=d.relief,foot=d.foot,walk=foot.walk,outside=walk.active
    const walking=relief.operating
    const guide=this.get('.ms-utility [data-city=timetable]'),title=outside?'Street guide · '+bindings.name('Z'):'Timetable'
    if(title!==guide.title){guide.title=title;guide.setAttribute('aria-label',title)}
    this.switches.update(d)
    const school=d.school?.live?d.school:undefined
    this.set('limit',school?'5':String(d.postedLimit))
    const panel=this.get('.ms-group')
    panel.querySelector<HTMLButtonElement>('[data-city=assist]')!.hidden=!!school
    panel.querySelector<HTMLButtonElement>('[data-city=course]')!.hidden=!!school
    for(const letter of ['R','D']){
       const button=this.get('[data-city=range'+letter+']')
       button.hidden=!school
       if(school)button.setAttribute('aria-pressed',String(d.gear.range===letter))
    }
    this.glass.classList.toggle('backing',d.clearance.reversing)
    const accelerator=this.get('.ms-go [data-pedal="KeyW"]')
    const drive=d.gear.range==='R'?'Back':'Drive'
    if(accelerator.textContent!==drive)accelerator.textContent=drive
    const words=d.coach.company.line??address
    const caption=this.get('.ms-conversation')
    caption.hidden=!words||walk.inside||outside&&walk.distance>11
    if(words&&!caption.hidden){
      this.set('speaker',words.name)
      this.set('words',words.text)
      caption.dataset.side=words.x<0?'left':'right'
    }
    if(walking){
      for(const code of this.road.querySelectorAll('kbd')){
        const label=code as HTMLElement
        const letter=label.dataset.orig??=label.textContent!
        const bound=bindings.name(letter)
        if(label.textContent!==bound)label.textContent=bound
      }
    }
    this.road.classList.toggle('walk',walking)
    this.road.classList.toggle('street',outside)
    const end=walking&&!outside&&d.index===d.stages&&relief.atDoor(d)&&!relief.exitRequested
    const compact=walking&&foot.observing&&!end
    this.road.classList.toggle('window',compact)
    this.get('.ms-walk').hidden=!walking
    if(walking){
      const show=(action:string,want:boolean)=>this.get('.ms-walk [data-city='+action+']').hidden=!want
      const request=relief.exitRequested,here=relief.atDoor(d)
      const prompt=foot.rear&&!foot.sitting&&!outside&&this.root.classList.contains('night-service')?'':foot.prompt,near=outside?null:foot.neighbour
      this.set('where',end?'Last stop':compact?d.parked?'At stop':'Next':outside?'On foot':foot.sitting?'Passenger seat':'Mr. March at the wheel')
      const walkingHint=d.book.hint()
      this.set('location',outside?walk.place:d.book.due?'Walk · '+d.book.due.name:d.voyage.label||d.runningTo.stop.name)
      this.set('route',d.line.code)
      this.set('pace',outside?(walk.inside?'Inside':''):(Math.round(Math.abs(d.bus.v)*MPH)+' mph'))
      this.set('return',outside?(walkingHint||walk.hint):request?'Getting off at the next clear stop':d.parked?'At the stop · '+d.coach.seated+' aboard':distance(d.guidance.remaining)+' · '+d.coach.seated+' aboard')
      this.set('request',request?'Cancel stop':here?'Get off':'Get off next')
      this.set('find',walk.returning?'Walking back':'Walk back')
      this.set('greet',outside?'Break '+walk.target:'Greet '+(near?.name.split(' ')[0]||''))
      this.set('use',prompt)
      this.set('seating',compact?'Controls':'Window ride')
      show('seat-controls',foot.sitting&&!end)
      show('finish-ride',end)
      show('bags',!outside)
      show('rear',!outside&&(!foot.rear||foot.sitting))
      show('exit',!outside&&(!foot.front||foot.sitting))
      show('remind',outside?!!walk.target:!!near&&prompt!=='Say hello')
      show('reset',outside&&!walk.canBoard)
      show('doors',!!prompt)
      const flash=d.flashTime>0?d.flash:d.activityTime>0&&!outside?d.activity:''
      this.set('walkNote',flash)
      this.get('.ms-flash').hidden=!flash
      this.get('.ms-flash').classList.toggle('courtesy',d.courtesy)
      // All three are large touch targets on the coach itself.
      this.get('.ms-footbuttons').classList.toggle('physical',outside?prompt==='Board bus':
        !foot.sitting&&(foot.front||prompt==='Sit down'))
      this.set('foothelp',touch?'Drag to look around':outside?'WASD walk   ·   Shift run   ·   '+bindings.name('Z')+' guide   ·   V hide':'WASD walk   ·   Drag to look   ·   C turn   ·   V hide')
      const c=this.get('.ms-utility [data-city=camera]')
      c.hidden=outside
      if(!outside)c.title=foot.sitting?'Turn to window or aisle · C':'Turn around · C'
      c.setAttribute('aria-label',c.title)
    }else{
      const c=this.get('.ms-utility [data-city=camera]')
      c.hidden=false;c.title='Change view · C';c.setAttribute('aria-label',c.title)
    }
    const b=d.bus, adv=d.guidance,gap=d.gap,t=d.stop
    const open=d.status==='loading',park=d.status==='parked',closing=d.status==='closing'
    const roll=d.rolling,pole=roll?d.route.delta(d.s,t.s):adv.remaining
    const berth=!roll&&gap.can&&d.active&&!open&&!closing
    const count=d.index+1
    const difference=Math.round(t.due-d.time)
    const speed=Math.round(Math.abs(b.v)*MPH)
    const red=adv.color==='red', stop=adv.wait
    const late=difference< -80
    const near=adv.remaining<29
    const cab=adv.taxi&&adv.taxi.room<47&&!d.voyage.visitors?adv.taxi:undefined
    const progress=d.works?.progress(d.s)??Infinity
    const repair=progress>=-118&&progress<=74
    const slow=!training&&b.v>1.55&&adv.near>0&&adv.near<brakeCue(b,d.gear.fade)
    const reader=d.coach.reader
    const action=reader.active?cause(reader.active):d.gear.spring?'Low air · spring brakes':park?'Ready for boarding':open?d.lockedStep?d.stepRequest:d.coach.clear?(!d.model.stepwells.settled?'Doors moving':d.index===d.stages?'All clear · end of route':d.holdUntil?'Early · hold '+d.holdUntil+'s':'All clear · ready to depart'):
       d.coach.gettingOff+' off · '+d.coach.waiting+' waiting · '+d.coach.seated+' seated':
       closing?'Stand clear · doors closing':d.setBrake?'Parking brake set':
       !roll&&gap.blocked?(d.operation.access?'Plate blocked by stop pole':'Door blocked by stop pole'):
       berth?gap.exact?'Precise stop':'At the curb':adv.remaining< -4.75?'Stop behind you':
       cab?cab.trip.phase==='out'?'Taxi pulling away':cab.trip.phase==='rank'?'Taxi at the curb':'Taxi pulling in':
       slow?adv.wait?'Brake for the light':'Brake for the stop':
       near?gap.aligned?'Bring the bus to a stop':'Pull in at the stop pole':
       stop&&adv.distance<48?Math.abs(b.v)<.18?'Wait for green':'Brake before the crosswalk':
       repair?(progress< -74?'15 mph zone ahead':progress< -23?'Work zone · ease left':progress<23?'Pass the crew at 15 mph':'Return to the curb lane'):
       adv.speed<9?'Slow for the turn':roll?'No request · continue':d.requested?'Stop requested':d.line.pattern==='request'&&d.coach.waiting?d.coach.waiting+' waiting at the stop':d.index<=1?'Stay in the curb lane':''
    const use=touch?'Doors':'E'
    const tip=reader.active?(reader.prompt?'Reader held · passenger will retry':'Reading again…'):d.gear.spring?'Recharging · '+Math.round(d.gear.psi)+' psi':park?use+' to take passengers':open?d.lockedStep?use+' to open':departureAdvice(d,touch):
      closing?'Brake interlock engaged':d.setBrake?(touch?'Release brake to drive':'T to release'):
      !roll&&gap.blocked?'Check ahead · creep forward until clear':
      berth?use+' to open · '+Math.max(0,Math.round(gap.f*FT*12))+' in from curb':
      adv.remaining< -4.75?'Ease back or recover with R':
      cab?(b.v>cab.safe+.38?'Brake gently':cab.room<8?'Leave room':'Watch the gap')+' · '+distance(Math.max(0,cab.room)):
      slow?(touch?'Brake':'S')+' · '+distance(adv.near)+' to go':
      near?(gap.parallel?(adv.remaining<-.45?'Past the mark · brake gently':distance(adv.remaining)+' to the mark'):'Keep both doors within 3 ft'):
      stop&&adv.distance<48?'Stop line in '+distance(adv.distance):
      repair?(progress< -74?distance(-74-progress)+' to the sign':progress<23?'Follow the amber markings':'Watch your right mirror'):
      adv.speed<9?'Aim for '+Math.floor(adv.speed*MPH)+' mph':
      roll?'Next stop · '+d.runningTo.stop.name:
      training?(touch?'Hold Drive':'Hold W')+' · pedal coach on':touch?'Brake before each light':'W / S · drive / brake'
    const prompt=school?.hint(touch)??(d.operation.detailed?d.operation.hint:undefined)
    const extra=d.operation.edge&&open&&!d.operation.detailed
    this.set('action',prompt?.[0]??(extra?'Assisted boarding':action))
    this.set('tip',prompt?.[1]??(extra?'The front plate will stow when clear':tip))
    this.get('.ms-routine').hidden=!action&&!prompt&&!extra
    this.set('direction',t.stop.uptown?'Madison Ave ↑':'Fifth Ave ↓')
    const next=turnAhead(d,62)
    if(next){
       const {signal:turn,ahead}=next
       this.set('direction','Left · '+(turn.axis?'E '+turn.street+' St':turn.x<60?'Fifth Ave':'Madison Ave')+' · '+distance(ahead))
    }
    this.set('code',d.line.code)
    this.set('street',d.voyage.kind==='tide'&&d.voyage.label?(b.keel?.share??0)>.8?'Pelagos · afloat':'Pelagos':d.voyage.label||t.stop.sign)
    this.set('name',(d.book.due?'◆ ':roll?'Pass · ':'')+t.stop.name)
    const lining=!roll&&d.status==='approach'&&(!adv.wait||adv.remaining<5)&&Math.abs(gap.yaw)<.55?approachCard(gap):undefined
    this.landing.hidden=!lining
    this.clockRow.hidden=!!lining
    if(lining){
      this.set('frontGap',lining.front)
      this.set('rearGap',lining.rear)
      if(this.landing.dataset.shade!==lining.shade)this.landing.dataset.shade=lining.shade
      this.scale.style.left=lining.pointer+'%'
    }
    this.set('distance',lining?.mark??(open||park||closing||berth?'Here':distance(pole)))
    this.set('count',count+' / '+d.timetable.length)
    this.set('schedule',clock(d.start+t.due))
    this.set('offset',Math.abs(difference)<=12?'On time':Math.abs(difference)>100?'Due in '+Math.floor(Math.abs(difference)/60)+'m':Math.abs(difference)+'s '+(difference<0?'late':'left'))
    if(difference< -100)this.set('offset',Math.floor(-difference/60)+'m late')
    this.displays.get('offset')!.classList.toggle('delayed',late)
    this.bar.style.width=100*(d.index+1-Math.max(0,Math.min(1,pole/(d.index?d.route.wrap(t.s-d.timetable[d.index-1].s):1))))/d.timetable.length+'%'
    if(school){
       this.set('name',school.title)
       this.set('street','Curb school')
       this.set('distance',school.mark)
       this.set('count','Step '+(school.sequence.step+1)+' / 3')
       this.set('schedule','5 mph max')
       this.set('offset','Clock held')
       this.bar.style.width=((school.sequence.step+1)*100/3)+'%'
       if(lining){
          this.scale.style.left=Math.max(0,Math.min(100,50-4*school.distance))+'%'
          if(school.sequence.step<2)this.landing.dataset.shade=!gap.parallel?'wide':Math.abs(school.distance)<=.5?'exact':Math.abs(school.distance)<=1.28?'in':'outside'
       }
    }
    this.set('mph',String(speed))
    this.abs.hidden=!b.abs
    const torque=b.backing&&d.gear.range==='auto'?b.brake:b.throttle*(1-b.brake)
    this.pedals[0].style.transform='scaleX('+(d.gear.cylinder/85).toFixed(2)+')'
    this.pedals[1].style.transform='scaleX('+torque.toFixed(2)+')'
    this.displays.get('mph')!.classList.toggle('delayed',speed>(school?5:d.postedLimit))
    this.light.dataset.color=adv.color
    this.set('signal',adv.color==='amber'?'Amber':red?'Red':'Green')
    this.set('signalft',distance(adv.distance))
    this.set('gear',d.operation.detailed?d.operation.display:b.locked?'P':b.backing||b.v<-.08?'R':'D'+d.gear.gear)
    this.set('clock',clock(d.clock))
    this.set('riders',d.coach.seated+' aboard')
    this.set('doors',closing?'Closing':d.lockedStep?'Open '+d.lockedStep:d.queued?'Queued':open?d.index===d.stages?'Finish':'Close':'Doors')
    this.entry.classList.toggle('ready',berth||open)
    this.guest.classList.toggle('eligible',d.active)
    this.guest.setAttribute('aria-disabled',String(!d.active))
    this.road.classList.toggle('touch-road',touch)
    this.road.dataset.turn=String(d.lit||d.model.windshield.reduced?d.turn:0)
    for(let i=0;i<2;i++){
      const arrow=this.repeaters[i],side=i?1:-1,zone=d.fleet.watch.read(side)
      const danger=d.turn===side&&!d.operation.hazards
      arrow.parentElement!.setAttribute('aria-pressed',String(danger))
      arrow.classList.toggle('warn',danger&&!!zone)
      if(zone===arrow.dataset.watch)continue
      if(zone){
        arrow.dataset.watch=zone
        arrow.title=(side===1?'Right':'Left')+' · Vehicle '+(zone==='alongside'?'alongside':'approaching from behind')
        arrow.setAttribute('aria-label',arrow.title)
        arrow.setAttribute('role','img')
      }else{
        delete arrow.dataset.watch
        arrow.removeAttribute('title')
        arrow.removeAttribute('aria-label')
        arrow.removeAttribute('role')
      }
    }
    this.glass.hidden=view===2||view===3
    const notes=d.notes
    const packet=this.get('.ms-letter[data-city=packet]')
    const remind=this.get('.ms-letter[data-city=remind]')
    packet.hidden=!(d.parked&&notes.discovered&&notes.pending)
    remind.hidden=!((d.status==='approach'&&notes.requested(d.index,adv.remaining))||(reader.prompt&&!d.relief.operating))
    remind.classList.toggle('run-slip',d.circulate&&!d.operation.detailed&&!reader.prompt)
    if(!packet.hidden)this.set('envelope',(touch?'':'J · ')+(notes.kind==='case'?'Found paper '+notes.clues+' / 3':'Read note'))
    if(!remind.hidden)this.set('reminder',(touch?'':bindings.name('F')+' · ')+(reader.prompt?reader.label:'Remind rider'))
    const note=d.flashTime>0?d.flash:d.activityTime>0&&packet.hidden?d.activity:''
    this.set('note',note)
    this.message.hidden=!note
    this.message.classList.toggle('on-desk',!!d.deskText||d.courtesy)
    this.get('[data-city=assist]').setAttribute('aria-pressed',String(wheel&&!school))
    this.get('[data-city=course]').setAttribute('aria-pressed',String(training&&!school))
    this.get('[data-city=slow]').setAttribute('aria-pressed',String(d.setBrake))
    const m=this.get('[data-city=mute]')
    if(m.dataset.muted!==String(muted)){m.innerHTML=icon(muted?'quiet':'sound');m.dataset.muted=String(muted)}
 }
}
