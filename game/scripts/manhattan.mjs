// Rehearse a seeded run with both learning aids enabled. We really drive to
// each stop, open the doors and wait. The tripod only changes the lens.
import {quietPage} from '../tests/quiet.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {createServer} from 'vite'
const frames=process.argv.includes('--frames')
fs.mkdirSync('captures',{recursive:true})
const out=fs.mkdtempSync('captures/avenues-')
console.log('Recording to',out)
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false,open:false}})
let browser
try{
 await server.listen()
 browser=await chromium.launch({args:['--mute-audio',...(process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-unsafe-swiftshader'])]})
 const page=await browser.newPage({viewport:frames?{width:1280,height:720}:{width:1920,height:1080}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(quietPage)
 await page.addInitScript(()=>localStorage.setItem('waypoint-profile-v1',JSON.stringify({settings:{muted:true,radio:false,touch:false,announce:false}})))
 await page.goto(server.resolvedUrls.local[0]+'?manual#13M',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.waypoint)
 await page.evaluate(async()=>{
   await document.fonts.ready
   const {city:c,input:e,run:r}=waypoint
   Object.assign(window,{c,e,r,key:k=>c.act(k)})
   c.training=c.steering=true
   window.begin=(l=0,w=0,seed=4)=>{
     c.start(l,w,seed);window.d=c.duty
     r(.2)
   }
   window.eye=(id=0,x=0,y=0)=>{
     c.view=id;e.lookX=x;e.lookY=y;c.lastView=-1
   }
   window.drive=(test,limit=190)=>{
      e.stick.forward=1
      r(limit,test)
   }
   window.board=(finish=true)=>{
     if(d.index&&!d.gap.can)drive(()=>d.gap.can)
     e.stick.forward=0
     if(!d.gap.can)throw Error('Driver missed '+d.index)
     key('doors')
     if(finish){r(45,()=>d.parked);r(.48)}
   }
   window.off=()=>{
     key('doors');r(7,()=>!d.active||d.status==='approach')
   }
   window.tripod=([dx,dz,y,tx,tz,ty,fov],swivel=0)=>{
     const {model,camera:cam,district:D}=c.street
     const {x,z,y:h}=d.bus
     const m=waypoint.renderer
     eye(1);waypoint.draw()
     const px=x+dx*Math.cos(swivel)-dz*Math.sin(swivel),pz=z+dz*Math.cos(swivel)+dx*Math.sin(swivel)
     cam.fov=fov;cam.position.set(px,h+y,pz)
     cam.lookAt(x+tx,h+ty,z+tz)
     cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
     model.setDriverView(false);m.shadowMap.needsUpdate=true
     m.render(D.scene,cam)
   }
 })
 let start=0
 const cuts=[]
 const still=async(name,lens=null,clean=false)=>{
   if(frames)return
   await page.evaluate(({lens,clean})=>{
      c.cab.road.style.visibility=lens||clean?'hidden':''
      waypoint.draw()
      if(lens)tripod(lens)
   },{lens,clean})
   await page.screenshot({path:join(out,name+'.jpg'),type:'jpeg',quality:94,timeout:60000})
   await page.evaluate(()=>{c.cab.road.style.visibility=''})
 }
 const take=async(name,count,normal,lens=null,swing=0)=>{
   if(!frames){await page.evaluate(n=>r(n/30),count);return}
   cuts.push([name,start,count]);console.log(name,start,count)
   for(let k=0;k<count;k++){
     const data=await page.evaluate(({lens,swing,normal})=>{
       r(1/30)
       if(lens)tripod(lens,swing)
       else {eye(...normal);waypoint.draw()}
       return waypoint.renderer.domElement.toDataURL('image/jpeg',.953).split(',')[1]
     },{lens,normal,swing:swing*(k/count-.5)})
     fs.writeFileSync(join(out,String(start++).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'))
   }
 }
 await still('run-card')
 await page.evaluate(()=>{key('inspect');key('exercise');r(.21)})
 await still('inspect')
 await page.evaluate(()=>{key('curtail');begin();eye(2);board(false)})
 await still('front',[-4.4,10.5,1.42,1.05,.14,1.84,42])
 await take('arrivals',113,[2],[1.62,9.58,1.71,-.19,-.49,1.84,48],.18)
 await still('boarding')
 await page.evaluate(()=>{r(32,()=>d.parked);eye();off();drive(()=>d.bus.v>6.12)})
 await still('fifth')
 await take('cab',120,[0])
 await page.evaluate(()=>{board();off();drive(()=>d.bus.z>-2480)})
 await still('operator')
 await page.evaluate(()=>eye(1,-.22,.2))
 await still('museum-mile')
 await take('avenue',95,[1,-.22,.2])
 await page.evaluate(()=>{board();r(.15)})
 await still('wright',[-4.68,11,1.68,3,0,3.1,50])
 await still('spire',[-7.86,-9.4,1.74,13,17,7,56])
 await page.evaluate(()=>{off();drive(()=>d.bus.z>-2428)})
 await still('rotunda',[-6.3,11.4,1.68,2.39,-1,2.89,42])
 await still('guggenheim',[-7.43,-10,2.5,11.6,19,6.38,51])
 await take('rotunda',121,[1],[-5.24,-10.7,2.55,9.25,9.51,4.24,51],.18)
 await page.evaluate(()=>{eye();board();key('packet')})
 await still('found-paper')
 await page.evaluate(()=>{if(!c.live)key('resume');off();eye(3);r(.6)})
 await still('passenger')
 await take('passenger mirror',86,[3])
 await page.evaluate(()=>{eye(1);drive(()=>d.bus.z>-1965)})
 await still('met-north',[8.84,10.69,1.65,-3.2,.19,2.38,45])
 await page.evaluate(()=>{drive(()=>d.bus.z>-1935);eye(1,.19)})
 await still('museum-run')
 await page.evaluate(()=>{board();off();drive(()=>d.bus.z>-1894)})
 await still('met',[6.23,-13.18,2.07,-11.19,10.72,4.46,54])
 await still('met-bus',[6.41,9.34,1.94,-2.49,-1,2.84,46])
 await take('steps',112,[1],[7.44,-10.49,1.96,-10,10,4.77,56],-.12)
 await page.evaluate(()=>{eye();board();key('packet')})
 await still('case')
 await page.evaluate(()=>{if(!c.live)key('resume');begin(1,1,25);board();off();drive(()=>d.bus.v>5.65);eye()})
 await still('dusk')
 await take('rain',107,[0])
 await page.evaluate(()=>{eye(1,.24,.19);r(.12)})
 await still('showers')
 await page.evaluate(()=>{begin(2,2,728);board();off();drive(()=>d.bus.v>5.53);eye()})
 await still('night')
 await take('late service',104,[1,.16,.03])
 await still('late',[-4.43,9.9,1.56,1.61,-.67,1.84,43])
 if(frames)fs.writeFileSync(join(out,'itinerary.json'),JSON.stringify(cuts,null,2)+'\n')
 console.log('Avenues',out,start)
 assert.deepEqual(errors,[])
}finally{
 await browser?.close()
 await server.close()
}
