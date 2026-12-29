import assert from 'node:assert/strict'
import {shift} from './through-harness.mjs'

await shift(async page=>{
 const report=await page.evaluate(async()=>{
   const {city,THREE:T}=waypoint
   const {lots}=await import('/src/borough/addresses.ts')
   const {dock}=await import('/src/manhattan/line.ts')
   const {approach}=await import('/tests/borough-grid.mjs')
   city.start(2,0,485)
   const d=city.duty,{camera}=city.street,w=d.foot.walk
   const {bus}=d,screen=w.display,id=926,e=lots[id].entry
   d.model.doors=1
   const arrive=()=>{
     approach(w,bus,e,5.15)
     if(screen.shown.size)throw Error('Built multiple distant interiors in the exit tick')
     if(!screen.loading.size)throw Error('No preparation started on foot')
   }
   const room=()=>screen.root.getObjectByName(e.name+' · '+id)
   const s=d.route.stops[d.line.calls.findIndex(c=>c.uptown&&c.cross===69)]
   bus.place(s,dock(d.route,s));bus.locked=true
   if(!w.start())throw Error('Unable to step off on Madison')
   if(room())throw Error('Built the whole bakery in the curbside exit tick')
   for(let j=0;j<24;j++)w.step(1/60)
   if(!room())throw Error('No bakery in the first look across the sidewalk')
   w.stop()
   approach(w,bus,e,.93)
   if(!room())throw Error('The doorway was not ready when approached directly')
   w.stop()
   arrive()
   const first=w.rooms.get(id)
   let frames=0
   while(!screen.shown.has(first)&&frames<48){
     if(room())throw Error('Incomplete furniture became visible')
     frames++
     w.step(1/60)
     w.camera(camera)
   }
   if(!room()?.getObjectByName('Printed matter')||!room()?.getObjectByName(first.host.name))
     throw Error('Prepared shop missing its host or lettering')
   let cancelled=0,released=0
   w.stop()
   for(const suspend of [false,true]){
     arrive()
     for(let j=0;j<frames-1;j++)w.step(1/60)
     const draft=screen.loading.get(w.rooms.get(id))
     if(!draft||room())throw Error('Inconsistent preparation before boarding')
     const tracked=new Set()
     const watch=resource=>{
       if(!resource||tracked.has(resource))return
       tracked.add(resource)
       resource.addEventListener('dispose',()=>released++)
     }
     draft.root.traverse(o=>{
       if(!(o instanceof T.Mesh))return
       watch(o.geometry);watch(o.material?.map)
       if(o.isSkinnedMesh)watch(o.material)
     })
     cancelled+=tracked.size
     if(suspend)w.suspend(true)
     w.stop()
     if(screen.loading.size||screen.shown.size)throw Error('Prepared a room for a different district')
     if(cancelled!==released)throw Error('Resources retained after cancellation')
     if(suspend)w.suspend(false)
   }
   const streets=[]
   for(const small of [false,true]){
     w.compact=small
     arrive()
     const complete=new Set()
     let peak=0,approach=Infinity,phases=0,close=0
     for(let i=0;i<2450;i++){
       // Traverse the east sidewalk of Madison at the fastest walking
       // pace. Hold the lateral position constant to isolate streaming.
       const x=w.here.x=166.4,z=w.here.z=-(722+i*.073)
       w.stream()
       if(screen.loading.size)phases++
       screen.advance(1/60,false)
       screen.update(1/60,w.here,false,0)
       w.camera(camera)
       peak=Math.max(peak,screen.shown.size+screen.loading.size)
       for(const r of screen.shown.keys()){
         if(complete.has(r))continue
         complete.add(r)
         if(i>95)approach=Math.min(approach,Math.hypot(x-r.entry.x,z-r.entry.z))
       }
       for(const r of w.rooms.values()){
         if(Math.hypot(x-r.entry.x,z-r.entry.z)>3.18)continue
         close++
         if(!screen.shown.has(r))throw Error('No interior at entry '+r.entry.name)
       }
     }
     streets.push({small,peak,approach,complete:complete.size,phases,close})
     w.stop()
   }
   return {frames,cancelled,released,streets}
 })
 console.log(report)
 assert.ok(report.frames>=6&&report.frames<38)
 assert.ok(report.cancelled>=12)
 assert.equal(report.cancelled,report.released)
 for(const r of report.streets){
   assert.ok(r.peak<=(r.small?3:5))
   assert.ok(r.phases>=r.complete*5&&r.complete>=9&&r.close>160)
   assert.ok(r.approach>(r.small?5:8),'Waited until the driver was at the door')
 }
},{viewport:{width:760,height:500}})
