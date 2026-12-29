import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {quietPage} from './quiet.mjs'

const server=await createServer({server:{host:'127.0.0.1',port:0,open:false,watch:null,hmr:false},logLevel:'error'})
const capture=process.argv.includes('--capture')
const errors=[]
let browser
try{
 await server.listen()
 browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
 const page=await browser.newPage({viewport:{width:1200,height:752}})
 await page.addInitScript(quietPage)
 page.on('pageerror',e=>errors.push(e.stack))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(server.resolvedUrls.local[0]+'?manual',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.waypoint)
 if(capture)await mkdir('captures/borough',{recursive:true})
 const shot=async name=>{
   const {png,...state}=await page.evaluate(save=>{
     const {renderer,draw}=waypoint
     walk.prepare()
     draw()
     const root=waypoint.city.street.district.scene
     const room=root.getObjectByName('Golden Hour · 926')
     const debris=room?.parent?.getObjectByName('Fragments')
     let glass=0
     room?.traverse(m=>{if(m.material?.transparent&&m.geometry?.type==='PlaneGeometry')glass++})
     if(room&&room.position.distanceTo(new waypoint.THREE.Vector3().setFromMatrixPosition(room.matrixWorld))>.001)
       throw Error('The test camera drew the damaged room at the wrong world transform')
     return {png:save?renderer.domElement.toDataURL('image/png').split(',')[1]:null,
       rooms:!!room,shards:debris?.visible?debris.count:0,glass,
       geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures}
   },capture)
   if(png)await writeFile('captures/borough/'+name+'.png',Buffer.from(png,'base64'))
   console.log(name,state)
   return state
 }
 const contact=await page.evaluate(async()=>{
   const {city}=waypoint
   const {Stroll}=await import('/src/borough/stroll.ts')
   const {Journal}=await import('/src/borough/journal.ts')
   city.start(2,0,913)
   const d=city.duty,{district,model,camera}=city.street
   const {bus}=d
   const walk=window.walk=new Stroll(d)
   model.root.visible=false
   bus.locked=false
   window.eye={x:163.35,z:-771.75,yaw:-Math.PI/2}
   city.mirror=()=>{}
   city.prepare=(dt,renderer)=>{
     district.view(eye.x,eye.z,dt,false)
     camera.aspect=innerWidth/innerHeight
     camera.fov=66
     camera.position.set(eye.x,bus.y+1.91,eye.z)
     camera.rotation.set(-.108,eye.yaw,0,'YXZ')
     camera.updateProjectionMatrix()
     camera.updateMatrixWorld(true)
     // This fixture replaces service.prepare, which updates the shared scene once.
     district.scene.updateMatrixWorld()
     district.wet.render(renderer,district.scene,camera,d.route,d.s,.06,0,false,true)
   }
   window.advance=(n,reduced=false)=>{
     for(let i=0;i<n;i++)walk.drive(1/60,reduced,false)
   }
   window.impact=(z,speed)=>{
     bus.x=162.03
     bus.z=z
     bus.yaw=-Math.PI/2
     bus.v=speed;bus.side=bus.spin=0
     bus.update(1/60,{brake:0,throttle:0,steer:0})
     advance(7)
     return {damage:new Journal().damage(926),hits:bus.hits.length}
   }
   return impact(-771.75,7.41)
 })
 assert.ok(contact.hits&&contact.damage)
 const first=await shot('flying')
 assert.ok(first.rooms,'The damaged entrance disappeared when driving')
 assert.equal(first.glass,0)
 assert.ok(first.shards>10,'The glass vanished without moving')
 await page.evaluate(()=>advance(122))
 const fallen=await shot('settled')
 assert.equal(fallen.shards,0,'Fragments continue after coming to rest')
 const tracked=await page.evaluate(()=>{
   const room=waypoint.city.street.district.scene.getObjectByName('Golden Hour · 926')
   const meshes=new Set(),maps=new Set()
   room.traverse(o=>{
     if(!o.isMesh)return
     meshes.add(o.geometry)
     for(const t of [o.material.map,o.material.uniforms?.contact?.value,o.material.uniforms?.skyline?.value,o.skeleton?.boneTexture])if(t)maps.add(t)
   })
   const pending=window.pending={meshes:meshes.size,maps:maps.size}
   for(const g of meshes)g.addEventListener('dispose',()=>pending.meshes--)
   for(const t of maps)t.addEventListener('dispose',()=>pending.maps--)
   waypoint.city.duty.bus.z-=182
   advance(1)
   return {...pending}
 })
 assert.ok(tracked.meshes>=5&&tracked.maps>=2,'Room never uploaded its mesh and map resources')
 const absent=await shot('distant')
 assert.deepEqual(await page.evaluate(()=>pending),{meshes:0,maps:0},'Detached room still owns GPU resources')
 assert.ok(!absent.rooms&&absent.geometries<fallen.geometries,'Distant damage is still rendered')
 await page.evaluate(()=>{waypoint.city.duty.bus.z=-771.75;advance(1)})
 const revisit=await shot('damaged')
 assert.ok(revisit.rooms&&!revisit.shards&&!revisit.glass,'Damage was lost while away')
 const cut=await page.evaluate(async()=>{
   const {city,THREE:T}=waypoint
   const {at,lots}=await import('/src/borough/addresses.ts')
   const {streetLevel}=await import('/src/borough/streets.ts')
   const e=lots[1280].entry,p=at(e,-9,-1.11)
   const {bus,district}=city.duty
   bus.x=bus.z=0;bus.yaw=e.yaw+Math.PI/2
   const out=bus.toWorld(2.21,0,-4.38)
   bus.x=p.x-out.x;bus.z=p.z-out.z
   bus.y=streetLevel(bus.x,bus.z)
   walk.start()
   Object.assign(eye,at(e,-9,-3.41),{yaw:e.yaw})
   window.depth=(u=-9)=>{
     const q=at(e,u,-1.08),surface=at(e,u,0)
     const ray=new T.Raycaster(new T.Vector3(q.x,streetLevel(surface.x,surface.z)+1.21,q.z),
       new T.Vector3(-e.nx,0,-e.nz),0,1.5)
     const walls=[]
     district.scene.updateMatrixWorld(true)
     district.scene.traverse(o=>{
       if(o.isMesh&&(o.geometry.hasAttribute('tile')||o.name==='Brick core'))walls.push(o)
     })
     return ray.intersectObjects(walls,false)[0]?.distance
   }
   const intact=depth(),side=depth(-7.63)
   for(let i=0;i<3;i++)walk.strike()
   for(let i=0;i<103;i++)walk.step(1/60)
   return {intact,side,cut:depth(),afterSide:depth(-7.63)}
 })
 console.log('wall ray distances',cut)
 await shot('masonry')
 assert.ok(cut.intact>1&&cut.cut>cut.intact+.039,'The impacted wall has no depth')
 assert.ok(Math.abs(cut.afterSide-cut.side)<.004,'Damage left the contact area')
 assert.equal(await page.evaluate(()=>walk.interact()),'use')
 assert.ok(Math.abs(await page.evaluate(()=>depth())-cut.intact)<.001,'Patch failed to restore original wall')
 await page.evaluate(()=>walk.dispose())
 assert.deepEqual(errors,[])
}finally{
 if(errors.length)console.error(errors.slice(0,3))
 await browser?.close()
 await server.close()
}
