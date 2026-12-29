import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Group,PerspectiveCamera,Vector3} from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const mod=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
 const {lots}=await mod('borough/addresses')
 const {person}=await mod('borough/neighbours')
 const {sample}=await mod('borough/objects')
 const {Hands}=await mod('borough/hands')
 const items=new Set(lots.map(l=>person(l.entry).object))
 const shapes=new Set(),holds=new Set(),plain=new Map()
 let peak=0,printed=0
 for(const item of items){
   const {geometry:g,grip,print,focus}=sample(item)
   g.computeBoundingBox()
   for(const p of Object.values(g.attributes))assert.ok(p.array.every(Number.isFinite),item)
   const bounds=g.boundingBox,size=bounds.getSize(new Vector3())
   const vertices=Array.from(g.attributes.position.array)
   assert.ok(Math.max(size.x,size.y,size.z)>.054&&Math.max(size.x,size.y,size.z)<.33,item+' large or tiny '+size.toArray())
   assert.ok(bounds.distanceToPoint(new Vector3(...focus))<.021,item+' not aimed at itself')
   const floor=grip==='loop'?.057:grip==='pinch'?.022:.008
   assert.ok(bounds.distanceToPoint(new Vector3())<floor,item+' slipped out of the hand')
   assert.ok(grip==='loop'||grip==='pinch'||grip==='cup',item)
   holds.add(grip)
   if(print){
     assert.ok(print.w>.025&&print.h>.019)
     assert.ok(print.z>=0&&print.z<.081)
     printed++
   }else plain.set(grip,item)
   shapes.add([g.index.count,...size.toArray().map(v=>Math.round(v*1000)),vertices[0]].join(','))
   peak=Math.max(peak,g.index.count/3)
   g.dispose()
 }
 assert.equal(items.size,59)
 assert.ok(shapes.size>38&&holds.size===3)
 assert.ok(peak<9280,'Held article geometry over budget '+peak)
 assert.ok(printed>=32)
 const scene=new Group(),hands=new Hands(scene)
 const cam=new PerspectiveCamera(73,1.61,.048,963)
 const count=new Set(),dead=new Set()
 let frames=0
 for(const item of new Set([...plain.values(),'Keys','Apples','Ruler'])){
   for(const [aspect,reach] of [[.44,.289],[1.61,1.17]]){
     cam.aspect=aspect
     cam.fov=aspect>.89?73:86
     cam.rotation.set(-.12,.713,.002,'YXZ')
     cam.position.set(201,46,-423)
     cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
     const before=[...cam.matrixWorld.elements,...cam.projectionMatrix.elements]
     hands.inspect(item,reach)
     for(let j=0;j<122;j++){
       hands.advance(1/60)
       hands.restore();hands.frame(cam)
       scene.updateMatrixWorld(true)
       const seen=[]
       scene.traverseVisible(o=>{
         if(!o.isMesh)return
         assert.ok(o.layers.mask===1<<28&&!o.receiveShadow&&!o.castShadow)
         if(!count.has(o.geometry)){
           count.add(o.geometry)
           o.geometry.addEventListener('dispose',()=>dead.add(o.geometry))
         }
         seen.push(o)
         if(o.name==='Coat'||o.name==='Cuff')assert.ok(o.scale.y*.237<.331&&o.scale.y*.237>.279)
       })
       assert.deepEqual([...cam.matrixWorld.elements,...cam.projectionMatrix.elements],before)
       if(j===121)assert.ok(!seen.length&&cam.layers.mask===1)
       if(j<23||j>73)continue
       const object=seen.find(o=>o.name==='In hand · '+item)
       assert.ok(object&&cam.layers.isEnabled(28),item+' missing')
       const p=object.geometry.attributes.position
       for(let i=0;i<p.count;i+=9){
         const v=new Vector3().fromBufferAttribute(p,i).applyMatrix4(object.matrixWorld).project(cam)
         assert.ok(Math.abs(v.x)<.94&&Math.abs(v.y)<.87&&Math.abs(v.z)<1,item+' outside eye '+v.toArray())
       }
       frames++
     }
   }
 }
 hands.dispose()
 assert.equal(scene.children.length,0)
 assert.equal(dead.size,count.size)
 console.log(items.size,'objects,',shapes.size,'profiles,',printed,'printed designs, peak',peak,'triangles,',frames,'in-hand frames,',dead.size,'geometries released')
}finally{await server.close()}
