import {clamp,lerp,Rng,smooth,wrapAngle} from '../core/math'
import {requestList} from './onRequest'
import {roadLock} from './column'
import type {BusPhysics} from '../bus/physics'
import type {Route} from '../world/route'
import {dock,FIFTH,latitude,MADISON,width,type Service} from './line'

export interface Fare {from:number;to:number;guest?:string;paid:boolean;style:number}
// The rider walks up in ordinary clothes. The passenger mirror might
// tell a different story later. One quiet run after every visitation.
export function manifest(line:Service,seed:number,rest:number) {
 const rng=new Rng(seed)
 const n=line.calls.length
 const bookings:Fare[]=[]
 const peak=rng.pick([.83,1,1.18])
 const rush=line.pattern==='rush'
 const guest=!rest&&rng.next()<.47?rng.int(2,n-4):-1
 for(let i=0;i<n;i++){
   const demand=line.calls[i].name
   const extra=i===0?2:(demand==='The Met'||demand==='Guggenheim'||demand==='Grand Army Plaza'?1:0)
   let count=Math.max(1,Math.round(peak*rng.range(.1,3.37))+extra)
   if(rush){
     // Keep the front assistance seats and door clear. Long journeys
     // cannot run through more names than the repertory contains.
     let available=26
     // Reserve one possible boarding at each subsequent stop until
     // this group has left. This bound also covers all six-stop trips.
     for(let m=i;m<Math.min(n,i+6);m++)
       available=Math.min(available,26-(m-i)-bookings.filter(t=>t.to>m).length)
     const remaining=108-bookings.length-(n-1-i)
     count=Math.max(1,Math.min(i?rng.int(3,5)+extra:8,available,remaining))
   }
   for(let k=0;k<count;k++){
     const strange=i===guest&&!k
     const to=Math.min(n, i+(strange?3:rush?rng.int(2,6):rng.int(1,5)))
     bookings.push({from:i,to,guest:strange?rng.pick(['kappa','mothman','professor','hermit']):undefined,paid:rng.next()>.21,style:rng.int(1,99999999)})
   }
 }
 return line.pattern==='request'?requestList(bookings,n,seed):bookings
}

export interface Signal {
 s:number; x:number; z:number; street:number; face:number; turn:boolean
 offset:number; green:number; period:number; axis:number; width:number
}
function cycle(street:number,x:number,southbound=x===FIFTH){
 const period=64
 const offset=(street*(southbound?9:-9)+(x===FIFTH?3:23))%period
 const green=width(street)>7?35:42
 return {period,offset,green}
}
// Every service runs in the same district. Only the timetable's lights
// have an along-route distance. Keep those references intact for braking.
export function allSignals(plan:Signal[]){
 const map=[...plan]
 for(const x of [FIFTH,MADISON])for(let k=59;k<=96;k++) {
   if(plan.some(l=>l.street===k&&l.x===x))continue
   map.push({...cycle(k,x),s:-1,x,z:latitude(k),street:k,face:x===FIFTH?Math.PI:0,width:width(k),axis:1,turn:false})
 }
 return map
}

export function lights(line:Service,r:Route):Signal[]{
 const {north,south}=line
 const span=north-south
 return r.signals.map((centre,i)=>{
   const a=i<span, b=i>span&&i<=2*span
   const turn=i===span-1||i===span||i===2*span||i===2*span+1
   const k=a?north-1-i:b?south+i-span:i===span?south:north
   const x=a||i===2*span+1?FIFTH:MADISON, z=latitude(k)
   const face=a?Math.PI:b?0:i===span?-Math.PI/2:Math.PI/2
   const main=a||b
   const w=main?width(k):x===FIFTH?7:8
   // Stop line sits before the crosswalk. Offset separately at each
   // radius because the corner sample is already on its approach.
   const s=turn?r.wrap(centre-1.8):centre-w-4.7
   const {period,offset,green}=cycle(k,x,a)
   return {x,z,s,street:k,face,turn,period,offset:main?offset:offset-green-5,green:main?green:period-green-10,axis:main?1:0,width:w}
 })
}

