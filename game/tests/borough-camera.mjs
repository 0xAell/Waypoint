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
 const page=await browser.newPage({viewport:{width:1280,height:778}})
 await page.addInitScript(quietPage)
 page.on('pageerror',e=>errors.push(e.stack))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(server.resolvedUrls.local[0]+'?manual',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.waypoint)
 if(capture)await mkdir('captures/borough',{recursive:true})
 const resize=async(width,height)=>{
   await page.setViewportSize({width,height})
   await page.waitForFunction(([w,h])=>{
     const canvas=waypoint.renderer.domElement
     return Math.abs(canvas.width/canvas.height-w/h)<.02
   },[width,height])
 }
 const shot=async name=>{
   const {png,...info}=await page.evaluate(full=>{
     const {renderer,draw}=waypoint
     draw()
     return {png:full?renderer.domElement.toDataURL('image/png').split(',')[1]:null,
       calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
       textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries}
   },capture)
   if(png)await writeFile('captures/borough/'+name+'.png',Buffer.from(png,'base64'))
   console.log(name,info)
   return info
 }
 // An off-screen portrait isolates the host from the counter. Test the
 // contrast change from noon to night with the same pose and local lamps.
 const light=await page.evaluate(async()=>{
   const {renderer,THREE:T}=waypoint
   const {lots}=await import('/src/borough/addresses.ts')
   const {Room}=await import('/src/borough/rooms.ts')
   const {host}=await import('/src/borough/host.ts')
   const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.1,4)
   const light=new T.HemisphereLight('#bcd2ec','#a29281',1.88),key=new T.DirectionalLight('#fff1cc',2.74)
   key.position.set(-.94,1,.73)
   scene.add(light,key)
   const target=new T.WebGLRenderTarget(144,144)
   const data=new Uint8Array(144*144*4)
   const old=renderer.getRenderTarget(),out=[]
   for(const id of [0,35,279,421,926,1308]){
     const room=new Room(lots[id].entry)
     const worker=host(room,false)
     scene.add(worker.anchor)
     cam.position.set(room.host.u,1.45,1.43-room.host.d)
     worker.update(1,room.desk,true)
     const capture=(a,b)=>{
       light.intensity=a;key.intensity=b
       renderer.setRenderTarget(target)
       renderer.render(scene,cam)
       renderer.readRenderTargetPixels(target,0,0,144,144,data)
       let sum=0
       for(let j=0;j<data.length;j+=4)sum+=data[j]+data[j+1]+data[j+2]
       return sum
     }
     const noon=capture(1.88,2.74),night=capture(.96,.33)
     out.push([id,noon,night])
     scene.remove(worker.anchor)
     worker.anchor.traverse(m=>m.geometry?.dispose())
     worker.dispose()
   }
   renderer.setRenderTarget(old);target.dispose()
   return out
 })
 for(const [id,noon,night] of light)assert.ok(noon>10000&&night/noon>.72,
   'Indoor staff member '+id+' disappears in shadow at night · '+Math.round(100*night/noon)+'%')
 const ready=await page.evaluate(async()=>{
   const {city}=waypoint
   const {Stroll}=await import('/src/borough/stroll.ts')
   const {dock}=await import('/src/manhattan/line.ts')
   city.start(2,0,913)
   const d=city.duty,{district,model,camera}=city.street
   const w=window.stroll=new Stroll(d)
   const s=d.route.stops[d.line.calls.findIndex(c=>c.uptown&&c.cross===69)]
   d.bus.place(s,dock(d.route,s))
   d.bus.locked=true
   model.doors=model.doorTarget=1
   model.sync(d.bus,1/60,0,d.gear)
   w.start()
   window.step=(n,input={})=>{for(let i=0;i<n;i++)w.step(1/60,input,false,innerWidth<760)}
   window.face=(x,z)=>w.step(1/60,{turn:w.yaw-Math.atan2(w.x-x,w.z-z)})
   window.state=()=>({x:w.x,z:w.z,inside:w.inside,prompt:w.prompt,target:w.target,place:w.place,hint:w.hint})
   city.mirror=()=>{}
   city.prepare=(dt,renderer)=>{
     model.setDriverView(false)
     model.root.updateMatrixWorld(true)
     district.view(w.x,w.z,dt,innerWidth<760)
     d.signals.update(d.roadTime,w.x,w.z)
     d.fleet.draw(d.bus,district.sky.night,false)
     camera.aspect=innerWidth/innerHeight
     w.camera(camera)
     // This fixture replaces service.prepare, which updates the shared scene once.
     district.scene.updateMatrixWorld()
     district.wet.render(renderer,district.scene,camera,d.route,d.s,.06,0,false,true)
   }
   step(30)
   return state()
 })
 console.log(ready)
 const street=await shot('platform')
 const door=await page.evaluate(()=>{
   face(166.75,-771.75)
   for(let n=0;n<160&&stroll.x<166.45;n++)step(1,{forward:1})
   face(167.7,-771.75)
   return state()
 })
 console.log(door)
 await shot('outside')
 assert.ok(door.prompt&&!door.inside,'No physical doorway at East 69th')
 const enter=await page.evaluate(()=>{
    const result=stroll.interact()
    step(25)
    return result
 })
 assert.equal(enter,'use')
 await shot('threshold')
 const inside=await page.evaluate(()=>{step(82);return state()})
 assert.ok(inside.inside&&inside.x>167.7)
 await shot('interior')
 await resize(390,844)
 await shot('interior-phone')
 assert.ok((await page.evaluate(()=>state())).hint)
 await resize(1280,778)
 const hit=await page.evaluate(()=>{
    for(let i=0;i<500&&(!stroll.target||stroll.x<170.3);i++)step(1,{forward:1})
    return state()
 })
 assert.ok(hit.target&&hit.inside)
 const counter=await shot('counter')
 assert.ok(counter.triangles < street.triangles*.42 && counter.calls < street.calls*.5,
   'Drawing blocks of the invisible city behind the shop wall')
 const answer=await page.evaluate(()=>{
    const room=waypoint.city.street.district.scene.getObjectByName(stroll.place+' · 926')
    let staff
    room?.traverse(m=>{if(m.isSkinnedMesh)staff=m})
    if(!staff)return {actor:false}
    const before=staff.skeleton.bones.map(b=>b.matrixWorld.clone())
    const paper=room.getObjectByName('Printed matter')
    const paperBefore=paper?.geometry.drawRange.count
    const prompt=stroll.prompt
    const used=stroll.interact()
    step(32)
    waypoint.draw()
    return {actor:true,used,prompt,order:paper?.geometry.drawRange.count>paperBefore,hint:stroll.hint,moving:before.filter((m,i)=>!m.equals(staff.skeleton.bones[i].matrixWorld)).length}
 })
 assert.ok(answer.actor&&answer.moving>4,'No living host behind the counter')
 assert.equal(answer.used,'use')
 assert.ok(answer.order,'No visible order slip at the shelf')
 assert.match(answer.prompt,/Talk to/)
 assert.ok(answer.hint&&!answer.hint.includes('Exit'))
 assert.equal(await page.evaluate(()=>stroll.strike()),true)
 await page.evaluate(()=>step(14))
 await shot('fall')
 await page.evaluate(()=>{step(134);face(160,-771.75)})
 const streetAgain=await shot('exit')
 assert.ok(streetAgain.triangles>counter.triangles*1.25,'Street missing when looking out')
 const back=await page.evaluate(()=>{
    stroll.home()
    for(let i=0;i<900&&stroll.returning;i++)step(1)
    return state()
 })
 assert.ok(!back.inside&&back.prompt,'No way back after a broken fixture')
 const board=await page.evaluate(()=>stroll.interact())
 assert.equal(board,'board')
 const warm=await shot('waiting')
 await page.evaluate(()=>stroll.stop())
 const cold=await shot('returned')
 assert.ok(cold.geometries<warm.geometries&&cold.textures<warm.textures,'Discard room geometry and painted signs after boarding')
 await page.evaluate(()=>stroll.dispose())
 assert.deepEqual(errors,[])
}finally{
 if(errors.length)console.error(errors.slice(0,3))
 await browser?.close()
 await server.close()
}
