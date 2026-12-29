import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {Scene} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
 const {alignment,elevation,services}=await server.ssrLoadModule('/src/manhattan/line.ts')
 const {BusPhysics}=await server.ssrLoadModule('/src/bus/physics.ts')
 const {Colliders}=await server.ssrLoadModule('/src/world/colliders.ts')
 const {addBuildings}=await server.ssrLoadModule('/src/borough/streets.ts')
 assert.ok(existsSync('src/borough/stroll.ts'),'Bus contact currently cannot damage a storefront')
 const {Stroll}=await server.ssrLoadModule('/src/borough/stroll.ts')
 const {Journal}=await server.ssrLoadModule('/src/borough/journal.ts')
 const route=alignment(services[2]),col=new Colliders()
 addBuildings(col)
 const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
 const d={bus,sky:0,coach:{people:[]},model:{doors:1},route,district:{scene:new Scene(),col},notice:()=>{}}
 // The front bumper makes contact with the middle pane at x=167.70.
 const run=speed=>{
   bus.x=162.03
   bus.z=-771.75
   bus.yaw=-Math.PI/2
   bus.v=speed
   bus.update(1/60,{brake:0,throttle:0,steer:0})
 }
 const data=new Map()
 globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
 const walk=new Stroll(d)
 walk.suspend(true)
 run(4.8)
 walk.drive(1/60,false,false)
 assert.equal(new Journal().damage(926),0,'Alternate scenery damaged an unseen shop')
 assert.ok(!d.district.scene.getObjectByName('Manhattan interiors').visible)
 walk.suspend(false)
 assert.ok(d.district.scene.getObjectByName('Manhattan interiors').visible)
 bus.spin=bus.side=0
 run(.29)
 walk.drive(1/60,false,false)
 assert.equal(new Journal().damage(926),0,'Grazing contact damaged a shop')
 run(4.8)
 assert.ok(bus.hits.some(q=>q.surface==='glass'&&q.energy>20000))
 walk.drive(1/60,false,false)
 const old=new Journal().damage(926)
 assert.ok(old,'A real collision must leave visible damage after reloading')
 assert.equal(new Journal().damage(943),0,'Damage spread to a different building')
 for(let j=0;j<30;j++)walk.drive(1/60,true,true)
 assert.equal(new Journal().damage(926),old,'Repeated rendering broke a second pane')
 walk.dispose()
 assert.equal(d.district.scene.children.length,0)
 globalThis.localStorage={getItem:()=>'{',setItem:()=>{throw Error('unavailable')}}
 const book=new Journal()
 assert.equal(book.damage(926),0)
 book.break(926,2)
 assert.equal(book.damage(926),2,'A storage error must not make the district unplayable')
 book.mend(926,2)
 assert.equal(book.damage(926),0)
 console.log('Real coach impact, persistent damage and private browsing fallback')
}finally{
 delete globalThis.localStorage
 await server.close()
}
