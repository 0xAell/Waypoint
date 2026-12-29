import assert from 'node:assert/strict'
import {shift} from './through-harness.mjs'

await shift(async page=>{
 const report=await page.evaluate(async()=>{
   const {city,renderer,THREE:T}=waypoint
   const {lots,at}=await import('/src/borough/addresses.ts')
   const {person}=await import('/src/borough/neighbours.ts')
   const {approach}=await import('/tests/borough-grid.mjs')
   city.start(2,0,319)
   const d=city.duty,w=d.foot.walk,{district,camera}=city.street
   const {scene}=district
   d.model.doors=1
   const e=lots[926].entry
   approach(w,d.bus,e)
   const tick=(n=1,a={},reduced=false)=>{for(let i=0;i<n;i++)w.step(1/60,a,reduced)}
   const face=({x,z})=>tick(1,{turn:w.yaw-Math.atan2(w.x-x,w.z-z)})
   const go=(u,z)=>{
     const p=at(e,u,z)
     for(let j=0;j<260;j++){
       if(Math.hypot(w.x-p.x,w.z-p.z)<.043)return
       tick(1,{turn:w.yaw-Math.atan2(w.x-p.x,w.z-p.z),forward:1,run:true})
     }
     throw Error('Blocked path to '+[u,z])
   }
   w.interact();tick(120)
   const {desk,shelf}=w.room
   const stop=Math.max(.76,desk.d-1.09)
   go(0,stop);go(desk.u,stop);face(desk)
   w.interact()
   go(0,stop);go(0,shelf.d)
   go(Math.sign(shelf.u)*Math.max(0,Math.abs(shelf.u)-1.31),shelf.d)
   face(shelf);tick(1,{look:-.288})
   if(w.prompt!==person(e).action)throw Error('No task · '+w.prompt)
   w.interact();tick(31)
   district.view(w.x,w.z,.016,false)
   const pose=aspect=>{
     camera.aspect=aspect
     w.camera(camera)
     scene.updateMatrixWorld()
     const names=[]
     scene.traverseVisible(o=>{if(o.name.startsWith('In hand · '))names.push(o.name.slice(10))})
     if(names.length>1)throw Error('Several objects being held')
     return names[0]
   }
   const first=pose(1.66)
   w.hideHands=()=>true
   if(pose(1.66)||camera.layers.isEnabled(28))throw Error('Photo contains held article')
   w.hideHands=()=>false
   tick(1,{},true);w.interact();tick(31)
   if(pose(.44))throw Error('The movement toggle did not hide the hand')
   if(!w.prompt.startsWith('Look again'))throw Error('No second reading')
   w.interact();tick(31)
   if(pose(.44)!==first)throw Error('Repeated action changed the errand')
   tick(120)
   const width=336,height=303
   const target=new T.WebGLRenderTarget(width,height)
   const before=new Uint8Array(width*height*4),after=before.slice()
   const items=new Set(lots.map(l=>person(l.entry).object)),designs=new Set()
   const resources=new Set(),freed=new Set()
   const disposable=r=>{
     resources.add(r)
     r.addEventListener('dispose',()=>freed.add(r))
   }
   const read=out=>{
     renderer.setRenderTarget(target)
     renderer.clear()
     renderer.render(scene,camera)
     renderer.readRenderTargetPixels(target,0,0,width,height,out)
   }
   const readingSpots={
     Milk:[[.149,.554],[.217,.554]],Tag:[[.231,.494]],Paint:[[.545,.734],[.376,.92]],
     Tile:[[.293,.508],[.297,.716]],Race:[[.154,.595]],Transfer:[[.176,.592]],
     Chess:[[.155,.799]],Garden:[[.511,.466]],Coat:[[.398,.54]],
   }
   let peak=0,min=Infinity,repeats=0
   const blocked=[]
   try{
     for(const item of items){
       w.hands.inspect(item,1.2)
       w.hands.advance(.672)
       const label=pose(width/height)
       if(label!==item)throw Error(item+' held '+label)
       const mesh=scene.getObjectByName('In hand · '+item)
       disposable(mesh.geometry)
       mesh.traverse(o=>{
         if(!o.layers.isEnabled(28)||o.layers.mask!==1<<28)throw Error(item+' visible in mirror')
         if(o.material?.map){
           const map=o.material.map,cv=map.image
           disposable(o.geometry);disposable(o.material);disposable(map)
           peak=Math.max(peak,cv.width*cv.height)
           const bytes=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data
           let hash=0
           for(let i=0;i<bytes.length;i+=59)hash=31*hash+bytes[i]|0
           if(designs.has(hash))repeats++
           designs.add(hash)
           for(const [x,y] of readingSpots[item]??[]){
             const px=new T.Vector3((x-.5)*cv.width/cv.height,.5-y,0)
             const {width,height,radius}=o.geometry.parameters
             px.multiplyScalar(radius?2*radius:height)
             if(width&&Math.abs(px.x)>=width*.5)throw Error('Off label')
             px.applyMatrix4(o.matrixWorld).sub(camera.position)
             const ray=new T.Raycaster(camera.position,px.normalize())
             ray.layers.set(28)
             if(ray.intersectObject(mesh.parent,true)[0]?.object!==o)blocked.push(item)
           }
         }
       })
       camera.layers.set(28)
       mesh.visible=false
       read(before)
       mesh.visible=true
       read(after)
       camera.layers.set(0)
       let changed=0
       for(let i=0;i<before.length;i+=4){
         if(Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2])>21)changed++
       }
       if(changed<215)throw Error(item+' barely visible · '+changed)
       min=Math.min(min,changed)
       w.hands.advance(1.18)
       if(pose(1.61))throw Error('Did not lower '+item)
     }
     return {items:items.size,first,printed:designs.size,repeats,min,peak,blocked,freed:freed.size,owned:resources.size}
   }finally{
     renderer.setRenderTarget(null)
     target.dispose()
   }
 })
 console.log(report)
 assert.equal(report.items,59)
 assert.equal(report.first,'Glaze')
 assert.equal(report.printed,38)
 assert.equal(report.repeats,0)
 assert.deepEqual(report.blocked,[],'A gloved finger obscured the answer')
 assert.ok(report.peak<=512*512)
 assert.equal(report.freed,report.owned)
},{viewport:{width:940,height:568}})
