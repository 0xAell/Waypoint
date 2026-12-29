import assert from 'node:assert/strict'
import {shift} from './through-harness.mjs'

// An uninterrupted visit, starting with the opening passengers on 13M.
// The guide supplies the walking route. Movement goes through the game
// input, with traffic, other pedestrians and the duty all running.
await shift(async page=>{
 const key=k=>page.keyboard.press(k)
 const check=async prompt=>{
   await page.evaluate(()=>{run(.21);draw()})
   const action=page.locator('.ms-walk [data-city=doors]:visible')
   assert.ok((await action.innerText({timeout:1200})).includes(prompt),'Missing action · '+prompt)
 }
 await page.evaluate(async()=>{
   const {city,input,run,draw}=waypoint
   city.start(0,0,91,undefined,false,'local')
   const d=city.duty,w=d.foot.walk
   const {at}=await import('/src/borough/addresses.ts')
   Object.assign(window,{city,input,run,draw,d,w,at})
   run(.2)
   draw()
 })
 await key('z')
 const search=page.locator('.og-find input')
 await search.click()
 await page.keyboard.type('Sand Inn')
 await key('Enter')
 await page.locator('[data-city=pin]:visible').first().click({timeout:2200})
 assert.equal(await page.evaluate(()=>d.book.pin.id),55)
 await key('q')
 const start=await page.evaluate(()=>{
   run(65,()=>w.active)
   run(.75)
   const b=d.bus
   const parked=()=>[b.x,b.y,b.z,b.yaw,b.v,d.index,d.time,d.clock,d.coach.seated,d.model.stepwells.front]
   const e=d.book.pin
   const face=({x,z},tilt=-.08)=>{
     input.lookX=Math.atan2(w.x-x,w.z-z)-w.yaw
     input.lookY=w.pitch-tilt
     run(1/60)
   }
   function go(p){
     input.stick.forward=1
     let i=0
     while(Math.hypot(w.x-p.x,w.z-p.z)>.049){
       if(i++>1500)throw Error('Could not reach '+[p.x,p.z]+' from '+[w.x,w.z,w.place])
       face(p)
     }
     input.stick.forward=0
   }
   Object.assign(window,{face,go,e,parked})
   return {parked:parked(),position:d.relief.position,time:d.roadTime}
 })
 assert.equal(start.position,'street')
 assert.ok(start.parked[8]>0)
 const length=await page.evaluate(()=>{
   const route=d.book.preview(e)
   for(const point of route.steps)go(point)
   face(e)
   return route.distance
 })
 assert.ok(length>35)
 await check('Enter Sand Inn')
 await key('e')
 await page.evaluate(()=>{
   run(2.2)
   if(!w.journal.visited(55)||w.current!==e)throw Error('Missed the threshold')
   const {desk,shelf}=w.room
   function reception(){
     go(at(e,0,desk.d-1.09))
     face(desk,-.105)
   }
   function rack(){
     go(at(e,0,shelf.d))
     go(at(e,shelf.u-1.31,shelf.d))
     face(shelf,-.37)
   }
   Object.assign(window,{reception,rack,shelf})
   reception()
 })
 await check('Talk to Ray Lowe')
 await key('e')
 await page.evaluate(()=>run(.7))
 assert.ok(await page.evaluate(()=>w.hint.includes('Postcards')))
 await page.evaluate(()=>{
   rack()
   const stock=()=>d.district.scene.getObjectByName('For collection · Postcards')
   const track=()=>{
     const tray=stock()
     if(!tray||tray.children.length!==1)throw Error('Missing postcard stack')
     const paper=tray.children[0]
     const batch=[tray.geometry,paper.geometry,paper.material,paper.material.map]
     let freed=0
     for(const resource of batch)resource.addEventListener('dispose',()=>freed++)
     return ()=>!stock()&&freed===batch.length
   }
   Object.assign(window,{track,clearTray:track()})
 })
 await check('Collect the postcards')
 assert.equal(await page.evaluate(()=>w.favor(55)),'asked')
 await key('f')
 await check('Put back luggage rack')
 assert.ok(await page.evaluate(()=>clearTray()),'Order survived the breakage')
 await page.evaluate(()=>run(.71))
 await key('e')
 await check('Collect the postcards')
 assert.equal(await page.evaluate(()=>w.journal.damage(55)),0)
 await page.evaluate(()=>{run(.73);window.clearTray=track()})
 await key('e')
 await page.evaluate(()=>run(.53))
 await check('Look again · Postcards')
 assert.ok(await page.evaluate(()=>clearTray()),'Order still on shelf while in hand')
 assert.equal(await page.evaluate(()=>w.favor(55)),'ready')
 await page.evaluate(()=>{go(at(e,0,shelf.d));reception()})
 await check('Tell Ray Lowe')
 await key('e')
 await page.evaluate(()=>run(.62))
 assert.equal(await page.evaluate(()=>w.favor(55)),'done')
 await key('r')
 const end=await page.evaluate(()=>{
   const duration=run(53,()=>!w.returning)
   return {duration,time:d.roadTime,parked:parked(),clear:w.canBoard&&d.parked&&d.coach.clear&&d.bus.locked}
 })
 assert.ok(end.duration>9&&end.duration<53&&end.time>start.time+45&&end.clear)
 assert.deepEqual(end.parked,start.parked)
 await check('Board bus')
 await key('e')
 await page.evaluate(()=>run(.74))
 assert.equal(await page.evaluate(()=>d.relief.position),'aisle')
 await key('b')
 assert.ok(await page.evaluate(parkedTime=>{run(1.2);draw();return d.relief.position==='wheel'&&d.time>parkedTime},start.parked[6]))
 console.log('13M, Sand Inn, postcards and return to the same',start.parked[8],'riders after',(end.time-start.time).toFixed(2),'s on foot')
})
