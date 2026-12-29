import assert from 'node:assert/strict'
import {shift} from './through-harness.mjs'

await shift(async page=>{
 const result=await page.evaluate(async()=>{
   const {city,THREE:T,input}=waypoint
   const {lots,at}=await import('/src/borough/addresses.ts')
   const {doorway,headPrint,shingle}=await import('/src/borough/entrySigns.ts')
   const {blade}=await import('/src/borough/awning.ts')
   const {lane}=await import('/src/manhattan/line.ts')
   const {roofEye}=await import('/src/bus/cockpit.ts')
   city.start(2,0,826)
   const {bus,model,route,district}=city.duty
   const d=city.duty,{camera}=city.street
   city.view=0
   const centre=q=>[q.x+.5*q.w,q.y+.5*q.h]
   const signs=[],pixels=[]
   district.scene.traverse(o=>{
     if(o.name!=='Madison windows')return
     const {uv,position:p}=o.geometry.attributes
     for(let j=0;j<p.count;j+=4){
       const x=1024*(uv.getX(j)+uv.getX(j+3)),y=2048-1024*(uv.getY(j)+uv.getY(j+3))
       if(y<1536||x%512<327||y%256>40)continue
       const a=new T.Vector3().fromBufferAttribute(p,j),b=new T.Vector3().fromBufferAttribute(p,j+3)
       pixels.push({x,y,mid:a.lerp(b,.5)})
     }
   })
   const validate=(e,u,y,z,card)=>{
     const p=at(e,u,-z),point=new T.Vector3(p.x,e.y+y,p.z)
     const [x,v]=centre(card)
     const matching=pixels.filter(q=>q.mid.distanceToSquared(point)<1e-5)
     const item=matching[0]
     if(matching.length!==1||Math.abs(item.x-x)>.01||Math.abs(item.y-v)>.01)throw Error('Misprinted plate at '+[e.name,u,point.y])
   }
   for(const {entry:e} of lots){
     const mark=doorway(e),side=blade(e)
     if(mark){
       validate(e,0,mark.y,mark.z,headPrint(mark.text))
       signs.push(e.id)
     }
     if(side){
       for(const s of [-1,1])validate(e,side.x+s*.035,side.y,side.z,shingle(e.kind).print)
     }
   }
   const samples=Array.from({length:Math.floor(route.length*1.5)},(_,i)=>route.offset(i/1.5,lane(route,i/1.5)))
   const rows=[],ray=new T.Raycaster(),direction=new T.Vector3()
   // A storefront directly behind a shelter is visible before the roof
   // intervenes. Farther into the approach, a mirror or a door mullion
   // can briefly cross the sightline. Keep the four original distances
   // and sample the gaps and the approach up to 30 m before the doorway.
   const approach=[30,28,26,23.6,20.3,17,13.7,11.54,9.38,7.34,5.29]
   for(const id of [926,1280,35,421,283,879,660,728,165,248]){
     const e=lots[id].entry,m=doorway(e)
     if(!m)throw Error('Selected address has no lintel at '+e.name)
     const station=at(e,0,-m.z)
     let best=Infinity,s=0
     for(const [i,a] of samples.entries()){
       const distance=Math.hypot(a.x-e.x,a.z-e.z)
       if(distance<best){best=distance;s=i/1.5}
     }
     const visible=[],blocked=[]
     for(const lead of approach){
       d.s=s-lead
       d.lat=lane(route,d.s)
       bus.place(d.s,d.lat)
       bus.locked=true
       model.doors=model.doorTarget=0
       model.sync(bus,1/60,district.sky.night,d.gear)
       model.root.updateMatrixWorld(true)
       district.view(bus.x,bus.z,1/60,false)
       district.park.update(bus.z,d.roadTime,false,true)
       const eye=bus.toWorld(roofEye.x,roofEye.y,roofEye.z)
       const yaw=Math.atan2(eye.x-e.x,eye.z-e.z)-bus.yaw
       input.lookX=Math.atan2(Math.sin(yaw),Math.cos(yaw))
       input.lookY=-.301
       waypoint.draw()
       const point=new T.Vector3(station.x,e.y+m.y,station.z)
       const projected=point.clone().project(camera)
       const foot=point.clone();foot.y-=m.h;foot.project(camera)
       const height=Math.abs(projected.y-foot.y)*innerHeight*.5
       if(Math.max(Math.abs(projected.x),Math.abs(projected.y))>1||height<2)throw Error('Hidden from cab eye at '+[e.name,lead,height])
       direction.subVectors(point,camera.position)
       ray.far=direction.length()+.013
       ray.set(camera.position,direction.normalize())
       const items=[]
       district.scene.traverseVisible(o=>{
         if(!o.isMesh||o.material?.transparent||o.material?.opacity<.999||!o.layers.test(camera.layers))return
         items.push(o)
       })
       const hit=ray.intersectObjects(items,false)[0]
       if(!hit)throw Error('No visible plate at '+[e.name,lead])
       if(hit.object.name==='Madison windows'&&hit.point.distanceTo(point)<.018)visible.push(+height.toFixed(1))
       else blocked.push([lead,hit.object.name||hit.object.parent?.name||'structure'])
     }
     rows.push({id,visible,blocked})
   }
   return {marks:signs.length,total:pixels.length,rows,samples:approach.length}
 })
 const visible=result.rows.map(({id,visible})=>[id,visible.length,Math.max(...visible)])
 console.log(result.marks,'lintels in',result.total,'sign faces. Address, clear angles, largest height on screen in pixels',visible)
 assert.equal(result.marks,978)
 assert.equal(result.total,2916)
 for(const row of result.rows){
   assert.equal(row.visible.length+row.blocked.length,result.samples)
   assert.ok(row.visible.length>=2,'No sustained sightline from the driver at '+JSON.stringify(row))
 }
},{viewport:{width:1236,height:730}})
