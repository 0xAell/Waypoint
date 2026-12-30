import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { quietPage } from './quiet.mjs'

const server=await createServer({server:{host:'127.0.0.1',port:0,open:false,watch:null,hmr:false},logLevel:'error'})
let browser
try{
 await server.listen()
 browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
 const p=await browser.newPage({viewport:{width:1376,height:774}})
 await p.addInitScript(quietPage)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.stack))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(server.resolvedUrls.local[0]+'?manual&depot')
 await p.waitForFunction(()=>window.waypoint)
 const hit=async s=>p.locator('[data-city="'+s+'"]:visible').last().click({timeout:3500})
 const read=fn=>p.evaluate(fn)
 await p.locator('.city-start').click()
 await read(()=>{
   const {city:c,run:r,draw,input:e}=waypoint
   c.training=c.steering=true
   c.start(0,0,4)
   const d=c.duty
   const ok=(value,reason)=>{if(!value)throw Error(reason)}
   ok(d.notes?.kind==='case'&&!d.notes.discovered,'The packet appeared too soon or is missing')
   const dock=()=>{
      const t=c.duty
      if(t.index){e.stick.forward=1;r(230,()=>t.gap.can);e.stick.forward=0}
      ok(t.gap.can,'Bad approach to call '+t.index)
      c.act('doors');r(46,()=>t.parked);r(.4)
   }
   const leave=()=>{c.act('doors');r(4,()=>!c.duty.active||c.duty.status==='approach');draw()}
   Object.assign(window,{r,c,d,e,ok,dock,leave,draw})
   dock()
   ok(d.notes.asked,'Rider did not ask for a reminder')
   leave();dock();leave()
   e.stick.forward=1;r(230,()=>d.guidance.remaining<90);e.stick.forward=0
   r(.18);draw()
 })
 await p.keyboard.press('f')
 await read(()=>{
   ok(d.notes.helped,'Heads-up failed')
   dock();leave();dock();draw()
   ok(d.notes.clues===1&&!d.visitor,'Clue count on first boarding')
   ok(c.street.clip?.paper.visible,'No physical slip in the tray')
 })
 await hit('packet')
 assert.match(await p.locator('.ms-panel').innerText(),/The last punch/)
 assert.equal(await p.locator('[data-city^="lead-"]').count(),0)
 await hit('resume')
 await read(()=>{
   leave();ok(d.visitor==='Professor Tock','Visitor misplaced')
   ok(!c.street.clip.paper.visible,'Read slip still visible')
   dock();leave();dock();draw()
   ok(d.notes.clues===3,'Lost evidence during route')
 })
 await p.keyboard.press('j')
 const choices=await read(()=>[d.notes.file.entries.findIndex((_,i)=>!d.notes.correct(i)),d.notes.file.entries.findIndex((_,i)=>d.notes.correct(i))])
 assert.equal(await p.locator('[data-city^="lead-"]').count(),3)
 await hit('lead-'+choices[0])
 assert.equal(await read(()=>d.notes.solved),false)
 await hit('lead-'+choices[1])
 assert.equal(await read(()=>d.notes.solved),true)
 assert.match(await p.locator('.ms-panel').innerText(),/Case closed/i)
 await hit('resume')
 await read(()=>{
   leave()
   for(let i=6;i<=d.stages;i++){dock();leave()}
   ok(!d.active&&c.log[0].caseSolved&&c.log[0].helped,'Lost archive at end of service')
 })
 await hit('home')
 await p.locator('.city-start').click()
 await hit('history')
 assert.match(await p.locator('.ms-panel').innerText(),/Case closed/i)
 await hit('dispatch')
 await read(()=>{
   c.log.length=0;c.start(0,0,13)
   dock();leave();dock();leave();dock()
   ok(c.duty.notes.story.key==='hatbox','Wrong invitation')
   draw()
 })
 await hit('packet')
 // First use builds the complete Alderwick scene inside the click. Time
 // this cold transition separately from operating an existing paper form.
 const start=performance.now()
 await p.locator('[data-city="follow"]:visible').click({timeout:30000})
 console.log('First aisle visit from dispatch, click through scene assembly',Math.round(performance.now()-start),'ms')
 await read(()=>{
   ok(waypoint.journey.active,'No porter handover')
   r(12,()=>waypoint.journey.phase!=='walk')
   ok(waypoint.journey.phase==='hatbox','Failed to find row nine. '+waypoint.journey.phase)
   draw()
 })
 assert.deepEqual(errors,[])
 console.log('Reminder, three pieces of evidence, correction, case file, a real passenger and row-nine invitation verified')
}finally{
 await browser?.close()
 await server.close()
}