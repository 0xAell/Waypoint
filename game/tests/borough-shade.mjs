import assert from 'node:assert/strict'
import {shift} from './through-harness.mjs'

await shift(async page=>{
 const rows=await page.evaluate(async()=>{
   const {city,THREE:T,renderer}=waypoint
   const {lots,at}=await import('/src/borough/addresses.ts')
   const {approach}=await import('/tests/borough-grid.mjs')
   const width=384,height=360
   const target=new T.WebGLRenderTarget(width,height),scene=new T.Scene()
   const output=[]
   const compare=(a,b)=>{
     let count=0
     for(let k=0;k<a.length;k+=4)if(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])>8)count++
     return count
   }
   try{
     for(const [mode,ids] of [[0,[31,51,87,4,1,9]],[3,[43,56,25]],[2,[43]]]){
       city.start(2,mode,319)
       const d=city.duty,w=d.foot.walk,world=d.district,f=world.forecast
       d.model.doors=1
       for(const id of ids){
         const e=lots[id].entry
         f.start(mode,mode===3?31200:mode===0?56400:82800,319)
         world.view(e.x,e.z,0,false)
         approach(w,d.bus,e)
         d.bus.x=-522
         const step=()=>w.step(1/60,{},true,false)
         for(let i=0;i<30;i++)step()
         const room=world.scene.getObjectByName(e.name+' · '+id)
         const batch=room.children.find(o=>o.material?.uniforms?.contact)
         const material=batch.material,v=material.uniforms
         const aim=v.sun.value.clone().applyAxisAngle(new T.Vector3(0,1,0),e.yaw).normalize()
         const physical=world.sky.sun.position.clone().sub(world.sky.sun.target.position).normalize()
         if(aim.distanceTo(physical)>1e-6)throw Error('The room has a separate sun at '+id)
         if(!v.beam||!v.shadeLine)throw Error('No exterior shade reached '+id)
         // Render the real room material on its unobstructed floor plane,
         // with and without the direct beam. Preserve lamps and contact.
         const g=new T.PlaneGeometry(e.width,e.depth)
         g.rotateX(-Math.PI/2)
         g.translate(0,0,-e.depth*.5)
         g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(12).fill(.47),3))
         const floor=new T.Mesh(g,material)
         const camera=new T.OrthographicCamera(-e.width*.5,e.width*.5,e.depth*.5,-e.depth*.5,.1,12)
         camera.position.set(0,4,-e.depth*.5)
         camera.rotation.x=-Math.PI*.5
         scene.add(floor)
         const draw=()=>{
           renderer.setRenderTarget(target)
           renderer.render(scene,camera)
           const data=new Uint8Array(width*height*4)
           renderer.readRenderTargetPixels(target,0,0,width,height,data)
           return data
         }
         const beam=v.beam.value,shade=v.shadeLine.value
         const lit=draw(),saved=beam.clone()
         beam.setRGB(0,0,0)
         const indirect=draw(),sunlight=compare(lit,indirect)
         beam.copy(saved)
         const backup=shade.slice()
         shade.fill(-1)
         const shelter=compare(lit,draw())
         shade.fill(12)
         const covered=compare(indirect,draw())
         shade.set(backup)
         const distance=v.bay.value.z
         v.bay.value.z=0
         const awning=compare(lit,draw())
         v.bay.value.z=distance
         if(compare(lit,draw())!==0)throw Error('Light changed in a fixed view')
         let coach
         if(mode===3&&id===43){
           const park=(u,doors=1)=>{
             const p=at(e,u,-6.42)
             d.bus.x=p.x;d.bus.z=p.z;d.bus.y=e.y-.19
             d.bus.pitch=d.bus.roll=0
             d.bus.yaw=e.yaw+Math.PI*.5
             d.model.doors=doors
             step()
             return draw()
           }
           const full=park(0)
           const change=compare(lit,full),motion=compare(park(-6),park(6)),leaves=compare(park(0,0),full)
           if(change<25000||motion<24000||!leaves)throw Error('No projected shade from the waiting coach '+[change,motion,leaves])
           if(compare(lit,park(40))>0)throw Error('Stale silhouette after departure')
           coach={change,motion,leaves}
         }
         renderer.setRenderTarget(null)
         const {position}=batch.geometry.attributes,version=position.version
         const contact=v.contact.value
         const start=contact.version,raw=contact.image.data.slice()
         for(let i=0;i<15;i++)step()
         if(contact.version!==start)throw Error('Unnecessary contact redraw at '+id)
         f.advance(900)
         world.view(e.x,e.z,0,false)
         step()
         const paint=contact.image.data.some((x,k)=>x!==raw[k])
         if(contact!==v.contact.value)throw Error('Replaced contact map at '+id)
         if(position.version!==version)throw Error('Wall clock disagrees with the paused watch')
         if(e.kind==='workshop'){
           d.time+=1
           step()
           if(position.version!==version+1)throw Error('Service clock not running at '+id)
         }
         output.push({id,mode,sunlight,shelter,covered,awning,paint,...coach})
         g.dispose()
         floor.removeFromParent()
         w.stop()
       }
     }
     return output
   }finally{renderer.setRenderTarget(null);target.dispose()}
 })
 console.table(rows)
 assert.ok(rows.some(r=>r.change),'No curbside winter projection')
 assert.ok(rows.every(row=>!row.covered),'Light leaked through a roof')
 for(const id of [31,43]){
   const row=rows.find(r=>r.id===id)
   assert.ok(row.sunlight>11500&&row.awning>1500&&row.paint&&!row.shelter,'Missing moving shadows at '+id)
 }
 for(const id of [4,9,25]){
   const row=rows.find(r=>r.id===id)
   assert.ok(!row.sunlight&&row.shelter>8300,'No shade across the street from a tall building at '+id)
 }
 for(const id of [51,87,56]){
   const row=rows.find(r=>r.id===id)
   assert.ok(row.sunlight>960&&row.shelter>780,'Expected partial shade at '+id)
 }
 assert.ok(rows.every(r=>r.mode!==2||!r.sunlight&&!r.paint),'Indoor sunlight or shadow redraw after dark')
},{viewport:{width:872,height:522}})
