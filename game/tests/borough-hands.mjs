import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Group,Mesh,PerspectiveCamera,Scene,Vector3} from 'three'
import {approach} from './borough-grid.mjs'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
 const {alignment,elevation,services}=await load('manhattan/line')
 const {lots}=await load('borough/addresses')
 const {BusPhysics}=await load('bus/physics')
 const {Colliders}=await load('world/colliders')
 const {addBuildings}=await load('borough/streets')
 const {Stroll}=await load('borough/stroll')
 const route=alignment(services[2]),col=new Colliders(),scene=new Scene()
 addBuildings(col)
 const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
 const d={bus,sky:0,coach:{people:[]},model:{doors:1},route,district:{scene,col},notice:()=>{},clock:14561.784}
 const w=new Stroll(d),e=lots[926].entry
 const cam=new PerspectiveCamera(76,1.67,.064,1900)
 const tick=(n=1,reduced=false)=>{for(let j=0;j<n;j++)w.step(1/60,{},reduced)}
 const pose=()=>[...cam.position.toArray(),...cam.quaternion.toArray(),...cam.projectionMatrix.elements]
 const visible=()=>{
   const all=[]
   scene.traverseVisible(o=>{
     if(o.isMesh&&o.layers.isEnabled(28)){
       assert.equal(o.layers.mask,1<<28,'The glove leaked into another camera')
       assert.ok(!o.castShadow&&!o.receiveShadow)
       if(cam.layers.test(o.layers))all.push(o)
     }
   })
   return all
 }
 const resources=new Set()
 let released=0,samples=0
 const watches=new Set()
 let retired=0
 const checkWatch=(meshes,left)=>{
   const watch=meshes.filter(o=>o.name==='Service watch')
   assert.equal(watch.length,+left,'The watch belongs to the left cuff')
   if(!left)return
   const dial=watch[0],pos=dial.geometry.attributes.position
   if(!watches.has(dial)){
     watches.add(dial)
     dial.material.addEventListener('dispose',()=>retired++)
   }
   for(const [i,period] of [43200,3600,60].entries()){
     const ix=i*4+2
     assert.ok(Math.cos(Math.atan2(pos.getX(ix),pos.getY(ix))-Math.floor(d.clock)*Math.PI*2/period)>.99999,'The watch lost duty time')
   }
 }
 const inspect=(repair,aspect)=>{
   cam.aspect=aspect
   w.camera(cam)
   const before=pose()
   assert.deepEqual(visible(),[])
   if(repair)assert.equal(w.interact(),'use')
   else assert.ok(w.strike())
   for(let j=1;j<=44;j++){
     d.clock+=1/60
     tick()
     w.camera(cam)
     assert.deepEqual(pose(),before,'The tool moved the eye')
     scene.updateMatrixWorld(true)
     const arm=visible()
     if(j<=21)assert.ok(arm.length>=3,'No first-person glove, cuff or elbow')
     if(!arm.length)continue
     checkWatch(arm,repair)
     samples++
     const hand=scene.getObjectByName(repair?'Ratchet driver':'Rubber mallet')
     assert.ok(hand&&hand.visible)
     const v=hand.getObjectByName('Working face').getWorldPosition(new Vector3()).project(cam)
     if(j===7||j===9)assert.ok(Math.abs(v.x)<.32&&Math.abs(v.y)<.41&&Math.abs(v.z)<1,'The contact was outside the sight line '+v.toArray())
     for(const node of arm){
       if(!resources.has(node.geometry)){
         resources.add(node.geometry)
         node.geometry.addEventListener('dispose',()=>released++)
       }
       assert.ok(node.matrixWorld.elements.every(Number.isFinite))
       if(node.name==='Coat'||node.name==='Cuff'){
         const length=node.scale.y*.237
         assert.ok(length>.275&&length<.331,'The arm stretched to '+length+'m')
       }
     }
   }
   assert.deepEqual(visible(),[])
   assert.equal(cam.layers.mask,1)
 }
 approach(w,bus,e,1.25)
 w.step(1/60,{look:-.39})
 assert.equal(w.target,'door glass')
 let hide=false
 w.hideHands=()=>hide
 for(const aspect of [1.67,.44]){
   inspect(false,aspect)
   inspect(true,aspect)
 }
 for(const item of ['Roses','Keys','Apples','Ruler']){
   d.clock+=3914.529
   w.hands.inspect(item,.71)
   tick(27);w.camera(cam)
   checkWatch(visible(),true)
   w.hands.clear()
 }
 assert.equal(watches.size,1,'One watch travels between left glove poses')
 const hidden=()=>{w.camera(cam);assert.deepEqual(visible(),[]);assert.equal(cam.layers.mask,1)}
 tick(1,true)
 assert.ok(w.strike())
 tick()
 hidden()
 hide=true
 assert.equal(w.interact(),'use')
 hide=false
 tick()
 hidden()
 assert.ok(w.strike())
 tick(5);w.camera(cam)
 assert.ok(visible().length)
 hide=true
 hidden()
 hide=false
 hidden()
 assert.equal(w.interact(),'use')
 tick(5);w.camera(cam)
 assert.ok(visible().length)
 tick(1,true)
 hidden()
 w.neighbours=()=>[{x:e.x,z:e.z}]
 assert.equal(w.strike(),false,'A person stood in front of the door')
 w.neighbours=undefined
 hidden()
 tick()
 // Concurrent room-layer culling cannot leave the next street view blank.
 const room=new Group().add(new Mesh())
 w.display.frame=camera=>w.display.sight.frame(camera,room,e)
 const p={x:w.x,z:w.z}
 w.here.x=e.x-1.732*e.nx;w.here.z=e.z-1.732*e.nz
 w.camera(cam)
 assert.equal(cam.layers.mask,1<<29)
 Object.assign(w.here,p)
 assert.ok(w.strike())
 w.here.x=e.x-1.732*e.nx;w.here.z=e.z-1.732*e.nz
 w.camera(cam)
 assert.equal(cam.layers.mask,(1<<29)|(1<<28))
 w.camera(cam)
 w.camera(cam)
 hide=true
 w.camera(cam)
 w.display.sight.clear()
 assert.equal(cam.layers.mask,1,'A stale glove layer survived in an indoor photo')
 w.suspend(true)
 assert.equal(cam.layers.mask,1,'The boarding camera inherited a closed room')
 assert.deepEqual(visible(),[])
 w.suspend(false)
 w.stop()
 w.dispose()
 assert.equal(scene.children.length,0)
 assert.ok(resources.size>=6)
 assert.equal(released,resources.size)
 assert.equal(retired,1,'Unreleased watch material')
 console.log(samples,'operator poses, both hands in landscape and portrait, zero camera motion or leaked layers')
}finally{await server.close()}
