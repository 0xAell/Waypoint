import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Scene} from 'three'
import {approach as arrive} from './borough-grid.mjs'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
 const {lots,at}=await server.ssrLoadModule('/src/borough/addresses.ts')
 const {Stroll}=await server.ssrLoadModule('/src/borough/stroll.ts')
 const {Journal,canopy,masonry,front}=await server.ssrLoadModule('/src/borough/journal.ts')
 const {addBuildings}=await server.ssrLoadModule('/src/borough/streets.ts')
 const {services,alignment,elevation}=await server.ssrLoadModule('/src/manhattan/line.ts')
 const {BusPhysics}=await server.ssrLoadModule('/src/bus/physics.ts')
 const {Colliders}=await server.ssrLoadModule('/src/world/colliders.ts')
 const route=alignment(services[2]),col=new Colliders(),store=new Map()
 globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
 addBuildings(col)
 const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
 const d={bus,sky:0,coach:{people:[]},model:{doors:1},route,district:{scene:new Scene(),col},notice:()=>{}}
 const walk=new Stroll(d)
 const strikes=new Set()
 for(const {id,entry:e} of lots){
   arrive(walk,bus,e,1.11)
   const aim=[]
   for(let k=0;k<6&&walk.target;k++){
     aim.push(walk.target)
     assert.ok(walk.strike())
     walk.step(1/60)
   }
   assert.ok(new Set(aim).size>=3,'Single cosmetic break at '+id+' · '+aim)
   strikes.add(aim.join(' → '))
   assert.ok(!walk.target&&!walk.strike(),'No repeated effect on a destroyed structure')
   assert.equal(walk.interact(),'use')
   for(let i=0;i<106;i++)walk.step(1/60)
   assert.ok(walk.inside,'Cannot enter damaged structure '+id)
   walk.home()
   for(let i=0;i<146&&walk.returning;i++)walk.step(1/60)
   assert.ok(walk.canBoard,'Trapped by debris at '+id)
   walk.stop()
 }
 walk.dispose()
 const after=new Journal(),all=front|canopy|masonry
 for(const {id} of lots)assert.equal(after.damage(id)&all,all,'Missing structure on reload '+id)
 const e=lots[926].entry,p=at(e,0,-1.11)
 bus.x=bus.z=0;bus.yaw=e.yaw+Math.PI/2
 const out=bus.toWorld(2.21,0,-4.38)
 bus.x=p.x-out.x;bus.z=p.z-out.z
 const patch=new Stroll(d)
 patch.start()
 patch.step(1/60,{look:-.58})
 assert.match(patch.prompt,/Repair/)
 assert.equal(patch.interact(),'use')
 assert.equal(new Journal().damage(926),0)
 assert.equal(new Journal().damage(925)&all,all)
 patch.dispose()
 console.log(lots.length,'progressive breaks, entrances, exits and persistent structures',strikes)
}finally{
 delete globalThis.localStorage
 await server.close()
}
