import assert from 'node:assert/strict'
import {shift} from './through-harness.mjs'

await shift(async page=>{
 const results=await page.evaluate(async()=>{
   const {city,renderer,THREE:T}=waypoint
   const {lots}=await import('/src/borough/addresses.ts')
   const {approach}=await import('/tests/borough-grid.mjs')
   const {bent,canopy,collapse,door,left,right}=await import('/src/borough/journal.ts')
   const {elevationOf}=await import('/src/borough/front.ts')
   const {sconce}=await import('/src/borough/portico.ts')
   const rows=[]
   const target=new T.WebGLRenderTarget(440,294)
   const gap=(a,b)=>{
     let count=0
     for(let j=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])>15)count++
     return count
   }
   let released=0,owned=0
   const track=object=>{owned++;object.addEventListener('dispose',()=>released++)}
   try{
     for(const [id,sky] of [[0,3],[26,2],[926,0],[421,1],[35,2]]){
       city.start(2,sky,812)
       const d=city.duty,w=d.foot.walk,{district,camera}=city.street
       const {scene}=district,e=lots[id].entry
       d.model.doors=1
       approach(w,d.bus,e,3.42)
       d.bus.x=-300
       d.model.root.visible=false
       for(let j=0;j<42;j++)w.step(1/60,{},true)
       district.view(w.x,w.z,.016,false)
       const find=()=>scene.getObjectByName(e.name+' · '+id)
       const root=find(),r=w.rooms.get(id)
       if(!root||!r)throw Error('No storefront for '+id)
       const printed=root.getObjectByName('Printed matter')
       let coat,interior,glass,lamps
       root.traverse(o=>{
         if(o.isSkinnedMesh)coat=o
         if(o.material?.uniforms?.contact)interior=o
         if(o.material?.isShaderMaterial&&o.material.transparent)glass=o.material
         if(o.material?.isMeshBasicMaterial&&!o.material.map&&o.geometry.attributes.color)lamps=o
       })
       if(!coat||!interior||!glass||!lamps)throw Error('Missing shop materials')
       const elements=[coat.geometry,coat.material,interior.geometry,interior.material,interior.material.uniforms.contact.value,
         printed.geometry,printed.material,printed.material.map,glass,lamps.geometry]
       const panes=[]
       root.traverse(o=>{
         if(o.material!==glass||o.geometry.type!=='PlaneGeometry')return
         elements.push(o.geometry)
         panes.push(o)
       })
       if(panes.length!==4)throw Error('Expected four panes')
       const before=released
       for(const part of elements)track(part)
       const signs=Array.from(printed.geometry.index.array),lights=Array.from(lamps.geometry.index.array)
       const draw=()=>{
         camera.aspect=440/294
         w.camera(camera)
         scene.updateMatrixWorld()
         renderer.setRenderTarget(target)
         renderer.clear()
         renderer.render(scene,camera)
         const pix=new Uint8Array(440*294*4)
         renderer.readRenderTargetPixels(target,0,0,440,294,pix)
         return pix
       }
       const pristine=draw()
       const set=bits=>{
         w.log.mend(id,~0)
         if(bits)w.log.break(id,bits)
         w.sync()
         if(find()!==root||released!==before)throw Error('Rebuilt room '+id+' for exterior damage '+bits)
         const {frames,bay}=interior.material.uniforms
         if(panes.filter(o=>root.getObjectById(o.id)).length!==4-(bits&door?2:0)-(bits&left?1:0)-(bits&right?1:0))
           throw Error('A broken pane can still be hit at '+id)
         if(![left,right,bent,door].every((b,j)=>frames.value.getComponent(j)===(bits&b?0:1)))throw Error('Stale frame shadow')
         if(bay.value.z!==(bits&canopy?0:elevationOf(e).overhang))throw Error('Stale awning shadow')
       }
       const old=printed.geometry.index.array
       let count=0
       for(const bit of [door,left,right,bent,canopy,collapse,...r.outdoor.map(p=>p.bit)]){
         set(bit)
         const image=draw()
         count+=gap(pristine,image)
         if((bit&canopy)&&old.every((v,j)=>v===signs[j]))throw Error('Floating lettering at '+id)
         if((bit&canopy)&&sconce(e,0)&&lamps.geometry.index.array.every((v,j)=>v===lights[j]))throw Error('Orphan wall lights')
       }
       set(r.shelf.bit)
       const debris=root.getObjectByName('Loose fittings')
       const indoor=draw()
       set(r.shelf.bit|collapse)
       if(root.getObjectByName('Loose fittings')!==debris)throw Error('Rebuilt indoor pieces on an exterior hit')
       set(r.shelf.bit)
       if(gap(indoor,draw())>8)throw Error('Repair changed room '+id)
       set(0)
       const final=gap(pristine,draw())
       if(!old.every((v,j)=>v===signs[j])||!lamps.geometry.index.array.every((v,j)=>v===lights[j]))throw Error('Incomplete trim restoration')
       // A shop first seen with the fascia already damaged must still be
       // able to reveal the original lights and signs in a single repair.
       const state=collapse|r.shelf.bit|r.outdoor.reduce((bits,p)=>bits|p.bit,0)
       set(state)
       const shattered=old.slice(),dark=lamps.geometry.index.array.slice()
       w.stop()
       if(owned!==released)throw Error('Leaks after leaving '+id)
       approach(w,d.bus,e,3.42);d.bus.x=-300
       for(let j=0;j<42;j++)w.step(1/60,{},true)
       const returned=find()
       let glow
       returned.traverse(o=>{
         if(o.material?.isMeshBasicMaterial&&!o.material.map&&o.geometry.attributes.color)glow=o
       })
       const matches=(x,y)=>{
         const m=returned.getObjectByName('Printed matter').geometry.index.array,l=glow.geometry.index.array
         return m.length===x.length&&l.length===y.length&&x.every((v,j)=>v===m[j])&&y.every((v,j)=>v===l[j])
       }
       if(!matches(shattered,dark))throw Error('A sign or lamp reappeared after leaving '+id)
       draw()
       w.log.mend(id,~0)
       w.sync()
       if(!matches(signs,lights))throw Error('A sign or lamp cannot be repaired after returning '+id)
       draw()
       w.stop()
       rows.push({id,count,final,stands:r.outdoor.length})
     }
     return {rows,owned,released}
   }finally{renderer.setRenderTarget(null);target.dispose()}
 })
 console.log(results)
 assert.equal(results.owned,results.released)
 assert.ok(results.rows.every(q=>q.count>1400&&q.final<9))
 assert.ok(results.rows.some(q=>q.stands>0))
},{viewport:{width:801,height:525}})