export const phase=(l:Signal,time:number)=>((time+l.offset)%l.period+l.period)%l.period
export const lamp=(l:Signal,t:number)=>{const d=phase(l,t);return d<l.green?'green':d<l.green+3?'amber':'red'}
export function perpendicular(l:Signal,t:number){
 const h=phase(l,t)
 if(h<l.green+5||h>=l.period-2)return 'red'
 return h<l.period-5?'green':'amber'
}
export function nextLight(plan:Signal[],r:Route,s:number){
 const a=r.wrap(s+5.64)
 const l=plan.find(q=>q.s>=a)??plan[0]
 return {signal:l,distance:r.wrap(l.s-a)}
}
// Dispatch fixes all times before the doors open. A normal call allows
// two boardings and three alightings. Extra loads are capped so a large
// queue at one stop doesn't become free running time on the next block.
// These are simulator values, fitted to the boarding and traction models.
export const weatherSeconds=(sky:number)=>sky===3?3:sky===1?1:0
// Closely spaced local stops share a signal progression. A succession
// of full queues costs more than the extra door time at a single stop.
// Budget 0–3 seconds per leg at sign-on, inside the ordinary 7s cap.
// Keep yesterday's print for drivers returning to a saved shift.
export function run(line:Service,r:Route,fares:readonly Fare[]=[],sky=0,allowRecovery=true){
 let due=0,through=false
 const n=r.stops.length
 const local=!line.pattern||line.pattern==='local'
 const recovery=allowRecovery&&local&&n>0?clamp(Math.round(4*(fares.length/n-2.5)),0,3):0
 const board=new Uint16Array(n),off=new Uint16Array(n+1)
 for(const t of fares){
    board[t.from]++
    off[t.to]++
 }
 return [...line.calls,line.calls[0]].map((stop,i)=>{
    const a=r.stops[i%n]
    const d=r.wrap(a-r.stops[(i+n-1)%n])
    const corners=line.calls[(i+n-1)%n].uptown!==stop.uptown
    // In-service seconds. Allow for boarding and one signal cycle on
    // the crosstown legs. Timing stops should never reward speeding.
    const load=i?Math.min(line.pattern==='rush'?16:7,recovery+2*Math.max(0,board[i-1]-2)+Math.max(0,off[i-1]-3)):0
    const extra=i?load+weatherSeconds(sky):0
    // A through call never budgets door cycles or a stationary dwell.
    if(i)due+=Math.round(d/8.85+(corners?71:19))+extra-(through?10:0)
    const clear=line.pattern==='request'&&fares.length>0&&i>0&&i<n&&!board[i]&&!off[i]
    through=clear
    return {s:a,due,stop,extra,...(clear?{clear:true}:{})}
 })
}

export function berth(r:Route,b:BusPhysics,s:number){
 const p=r.at(s)
 const proj=r.project(b.x,b.z)
 const longitudinal=r.delta(proj.s,s)
 const gap=p.hw-proj.lat-1.26
 const yaw=wrapAngle(Math.atan2(-p.tx,-p.tz)-b.yaw)
 const front=b.toWorld(1.26,0,-4.38), rear=b.toWorld(1.26,0,.6)
 const edge=(x:number,z:number)=>p.hw+(x-p.x)*p.tz-(z-p.z)*p.tx
 const f=edge(front.x,front.z),q=edge(rear.x,rear.z)
 const parallel=Math.abs(yaw)<.158&&f>=-.07&&q>=-.07&&f<1&&q<1
 const aligned=parallel&&Math.abs(longitudinal)<4.75
 const can=aligned&&Math.abs(b.v)<.115&&Math.abs(b.side)<.14&&Math.abs(b.spin)<.06
 const exact=can&&Math.abs(longitudinal)<1.55&&f<.5&&q<.56&&Math.abs(yaw)<.065
 return {gap,f,q,longitudinal,yaw,parallel,aligned,can,exact}
}

// Aim from the rear axle. The projected axle is three metres behind
// the origin used by landing marks. Allow for the small slip angle at
// the front tyres. This steers only when route assistance is selected.
import {siteFor} from './works'
export function steer(bus:BusPhysics,r:Route,s:number,target:number){
 if(bus.v<-.08)return 0
 // A floating hull has both a rudder lag and a wake. Lead with the
 // present rate of turn before asking for more helm. A road driver
 // keeps the normal rear-axle pursuit point on dry ground.
 const float=bus.keel?.share??0
 const L=clamp(5.6+bus.v*.41,5.6,11)+float*clamp(bus.v*.71,0,5.9)
 const dist=Number.isFinite(target)?r.delta(s,target):Infinity
 const aim=s+L-2.95
 const p=r.at(aim)
 const bend=Math.max(Math.abs(p.curve),Math.abs(r.at(s+10).curve))
 const off=lerp(p.hw-2.25-smooth(.01,.048,bend)*.5,dock(r,aim),smooth(34,11,dist)*smooth(-24,-8,dist))
 const goal=r.offset(aim,off-(siteFor(r)?.shift(aim,2.29)??0))
 const dx=goal.x-bus.x+bus.fx*2.95,dz=goal.z-bus.z+bus.fz*2.95
 const cross=dx*bus.fz-dz*bus.fx
 const turn=Math.atan2(2*5.95*cross,Math.max(1,dx*dx+dz*dz))
 const max=roadLock(bus.v)
 const helm=float*(bus.spin*.61+(bus.keel?.rudder??0)*.18)
 return clamp((turn*(1.07+.12*float)-bus.spin*.035-helm)/max,-1,1)
}
export function preview(r:Route,s:number){
 let top=siteFor(r)?.limit(s)??10.7
 for(let d=0;d<=55;d+=5){
   const k=Math.abs(r.at(s+d).curve)
   if(k>.008)top=Math.min(top,Math.sqrt(1.46/k+2.75*Math.max(0,d-6)))
 }
 return top
}
