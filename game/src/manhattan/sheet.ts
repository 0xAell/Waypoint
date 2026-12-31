import {second} from './interline'
import {stamps} from './memento'
import {format as exercise} from './shunting'
import {receipt} from './yardCard'
import {woodcut} from './windowPost'
import {choices,tickets,type Choice} from '../voyage/events'
import {choices as patterns,patterned,serviceName,type Pattern} from './patterns'
import {bestSolo,driverName,trip} from './recorder'
import {details,reason,recordable} from './meter'
import {readRelief} from './relief'
import {icon} from '../ui/glyphs'
import {services,alignment,latitude,FT,type Service} from './line'
import {skies} from './district'
import {run,weatherSeconds} from './schedule'
import type {Duty,RecordCard} from './duty'

export const two=(v:number)=>String(Math.floor(v)).padStart(2,'0')
export function clock(t:number,sec=true){
 return two(t/3600%24)+':'+two(t/60%60)+(sec?':'+two(t%60):'')
}
export function duration(t:number){
 return Math.floor(t/60)+'m '+two(t%60)+'s'
}
export function distance(m:number){
 return Math.abs(m)*FT>1150?(m/1609.344).toFixed(2)+' mi':Math.round(m*FT)+' ft'
}
export const levels=['Full control','Wheel assist','Pedal coach','Both aids']
export const assistance=(wheel:boolean,pedal:boolean)=>levels[+wheel+2*+pedal]
export const button=(key:string,label:string,pic?:Parameters<typeof icon>[0],clazz='',pressed?:boolean)=>`<button data-city="${key}" class="${clazz}"${pressed===undefined?'':' aria-pressed="'+pressed+'"'}>${pic?icon(pic):''}${label}</button>`

// Paper dispatch diagram, with street spacing and the paired direction
// of travel tied to the geometry used for driving. Always north up.
function strip(line:Service,d?:Duty){
 const {north,south,calls}=line
 const scale=336/(latitude(south)-latitude(north))
 const y=(street:number)=>42+(latitude(street)-latitude(north))*scale
 let streets=''
 for(let k=south;k<=north;k++){
    const main=[59,65,72,79,86,96,north,south].includes(k)
    const yy=y(k)
    streets+=`<path d="M153 ${yy}H417" stroke="${main?'#c8bfa8':'#ddd5bf'}" stroke-width="${main?4:1.1}"/>`
    if(main)streets+=`<text x="210" y="${yy+4}" fill="#6b6a5d" text-anchor="middle" class="ms-number">E ${k}</text>`
 }
 const names=calls.map((stop,i)=>{
   const right=stop.uptown, x=right?249:171, yy=y(stop.cross),dir=right?1:-1
   return `<g class="${d?.index===i?'ms-live':''}"><path d="M${x} ${yy}h${dir*10}" stroke="currentColor" stroke-width="1.55"/>
    <circle cx="${x}" cy="${yy}" r="4.6" stroke="#162e38" stroke-width="2.2" fill="${d&&i<d.index?'#23806e':'#fffbe7'}"/>
    <text x="${x+dir*16}" text-anchor="${right?'start':'end'}" y="${yy+4.2}">${stop.name}</text></g>`
 }).join('')
 const dot=d?`<g transform="translate(${171+(d.bus.x-.9)/154.8*78} ${42+(d.bus.z-latitude(north))*scale})">
 <circle r="10" fill="#fff"/><circle r="8" fill="#0d55aa"/>
 <path d="M0-5L4 4L0 2L-4 4Z" fill="#fff" transform="rotate(${-d.bus.yaw*180/Math.PI})"/></g>`:''
 return `<svg class="ms-strip" viewBox="0 0 420 420" role="img" aria-label="Fifth Avenue south from East ${north}th, Madison Avenue north from East ${south}th">
 <rect x="0" y="0" width="420" height="420" fill="#f4eedc"/>
 <path fill="#cadcc0" d="M0 0H165V420H0Z"/>
 <path stroke="#b2d0c0" fill="none" stroke-width="5" d="M0 110Q62 63 5 37T120 0M5 418Q124 323 33 266T96 138T95 0 M1 403Q127 333 101 278T160 252M134 420Q83 363 111 322T129 272T87 236"/>
 ${streets}
 <rect x="171" y="42" rx="10" width="78" height="336" fill="none" stroke="#fff" stroke-width="12"/>
 <rect x="171" y="42" rx="10" width="78" height="336" fill="none" stroke="#183849" stroke-width="7"/>
 <path d="M201 379h18m-7-5 7 5-7 5 M219 42h-18m7-5-7 5 7 5" fill="none" stroke="#ad6722" stroke-linejoin="round" stroke-width="2.7"/>
 <text x="12" y="22" class="ms-number">CENTRAL PARK</text>
 <text x="171" y="22" text-anchor="middle" class="ms-number">5 AV ↓</text>
 <text x="249" y="22" text-anchor="middle" class="ms-number">MADISON ↑</text>
 <text x="12" y="405" class="ms-number">SOUTHBOUND</text>
 <text x="405" y="405" text-anchor="end" class="ms-number">NORTHBOUND</text>
 <path d="M389 36l6-20 6 20-6-5Z" fill="currentColor"/><text x="395" y="13" text-anchor="middle" class="ms-number">N</text>
 ${names}${dot}</svg>`
}

