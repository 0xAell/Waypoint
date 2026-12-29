import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Scene} from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
 const {lots,at}=await server.ssrLoadModule('/src/borough/addresses.ts')
 const {Stroll}=await server.ssrLoadModule('/src/borough/stroll.ts')
 const {Journal}=await server.ssrLoadModule('/src/borough/journal.ts')
 const {addBuildings}=await server.ssrLoadModule('/src/borough/streets.ts')
 const {services,alignment,elevation}=await server.ssrLoadModule('/src/manhattan/line.ts')
 const {BusPhysics}=await server.ssrLoadModule('/src/bus/physics.ts')
 const {Colliders}=await server.ssrLoadModule('/src/world/colliders.ts')
 const route=alignment(services[2]),col=new Colliders(),store=new Map()
 globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
 addBuildings(col)
 const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
 const d={bus,sky:0,coach:{people:[]},model:{doors:1},route,district:{scene:new Scene(),col},notice:()=>{}}
 const walk=new Stroll(d),e=lots[1280].entry
 const land=u=>{
   walk.stop()
   const p=at(e,u,-1.11)
   bus.x=bus.z=0;bus.yaw=e.yaw+Math.PI/2
   const out=bus.toWorld(2.21,0,-4.38)
   bus.x=p.x-out.x;bus.z=p.z-out.z
   walk.start()
 }
 for(const u of [-9,-11,9]){
   land(u)
   assert.match(walk.target,/brick|facing|masonry/i,'No contact outside the shop window')
   assert.ok(walk.strike())
   assert.match(walk.prompt,/Patch/)
   assert.ok(walk.strike())
   assert.ok(walk.strike())
   assert.ok(!walk.strike())
 }
 const book=new Journal()
 assert.equal(book.scars(e.id).length,3)
 assert.ok(book.scars(e.id).every(m=>m.tier===3&&m.edge===e.edge))
 assert.equal(book.damage(e.id),0,'A side impact incorrectly destroyed the entrance')
 assert.equal(walk.interact(),'use')
 assert.equal(new Journal().scars(e.id).length,2)
 land(-9)
 assert.match(walk.prompt,/Patch/)
 assert.equal(walk.target,'')
 assert.equal(walk.interact(),'use')
 assert.equal(new Journal().scars(e.id).length,1)
 walk.stop()
 // The bumper contacts another part of the same building.
 const target=at(e,12,-5.67)
 bus.x=target.x;bus.z=target.z;bus.yaw=e.yaw
 bus.v=6.12;bus.side=bus.spin=0
 bus.update(1/60,{brake:0,throttle:0,steer:0})
 assert.ok(bus.hits.some(h=>h.surface==='masonry'&&h.energy>20000))
 for(let k=0;k<5;k++)walk.drive(1/60)
 assert.equal(new Journal().scars(e.id).length,2)
 assert.equal(new Journal().damage(e.id),0)
 walk.dispose()
 const key=[...store.keys()][0]
 store.set(key,JSON.stringify([[1280,0,false,[[999,-1,2],[1,1,7],[4,999999,2]]],[1281,1,true]]))
 const clean=new Journal()
 assert.equal(clean.scars(1280).length,0,'Invalid offsets outside walls accepted')
 assert.equal(clean.damage(1281),1,'Legacy frontage states must survive')
 console.log('Physical taps and coach impacts at four separate points on the same wall')
}finally{
 delete globalThis.localStorage
 await server.close()
}
