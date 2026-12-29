import {validNext,type Turn} from './interline'
import {type YardSlip,validateSlip} from './yardCard'
import {type PassageSave,validPassage} from '../voyage/events'
import {validMachine,type MachineState} from './plant'
import {validSlot} from './roster'
import {validMeasure} from './meter'
import {patterned,isPattern,type Pattern,indexOfService} from './patterns'
import { services } from './line'
import type { Duty,Landing } from './duty'
import { manifest } from './schedule'
import { ShiftNotes } from './notes'

export interface Relief {
 version:1; turn?:Turn; slot?:number; yard?:YardSlip; entrances?:number; pattern?:Pattern; planned?:boolean; recovery?:boolean; seed:number; line:number; sky:number; index:number; rest:boolean
 passage?:PassageSave; plant?:MachineState; running?:number; reliefMetres?:number; reliefSeconds?:number; layover?:number
 time:number; inspection?:number; psi:number; calls:Landing[]; seats:number[]
 red:number; rough:number; speeding:number; crashes:number; tows:number
 asked:boolean; helped:boolean; read:number; answer:number
}

export const reliefKey='waypoint-relief-v1'
const counter=(n:number,limit=1000000)=>Number.isInteger(n)&&n>=0&&n<=limit
const plausible=(n:number)=>Number.isFinite(n)&&Math.abs(n)<1e7
/** Reconstruct all narrative data from a seed and served stops. No
 * serialized materials, passenger objects or literal text are trusted. */
export function valid(q:Relief){
 if(!q||q.version!==1||!counter(q.seed,2147483647)||!counter(q.line,services.length-1)||!counter(q.sky,3))return false
 if(q.turn!==undefined&&(q.slot!==undefined||!validNext(q.turn,q.line,q.sky)||!q.plant||q.plant.measured!==q.turn.plant.measured))return false
 if(q.slot!==undefined&&(!validSlot(q.slot,q.line,q)||q.passage?.choice!=='chance'))return false
 if(q.yard!==undefined&&!validateSlip(q.yard))return false
 if(q.entrances!==undefined&&![1,2,3].includes(q.entrances))return false
 if(q.planned!==undefined&&typeof q.planned!=='boolean')return false
 if(q.recovery!==undefined&&typeof q.recovery!=='boolean')return false
 if(q.passage!==undefined&&(!validPassage(q.passage)||q.passage.lift>.002))return false
 if(q.plant!==undefined&&!validMachine(q.plant))return false
 if(q.pattern!==undefined&&(!isPattern(q.pattern)||(!q.planned&&q.pattern!=='local')))return false
 const line=patterned(services[q.line],q.pattern)
 if(!counter(q.index,line.calls.length-1)||q.index===0||!Array.isArray(q.calls)||q.calls.length!==1+q.index)return false
 if(![q.red,q.rough,q.crashes,q.tows].every(n=>counter(n))||![q.time,q.speeding,q.psi,q.inspection===undefined?0:q.inspection].every(n=>plausible(n)&&n>=0)||q.psi>125)return false
 if(![q.running,q.reliefMetres,q.reliefSeconds,q.layover].every(n=>n===undefined||plausible(n)&&n>=0))return false
 if(![q.rest,q.asked,q.helped].every(k=>typeof k==='boolean')||!counter(q.read,3)||![-1,0,1,2].includes(q.answer))return false
 let last=0
 for(const v of q.calls){
   if(!v||typeof v.exact!=='boolean'||typeof v.miss!=='boolean'||![v.early,v.seconds,v.gap,v.dwell].every(plausible))return false
   if(v.meter!==undefined&&!validMeasure(v.meter))return false
   if(v.seconds<last||v.seconds>q.time||v.dwell<0)return false
   last=v.seconds
 }
 if(q.calls[q.index].miss||q.calls[0].miss||!Array.isArray(q.seats)||!q.seats.every(n=>counter(n,49))||new Set(q.seats).size!==q.seats.length)return false
 const tickets=manifest(line,q.seed,+q.rest)
 if(q.calls.some((v,i)=>v.clear!==undefined&&(v.clear!==true||v.miss||v.exact||v.dwell||v.gap||
     i===0||i===q.index||q.pattern!=='request'||tickets.some(t=>t.from===i||t.to===i))))return false
 const seated=tickets.filter(p=>p.from<=q.index&&!q.calls[p.from].miss&&p.to>q.index)
 const notes=new ShiftNotes(line,tickets,q.seed,q.rest)
 q.calls.forEach((v,i)=>{if(!v.miss&&!v.clear)notes.docked(i)})
 return q.seats.length===seated.length&&notes.clues>=q.read&&(q.answer<0||notes.clues===3)
}
export function readRelief():Relief|undefined{
 try{
   const value=localStorage.getItem(reliefKey)
   if(!value||value.length>48000)return
   const record=JSON.parse(value)
   if(valid(record))return record
 }catch{ /* Storage can be unavailable without blocking the road. */ }
}

export function keepDuty(d:Duty){
 const q:Relief={version:1,turn:d.connection,slot:d.slot,yard:d.yard,entrances:d.model.stepwells.selection,pattern:d.line.pattern,planned:d.planned,recovery:d.recovery,passage:d.voyage.snapshot(),plant:d.operation.snapshot(),line:indexOfService(d.line),sky:d.sky,seed:d.seed,rest:d.rest,index:d.index,time:d.time,inspection:d.inspection,
   running:d.running,reliefMetres:d.relief.metres,reliefSeconds:d.relief.seconds,layover:d.relief.waiting,
   calls:d.calls.map(v=>({...v})),red:d.red,rough:d.rough,speeding:d.speeding,crashes:d.crashes,tows:d.tows,
   seats:d.coach.seatNumbers(),asked:d.notes.asked,helped:d.notes.helped,read:d.notes.read,answer:d.notes.answer,psi:d.gear.psi}
 try{
    if(!valid(q))return false
    localStorage.setItem(reliefKey,JSON.stringify(q))
    return true
 }catch{return false}
}
export function settleDuty(d:Duty){
 const q=readRelief()
 if(!q||q.line!==indexOfService(d.line)||q.seed!==d.seed||q.slot!==d.slot||(q.pattern??'local')!==(d.line.pattern??'local'))return
 try{localStorage.removeItem(reliefKey)}catch{/* Private window. */}
}