export function options(wheel:boolean,pedal:boolean){
 return `<div class="ms-options">${button('assist','Wheel assist','wheel','ms-aid',wheel)}${button('course','Pedal coach','adjust','ms-aid',pedal)}</div>
 <p class="ms-read">${wheel?'Steer to override the wheel.':'Steer through all four turns.'} ${pedal?'Hold drive for help braking at stops and lights.':'Brake for traffic lights, turns and stops.'}</p>`
}
const routes=services.map(base=>{
  const path=alignment(base),limited=patterned(base,'limited')
  return {mi:(path.length/1609.344).toFixed(1),seconds:run(base,path).at(-1)!.due,limited:run(limited,alignment(limited)).at(-1)!.due}
})
import {postmark as print} from '../voyage/postmarks'
export function board(choice:Choice,requests=true){
 return `<section class="ms-card ms-tickets">
  <header><span>Line 13 <i>/</i> Dispatch</span>${button('dispatch','Back','exit')}</header>
  <div><h2>Choose a journey</h2>
  <p>Select a city shift or set out on a special trip. Your route, stops and passengers stay with you.</p>
  <div class="ms-board">${choices.map((k,i)=>button('trip-'+k,
    print(k)+`<span class="ms-print"><span>${String(i+1).padStart(2,'0')}</span><strong>${tickets[k][0]}</strong><small>${tickets[k][1]}</small></span>`,undefined,'ms-choice',choice===k)).join('')}</div>
  <div class="ms-requests">${button('requests',requests?'Passenger songs · On':'Passenger songs · Off','record','ms-request',requests)}
   <small>On an ordinary shift with the radio on, a rider may ask for a song. You keep the wheel.</small>
  </div>
  </div></section>`
}
export function riderPass(selected:number,sky:number,choice:Choice,pattern:Pattern){
 const line=patterned(services[selected],pattern)
 const card=(park:boolean)=>
   button('ride-'+(park?'right':'left'),
     woodcut(park,sky)+`<span class="wp-type">${park?'Right window':'Left window'}</span>
     <strong>${park?'Park side':'Avenue side'}</strong>
     <small>${park?'Along the park wall on Fifth, then a close view of the shops on Madison.':'Across the lanes to the façades of Fifth Avenue. Look for the yellow cabs.'}</small>
     <span class="wp-claim">Take this seat ${icon('arrow')}</span>`,undefined,'wp-pane')
 return `<section class="ms-card wp-pass"><header><span>Line 13 <i>/</i> Passenger ticket</span><div>${button('album','Roll','camera')+button('dispatch','Back','exit')}</div></header>
 <div class="wp-book">
   <div class="wp-type">${line.code} · ${line.name} &nbsp; / &nbsp; ${skies[sky].name} · ${line.calls.length} stops</div>
   <h2>Choose a window</h2>
   <p>Mr. March will drive the full circuit. Drag to look around or turn toward the aisle to see who’s talking.</p>
   <div class="wp-pair">${card(false)+card(true)}</div>
   <div class="wp-detail"><span>${print(choice)}<b>${tickets[choice][0]}</b></span><p>Open <b>Controls</b> to stand, get off at a stop or take the wheel. Your driver will wait if you step outside.</p></div>
 </div></section>`
}
export function dispatch(selected:number,sky:number,steering:boolean,training:boolean,log:RecordCard[],choice:Choice='chance',pattern:Pattern='local'){
 const line=patterned(services[selected],pattern)
 const best=bestSolo(log.filter(q=>q.code===line.code&&(q.pattern??'local')===pattern))
 const estimate=(pattern==='limited'?routes[selected].limited:routes[selected].seconds)+((pattern==='rush'?7:1)+weatherSeconds(sky))*line.calls.length-(pattern==='request'?10*Math.floor(line.calls.length*.275):0)
 const save=readRelief()
 return `<section class="ms-card ms-pickup">
 <header><span>Line 13 <i>/</i> New York</span><div>${button('roster','Roster','case','wk-link')}${log.length?button('history','Records','book'):''}${button('home','Depot','exit')}</div></header>
 <div class="ms-pages">
 <div class="ms-main"><div class="ms-corridor"><h2>Manhattan duty</h2>
 ${save?button('relief','Resume '+services[save.line].code+(save.pattern?' '+serviceName[save.pattern]:'')+' · '+patterned(services[save.line],save.pattern).calls[save.index].name+' · '+duration(save.time),'clock','ms-relief'):''}
 <div class="ms-lines">${services.map(base=>patterned(base,pattern)).map((l,i)=>button('choose-'+i,`<b>${l.code}</b><strong>${l.name}</strong><small>${routes[i].mi} mi <i>·</i> ${l.calls.length} stops</small>`,undefined,'ms-pick',i===selected)).join('')}</div>
 <div class="ms-patterns" role="group" aria-label="Service pattern">${patterns.map(k=>button('work-'+k,serviceName[k],undefined,'',k===pattern)).join('')}</div>
 <p class="ms-description">${line.description}</p>
 </div><div class="ms-shift-settings">
 <p class="ms-label">Shift conditions</p>
 <div class="ms-skies">${skies.map((q,i)=>button('sky-'+i,`<span>${q.name}</span><small>${two(q.hour)}:00</small>`,undefined,'',sky===i)).join('')}</div>
 ${options(steering,training)}
 ${button('tickets',print(choice)+`<span><small>Journey</small><b>${tickets[choice][0]}</b></span><em>Change →</em>`,undefined,'ms-journey')}
 <div class="ms-bottom ms-pull">${button('begin','<span>Take the wheel<small>Quick departure</small></span>','arrow','ms-yes')+button('operator','<span>Operator shift<small>Cold start · manual controls</small></span>',undefined,'ms-operator')+button('ride','<span>Ride along<small>Window seat</small></span>',undefined,'ms-ride')}</div>
 <div class="ms-before-line"><div class="sb-learn">${button('school','Curb school',undefined,'ms-before')+button('inspect','Pre-trip inspection',undefined,'ms-before')}</div><small>${best!==undefined?'Solo best '+best+' / 100':'One circuit'} · ~${Math.round(estimate/60)} min</small></div>
 </div></div>
 <aside><h3>${line.code} <i>/</i> ${line.name}</h3>${strip(line)}
 <p>Fifth Ave downtown · Madison Ave uptown</p></aside>
 </div></section>`
}

