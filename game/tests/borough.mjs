import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {PerspectiveCamera,Scene} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
 const {services,alignment,dock,elevation}=await server.ssrLoadModule('/src/manhattan/line.ts')
 const {BusPhysics}=await server.ssrLoadModule('/src/bus/physics.ts')
 const {Colliders}=await server.ssrLoadModule('/src/world/colliders.ts')
 assert.ok(existsSync('src/borough/stroll.ts'),'No way to leave the coach, enter a Madison shop and walk back')
 const {Stroll}=await server.ssrLoadModule('/src/borough/stroll.ts')
 const {addBuildings}=await server.ssrLoadModule('/src/borough/streets.ts')

 // East 69th platform on the long run, in front of the 1880 rectangular lot.
 const line=services[2],route=alignment(line),col=new Colliders()
 addBuildings(col)
 const s=route.stops[line.calls.findIndex(q=>q.uptown&&q.cross===69)]
 const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
 bus.place(s,dock(route,s))
 bus.locked=true
 const pose=()=>[bus.x,bus.y,bus.z,bus.yaw,bus.v,bus.side,bus.spin,bus.locked]
 const parkedPoseBefore=pose()
 const scene=new Scene(),messages=[],cues=[]
 const d={bus,sky:0,coach:{people:[]},model:{doors:1},route,district:{scene,col},notice:s=>messages.push(s)}
 const walk=new Stroll(d)
 walk.cue=(kind,strength)=>cues.push({kind,strength})
 walk.start()
 assert.ok(walk.active&&walk.canBoard&&!walk.inside)
 const front=bus.toWorld(1.26,0,-4.38)
 const gap=Math.hypot(walk.x-front.x,walk.z-front.z)
 assert.ok(gap>.25&&gap<1.5,'Step off at the actual open door')
 const step=(input={})=>{
   const x=walk.x,z=walk.z
   walk.step(1/60,input,false,false)
   const distance=Math.hypot(x-walk.x,z-walk.z)
   assert.ok(distance<.12,'The walk jumped '+distance+' m')
 }
 const face=(x,z)=>step({turn:walk.yaw-Math.atan2(walk.x-x,walk.z-z)})
 face(166.75,-771.75)
 for(let i=0;i<160&&walk.x<166.45;i++)step({forward:1})
 face(167.7,-771.75)
 assert.ok(walk.prompt&&!walk.inside&&!walk.canBoard)
 assert.equal(walk.interact(),'use')
 for(let i=0;i<240&&!walk.inside;i++)step()
 assert.ok(walk.inside&&walk.x>167.7&&walk.x<169,'The entrance must cross the surveyed facade')
 const shop=walk.place
 assert.ok(shop.length>3)
 const camera=new PerspectiveCamera()
 for(const aspect of [.46,1.74]){
   camera.aspect=aspect
   walk.camera(camera)
   assert.ok(camera.position.y>elevation(walk.z)+1.53&&camera.position.y<elevation(walk.z)+2.32)
   assert.ok(camera.projectionMatrix.elements.every(Number.isFinite))
   assert.ok(walk.hint)
 }
 // A front-to-back aisle must be clear. Strike the fixture on the far side.
 for(let i=0;i<500&&(!walk.target||walk.x<170.3);i++)step({forward:1})
 assert.ok(walk.inside&&walk.target&&walk.x>170)
 assert.equal(walk.strike(),true)
 assert.ok(cues.some(c=>['glass','crash','wood'].includes(c.kind)&&c.strength>0))
 assert.ok(messages.length)
 assert.ok(walk.inside)
 walk.home()
 assert.ok(walk.returning)
 for(let i=0;i<900&&walk.returning;i++)step()
 assert.ok(walk.canBoard&&!walk.inside&&!walk.returning,'Guided return should leave the driver at the waiting door')
 assert.equal(walk.interact(),'board')
 walk.stop()
 assert.ok(!walk.active)
 const parkedPoseAfter=pose()
 assert.deepEqual(parkedPoseAfter,parkedPoseBefore)
 walk.dispose()
 assert.equal(scene.children.length,0,'No stale street or room at the next sign-on')
 console.log('Madison round trip through',shop,'with',cues.length,'effects')
}finally{
 await server.close()
}
