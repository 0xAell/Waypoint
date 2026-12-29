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
   const {THREE:T,renderer}=waypoint
   const {glazing,reflectCoach}=await import('/src/borough/glass.ts')
   const {lots,at}=await import('/src/borough/addresses.ts')
   const width=384,height=208
   const scene=new T.Scene()
   const camera=new T.PerspectiveCamera(56,width/height,.06,160)
   scene.background=new T.Color(.139,.148,.176)
   const target=new T.WebGLRenderTarget(width,height)
   const before=renderer.info.memory.textures
   const captures=[]
   try{
     for(const id of [926,11,1280]){
       const e=lots[id].entry
       const coach={x:-700,y:e.y-.16,z:0,yaw:e.yaw+Math.PI/2,hx:1.26,hz:5.64}
       const mat=glazing(e,.17,coach,id===11)
       const panel=new T.Mesh(new T.PlaneGeometry(e.width,2.57),mat)
       panel.position.set(e.x,e.y+1.285,e.z)
       panel.rotation.y=e.yaw
       scene.add(panel)
       const image=(u,behind=false)=>{
         const p=at(e,0,behind?2.43:-2.43)
         camera.position.set(p.x,e.y+1.29,p.z)
         camera.rotation.y=e.yaw+(behind?Math.PI:0)
         const stop=at(e,u,-7.81)
         coach.x=stop.x;coach.z=stop.z
         reflectCoach(mat,coach)
         scene.updateMatrixWorld()
         renderer.setRenderTarget(target)
         renderer.render(scene,camera)
         const data=new Uint8Array(4*width*height)
         renderer.readRenderTargetPixels(target,0,0,width,height,data)
         return data
       }
       const compare=(a,b)=>{
         const sides=[0,0]
         for(let i=0;i<a.length;i+=4){
           let change=0
           for(let k=i;k<i+3;k++)change+=Math.abs(a[k]-b[k])
           if(change>=6)sides[(i/4)%width>=width*.5?1:0]++
         }
         return sides
       }
       const clear=image(-81)
       captures.push({id,left:compare(clear,image(-5.54)),right:compare(clear,image(5.54)),
         inside:compare(image(-5.54,true),image(5.54,true))})
       scene.remove(panel);mat.dispose();panel.geometry.dispose()
     }
   }finally{renderer.setRenderTarget(null);target.dispose()}
   return {captures,retained:renderer.info.memory.textures-before}
 })
 assert.deepEqual(errors,[])
 assert.equal(answer.retained,0,'A distant address still owns a horizon texture')
 for(const {left,right,inside} of answer.captures){
   assert.ok(left[0]>1200&&left[0]>left[1]*4,'The coach at the left curb is absent or on the wrong side')
   assert.ok(right[1]>1200&&right[1]>right[0]*4,'The coach did not move through the reflection')
   assert.deepEqual(inside,[0,0],'The storefront reflected the bus into its interior')
 }
 console.log('Moving curbside reflection and clear interior views',answer.captures)
}finally{
 if(errors.length)console.error(errors.slice(0,3))
 await browser?.close()
 await server.close()
}
