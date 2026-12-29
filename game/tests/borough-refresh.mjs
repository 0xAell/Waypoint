import assert from 'node:assert/strict'
import {shift} from './through-harness.mjs'

await shift(async page=>{
 const result=await page.evaluate(async()=>{
   const {city,renderer,THREE:T}=waypoint
   const {lots}=await import('/src/borough/addresses.ts')
   const {approach}=await import('/tests/borough-grid.mjs')
   city.start(2,0,812)
   const d=city.duty,w=d.foot.walk,{district,camera}=city.street
   const {scene}=district
   const width=520,height=316,target=new T.WebGLRenderTarget(width,height)
   const changes=[]
   let retired=0,owned=0,broken=0
   const draw=()=>{
     camera.aspect=width/height
     w.camera(camera)
     scene.updateMatrixWorld()
     renderer.setRenderTarget(target)
     renderer.clear()
     renderer.render(scene,camera)
     const pixels=new Uint8Array(width*height*4)
     renderer.readRenderTargetPixels(target,0,0,width,height,pixels)
     return pixels
   }
   function difference(a,b){
     let count=0
     for(let k=0;k<a.length;k+=4)if(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])>21)count++
     return count
   }
   d.model.doors=1
   try{
     for(const id of [926,35,421]){
       const e=lots[id].entry
       approach(w,d.bus,e)
       const step=keys=>w.step(1/45,keys,true)
       w.interact()
       for(let j=0;j<90;j++)step()
       const r=w.room
       if(!r||r.entry!==e)throw Error('Door blocked at '+id)
       for(let k=0;k<420&&Math.hypot(w.x-r.desk.x,w.z-r.desk.z)>1.212;k++)step({forward:1})
       step({turn:w.yaw-Math.atan2(w.x-r.desk.x,w.z-r.desk.z),look:-.413})
       if(w.interact()!=='use'||r.favor!=='asked')throw Error('No host at '+id)
       for(let j=0;j<3;j++)step()
       district.view(w.x,w.z,.016,false)
       const find=()=>scene.getObjectByName(e.name+' · '+id)
       const shop=find(),stamp=shop.getObjectByName('Printed matter')
       let actor,contact
       shop.traverse(o=>{
         if(o.isSkinnedMesh)actor=o
         if(o.material?.uniforms?.contact)contact=o.material.uniforms.contact.value
       })
       const resident=[contact,stamp.geometry,stamp.material,stamp.material.map,actor.geometry,actor.material]
       for(const resource of resident){
         owned++
         resource.addEventListener('dispose',()=>retired++)
       }
       const count=stamp.geometry.drawRange.count
       const current=contact.image.data.slice()
       const start=draw()
       const first=retired
       const sameRoom=()=>{
         if(find()!==shop||first!==retired)throw Error('A small break rebuilt the active room at '+id)
         if(!shop.getObjectByName('Printed matter')||!shop.getObjectById(actor.id))throw Error('A person disappeared')
       }
       const test=(bit,restore)=>{
         if(restore)w.log.mend(id,bit)
         else w.log.break(id,bit)
         w.sync()
         sameRoom()
         const range=stamp.geometry.drawRange.count
         if(range!==count-((w.log.damage(id)&r.shelf.bit)?6:0))throw Error('Incorrect request slip at '+id)
       }
       test(r.desk.bit,false)
       const fall=draw()
       if(!contact.image.data.some((v,j)=>v!==current[j]))throw Error('Stale shadow on the floor')
       changes.push(difference(start,fall))
       const seen=new Set()
       let debris=0
       const track=()=>{
         const wreck=shop.getObjectByName('Loose fittings')
         if(!wreck||!camera.layers.test(wreck.layers))throw Error('No visible remnants in the isolated room')
         if(!seen.has(wreck.geometry)){
           seen.add(wreck.geometry)
           wreck.geometry.addEventListener('dispose',()=>debris++)
         }
       }
       track()
       for(const p of r.fixtures.slice(1)){test(p.bit,false);track()}
       for(const p of r.fixtures.slice(1)){test(p.bit,true);track()}
       test(r.desk.bit,true)
       broken+=r.fixtures.length
       if(seen.size!==debris)throw Error('Old splinters kept after repair')
       if(contact.image.data.some((v,j)=>v!==current[j]))throw Error('Restored furniture has the wrong shadow')
       const restored=draw()
       if(difference(start,restored)>3)throw Error('Restoring did not restore the original image')
       w.stop()
       if(owned!==retired)throw Error('Room not released after leaving at '+id)
     }
     return {changes,retired,owned,broken}
   }finally{
     renderer.setRenderTarget(null)
     target.dispose()
   }
 })
 console.log(result)
 assert.ok(result.changes.every(n=>n>700))
 assert.equal(result.retired,result.owned)
 assert.ok(result.broken>16)
},{viewport:{width:771,height:516}})
