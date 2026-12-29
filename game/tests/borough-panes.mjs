import assert from 'node:assert/strict'
import {shift} from './through-harness.mjs'

await shift(async page=>{
 const result=await page.evaluate(async()=>{
   const {city,renderer,THREE:T}=waypoint
   const {lots,at}=await import('/src/borough/addresses.ts')
   const {approach}=await import('/tests/borough-grid.mjs')
   const width=372,height=616,area=width*height
   const sheet=new T.WebGLRenderTarget(width,height)
   const scene=new T.Scene(),camera=new T.OrthographicCamera(-.744,.744,1.232,-1.232,.1,21)
   scene.background=new T.Color(.151,.141,.117)
   const rows=[]
   const compare=(a,b)=>{
     let total=0,middle=0,edge=0
     for(let y=0;y<height;y++)for(let x=0;x<width;x++){
       const j=4*(y*width+x)
       const d=Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])
       if(d<8)continue
       if(Math.min(x,y,width-1-x,height-1-y)<48)edge++
       else middle++
       total++
     }
     return {total,middle,edge}
   }
   const id=926,e=lots[id].entry
   try{
     for(const sky of [1,3,0,2]){
       city.start(2,sky,893)
       const d=city.duty,w=d.foot.walk
       d.model.doors=1
       approach(w,d.bus,e,1.47)
       d.bus.x=-311
       const update=(n,quiet=false)=>{for(let j=0;j<n;j++)w.step(1/60,{},quiet,sky===3)}
       update(32)
       const room=city.street.district.scene.getObjectByName(e.name+' · '+id)
       let glass
       room?.traverse(o=>{if(o.material?.uniforms?.skyline)glass=o.material})
       if(!glass)throw Error('No active glazing')
       const climate=glass.uniforms.climate?.value
       if(!climate)throw Error('The weather never reaches the window')
       let framed=0
       room.traverse(o=>{
         if(o.material!==glass||o.geometry?.type!=='PlaneGeometry')return
         const bottom=o.position.y-o.geometry.parameters.height*.5
         const expected=o.parent===room?.199:.161
         if(Math.abs(bottom-expected)>.012)throw Error('Frost is hidden below the sill at '+bottom)
         framed++
       })
       if(framed!==4)throw Error('Missing pane')
       const pane=new T.Mesh(new T.PlaneGeometry(1.488,2.464),glass)
       pane.rotation.y=e.yaw
       scene.add(pane)
       const frame=(u=.849,d=.053,outside=false)=>{
         const p=at(e,u,d),q=at(e,u,d+(outside?-1.6:1.6))
         pane.position.set(p.x,e.y+1.232,p.z)
         camera.position.set(q.x,e.y+1.232,q.z)
         camera.rotation.y=e.yaw+(outside?0:Math.PI)
         scene.updateMatrixWorld()
         renderer.setRenderTarget(sheet)
         renderer.render(scene,camera)
         const data=new Uint8Array(area*4)
         renderer.readRenderTargetPixels(sheet,0,0,width,height,data)
         return data
       }
       const reference=frame(),current=climate.clone()
       const outdoors=frame(.849,0,true),display=frame(.849,.947)
       const slide=compare(reference,frame(1.668,.123))
       climate.set(0,0,0)
       const inside=compare(reference,frame()),street=compare(outdoors,frame(.849,0,true))
       const casework=compare(display,frame(.849,.947))
       climate.copy(current)
       update(29)
       const later=frame(),moving=compare(reference,later)
       update(36,true)
       const still=compare(later,frame())
       rows.push({sky,inside,street,casework,slide,moving,still,values:current.toArray(),precip:d.district.forecast.precip})
       renderer.setRenderTarget(null)
       pane.removeFromParent()
       pane.geometry.dispose()
       w.stop()
     }
   }finally{renderer.setRenderTarget(null);sheet.dispose()}
   return {rows,area}
 })
 const {rows,area}=result
 console.log(JSON.stringify(rows))
 for(const row of rows){
   const {sky,inside,street,slide,moving,still,values,casework}=row
   assert.ok(inside.total<area*.3&&street.total<area*.3,'Excessive opacity')
   assert.ok(slide.total<19,'The water slipped off the sliding door')
   assert.equal(still.total,0,'The pane moved in reduced motion')
   assert.equal(casework.total,0,'Weather leaked into a display case')
   if(sky===1){
     assert.equal(values[0],row.precip)
     assert.ok(inside.total>2200&&street.total>2200,'Missing rain on a pane')
     assert.ok(moving.total>480,'No droplets moving down the glass')
   }else{
     assert.equal(moving.total,0)
     if(sky===3){
       assert.ok(inside.edge>6300&&inside.middle<240,'Frost must gather at the seals')
       assert.ok(street.edge>6200&&street.middle<240,'The edges stayed warm outside')
     }else assert.equal(inside.total+street.total,0,'The window is wet in dry weather')
   }
 }
},{viewport:{width:800,height:536}})
