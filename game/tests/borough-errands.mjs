import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Scene} from 'three'
import {approach as arrive} from './borough-grid.mjs'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
 const {lots,at}=await server.ssrLoadModule('/src/borough/addresses.ts')
 const {Room}=await server.ssrLoadModule('/src/borough/rooms.ts')
 const {Stroll}=await server.ssrLoadModule('/src/borough/stroll.ts')
 const {Journal}=await server.ssrLoadModule('/src/borough/journal.ts')
 const {addBuildings}=await server.ssrLoadModule('/src/borough/streets.ts')
 const {services,alignment,elevation}=await server.ssrLoadModule('/src/manhattan/line.ts')
 const {BusPhysics}=await server.ssrLoadModule('/src/bus/physics.ts')
 const {Colliders}=await server.ssrLoadModule('/src/world/colliders.ts')
 const route=alignment(services[2]),col=new Colliders(),messages=[],data=new Map()
 addBuildings(col)
 globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
 const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
 const d={bus,sky:0,coach:{people:[]},model:{doors:1},route,district:{scene:new Scene(),col},notice:s=>messages.push(s)}
 const walk=new Stroll(d),roles=new Set(),hosts=new Set(),tasks=new Set()
 assert.equal(walk.journal?.visits,0,'The directory should be empty before crossing a threshold')
 // Older journals have no separate list of visited rooms. A finished
 // errand still proves entry. Frontage damage alone does not.
 data.set('waypoint-borough-v1',JSON.stringify([[42,5,false],[79,0,true]]))
 data.set('waypoint-visited-v1',JSON.stringify([48,-1,1341,48,null,'9',{},19.4]))
 const old=new Journal()
 assert.ok(old.visited(79)&&old.visited(48)&&!old.visited(42))
 assert.equal(old.visits,2)
 data.clear()
 let completed=0
 for(const {entry:e,id} of lots){
   const r=new Room(e)
   if(!process.argv.includes('--all')&&roles.has(e.kind)&&!e.landmark&&e.width>2.7&&e.depth>5.4&&id!==926)continue
   roles.add(e.kind)
   const step=(control={})=>walk.step(1/45,control,id%2>0,id%3===0)
   const face=({x,z})=>step({turn:walk.yaw-Math.atan2(walk.x-x,walk.z-z)})
   const go=(u,d)=>{
     const point=at(e,u,d)
     for(let i=0;i<240;i++){
       const distance=Math.hypot(walk.x-point.x,walk.z-point.z)
       if(distance<.054)return
       step({turn:walk.yaw-Math.atan2(walk.x-point.x,walk.z-point.z),forward:1,run:true})
     }
     assert.fail('Blocked aisle in '+id+' near '+[u,d])
   }
   arrive(walk,bus,e)
   assert.equal(walk.current,undefined)
   assert.ok(!walk.journal.visited(id),'The directory marked an exterior approach as a visit')
   assert.equal(walk.favor(id),'new')
   assert.equal(walk.interact(),'use')
   for(let n=0;n<90;n++)step()
   assert.ok(walk.inside)
   assert.equal(walk.current,e)
   assert.equal(walk.journal.visits,completed+1)
   assert.ok(walk.journal.visited(id)&&new Journal().visited(id))
   const desk=r.fixtures.find(f=>f.part==='desk')
   const shelf=r.fixtures.find(f=>f.part==='case')
   const approach=Math.max(.76,desk.d-1.09)
   go(0,approach);go(desk.u,approach);face(desk)
   const name=walk.prompt.match(/^Talk to (.+)/)?.[1]
   assert.ok(name&&!name.includes('clerk'),'No personal welcome in '+id+' · '+walk.prompt)
   hosts.add(name)
   assert.ok(shelf,'No side errand in '+id)
   assert.equal(walk.interact(),'use')
   assert.ok(messages.at(-1)?.includes(name))
   assert.equal(walk.favor(id),'asked')
   const request=walk.hint
   assert.ok(!/Exit/.test(request)&&request.includes('m'),'No way to find the errand in '+id)
   const stepOut=state=>{
     walk.home()
     for(let j=0;j<1500&&walk.returning;j++)step()
     assert.ok(walk.canBoard&&!walk.inside)
     walk.stop()
     assert.equal(walk.current,undefined)
     assert.equal(walk.favor(id),state,'Errand lost when the room streamed out')
     assert.ok(new Journal().visited(id)&&!new Journal().helped(id))
     arrive(walk,bus,e)
     assert.equal(walk.interact(),'use')
     for(let n=0;n<90;n++)step()
     assert.equal(walk.current,e)
     assert.equal(walk.journal.visits,completed+1)
     assert.equal(walk.favor(id),state)
   }
   if(id===926)stepOut('asked')
   go(0,approach);go(0,shelf.d)
   const reach=Math.sign(shelf.u)*Math.max(0,Math.abs(shelf.u)-1.31)
   go(reach,shelf.d);face(shelf)
   if(id===926){
     assert.ok(walk.strike())
     assert.match(walk.prompt,/Put back/)
     assert.equal(walk.interact(),'use')
     assert.ok(walk.hint.includes(request.split(' ')[0]))
   }
   assert.ok(walk.prompt&&!/Talk to/.test(walk.prompt)&&walk.prompt!=='Inspect '+shelf.label,'No errand action in '+id+' · '+walk.prompt)
   tasks.add(walk.prompt)
   assert.equal(walk.interact(),'use')
   assert.equal(walk.favor(id),'ready')
   assert.ok(walk.hint.includes(name),'Missing handoff in '+id+' · '+walk.hint)
   if(id===926)stepOut('ready')
   go(0,shelf.d);go(0,approach);go(desk.u,approach);face(desk)
   assert.equal(walk.interact(),'use')
   const progress=new Journal()
   assert.ok(progress.helped(id),'Lost completed errand at '+id)
   assert.equal(walk.favor(id),'done')
   assert.equal(walk.helped,++completed)
   const thanks=messages.at(-1)
   assert.equal(walk.interact(),'use')
   assert.ok(messages.at(-1)!==thanks&&messages.at(-1).includes(name),'Repeating the same thanks at '+id)
   assert.equal(walk.helped,completed,'No double counting favors')
   face(r.host)
   assert.equal(walk.target,'','A person appeared as a breakable object')
   assert.equal(walk.strike(),false,'Staff cannot be struck')
   walk.home()
   for(let j=0;j<1500&&walk.returning;j++)step()
   assert.ok(walk.canBoard&&!walk.inside,'Lost the waiting coach after helping in '+id)
   walk.stop()
 }
 assert.equal(roles.size,12)
 assert.ok(hosts.size>=18&&tasks.size>=12)
 walk.dispose()
 const again=new Stroll(d)
 assert.equal(again.helped,completed)
 assert.equal(again.journal.visits,completed)
 assert.ok(again.journal.visited(926)&&again.favor(926)==='done')
 again.dispose()
 console.log(completed,'real walks,',tasks.size,'errands with',hosts.size,'named hosts across',roles.size,'uses')
}finally{
 delete globalThis.localStorage
 await server.close()
}
