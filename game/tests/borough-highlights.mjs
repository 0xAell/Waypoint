import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {quietPage} from './quiet.mjs'

const server=await createServer({server:{host:'127.0.0.1',port:0,open:false,watch:null,hmr:false},logLevel:'error'})
const errors=[]
let browser
try{
 await server.listen()
 browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
 const page=await browser.newPage({viewport:{width:940,height:568}})
 await page.addInitScript(quietPage)
 page.on('pageerror',e=>errors.push(e.stack))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(server.resolvedUrls.local[0]+'?manual',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.waypoint)
 const answer=await page.evaluate(async()=>{
   const {city,renderer,THREE:T}=waypoint
   const {Stroll}=await import('/src/borough/stroll.ts')
   const {lots,at}=await import('/src/borough/addresses.ts')
   const samples=Math.min(4,renderer.capabilities.maxSamples)
   if(samples<2||!renderer.getContext().getExtension('EXT_color_buffer_float'))return {samples:0}
   city.start(2,2,319)
   const d=city.duty,{district,model,camera}=city.street
   const {bus}=d,w=new Stroll(d)
   const width=innerWidth,height=innerHeight
   const target=new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,samples})
   const image=new Uint16Array(width*height*4)
   try{
     model.root.visible=false
     const reports=[]
     for(const id of [985,1246,1331,1286,1285,55,926,0]){
       const e=lots[id].entry
       const customer=w.customers.all.find(p=>p.entry.id===id)
       const position=at(e,customer?.u??0,-3.22)
       bus.x=bus.z=0;bus.yaw=e.yaw+Math.PI/2
       const q=bus.toWorld(2.21,0,-4.38)
       bus.x=position.x-q.x;bus.z=position.z-q.z
       w.stop()
       if(!w.start())throw Error('No landing outside '+e.name)
       for(let i=0;i<20;i++)w.step(1/60)
       w.step(1/60,{look:-.29})
       district.view(w.x,w.z,.016,false)
       camera.aspect=width/height
       w.camera(camera)
       district.scene.updateMatrixWorld()
       const room=district.scene.getObjectByName(e.name+' · '+e.id)
       if(!room)throw Error('No room at '+e.id)
       // Read the same multisampled half-float surface used for photography.
       // A sub-pixel plant stem must never outshine the light fittings.
       room.traverse(o=>o.layers.enable(28))
       camera.layers.set(28)
       renderer.setRenderTarget(target)
       renderer.clear()
       renderer.render(district.scene,camera)
       renderer.readRenderTargetPixels(target,0,0,width,height,image)
       renderer.setRenderTarget(null)
       room.traverse(o=>o.layers.disable(28))
       camera.layers.set(0)
       let peak=0,clipped=0
       const limit=T.DataUtils.toHalfFloat(16)
       for(let i=0;i<image.length;i++){
         const value=image[i]&0x7fff
         if(value>limit)clipped++
         if(value>peak)peak=value
       }
       reports.push({id,peak:T.DataUtils.fromHalfFloat(peak),clipped})
     }
     return {samples,reports}
   }finally{
     renderer.setRenderTarget(null)
     target.dispose();w.dispose()
   }
 })
 assert.deepEqual(errors,[])
 if(!answer.samples)console.log('Multisample floating-point surfaces unavailable on this device')
 else{
   console.log(answer.samples,'samples per pixel',answer.reports)
   for(const row of answer.reports)assert.equal(row.clipped,0,'A false highlight blooms across the entrance at '+row.id)
 }
}finally{
 if(errors.length)console.error(errors.slice(0,3))
 await browser?.close()
 await server.close()
}
