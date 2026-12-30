import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {quietPage} from './quiet.mjs'

// Use the same seats, shadows, skinned meshes and saved-manifest entry
// point as the live service. No wall clock, speaker or synthetic voices.
const server = await createServer({server:{host:'127.0.0.1',port:0,open:false,watch:null,hmr:false},logLevel:'error'})
let browser
try {
  await server.listen()
  browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
  const p=await browser.newPage({viewport:{width:1360,height:768}})
  await p.addInitScript(quietPage)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.stack))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.goto(server.resolvedUrls.local[0]+'?manual&depot')
  await p.waitForFunction(()=>window.waypoint)
  await p.locator('.city-start').click()
  const full=await p.evaluate(async()=>{
    const {Saloon}=await import('/src/manhattan/coach.ts')
    const c=waypoint.city
    c.start(0,0,7)
    const d=c.duty
    d.coach.dispose()
    const numbers=d.model.seats.map((_,i)=>i)
    // Even two identical clothing seeds must identify two separate people.
    const list=numbers.map(i=>({from:0,to:3,paid:true,style:1437+Math.max(i,1)}))
    let time=0
    const coach=new Saloon(d.model,d.district.scene,d.route,list,()=>{})
    const tick=(frames=1)=>{for(let n=0;n<frames;n++)coach.step(d.bus,1/60,++time/60,false)}
    let still=true
    const reset=()=>{
      coach.restore(0,[true],numbers,d.s)
      // A paused checkpoint may be drawn before the next frame. It
      // must already be seated, with no clocks or voices started.
      still&&=coach.people.every(({rider:{fig:f}})=>f.hips.position.y*f.scale<.62&&f.seatPose.row>.99)&&
        !coach.company.line&&coach.company.responses.every(q=>q.time===0)
      tick(60)
    }
    const identify=()=>coach.company?.responses.map(({id,name,seat})=>({id,name,seat}))
    reset()
    const before=identify()
    const roles=coach.people.map(p=>p.rider.role)
    if(coach.company)coach.company.context={position:'aisle',x:0,z:-3}
    tick()
    const {seated}=coach
    const responses=coach.company?.responses.map(({id,reaction,gesture})=>({id,reaction,gesture}))??[]
    const varied=new Set()
    let reacted=0,voices=0,offset=0
    if(coach.company){
      const moved=new Set()
      for(let i=0;i<170;i++){
        tick()
        const cue=coach.company.line
        if(cue){
          const speaker=coach.people.find(p=>p.part.id===cue.id)
          const lips=speaker.rider.fig.portrait.lips.centre
          const at=d.model.cabin.worldToLocal(lips.getWorldPosition(new waypoint.THREE.Vector3()))
          offset=Math.max(offset,Math.hypot(at.x-cue.x,at.y-cue.y,at.z-cue.z))
          voices++
        }
        coach.people.forEach(({rider},n)=>{
          const a=rider.fig.acting
          if(a&&Math.abs(a.pitch)+Math.abs(a.yaw)+Math.abs(a.tilt)+Math.abs(a.raise)>.19)moved.add(n)
          if(i===55&&a)varied.add([a.pitch,a.yaw,a.raise].map(v=>v.toFixed(2)).join(','))
        })
      }
      reacted=moved.size
    }
    const line=coach.company?.line
    const posed=line&&coach.people.find(p=>coach.company.person(p.ticket).id===line.id)?.rider.fig.talk>0
    coach.open(3)
    const ended=!coach.company?.line
    if(coach.company)coach.company.context={position:'wheel'}
    reset()
    const after=identify()
    coach.dispose()
    return {before,after,roles,responses,seated,reacted,still,varied:varied.size,topic:line?.topic,posed,voices,offset,ended,seats:numbers.length,free:d.model.seats.filter(s=>!s.taken).length}
  })
  const {responses,seated}=full
  assert.equal(seated,full.seats)
  assert.equal(new Set(responses.map(r=>r.id)).size,seated,'One response per occupied seat at handover')
  assert.equal(new Set(responses.map(r=>r.reaction)).size,seated,'Each handover reaction has its own action')
  assert.equal(new Set(full.before.map(r=>r.name)).size,seated,'No duplicate names in a coach')
  assert.deepEqual(full.roles,full.before.map(r=>r.name),'The fare names and the physical cast differ')
  assert.deepEqual(full.after,full.before,'Restoring a completed boarding changed passenger identities')
  assert.equal(full.still,true,'The first frame of a paused checkpoint shows standing passengers')
  assert.equal(full.seats,full.free)
  assert.equal(full.reacted,seated,'A silent rider failed to react physically')
  assert.ok(full.varied>seated*.8,'Riders moved in lockstep')
  assert.equal(full.topic,'handover')
  assert.equal(full.posed,true,'Speaker’s face stayed idle')
  assert.ok(full.voices>60&&full.offset<.002,'Spatial cue drifted from the talking mouth by '+full.offset+' m')
  assert.equal(full.ended,true,'Departing rider kept talking')
  assert.deepEqual(errors,[])
  console.log('Full coach, individual responses and a checkpoint reload',seated)
} finally {
  await browser?.close()
  await server.close()
}
