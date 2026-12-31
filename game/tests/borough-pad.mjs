import assert from 'node:assert/strict'
import {shift,clearStep} from './through-harness.mjs'
import {connect} from './gamepad.mjs'

// Check the walking instructions on a phone-sized layout. Use touch for
// the stop, then drive the same visit as borough-outing with a simulated
// standard controller. The right stick turns at the game's actual rate.
await shift(async page=>{
 const start=()=>page.evaluate(async()=>{
   const {city,input,run,draw}=waypoint
   city.start(0,3,12,undefined,false,'local',false,'rush')
   const d=city.duty,w=d.foot.walk
   const {at,lots}=await import('/src/borough/addresses.ts')
   Object.assign(window,{city,input,run,draw,d,w,at,hotel:lots[55].entry})
   run(.15);draw()
 })
 await start()
 const action=key=>page.locator('[data-city="'+key+'"]:visible').first().tap({timeout:2400})
 await action('bags')
 await page.evaluate(()=>{run(.53);draw()})
 await action('doors')
 await page.evaluate(()=>run(65,()=>w.active))
 await clearStep(page,'street')
 const off=await page.evaluate(()=>{
   return [d.relief.position,w.canBoard,d.coach.seated,d.time]
 })
 assert.deepEqual(off.slice(0,3),['street',true,8])
 const right=page.locator('.ms-pad [data-pedal=KeyD]:visible')
 // Advance the fixed clock while the touch pointer is still held down.
 await right.evaluate(button=>button.addEventListener('pointerdown',()=>run(2.3),{once:true}))
 await right.tap()
 const clear=await page.evaluate(()=>{run(.2);draw();return w.distance>4&&!input.controls().steer})
 assert.ok(clear,'A held direction failed to move or release')
 await action('reset')
 const home=await page.evaluate(()=>{
   run(45,()=>w.canBoard&&!w.returning);run(.3);draw()
   return [d.relief.position,w.canBoard,d.coach.seated,d.time]
 })
 assert.deepEqual(home,off)
 await action('doors')
 await clearStep(page,'aisle')
 await action('bags')
 assert.ok(await page.evaluate(()=>d.relief.position==='wheel'))

 await start()
 await connect(page)
 const result=await page.evaluate(()=>{
   sample();tap(1);run(.36);tap(4);run(65,()=>w.active);run(2.56,()=>!d.foot.crossingStep);draw()
   const ensure=(ok,message)=>{
     if(!ok)throw Error(message+' at '+[d.relief.position,w.x,w.z,w.yaw,w.pitch,w.prompt,w.target,w.hint])
   }
   ensure(w.active&&w.canBoard&&!d.foot.crossingStep,'Not on pavement')
   const booked=[d.time,d.coach.seated,d.bus.x,d.bus.z]
   const path=d.book.preview(hotel)
   const horizontal=p=>{
     const delta=Math.atan2(w.x-p.x,w.z-p.z)-w.yaw
     const angle=Math.atan2(Math.sin(delta),Math.cos(delta))
     return Math.abs(angle)<.025?0:-Math.sign(angle)
   }
   function face(p,tilt=-.08){
     for(let i=0;i<245;i++){
       const x=horizontal(p),pitch=tilt-w.pitch
       if(!x&&Math.abs(pitch)<.014){sample();return}
       sample({},[0,0,x,Math.abs(pitch)<.014?0:-Math.sign(pitch)])
       run(1/60)
     }
     ensure(false,'Cannot face '+[p.x,p.z])
   }
   function go(p){
     const span=()=>Math.hypot(p.x-w.x,p.z-w.z)
     if(span()<.057)return
     face(p)
     for(let i=0;i<1320;i++){
       const distance=span()
       if(distance<.057){sample();return}
       sample(distance>1.4?{2:1}:{},[0,-1,horizontal(p),0])
       run(1/60)
     }
     ensure(false,'Cannot reach '+[p.x,p.z])
   }
   for(const p of path.steps)go(p)
   face(hotel)
   ensure(w.prompt==='Enter Sand Inn','No entry')
   tap(0);run(2.5);draw()
   ensure(w.current===hotel,'Missed lobby')
   const {desk,shelf}=w.room
   const reception=()=>{go(at(hotel,0,desk.d-1.09));face(desk,-.108)}
   reception()
   ensure(w.prompt==='Talk to Ray Lowe','Missing host')
   tap(0);run(.56)
   go(at(hotel,0,shelf.d));go(at(hotel,shelf.u-1.31,shelf.d));face(shelf,-.37)
   ensure(w.prompt==='Collect the postcards','Missing request')
   tap(5);run(1.1);draw()
   ensure(w.prompt==='Put back luggage rack','No damage')
   tap(0);run(.86)
   tap(0);run(.88);draw()
   ensure(w.favor(55)==='ready','Missing postcards')
   go(at(hotel,0,shelf.d));reception();tap(0);run(.49)
   ensure(w.favor(55)==='done','Incomplete errand')
   tap(1);run(55,()=>!w.returning);run(.39);draw()
   ensure(w.canBoard,'No coach')
   ensure(booked.join()===[d.time,d.coach.seated,d.bus.x,d.bus.z].join(),'Departure during relief')
   tap(0);run(2.56,()=>!d.foot.crossingStep);ensure(!d.foot.crossingStep&&!w.active,'Doorway still occupied');tap(1);run(.79);draw()
   ensure(d.relief.position==='wheel','No handover')
   return [d.line.pattern,path.distance,d.roadTime,d.coach.seated]
 })
 console.log('Touch walk and return, simulated gamepad visit through the snow',result)
},{viewport:{width:390,height:844},hasTouch:true})
