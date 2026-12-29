import {driverName,trip} from './recorder'
import {recordable} from './meter'
import {button,duration} from './sheet'
import {caseFile,hh,invites,ShiftNotes} from './notes'
import type {RecordCard,Duty} from './duty'
import {fromRecord,serviceName} from './patterns'

function casePage(n:ShiftNotes,archived:boolean){
 const f=n.file
 const checked=n.answer>=0?f.entries[n.answer]:null
 const solve=checked&&n.solved
 const print=(m:number)=>hh(m-f.skew)
 return `<div class="ms-folder"><div class="ms-text">
   <h2>The last punch</h2>
   <div class="ms-cutting">
    <div>THE ALDERWICK GAZETTE <b>1936</b></div>
    <h4>Night inspector murdered</h4>
    <p>At the stroke of <b>${hh(f.alarm)}</b> on the depot clock, Inspector Elsie Swift was murdered in the rear saloon. The driver heard her cry through the speaking tube. The only door had a time punch.</p>
   </div>
   <p>Only one other person was with Elsie. Who was inside at that minute?</p>
   ${n.clues<3?`<p class="ms-pencil">Keep the papers. Check the ticket tray at the next stop.</p>`:`<div class="ms-slip">
    <b>Clock shop · signed N. Tock</b><p>At 23:10 depot time, the rear door printed <b>${hh(10+f.skew)}</b>. Same error all night.</p>
   </div>`}
  </div>
  <div class="ms-witness">
   <p class="ms-label">Rear saloon <i>/</i> File ${f.number}</p>
   ${n.clues>=2?`<div class="ms-ledger"><div><span>Key holder</span><span>In</span><span>Out</span></div>
    ${f.entries.map(e=>`<div><span>${e.name}<small>${e.job}</small></span><time>${hh(e.from)}</time><time>${hh(e.until)}</time></div>`).join('')}</div>`:`<div class="ms-placeholder">Timecards missing</div>`}
   ${n.clues===2?'<p class="ms-pencil">A pencilled warning on the back reads “Check the punch.”</p>':''}
   ${n.clues<3?`<p class="ms-label">${n.clues} of 3 pieces filed</p>`:solve?`<div class="ms-finding" role="status"><b>Case closed</b><p>${checked.name} was in the saloon from ${print(checked.from)} to ${print(checked.until)}. The punch ran ${Math.abs(f.skew)} minutes ${f.skew>0?'fast':'slow'}.</p><p>In the new edition, Elsie’s daughter finally has a name to give the inspector. The paper smells of fresh ink.</p></div>`:`<div class="ms-leads">
     ${f.entries.map((e,i)=>button('lead-'+i,e.name,undefined,'',i===n.answer)).join('')}
     ${checked?`<p role="status">Check again. ${checked.name} was there from ${print(checked.from)} to ${print(checked.until)} on the depot clock.</p>`:`<p>${archived?'Mark a name in the depot copy.':'Mark one name. You can correct it.'}</p>`}
     </div>`}
   </div></div>`
}

function invitation(n:ShiftNotes){
 const s=n.story
 return `<div class="ms-invite">
  <article>
   <div class="ms-label">Lost property <i>/</i> ${s.where}</div>
   <h2>${s.title}</h2><p>${s.line}</p>
   <p class="ms-pencil">Leave the bus with Evelyn. Pip knows the way.</p>
   <div class="ms-stamp">Line • 13</div>
  </article>
 </div>`
}

export function packet(n:ShiftNotes,d?:Duty){
 const archived=!d
 const invite=n.kind==='invite'
 const travel=invite&&d?.parked
 const back=archived?'history':d.active?'resume':'overview'
 return `<section class="ms-card ms-packet">
  <header><span>Waypoint <i>/</i> Lost property</span>${button(back,archived?'Records':d.active?'Cab':'Log','exit')}</header>
  ${invite?invitation(n):casePage(n,archived)}
  <div class="ms-bottom">
   ${travel?button('follow','Follow Pip to '+n.story.where,'arrow','ms-yes'):''}
   ${invite&&!travel&&!archived&&d.active?'<div>Park at a stop to follow Pip.</div>':''}
   ${button(back,archived?'Duty records':d.active?'Back to cab':'Driver’s log',undefined,travel?'':'ms-yes')}
  </div>
 </section>`
}
export function history(log:RecordCard[]){
 const stops=log.reduce((sum,q)=>sum+q.calls-q.missed-(Array.isArray(q.detail)?q.detail.filter(v=>v?.clear).length:0),0)
 const riders=log.reduce((sum,q)=>sum+q.aboard,0)
 return `<section class="ms-card ms-history">
 <header><span>Operations <i>/</i> Evelyn Price</span>${button('dispatch','Dispatch','exit')}</header>
 <section>
  <h2>Duty records</h2>
  <div class="ms-desc">${log.length} completed · ${stops} calls served · ${riders} passengers</div>
  <div class="ms-scroll" tabindex="0">${log.map((record,i)=>{
   const n=record.note==='case',file=n&&record.collected===3
   const label=file?record.caseSolved?'Case closed':'Open case':n?'Part of a file':record.note?'Porter’s note':record.visit?'A visitor':''
   const title=driverName(trip(record).driver)
   return `<div class="ms-file"><strong>${record.code}</strong><span>${recordable(record)?button('record-'+i,title,'right','tg-read'):duration(record.time)}<small>${record.pattern?serviceName[record.pattern]+' · ':''}${recordable(record)?duration(record.time)+' · ':''}${record.aboard} aboard${record.helped?' · assisted':''}</small></span><b>${record.points} / 100${record.detail?.length?button('save-'+i,'CSV','export','ms-file-save'):''}</b>
   ${record.note?button('archive-'+i,label,'book'):`<small>${label}</small>`}</div>`
  }).join('')}</div>
  <div class="ms-bottom">${button('dispatch','Choose route','arrow','ms-yes')}</div>
 </section></section>`
}

// Rebuild the matrix from a seed, never from user-supplied HTML.
export function recall(q:RecordCard){
 const line=fromRecord(q)!
 const n=new ShiftNotes(line,[],q.seed,true)
 Object.assign(n,{kind:q.note==='case'?'case':'invite',story:invites[q.leaf??-1]??invites[0]})
 n.clues=q.note==='case'&&[1,2,3].includes(q.collected??0)?q.collected!:1
 if(q.caseSolved)n.choose(caseFile(q.seed).entries.findIndex((_,i)=>n.correct(i)))
 return n
}