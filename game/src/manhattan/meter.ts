import {fareDetail,validFare,type FareCheck} from './reader'
import {Recorder,readTape,validRibbon,type Ribbon} from './recorder'
import {FT,MPH} from './line'
import {fromRecord,serviceName} from './patterns'
import type {Landing,RecordCard} from './duty'

export type Measure={
 mph:number;wait:number;brake:number;side:number;assists:number
 board:number;exit:number;load:number;tap:number;check?:FareCheck;road?:Ribbon
}
// Only one accumulator per run. At each arrival, keep a compact snapshot.
// This never stores 60 Hz motion data or identifying passenger details.
export class Meter{
 private tape=new Recorder()
 private peak=0
 private held=0
 private long=0
 private lateral=0
 private bits=0
 sample(dt:number,v:number,forward:number,across:number,red:boolean,wheel:boolean,pedal:boolean,relief=false,gas=0,pressure=0,limit=25){
   this.tape.add(dt,v,gas,pressure,relief?2:(wheel||pedal)?1:0,limit)
   this.peak=Math.max(this.peak, Math.abs(v))
   this.long=Math.max(this.long,-forward)
   this.lateral=Math.max(this.lateral,Math.abs(across))
   if(red&&Math.abs(v)<.14)this.held+=dt
   this.bits|=+wheel|(+pedal<<1)
 }
 arrive():Measure{
   const m={road:this.tape.take(),mph:Math.round(this.peak*MPH*10)/10,wait:Math.round(this.held*10)/10,brake:Math.round(this.long*100)/100,
    side:Math.round(this.lateral*100)/100,assists:this.bits,board:0,exit:0,tap:0,load:0}
   this.peak=this.held=this.long=this.lateral=this.bits=0
   return m
 }
}
const options=['Manual','Steering','Pedal coach','Both']
const valid=(n:number)=>Number.isFinite(n)&&Math.abs(n)<1e7
export function validMeasure(m:Measure){
 return !!m&&[m.mph,m.wait,m.brake,m.side].every(n=>valid(n)&&n>=0)
    &&[m.board,m.tap,m.exit,m.load,m.assists].every(n=>Number.isInteger(n)&&n>=0&&n<=128)
    &&(m.check===undefined||validFare(m.check))&&m.tap<=m.board&&m.assists<=3&&(m.road===undefined||validRibbon(m.road))
}
export function recordable(q:RecordCard){
 const line=fromRecord(q)
 return !!line&&Array.isArray(q.detail)&&q.detail.length>1&&q.detail.length<=line.calls.length+1&&
   q.detail.slice(1).some(x=>x?.meter&&validMeasure(x.meter)&&x.meter.road?.tape)
}
export function details(v:Landing){
 const m=v.meter
 if(!m||!validMeasure(m))return ''
 const riders=v.clear?'No request':v.miss?'Bypassed':m.board+' on · '+m.exit+' off · '+m.load+' aboard · '+Math.round(v.dwell)+'s at stop'
 const trail=!m.mph?'':' · '+m.mph+' mph peak'+(m.wait?' · '+Math.round(m.wait)+'s at lights':'')
 return riders+trail+(m.check?' · '+fareDetail(m.check):'')
}
export function reason(q:RecordCard){
 if(q.crashes)return 'Leave room for the tail to swing. Look at the curbside mirror before committing to the turn.'
 if(q.red)return 'Watch the next signal as you pull out. Ease off before the crosswalk and stop behind the stripe.'
 if(q.missed)return 'Watch the distance to the next stop. Signal right first, then bring both doors to the curb.'
 if(q.speeding>1&&q.detail?.some(c=>c.meter?.road&&readTape(c.meter.road).some(p=>p.limit===15&&p.speed>15.5)))return 'Slow before the orange sign. Keep below 15 mph until the rear clears the repair.'
 if(q.speeding>1)return 'Build in coasting distance. Aim for 22 mph before the next set of lights.'
 if(q.rough){
   const worst=q.detail?.reduce((x,y)=>(y.meter?.side??0)>(x.meter?.side??0)?y:x)
   return (worst?.meter?.side??0)>3?'Finish most of the braking before turning. Hold an even speed through the bend.':'Start braking one bus length sooner. Ease off just before the bus stops.'
 }
 const stops=q.calls-(q.detail?.filter(v=>v.clear).length??0)
 if(q.exact<stops)return 'Square both doors with the sidewalk. Aim for about a foot of clearance.'
 if(q.onTime<stops){
   const late=q.detail?.some(c=>!c.clear&&c.early< -80)
   const early=q.detail?.some((c,i)=>!c.clear&&i<q.calls-1&&c.early-c.dwell>35)
   if(late&&early)return 'Hold for an early departure. When late, keep to the limit and leave as soon as the doors are clear.'
   if(late)return 'Running late? Prepare the doors at the curb and pull out as soon as it’s clear. Keep to the speed limit.'
   return 'Left early. Check the clock and wait at the curb until the hold clears.'
 }
 return 'Smooth run. All stops served on time with both doors close to the curb.'
}
const stamp=(t:number)=>{
 const seconds=Math.round(t)
 return [Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(x=>String(x).padStart(2,'0')).join(':')
}
// All text fields are authored route constants. Never use imported names
// or arbitrary local storage strings as spreadsheet expressions.
export function csv(q:RecordCard){
 const line=fromRecord(q)
 if(!line||!q.start||!valid(q.start)||q.start<=0||!Array.isArray(q.detail)||!q.detail.length||q.detail.length>line.calls.length+1)return ''
 const rows=['Service,Call,Stop,Due,Arrival,Departure or last sample,Arrival delay s,Dwell s,Curb gap in,Result,Boarded,Card,Transfers,Alighted,Aboard,Peak mph,Wait at lights s,Peak deceleration m/s2,Peak lateral m/s2,Aids enabled on approach']
 for(const [i,v] of q.detail.entries()){
   if(!v||![v.seconds,v.dwell,v.early,v.gap].every(valid))return ''
   const m=v.meter
   if(m!==undefined&&!validMeasure(m))return ''
   const name=line.calls[i%line.calls.length].name
   rows.push([line.pattern?line.code+' '+serviceName[line.pattern]:line.code,i+1,'"'+name.replaceAll('"','""')+'"',stamp(q.start+v.early+v.seconds),
     v.miss||v.clear?'':stamp(q.start+v.seconds),v.miss||v.clear?'':stamp(q.start+v.seconds+v.dwell),
     v.miss||v.clear?'':Math.round(-v.early),v.miss||v.clear?'':v.dwell.toFixed(1),v.miss||v.clear?'':Math.max(0,v.gap*12*FT).toFixed(1),
     v.clear?'No request':v.miss?'Passed':v.exact?'Close':'Served',m?.board,m?.tap,m?m.board-m.tap:'',m?.exit,m?.load,
     m?.mph,m?.wait,m?.brake,m?.side,i&&m?options[m.assists]:''].join(','))
 }
 return rows.join('\r\n')+'\r\n'
}