function timeNote(d:Duty,i:number){
 const visit=d.calls[i]
 if(!visit||visit.miss||visit.clear)return ''
 if(visit.early< -80)return Math.round(-visit.early)+'s late · '
 if(i!==d.stages&&visit.early-visit.dwell>35){
    if(i===d.index&&d.status==='loading')return 'Hold '+d.holdUntil+'s · '
    return 'Left '+Math.round(visit.early-visit.dwell)+'s early · '
 }
 return 'On time · '
}
function issue(d:Duty){
 const plus=d.timetable.reduce((n,t)=>n+t.extra,0)
 if(!plus)return ''
 return (plus<60?plus+'s':duration(plus))+' allowed for '+(d.sky===3?'snow and boarding':d.sky===1?'rain and boarding':'busy stops')+'. '
}
function stops(d:Duty){
 return `<div class="ms-scroll" tabindex="0" aria-label="Timetable">${d.timetable.map(({stop,due},i)=>{
  const visit=d.calls[i]
  return `<div class="ms-tr${i===d.index?' here':''}"><b>${two(i+1)}</b>
    <div>${i===d.book.call?'◆ ':''}${stop.name}<small>${stop.sign}</small></div>
    <time>${clock(d.start+due)}</time>
    <span>${visit?visit.clear?'Through':visit.miss?'Passed':(visit.exact?'● ':'')+clock(d.start+visit.seconds):d.timetable[i].clear&&i!==d.book.call&&(d.index!==i||d.rolling)?'On request':'—'}</span>
    ${visit?.meter?`<small class="ms-riding">${timeNote(d,i)+details(visit)}</small>`:''}</div>`
 }).join('')}</div>`
}

