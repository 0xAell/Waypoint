import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Scene} from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
 const {lots,at}=await load('borough/addresses')
 const {Stroll}=await load('borough/stroll')
 const {Room}=await load('borough/rooms')
 const {seat}=await load('borough/rest')
 const {addBuildings}=await load('borough/streets')
 const {alignment,elevation,services}=await load('manhattan/line')
 const {Colliders,discContact}=await load('world/colliders')
 const {BusPhysics}=await load('bus/physics')
 const {clearSegment,body}=await load('borough/landing')
 const {detour}=await load('borough/detour')
 const route=alignment(services[2]),col=new Colliders(),scene=new Scene()
 addBuildings(col)
 const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
 let message
 const d={bus,route,sky:0,district:{scene,col},coach:{people:[]},model:{doors:1},notice:m=>message=m}
 const w=new Stroll(d)
 const shots=new Set(),samples=new Set(),prompts=new Set(),notes=new Set(),uses=new Set()
 let viewed=0,held=0,total=0
 w.onFoot=true
 for(const {id,entry:e} of lots){
   const r=new Room(e),start=at(e,0,.649)
   w.room=r
   w.rise=e.y
   const boxes=[...r.walls,...r.leaves,r.host,...r.fixtures],seen=new Set()
   for(const p of r.fixtures){
     const side=Math.sign(p.u),foot=at(e,p.u-side*(p.hx+.42),p.d)
     if(p===r.desk||seat(p,foot,e.yaw-side*Math.PI*.5))continue
     const key=id+' · '+p.part+' · '+p.label
     total++
     // Find real shoulder room with a clear walk from the threshold.
     let ok=false
     outer:for(const extra of [.68,.41,1.11,.31])for(const [u,v] of [
       [-side*(p.hx+extra),0],[0,-p.hz-extra],[0,p.hz+extra],
       [-side*(p.hx+extra),p.hz*.62],[-side*(p.hx+extra),-p.hz*.62],[side*(p.hx+extra),0]
     ]){
       const point=at(e,p.u+u,p.d+v)
       if(Math.abs(p.u+u)>e.width*.5||p.d+v<.3||p.d+v>e.depth)continue
       if(boxes.some(b=>discContact(point.x,point.z,body+.01,b)))continue
       Object.assign(w.here,point)
       w.heading=Math.atan2(w.x-p.x,w.z-p.z)
       w.tilt=-.31
       if(w.focus()?.piece!==p)continue
       if(!clearSegment(start,point,boxes,body)&&!detour(start,[point],boxes,Math.max(e.width,e.depth)+1))continue
       ok=true
       break outer
     }
     assert.ok(ok,'Unable to reach '+key)
     const prompt=w.prompt
     assert.ok(prompt&&!/^(Inspect |Talk to |Sit |Put back |Enter )/.test(prompt),'No browsing at '+key+' '+prompt)
     assert.ok(!/^(cart|sideboard|stand|display)$/.test(p.label),key+' generic label')
     assert.ok(prompt.length<31,key+' long prompt')
     assert.ok(!seen.has(prompt),key+' action repeated in same room · '+prompt)
     seen.add(prompt)
     message=undefined
     w.hands.clear()
     assert.equal(w.interact(),'use',key)
     assert.equal(r.favor,'new',key+' started a request while browsing')
     assert.ok(message?.length>19&&message.length<71&&!message.includes(e.name+' · '),key+' '+message)
     uses.add(e.kind);viewed++
     prompts.add(prompt)
     notes.add(message)
     const item=w.hands.picked?.item
     if(item){
       samples.add(item);held++
       if(!shots.has(item)){
         shots.add(item)
         const atFirst=message
         for(const mode of ['reduced','photo']){
           w.hands.clear()
           w.reduced=mode==='reduced'
           w.hideHands=()=>mode==='photo'
           assert.equal(w.interact(),'use',key)
           assert.equal(message,atFirst,key+' changed in '+mode)
           assert.equal(w.hands.picked,undefined,key+' visible in '+mode)
         }
         w.reduced=false
         w.hideHands=undefined
       }
     }
     if(p===r.shelf){
       r.favor='asked'
       assert.equal(w.prompt,r.host.action,key+' covered the request')
       r.favor='done'
       assert.equal(w.prompt,prompt,key+' cannot browse after helping')
       r.favor='new'
     }
   }
 }
 w.dispose()
 assert.equal(total,5569)
 assert.equal(viewed,total)
 assert.equal(uses.size,12)
 assert.ok(held>2200&&samples.size>=23)
 assert.ok(prompts.size>50&&notes.size>65)
 console.log({viewed,held,samples:samples.size,prompts:prompts.size,notes:notes.size})
}finally{await server.close()}
