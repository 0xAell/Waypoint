import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {createServer} from 'vite'
const survey=JSON.parse(readFileSync('src/manhattan/survey.json','utf8'))
assert.equal(survey.streets.length,41)
assert.ok(survey.blocks.length>900)
assert.ok(survey.blocks.every(([x,z,h,year,outline])=>Number.isFinite(x+z+h+year)&&h>0&&outline.length>=6&&outline.length%2===0))
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
 const {services,alignment,curb,elevation,latitude}=await server.ssrLoadModule('/src/manhattan/line.ts')
 const { manifest,lights,lamp,run,berth,preview,steer}=await server.ssrLoadModule('/src/manhattan/schedule.ts')
 const { BusPhysics }=await server.ssrLoadModule('/src/bus/physics.ts')
 const { Colliders }=await server.ssrLoadModule('/src/world/colliders.ts')
 const {Platoon}=await server.ssrLoadModule('/src/manhattan/flow.ts')
 const { academy, drive }=await server.ssrLoadModule('/src/manhattan/instructor.ts')
 const {landmarkLot}=await server.ssrLoadModule('/src/manhattan/landmarks.ts')
 for(const [x,z] of [[31.1,-2699.7],[187.5,-1261.1],[196.2,-1392.2]]){
   assert.ok(survey.blocks.some(([a,b])=>a===x&&b===z))
   assert.ok(landmarkLot(x,z),'New architectural study shares a generic building lot')
 }
 const {Driveline,brakingPoint}=await server.ssrLoadModule('/src/manhattan/driveline.ts')
 const {caller,localEnglish,spokenName}=await server.ssrLoadModule('/src/manhattan/publicAddress.ts')
 assert.equal(spokenName('East 65th Street'),'East 65th Street')
 assert.equal(localEnglish([{lang:'en-US',localService:false}]),undefined)
 assert.equal(localEnglish([{lang:'en-US',localService:false},{lang:'en-AU',localService:true}]).lang,'en-AU')
 assert.equal(caller(services[0],1).includes('Jewish Museum'),true)
 assert.match(caller(services[0],services[0].calls.length),/last stop/i)
 const {ShiftNotes,caseFile,invites}=await server.ssrLoadModule('/src/manhattan/notes.ts')
 let cases=0, visits=0, oddities=0, favors=0
 const reached=new Set()
 for(let seed=44007;seed<45607;seed++) {
    const line=services[seed%3],tickets=manifest(line,seed,0)
    const note=new ShiftNotes(line,tickets,seed,false)
    const quiet=new ShiftNotes(line,manifest(line,seed,1),seed,true)
    assert.equal(quiet.kind,'quiet')
    if(note.kind!=='quiet')oddities++
    if(note.kind==='invite'){visits++;reached.add(note.story.key)}
    if(note.kind==='case'){
      cases++
      const f=caseFile(seed)
      const inside=f.entries.filter(e=>e.from-f.skew<=f.alarm&&e.until-f.skew>=f.alarm)
      assert.equal(inside.length,1)
      assert.notEqual(inside[0],f.entries.find(e=>e.from<=f.alarm&&e.until>=f.alarm))
      assert.ok(!note.choose(0))
      assert.ok(!note.discovered)
      for(let i=0;i<line.calls.length;i++){
         note.docked(i)
         if(i<note.start)assert.equal(note.clues,0)
         if(i===note.start)assert.equal(note.clues,1)
      }
      assert.equal(note.clues,3)
      assert.ok(!note.choose(f.entries.findIndex(e=>e!==inside[0]))&&!note.solved)
      assert.ok(note.choose(f.entries.indexOf(inside[0]))&&note.solved)
    }
    if(note.favor){
       favors++; const request=note.favor
       assert.ok(tickets.includes(request)&&!request.guest&&request.to!==line.calls.length)
       assert.ok(!note.alert(request.to,50))
       note.met(request)
       assert.ok(!note.alert(request.to-1,50)&&!note.alert(request.to,150))
       assert.ok(note.alert(request.to,72)&&note.helped)
       assert.ok(!note.alert(request.to,54))
    }
 }
 assert.ok(cases>175&&cases<530&&visits>376&&oddities<1110&&favors>920)
 assert.ok(invites.length>=8&&reached.size===invites.length)
 console.log({cases,visits,oddities,favors})
 const gear=new Driveline()
 for(let i=0;i<660;i++){
    gear.update(1/60,i/42,.43,0,false)
    assert.ok(gear.rpm>=630&&gear.rpm<=2520&&gear.ratio>0&&gear.ratio<=1.2)
 }
 assert.equal(gear.gear,4)
 for(let i=659;i>=0;i--)gear.update(1/60,i/42,0,.1,false)
 assert.equal(gear.gear,1)
 for(let i=0;i<30;i++)gear.update(1/60,0,0,1,false)
 const initial=gear.psi
 for(let i=0;i<30;i++)gear.update(1/60,0,0,1,false)
 assert.ok(initial>105&&gear.psi>=initial-.05)
 for(let i=0;i<24;i++){
   gear.update(.1,0,0,0,false);gear.update(.1,0,0,1,false)
 }
 assert.ok(gear.warning&&gear.spring&&gear.compressor)
 for(let i=0;i<6000;i++)gear.update(1/60,0,0,0,false)
 assert.ok(!gear.spring&&!gear.warning&&!gear.compressor&&gear.psi<=125&&gear.psi>119)
 assert.ok(brakingPoint(10,.9)>brakingPoint(10,.1)&&brakingPoint(10,.1)>27)
 for (const line of services){
   const r=alignment(line)
   assert.ok(r.length>2800&&r.length<6500)
   assert.ok(r.stops.length>=7)
   let s0=0
   for(const s of r.stops){
     const p=r.at(s)
     assert.ok(Math.abs(p.curve)<.003)
     assert.ok(s>s0+42,s)
     assert.ok(Math.abs(p.y-elevation(p.z))<.08)
     s0=s
     const q=r.offset(s,curb(p)-1.58)
     assert.ok(Math.abs(r.delta(r.project(q.x,q.z).s,s))<.035)
   }
   assert.ok(r.signals.length>20)
   assert.ok(r.pts.every(p=>Math.abs(p.curve)<.077&&Math.abs(Math.hypot(p.tx,p.tz)-1)<.001&&!p.bay))
   const plans=lights(line,r)
   assert.equal(plans.length,r.signals.length)
   assert.ok(plans.every((p,i)=>p.s>0&&p.s<r.length&&(!i||p.s>plans[i-1].s)))
   const traffic=new Platoon(r,plans,988274)
   let checks=0
   for(let i=0;i<3600;i++){
     traffic.step(i/30,1/30,0,99,0)
     for(const [k,c] of traffic.cars.entries()){
       const leader=traffic.cars[(k+1)%traffic.cars.length]
       assert.ok(r.wrap(leader.s-c.s)>5&&r.wrap(leader.s-c.s)<600)
       assert.ok(c.v>=0&&c.v<13&&Number.isFinite(c.x+c.z))
       if(c.braking)checks++
     }
   }
   assert.ok(checks>600)
   const passing=new Platoon(r,plans,245,8.91)
   for(let k=0;k<430;k++)passing.step(k/30,1/30,0,200,0)
   const straight=passing.cars.filter(c=>Math.abs(r.at(c.s).tx)<.01)
   assert.ok(straight.length>=10)
   for(const car of straight){
     const p=r.at(car.s)
     assert.ok(Math.abs(Math.hypot(p.x-car.x,p.z-car.z)-Math.abs(p.hw-8.91))<.01)
   }
   const {walk,people,inCrosswalk}=await server.ssrLoadModule('/src/manhattan/crossing.ts')
   for(const signal of plans) {
      if(signal.turn)continue
      const paths=people(signal,58947,false)
      assert.ok(paths.length>0&&paths.length<=4)
      for(const traveler of paths){
       let onRoad=0
       for(let k=0;k<signal.period*8;k++){
        const t=k/8, p=walk(signal,t,traveler)
        if(lamp(signal,t)==='green')assert.ok(!inCrosswalk(signal,t,paths))
        if(Math.abs(p.x-signal.x)<(signal.x<50?7:8)){
           assert.equal(lamp(signal,t),'red')
           assert.ok(p.z!==signal.z)
           assert.ok(inCrosswalk(signal,t,[traveler]))
           onRoad++
        }
       }
       assert.ok(onRoad>=8*7&&onRoad<8*18)
      }
   }
   const trip=run(line,r)
   assert.equal(trip.length,r.stops.length+1)
   let odd=0
   for(let i=1;i<=200;i++){
     const m=manifest(line,i,0)
     assert.deepEqual(m,manifest(line,i,0))
     const onboard=trip.map(()=>0)
     for(const {from,to,guest} of m){
       assert.ok(to>from&&to<=r.stops.length)
       for(let j=from;j<to;j++)onboard[j]++
       if(guest)odd++
     }
     assert.ok(Math.max(...onboard)<25)
     assert.ok(m.filter(p=>p.guest).length<=1)
   }
   assert.ok(odd>18&&odd<160)
   assert.ok(!manifest(line,100,1).some(r=>r.guest))
   const bus=new BusPhysics(r,{ground:(_x,z)=>elevation(z)},new Colliders())
   let s=r.stops[0],best=999, speed=0, passed=0, limit=999
   bus.place(s,curb(r.at(s))-1.55)
   for(let i=0;i<90000&&passed<r.length-1;i++){
     const target=preview(r,s)
     const e=target-bus.v
     const turn=steer(bus,r,s,Infinity)
     bus.update(1/60,{throttle:Math.max(0,Math.min(.59,e)),brake:Math.min(.45,Math.max(0,-e*.31)),steer:turn})
     const q=r.project(bus.x,bus.z)
     passed+=r.delta(s,q.s)
     s=q.s
     best=Math.min(best,r.at(s).hw-q.lat)
     speed=Math.max(speed,bus.kmh)
     for(const i of [-1,1]) {
       const w=bus.toWorld(1.065,0,i*3)
       const f=r.project(w.x,w.z)
       limit=Math.min(limit,r.at(f.s).hw-f.lat)
     }
   }
   console.log(line.code,r.length,r.stops.length,r.signals.length,{odd,passed,best,speed,limit})
   assert.ok(limit>.04)
   assert.ok(best>1.23)
   assert.ok(passed>r.length-3)
   assert.equal(lamp(plans[0],100),lamp(plans[0],100+plans[0].period))
   bus.place(r.stops[0],r.at(r.stops[0]).hw-1.55)
   assert.ok(berth(r,bus,r.stops[0]).can)
   bus.v=1
   assert.ok(!berth(r,bus,r.stops[0]).can)
   for(const wetness of [.08,.73]){
     let s=r.stops[0], t=wetness>.4?31:5,reds=0,fast=0,harsh=0
     bus.place(s,curb(r.at(s))-1.55)
     bus.wetness=wetness
     for(const [i,stop] of trip.entries()){
       if(!i)continue
       const until=t+195
       const human={throttle:1,brake:0,steer:0}
       bus.passengers=wetness>.4?17:6
       for(;t<until;t+=1/60){
         const advice=academy(r,plans,s,bus,stop.s,t)
         // The coach must aim upstream of the pedestrian emergency envelope,
         // even if no one happens to step off the curb on this signal.
         if(advice.wait&&advice.color==='red'&&bus.v>.45&&bus.v<3.65&&advice.distance<5)
           assert.ok(advice.distance>.39*bus.v+bus.v*bus.v/7.88+1.15,'Coach brake overlaps emergency envelope '+[advice.distance,bus.v])
         const controls=drive(bus,r,s,stop.s,human,advice,true,true)
         bus.update(1/60,controls)
         const q=r.project(bus.x,bus.z)
         const moved=r.delta(s,q.s)
         if(moved>advice.distance&&advice.color==='red')reds++
         if(bus.v>11.22)fast++
         if(bus.gLong< -3.6)harsh++
         s=q.s
         if(Math.abs(r.delta(s,stop.s))<1.53&&Math.abs(bus.v)<.018)break
       }
       const gap=berth(r,bus,stop.s)
       assert.ok(gap.exact,JSON.stringify({line:line.code,i,t,gap,v:bus.v}))
       t+=17
     }
     console.log('shift',line.code,wetness,t,reds,fast,harsh)
     assert.equal(reds,0); assert.equal(fast,0)
   }
 }
 assert.ok(Math.abs(latitude(96)-latitude(59)+3001)<2)
} finally {await server.close()}
