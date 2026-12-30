import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { quietPage } from './quiet.mjs'
const server=await createServer({server:{host:'127.0.0.1',port:0,open:false,watch:null,hmr:false},logLevel:'error'})
let browser
try{
 await server.listen()
 browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
 const p=await browser.newPage({viewport:{width:1350,height:754}})
 await p.addInitScript(quietPage)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.stack))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const begin=async()=>{
   await p.goto(server.resolvedUrls.local[0]+'?manual&depot')
   await p.waitForFunction(()=>window.waypoint)
   await p.locator('.city-start').click()
   await p.evaluate(()=>{
      const {city:c,input:e,run:r,draw}=waypoint
      const land=()=>{
         const h=c.duty
         if(h.index){
           e.stick.forward=1;r(210,()=>h.gap.can);e.stick.forward=0
         }
         if(!h.gap.can)throw Error('Bad berth during reload test')
         c.act('doors');r(49,()=>h.parked);r(.25)
      }
      const go=()=>{const h=c.duty;c.act('doors');r(4,()=>!h.active||h.status==='approach')}
      const state=()=>{
         const h=c.duty
         return {i:h.index,time:Math.floor(h.time),inspection:h.inspection,entered:h.coach.boardings,exits:h.coach.exits,clues:h.notes.clues,visit:h.visitor,
           points:h.points,seats:h.coach.people.filter(t=>t.rider.state==='seated').map(t=>[t.ticket.style,h.model.seats.indexOf(t.rider.seat)])}
      }
      Object.assign(window,{c,e,r,draw,land,go,state})
   })
 }
 await begin()
 const before=await p.evaluate(()=>{
   c.steering=c.training=true
   c.start(0,1,4)
   c.duty.inspection=13.6
   for(let i=0;i<4;i++){land();go()}
   land();draw()
   return state()
 })
 assert.equal(before.i,4)
 assert.ok(before.seats.length>1&&before.visit)
 await begin()
 const play=p.locator('[data-city=relief]')
 assert.equal(await play.count(),1,'No way to resume')
 await play.click()
 assert.deepEqual(await p.evaluate(()=>{draw();return state()}),before)
 const score=await p.evaluate(()=>{
   go()
   while(c.duty.active){land();go()}
   if(c.duty.coach.boardings!==c.duty.boardings.length||c.duty.coach.boardings!==c.duty.coach.exits)throw Error('Missing passenger after reload')
   c.act('home')
   return c.log[0]
 })
 assert.equal(score.calls,12)
 assert.equal(score.detail.reduce((n,v)=>n+v.meter.board,0),score.aboard)
 assert.equal(score.detail.reduce((n,v)=>n+v.meter.exit,0),score.aboard)
 delete score.detail
 assert.ok(score.aboard>before.entered&&score.exact===score.calls)
 await begin()
 assert.equal(await play.count(),0)
 await p.evaluate(()=>localStorage.setItem('waypoint-relief-v1',JSON.stringify({version:1,line:'<img>',time:4,index:2})))
 await begin()
 assert.equal(await play.count(),0)
 assert.deepEqual(errors,[])
 console.log('Reloaded a rainy service with assigned seats, clues and timings, finished it and rejected malformed data',before.i,score.aboard,score.points)
}finally{
 await browser?.close()
 await server.close()
}