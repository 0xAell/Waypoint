import assert from 'node:assert/strict'
import {Scene} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
 const {services,alignment,elevation}=await server.ssrLoadModule('/src/manhattan/line.ts')
 const {BusPhysics}=await server.ssrLoadModule('/src/bus/physics.ts')
 const {Stepwells}=await server.ssrLoadModule('/src/bus/stepwells.ts')
 const {Colliders,discContact}=await server.ssrLoadModule('/src/world/colliders.ts')
 const {Stroll}=await server.ssrLoadModule('/src/borough/stroll.ts')
 const {lots,at,local}=await server.ssrLoadModule('/src/borough/addresses.ts')
 const {addBuildings}=await server.ssrLoadModule('/src/borough/streets.ts')
 const route=alignment(services[2]),e=lots[926].entry
 const setup=(u,withStreet=false,address=e)=>{
   const col=new Colliders()
   if(!withStreet)addBuildings(col)
   const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
   const messages=[]
   const d={bus,sky:0,coach:{people:[]},model:{doors:1},route,district:{scene:new Scene(),col},
      notice:s=>messages.push(s)}
   const w=new Stroll(d)
   bus.yaw=withStreet?0:address.yaw+Math.PI*.5;bus.x=bus.z=0
   const p=bus.toWorld(2.21,0,-4.38),q=withStreet?{x:39,z:77}:at(address,u,-.93)
   bus.x=q.x-p.x;bus.z=q.z-p.z
   w.start()
   const here=()=>local(address,w)
   const step=(input={})=>{
     const x=w.x,z=w.z
     w.step(1/60,input,false,false)
     const dist=Math.hypot(w.x-x,w.z-z)
     assert.ok(dist<=.101,'A jump of '+dist+' m')
     assert.ok(!discContact(w.x,w.z,.267,bus),'Walked through the coach')
   }
   const face=(target)=>step({turn:w.yaw-Math.atan2(w.x-target.x,w.z-target.z)})
   const stride=(dist)=>{
     for(let i=0;i<Math.round(dist*60/1.98);i++)step({forward:1})
   }
   const back=(label,watch)=>{
     w.home()
     assert.equal(w.returning,true)
     let n=0
     while(w.returning&&n++<1380){
       step()
       watch?.()
     }
     assert.ok(!w.returning&&w.canBoard&&!w.inside&&w.interact()==='board',
       label+' · stuck '+w.distance.toFixed(2)+' m from the front steps at '+[w.x,w.z]+' · '+messages.at(-1))
     w.dispose()
     console.log(label,n,'steps')
   }
   return {col,w,step,face,back,stride,here,d,q}
 }
 {
   const {w,d}=setup(0,true)
   const stepwells=new Stepwells()
   d.model={stepwells,get doors(){return stepwells.open}}
   stepwells.resume(2)
   assert.equal(w.canBoard,false,'The rear door alone permits boarding through closed front leaves')
   assert.notEqual(w.interact(),'board')
   stepwells.set('front',1)
   while(stepwells.front<1){
     assert.equal(w.canBoard,stepwells.front>=.99,'Wait for the front leaves to clear the steps')
     stepwells.step(1/60)
   }
   stepwells.resume(1)
   assert.ok(w.canBoard&&w.interact()==='board')
   w.dispose()
 }
 {
   const {col,w,d,q}=setup(0,true)
   w.stop()
   const column=col.post(q.x,q.z,.184)
   assert.ok(w.start()&&w.canBoard,'A column beside the entry prevented an otherwise clear landing')
   assert.ok(!discContact(w.x,w.z,.267,column))
   w.stop()
   const barrier={x:q.x-.553,z:q.z,hx:.147,hz:4.6,yaw:0}
   col.add(barrier)
   const messages=[]
   d.notice=m=>messages.push(m)
   assert.equal(w.start(),false,'Crossed a wall by stepping off the coach')
   assert.ok(!w.active&&!w.inside)
   assert.match(messages.at(-1),/move|reposition/i)
   barrier.disabled=true
   assert.ok(w.start()&&w.canBoard)
   w.dispose()
 }
 {
   const {w,stride,here,face,back}=setup(2.21)
   assert.ok(w.strike())
   stride(1.68)
   assert.ok(w.inside)
   face(at(e,here().u,-2))
   assert.equal(w.prompt,'Repair entrance')
   assert.equal(w.interact(),'use')
   let through=false
   back('Repaired window',()=>{
     if(Math.abs(here().d)<.054){
       through=true
       assert.ok(Math.abs(here().u)<.8,'Walked through an intact pane')
     }
   })
   assert.ok(through)
 }
 {
   const {w,stride,here,face,back}=setup(0)
   stride(8.4)
   assert.ok(w.inside&&w.target)
   assert.ok(w.strike())
   face(at(e,-.59,9.61))
   stride(2.19)
   assert.ok(here().d>9.35)
   face(at(e,0,8.7))
   assert.equal(w.prompt,'Put back counter')
   assert.equal(w.interact(),'use')
   let wentAround=false
   back('Repaired counter',()=>{
     const {d,u}=here()
     if(d>8.42&&d<8.97){
       wentAround=true
       assert.ok(Math.abs(u)>1.98,'Walked through the counter')
     }
   })
   assert.ok(wentAround)
 }
 {
   const lot=lots[53].entry
   const {w,stride,here,face,back}=setup(0,false,lot)
   stride(8.4)
   face(at(lot,-.41,8.7))
   assert.ok(w.strike())
   face(at(lot,-.514,9.55))
   stride(2.18)
   assert.ok(here().d>9.35)
   face(at(lot,0,8.7))
   assert.equal(w.prompt,'Put back console')
   assert.equal(w.interact(),'none','Trapped the player behind a console with no clear exit')
   back('Narrow lobby')
 }
 {
   const {w,col,stride,back,q}=setup(0,true)
   stride(12.4)
   const car={x:q.x+5.03,z:q.z,hx:.93,hz:2.24,yaw:.48}
   w.cars=()=>[car]
   col.post(q.x+5.3,q.z+3,.64)
   let far=0
   back('Parked car on trail',()=>{
     assert.ok(!discContact(w.x,w.z,.266,car))
     far=Math.max(far,Math.abs(w.z-q.z))
   })
   assert.ok(far>2)
 }
 {
   const {w,q,stride,back}=setup(0,true)
   const shuttle={x:q.x+3.785,z:q.z,hx:1.15,hz:3.65,yaw:Math.PI/2}
   w.cars=()=>[shuttle]
   assert.equal(w.canBoard,false,'The nose of a long shuttle obstructs the landing')
   shuttle.x=q.x+6.3
   stride(5.72)
   assert.ok(w.x<=q.x+2.384&&!discContact(w.x,w.z,.267,shuttle),'Walked inside a passing crosstown bus')
   back('Crosstown shuttle')
 }
 {
   const {w,q,stride,back}=setup(0,true)
   stride(12.37)
   const shuttle={x:q.x+5.03,z:q.z,hx:1.15,hz:3.65,yaw:.314}
   w.cars=()=>[shuttle]
   let detour=0
   back('Shuttle across trail',()=>{
     assert.ok(!discContact(w.x,w.z,.266,shuttle),'The return guide clipped an extended body')
     detour=Math.max(detour,Math.abs(w.z-q.z))
   })
   assert.ok(detour>3.5)
 }
 {
   const {w,col,stride,back,q}=setup(0,true)
   stride(6.85)
   const bollard=col.post(q.x,q.z,.21)
   back('Landing now occupied',()=>assert.ok(!discContact(w.x,w.z,.265,bollard)))
 }
 {
   const {w,q,step,d}=setup(0,true)
   w.cars=()=>[{x:q.x-2.02,z:q.z,yaw:0}]
   assert.ok(!w.canBoard)
   const messages=[]
   d.notice=m=>messages.push(m)
   w.home()
   for(let i=0;i<300;i++)step()
   assert.ok(!w.returning&&messages.at(-1)?.includes('blocked'),'End the guide if the sole exit is physically blocked')
   w.cars=()=>[]
   w.home()
   for(let i=0;i<120;i++)step()
   assert.equal(w.interact(),'board')
   w.dispose()
 }
 {
   const {w,stride,step,back}=setup(0,true)
   stride(9.42)
   w.home()
   for(let i=0;i<21;i++)step()
   step({right:1})
   assert.ok(!w.returning)
   stride(1.83)
   back('Manual override and resume')
 }
}finally{await server.close()}