function connection(d:Duty,q:RecordCard){
 if(q.turn){
   const a=q.turn
   return `<div class="ms-interline"><span><small>Double run · ${services[a.from].code} → ${q.code}</small><strong>${a.aboard+q.aboard} boarded · ${distance(a.metres+(q.metres??0))}</strong>${(a.plant.litres+d.gear.litres).toFixed(2)} L total · ${duration(a.time+q.time+a.wait)} · ${d.active?'first grade '+a.points:'grades '+a.points+' / '+q.points}</span></div>`
 }
 if(d.active)return ''
 const next=second(q,d.gear.psi)
 if(!next)return ''
 const {line,pattern,turn}=next
 return `<div class="ms-interline"><span><small>Same bus · ${clock(turn.departure,false)} · ${duration(turn.wait)} break</small><strong>${services[line].code} · ${services[line].name} · ${serviceName[pattern]}</strong>Stay on for one more circuit from this stop.</span>${button('next-run','Drive '+services[line].code,'arrow','ms-yes')}</div>`
}
export function review(d:Duty,steering:boolean,training:boolean,tab:string,muted:boolean,job='',album=false){
 const q=d.score()
 const driver=trip(q)
 const title=!d.active?'End of service':'Driver’s log'
 const main=tab==='controls'?`<div class="ms-runsheet"><h2>Cab controls</h2><div>${d.active&&!d.relief.operating?button('stance','Seat &amp; mirrors','adjust','ms-evidence'):''}${button('rig','Wheel setup','wheel','ms-evidence')}</div></div>
 <dl class="ms-keys">
 <dt>W / S</dt><dd>${d.operation.detailed?'Accelerate in the selected direction / apply service brake.':'Drive / service brake. At rest, press S again for reverse.'}</dd>
 ${d.operation.detailed?'<dt>F</dt><dd>Help with a card or folded transfer at the entrance. Riders can retry on their own.</dd>':''}
 <dt>0</dt><dd>Cab panel. On a controller click the right stick, use the D-pad and A, click again to exit.</dd>
 ${d.operation.detailed?`<dt>3</dt><dd>Start or stop in N with park set. Hold Space for one second, release and board.</dd>
 <dt>4 5 6</dt><dd>Reverse, neutral, drive. Select at rest with brakes applied and doors shut. Release park with T.</dd>
 <dt>7 / 8</dt><dd>Lower at a stop and extend the front plate. After boarding, stow the plate before raising.</dd>`:''}
 <dt>, / .</dt><dd>Cycle wipers / toggle demist. The wipers clear rain outside. Warm air clears mist inside.</dd>
 <dt>9</dt><dd>Cycle hydraulic retarder. Slows on lift-off above walking speed.</dd>
 <dt>A / D</dt><dd>Steer left / right. Pull down on either side and trace the rim, or drag sideways for a faster turn. Tap the center for the horn.</dd>
 <dt>Shift</dt><dd>Hold for a lighter pedal and smaller steering corrections. The red strip shows brake pressure, green shows power.</dd>
 <dt>− / =</dt><dd>At rest, inspect switches or ignition. Click a fitting or the route card. Press again to face the road.</dd>
 <dt>; / '</dt><dd>Open or close front / centre doors separately.</dd>
 <dt>[ / ]</dt><dd>Hold to check left / right. Release to face forward.</dd>
 <dt>U O / I K</dt><dd>Look across / up and down. You can also drag.</dd>
 <dt>Z</dt><dd>Street guide. Find shops, people, walks and unfinished errands.</dd>
 <dt>Space</dt><dd>Emergency brake</dd>
 <dt>E</dt><dd>Open doors at a stop. Press again to close once the aisle clears.</dd>
 <dt>1 / 2</dt><dd>Left / right turn signal</dd>
 <dt>T</dt><dd>Parking brake, at rest</dd>
 <dt>G / X</dt><dd>Wheel assist / pedal coach</dd>
 <dt>C / V</dt><dd>Cycle cameras / hide instruments</dd>
 <dt>B</dt><dd>Let Mr. March drive. Press again to take the wheel.</dd>
 <dt>Q</dt><dd>Step off at the next clear stop. Press again to cancel. He waits for you.</dd>
 <dt>WASD</dt><dd>Walk on board or outside. Hold Shift to hurry. Drag to look around.</dd>
 <dt>C / E</dt><dd>Turn in the aisle. E to sit, enter a shop, inspect an object or board.</dd>
 <dt>F / R</dt><dd>Greet someone in the aisle or break a fixture outside. R walks back to the coach.</dd>
 <dt>Y</dt><dd>Walk to the back while Mr. March drives. On a record tour, look for the jukebox beside the tea counter.</dd>
 <dt>J / F</dt><dd>Read found papers / remind a rider</dd>
 <dt>H / L</dt><dd>Horn / saloon lights</dd>
 ${d.voyage.performance?'<dt>M</dt><dd>Mute or unmute sound. Choose music at the rear jukebox.</dd>':'<dt>M / N</dt><dd>Mute sound / toggle cab radio</dd>'}
 ${album && d.voyage.performance?'<dt>Shift + B</dt><dd>Walk back to the wheel during a song</dd>':''}
 <dt>R</dt><dd>Recover in lane at a 4 point cost</dd>
 <dt>/</dt><dd>Pocket camera · photograph the current view</dd>
 <dt>P / Esc</dt><dd>Pause / resume</dd></dl>`:
 tab==='timetable'?`<div class="ms-runsheet"><h2>Running times</h2>${q.calls?button('export','CSV','export','ms-evidence'):''}</div><p class="ms-read">${issue(d)}Scheduled / actual. ● Close berth. Stay within 80s late and hold if over 35s early.</p>${stops(d)}`:
 `${d.active?`<div class="ms-runsheet"><h2>${title}</h2><div>${button('shutter','Camera','camera','ms-evidence')}</div></div>`:`<h2>${title}</h2>`}<p class="ms-desc">${d.line.name} · ${skies[d.sky].name} · ${duration(d.time)}</p>
 ${job}
 ${stamps(q)}
 ${connection(d,q)}
 <div class="ms-summary">
 <div><strong>${q.aboard}</strong>boarded</div><div><strong>${q.exact} / ${d.served}</strong>precise stops</div><div><strong>${q.onTime}</strong>on time</div>
 </div>
 ${recordable(q)?`<div class="tg-summary"><span><strong>${driverName(driver.driver)}</strong> · ${distance(driver.total)}</span>${button('trace','Driving record',undefined,'tg-read')}</div>`:''}
 ${!d.active?`<div class="gt-save"><span>Souvenir ticket · 7½ × 3 in</span>${button('memento','Save ticket','export')}</div>`:''}
 <div class="ms-marks"><div>Front / rear <b>${Math.round(d.gear.psi)} / ${Math.round(d.gear.rearPsi)} psi</b></div><div>Engine <b>${Math.round(d.gear.rpm)} rpm</b></div><div>Red signals <b>${q.red}</b></div><div>Over limit <b>${q.speeding}s</b></div><div>Contacts <b>${q.crashes}</b></div><div>Rough moves <b>${q.rough}</b></div><div>Missed stops <b>${q.missed}</b></div><div>Recoveries <b>${q.tows}</b></div><div>Fuel used <b>${d.gear.litres.toFixed(2)} L</b></div><div>Plate stops <b>${d.operation.assisted}</b></div><div>Retarder <b>${(d.gear.retardedKJ/1000).toFixed(2)} MJ</b></div><div>Discs <b>${Math.round(d.gear.brakeC)} °C</b></div></div>
 ${d.school?.slip?`<p class="ms-read">${exercise(d.school.slip)} <br>Mirrors ${(d.school.slip.eyes&1)+(d.school.slip.eyes>>1)} / 2 · ${d.school.slip.lamp?'Indicated':'No signal'} · Peak ${d.school.slip.peak} mph · ${d.school.slip.cones} cones touched</p>`:''}
 ${d.yard?`<p class="ms-read">${receipt(d.yard)}</p>`:''}
 ${q.favor?`<p class="ms-read">${q.helped?'Personal reminder given':d.index>d.notes.favor!.to||!d.active?'Rider reminder missed':'Reminder requested · '+d.notes.alertText}</p>`:''}
 ${q.note?button('packet',d.notes.label,'book','ms-evidence'):''}
 ${d.active?options(steering,training):`<div class="ms-rating"><b>${q.points}</b> / 100 <span>Service grade</span></div><p class="ms-coaching">${reason(q)}</p>`}`
 return `<section class="ms-card">
 <header><span>${d.line.code} <i>/</i> ${clock(d.clock)}</span><div>${button('overview','Log',undefined,'',tab==='overview')}${button('timetable','Stops',undefined,'',tab==='timetable')}${d.active?button('controls','Keys',undefined,'',tab==='controls')+button('mute','',muted?'quiet':'sound','ms-sound'):''}</div></header>
 <div class="ms-pages"><div class="ms-main"> ${main}
 <div class="ms-bottom">
 ${d.active?button('resume','Resume','arrow','ms-yes')+(d.school?.live&&tab==='overview'&&Math.abs(d.bus.v)<=.12?button('repeat-lesson','Retry lesson'):button('guide','Guide','map'))+button('leave','End duty'):(d.slot===undefined?button('again','Dispatch','arrow','ms-yes'):button('back-week','Roster','arrow','ms-yes')+button('again','Dispatch'))+button('home','Depot','exit')}
 </div></div>
 <aside><h3>${d.line.code} <i>/</i> ${d.line.name}${d.line.pattern?' · '+serviceName[d.line.pattern]:''}</h3>${strip(d.line,d)}
 <p>${d.active?'Next · '+d.runningTo.stop.name:'Back at '+d.line.calls[0].name}</p></aside></div></section>`
}
